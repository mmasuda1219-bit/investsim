// Primary real-data provider backed by the `yahoo-finance2` library.
//
// Why this exists: the hand-rolled query1/query2 fetch in providers/yahoodirect.ts
// now gets HTTP 429 from Yahoo for EVERY request (Yahoo hard-gates the public
// chart/quote hosts behind a cookie+crumb session). `yahoo-finance2` establishes
// and reuses that cookie/crumb session automatically, so it succeeds where the
// raw fetch fails. This module becomes the first real-data source in lib/market
// (COMPANY.md 原則9: real data first — mock stays a last-resort dev fallback).
//
// A single YahooFinance instance is memoised at module scope so the crumb/cookie
// is reused across the many parallel calls the AI-session tick makes. A small
// in-memory TTL cache further collapses duplicate lookups (same symbol fetched
// by quote+history+fundamentals within one request, or repeated page loads),
// which keeps us well under Yahoo's rate limits.

import type { StockQuote, HistoricalBar, FundamentalsData, SearchResult } from '@/types'
import type { StatementsData, PeriodStatement } from '@/lib/statements/types'
import { changeFromPrevClose, epochSeconds, previousCloseFromBars, roundTo } from '@/lib/market/previous-close'

// ── Singleton library instance (reuses cookie/crumb session) ───────────────
// Typed loosely on purpose: yahoo-finance2 v3 ships its own types but we only
// touch a small, stable subset and map into our own domain types below.
/* eslint-disable @typescript-eslint/no-explicit-any */
let yfInstance: any = null
async function yf(): Promise<any> {
  if (yfInstance) return yfInstance
  const mod: any = await import('yahoo-finance2')
  const YahooFinance = mod.default ?? mod
  yfInstance = new YahooFinance({
    // Silence the survey + noisy validation logs (we tolerate schema drift).
    suppressNotices: ['yahooSurvey'],
    validation: { logErrors: false },
  })
  return yfInstance
}

// ── Tiny in-memory TTL cache ───────────────────────────────────────────────
interface CacheEntry { at: number; data: unknown }
const cache = new Map<string, CacheEntry>()

function readCache<T>(key: string, ttlMs: number): T | undefined {
  const hit = cache.get(key)
  if (!hit) return undefined
  if (Date.now() - hit.at > ttlMs) { cache.delete(key); return undefined }
  return hit.data as T
}

function writeCache(key: string, data: unknown): void {
  // Bound the map so a long-lived server process can't leak unboundedly.
  if (cache.size > 500) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  cache.set(key, { at: Date.now(), data })
}

const QUOTE_TTL_MS = 20_000
const HISTORY_TTL_MS = 300_000
const FUNDAMENTALS_TTL_MS = 1_800_000
const SEARCH_TTL_MS = 600_000
const STATEMENTS_TTL_MS = 86_400_000 // 決算は四半期毎更新 → 24h（実データのキャッシュ）
const NEWS_TTL_MS = 600_000 // 10分

function detectMarket(symbol: string): StockQuote['market'] {
  if (symbol.endsWith('.T')) return 'JP'
  if (/^[A-Z]{1,5}$/.test(symbol)) return 'US'
  return 'OTHER'
}

// ── Period → chart params ──────────────────────────────────────────────────
// yahoo-finance2's chart() takes a period1 start DATE (+ interval), so we
// translate the app's range tokens into a look-back window. Daily-bar ranges
// add slack days so warm-up-heavy backtests still receive enough bars.
const RANGE_MAP: Record<string, { days: number; interval: string }> = {
  '1m':  { days: 1,   interval: '1m' },
  '5m':  { days: 1,   interval: '5m' },
  '15m': { days: 5,   interval: '15m' },
  '30m': { days: 5,   interval: '30m' },
  '1h':  { days: 30,  interval: '60m' },
  '1d':  { days: 2,   interval: '5m' },
  '5d':  { days: 7,   interval: '30m' },
  '1mo': { days: 33,  interval: '1d' },
  '3mo': { days: 95,  interval: '1d' },
  '6mo': { days: 190, interval: '1d' },
  '1y':  { days: 370, interval: '1d' },
  '2y':  { days: 740, interval: '1wk' },
  // 5y daily bars (~1250 + warm-up slack) — used by /report backtests.
  '5y':  { days: 1835, interval: '1d' },
}

function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}

/**
 * 株価の時点（取得元が返した regularMarketTime）を ISO の文字列にする。
 * **読めないときは '' を返す**（いまの時刻で埋めない。原則9。2026-12-13 レビュー W1）。
 * 画面は '' を「時点が分かりません」と書く（lib/market/universe-core.ts の quoteSourceNote）。
 * 以前はここで new Date() を入れていて、取得した時刻が「株価の時点」として画面に出ていた。
 */
function quoteTimeIso(t: unknown): string {
  if (!t) return ''
  const d = t instanceof Date ? t : typeof t === 'number' ? new Date(t * 1000) : new Date(t as string)
  return Number.isNaN(d.getTime()) ? '' : d.toISOString()
}

/**
 * Derive a StockQuote from the chart() endpoint's `meta` block. The v8 chart
 * endpoint is far less aggressively blocked than the v7 quote endpoint (which
 * Yahoo 429s hardest from data-center / Vercel IPs), so this is the resilient
 * fallback when quote() fails. Uses a 14-day window of daily bars to keep the payload tiny.
 * 実データの突き合わせ（前日比の検証）から直接呼ぶため export している。
 */
export async function yf2QuoteFromChartMeta(symbol: string): Promise<StockQuote> {
  const client = await yf()
  // 14日: 連休（年末年始・ゴールデンウィーク等）を挟んでも、前日の足が取得期間に入るように
  const period1 = new Date(Date.now() - 14 * 86_400_000)
  const c: any = await client.chart(symbol, { period1, interval: '1d' })
  const meta = c?.meta
  const price = num(meta?.regularMarketPrice)
  // 価格が取れなければ 0 で埋めず失敗にする（lib/market/index.ts が次の取得元へ回す。原則9）
  if (!meta || price === undefined || price <= 0) throw new Error(`yahoo-finance2: no chart meta for ${symbol}`)

  const currency: string = meta.currency ?? (symbol.endsWith('.T') ? 'JPY' : 'USD')
  // 前日比の基準は前日の終値（lib/market/previous-close.ts）。meta.chartPreviousClose は取得期間が
  // 始まる前（ここでは約2週間前）の終値なので使わない。yahoo-finance2 は時刻を Date で返すので秒に直す。
  // 決められなければ change/changePercent は null。
  const rows: any[] = Array.isArray(c?.quotes) ? c.quotes : []
  const prevClose = previousCloseFromBars(
    rows.map(r => ({ time: epochSeconds(r?.date) ?? Number.NaN, close: num(r?.close) ?? null })),
    epochSeconds(meta.regularMarketTime),
    num(meta.gmtoffset) ?? null,
  )
  const { change, changePercent } = changeFromPrevClose(price, prevClose, currency === 'JPY' ? 1 : 2)

  return {
    symbol,
    name: meta.longName ?? meta.shortName ?? symbol,
    price,
    change,
    changePercent,
    volume: num(meta.regularMarketVolume) ?? 0,
    currency,
    market: detectMarket(symbol),
    isMarketOpen: meta.currentTradingPeriod?.regular
      ? Date.now() / 1000 >= meta.currentTradingPeriod.regular.start &&
        Date.now() / 1000 < meta.currentTradingPeriod.regular.end
      : false,
    lastUpdated: quoteTimeIso(meta.regularMarketTime),
  }
}

export async function yf2GetQuote(symbol: string): Promise<StockQuote> {
  const key = `q:${symbol}`
  const hit = readCache<StockQuote>(key, QUOTE_TTL_MS)
  if (hit) return hit

  let quote: StockQuote
  try {
    const client = await yf()
    const q: any = await client.quote(symbol)
    const price = num(q?.regularMarketPrice)
    // 価格が取れなければ 0 で埋めず、下の chart の経路へ回す（原則9）
    if (!q || price === undefined || price <= 0) {
      throw new Error(`yahoo-finance2: no quote for ${symbol}`)
    }
    const currency: string = q.currency ?? (symbol.endsWith('.T') ? 'JPY' : 'USD')
    const dec = currency === 'JPY' ? 1 : 2
    // 前日比: 取得元の値（前日の終値との比較）→ 無ければ regularMarketPreviousClose から計算
    // → それも無ければ null（価格や 0 で埋めない）
    const rawChange = num(q.regularMarketChange)
    const rawPct = num(q.regularMarketChangePercent)
    const fromPrev = changeFromPrevClose(price, num(q.regularMarketPreviousClose), dec)
    const change = rawChange !== undefined ? roundTo(rawChange, dec) : fromPrev.change
    const changePercent = rawPct !== undefined ? roundTo(rawPct, 2) : fromPrev.changePercent
    quote = {
      symbol,
      name: q.longName ?? q.shortName ?? q.displayName ?? symbol,
      price,
      change,
      changePercent,
      volume: num(q.regularMarketVolume) ?? 0,
      currency,
      market: detectMarket(symbol),
      isMarketOpen: q.marketState === 'REGULAR',
      lastUpdated: quoteTimeIso(q.regularMarketTime),
    }
  } catch {
    // v7 quote blocked/failed → derive from the more resilient v8 chart meta.
    quote = await yf2QuoteFromChartMeta(symbol)
  }

  writeCache(key, quote)
  return quote
}

export async function yf2GetHistory(symbol: string, period: string): Promise<HistoricalBar[]> {
  const { days, interval } = RANGE_MAP[period] ?? { days: 95, interval: '1d' }
  const key = `h:${symbol}:${period}`
  const hit = readCache<HistoricalBar[]>(key, HISTORY_TTL_MS)
  if (hit) return hit

  const client = await yf()
  const period1 = new Date(Date.now() - days * 86_400_000)
  const result: any = await client.chart(symbol, { period1, interval })

  const rows: any[] = result?.quotes ?? []
  const bars: HistoricalBar[] = rows
    .map((r) => ({
      time: Math.floor(new Date(r.date).getTime() / 1000),
      open: num(r.open) ?? num(r.close) ?? 0,
      high: num(r.high) ?? num(r.close) ?? 0,
      low: num(r.low) ?? num(r.close) ?? 0,
      close: num(r.close) ?? 0,
      volume: num(r.volume) ?? 0,
    }))
    .filter((b) => Number.isFinite(b.time) && b.close > 0)
    .sort((a, b) => a.time - b.time)

  if (bars.length === 0) throw new Error(`yahoo-finance2: no history for ${symbol}`)
  writeCache(key, bars)
  return bars
}

export async function yf2GetFundamentals(symbol: string): Promise<FundamentalsData> {
  const key = `f:${symbol}`
  const hit = readCache<FundamentalsData>(key, FUNDAMENTALS_TTL_MS)
  if (hit) return hit

  const client = await yf()
  const s: any = await client.quoteSummary(symbol, {
    modules: ['summaryDetail', 'defaultKeyStatistics', 'financialData'],
  })
  const sd = s?.summaryDetail ?? {}
  const ks = s?.defaultKeyStatistics ?? {}
  const fd = s?.financialData ?? {}

  // yahoo-finance2 v3 returns already-unwrapped numbers (no `.raw`). Only keep
  // defined values so callers can tell "real data" from "nothing came back"
  // (index.ts falls through to the next provider on an empty object).
  const raw: FundamentalsData = {
    pe: num(sd.trailingPE),
    // PBR: summaryDetail.priceToBook は 2026-09-11 実測で AAPL/7203.T/4063.T とも undefined。
    // defaultKeyStatistics.priceToBook には値がある（AAPL 44.4 など）ので、そちらへフォールバックする。
    pb: num(sd.priceToBook ?? ks.priceToBook),
    pegRatio: num(ks.pegRatio),
    evToEbitda: num(ks.enterpriseToEbitda),
    roe: num(fd.returnOnEquity),
    roa: num(fd.returnOnAssets),
    operatingMargin: num(fd.operatingMargins),
    grossMargin: num(fd.grossMargins),
    profitMargin: num(fd.profitMargins),
    eps: num(ks.trailingEps),
    freeCashflow: num(fd.freeCashflow),
    debtToEquity: num(fd.debtToEquity),
    currentRatio: num(fd.currentRatio),
    revenueGrowth: num(fd.revenueGrowth),
    earningsGrowth: num(fd.earningsGrowth),
    marketCap: num(sd.marketCap),
    dividendYield: num(sd.dividendYield),
    week52High: num(sd.fiftyTwoWeekHigh),
    week52Low: num(sd.fiftyTwoWeekLow),
  }
  const data: FundamentalsData = Object.fromEntries(
    Object.entries(raw).filter(([, v]) => v !== undefined),
  )
  // 取れなかった結果（空 {}）は覚えない。lib/market/index.ts の getFundamentals は「キーが1つ以上」のときだけ
  // この結果を受け取り、空なら次の取得元へ回る。空を30分覚えると、その間は問い合わせずに空が即返り＝一度の
  // 失敗が30分固定されていた。覚える条件は index.ts が受け取る条件（Object.keys(f).length > 0）と同じにし、
  // 値が1つでもあれば一部だけでも覚える（2026-09-17 DECISIONS「取れなかった結果を覚えない」）。
  if (Object.keys(data).length > 0) writeCache(key, data)
  return data
}

export async function yf2Search(query: string): Promise<SearchResult[]> {
  const key = `s:${query.toLowerCase()}`
  const hit = readCache<SearchResult[]>(key, SEARCH_TTL_MS)
  if (hit) return hit

  const client = await yf()
  const r: any = await client.search(query, { quotesCount: 10, newsCount: 0 })
  const quotes: any[] = r?.quotes ?? []
  const seen = new Set<string>()
  const results: SearchResult[] = quotes
    .filter((q) => (q.quoteType === 'EQUITY' || q.quoteType === 'ETF') && typeof q.symbol === 'string')
    .filter((q) => (seen.has(q.symbol) ? false : (seen.add(q.symbol), true)))
    .map((q) => ({
      symbol: q.symbol,
      name: q.longname ?? q.shortname ?? q.symbol,
      type: q.quoteType ?? 'EQUITY',
      market: detectMarket(q.symbol),
    }))
    .slice(0, 8)

  writeCache(key, results)
  return results
}

// ── Recent news for a symbol (/report R3) ──────────────────────────────────
// yahoo-finance2 search() returns news with a real article `link` — that URL
// becomes a clickable citation in the report (never AI-generated).
export interface Yf2NewsItem { title: string; publisher: string; link: string; publishedAt: number }

export async function yf2GetNews(symbol: string, count = 6): Promise<Yf2NewsItem[]> {
  const key = `n:${symbol}:${count}`
  const hit = readCache<Yf2NewsItem[]>(key, NEWS_TTL_MS)
  if (hit) return hit

  const client = await yf()
  const r: any = await client.search(symbol, { quotesCount: 0, newsCount: count })
  const news: any[] = Array.isArray(r?.news) ? r.news : []
  const items: Yf2NewsItem[] = news
    .filter((n) => typeof n?.title === 'string' && typeof n?.link === 'string')
    .map((n) => ({
      title: n.title,
      publisher: typeof n.publisher === 'string' ? n.publisher : '',
      link: n.link,
      publishedAt: typeof n.providerPublishTime === 'number'
        ? n.providerPublishTime
        : (n.providerPublishTime instanceof Date ? Math.floor(n.providerPublishTime.getTime() / 1000) : 0),
    }))
    .slice(0, count)
  writeCache(key, items)
  return items
}

// ── Financial statements (annual, multi-period) — /report R2 ───────────────
// yahoo-finance2 `fundamentalsTimeSeries` for the income / balance / cash-flow
// groups, called in PARALLEL and merged by fiscal-year-end date. Quarterly and
// TTM rows are EXCLUDED (原則9: a quarterly figure must never be treated as an
// annual one — this bug was observed on 7203.T where the newest row was a
// quarter). Long TTL (24h) since statements only change once a quarter.
type TSRow = Record<string, unknown>

function rowEndDate(r: TSRow): string | undefined {
  const d = r.date
  const dt = d instanceof Date ? d
    : (typeof d === 'string' || typeof d === 'number') ? new Date(d) : undefined
  if (!dt || Number.isNaN(dt.getTime())) return undefined
  return dt.toISOString().slice(0, 10)
}

/** Keep annual rows only — exclude anything flagged quarterly/TTM/trailing. */
function isAnnualRow(r: TSRow): boolean {
  const tag = String(r.periodType ?? r.type ?? '').toUpperCase()
  return !(tag.includes('3M') || tag.includes('QUART') || tag.includes('TTM') || tag.includes('TRAIL'))
}

async function tsRows(client: any, symbol: string, module: string): Promise<TSRow[]> {
  // period1/period2 as 'YYYY-MM-DD' STRINGS — fundamentalsTimeSeries rejects
  // Date objects (unlike chart()), which silently emptied the result.
  const period1 = new Date(Date.now() - 6 * 365 * 86_400_000).toISOString().slice(0, 10)
  const period2 = new Date().toISOString().slice(0, 10)
  try {
    // type:'annual' is REQUIRED — the default returns quarterly (periodType '3M'),
    // which is how a quarterly figure previously masqueraded as a yearly one.
    const res = await client.fundamentalsTimeSeries(symbol, { period1, period2, module, type: 'annual' })
    return Array.isArray(res) ? (res as TSRow[]).filter(isAnnualRow) : []
  } catch {
    return []
  }
}

export async function yf2GetStatements(symbol: string): Promise<StatementsData> {
  const cacheKey = `st:${symbol}`
  const hit = readCache<StatementsData>(cacheKey, STATEMENTS_TTL_MS)
  if (hit) return hit

  const client = await yf()
  const [inc, bal, cf] = await Promise.all([
    tsRows(client, symbol, 'financials'),
    tsRows(client, symbol, 'balance-sheet'),
    tsRows(client, symbol, 'cash-flow'),
  ])

  const byYear = new Map<string, PeriodStatement>()
  const ensure = (endDate: string): PeriodStatement => {
    let p = byYear.get(endDate)
    if (!p) { p = { endDate }; byYear.set(endDate, p) }
    return p
  }

  for (const r of inc) {
    const y = rowEndDate(r); if (!y) continue
    const p = ensure(y)
    p.totalRevenue    = num(r.totalRevenue) ?? p.totalRevenue
    p.operatingIncome = num(r.operatingIncome) ?? p.operatingIncome
    p.netIncome       = num(r.netIncome) ?? num(r.netIncomeCommonStockholders) ?? p.netIncome
    p.ebitda          = num(r.EBITDA) ?? p.ebitda
    const dilNI = num(r.dilutedNIAvailtoComStockholders)
    const dilSh = num(r.dilutedAverageShares)
    p.dilutedEps = num(r.dilutedEPS)
      ?? (dilNI !== undefined && dilSh !== undefined && dilSh > 0 ? dilNI / dilSh : undefined)
      ?? num(r.basicEPS) ?? p.dilutedEps
  }
  for (const r of bal) {
    const y = rowEndDate(r); if (!y) continue
    const p = ensure(y)
    p.totalAssets        = num(r.totalAssets) ?? p.totalAssets
    p.stockholdersEquity = num(r.stockholdersEquity) ?? p.stockholdersEquity
    p.totalDebt          = num(r.totalDebt) ?? p.totalDebt
    p.cash               = num(r.cashAndCashEquivalents)
      ?? num(r.cashCashEquivalentsAndShortTermInvestments) ?? p.cash
  }
  for (const r of cf) {
    const y = rowEndDate(r); if (!y) continue
    const p = ensure(y)
    p.operatingCashFlow  = num(r.operatingCashFlow) ?? p.operatingCashFlow
    p.freeCashFlow       = num(r.freeCashFlow) ?? p.freeCashFlow
    p.capitalExpenditure = num(r.capitalExpenditure) ?? p.capitalExpenditure
    if (p.freeCashFlow === undefined && p.operatingCashFlow !== undefined && p.capitalExpenditure !== undefined) {
      p.freeCashFlow = p.operatingCashFlow + p.capitalExpenditure // capex is negative
    }
  }

  const periods = Array.from(byYear.values())
    .filter((p) => p.totalRevenue !== undefined || p.netIncome !== undefined || p.totalAssets !== undefined)
    .sort((a, b) => a.endDate.localeCompare(b.endDate)) // ascending (oldest first)

  if (periods.length === 0) throw new Error(`yahoo-finance2: no statements for ${symbol}`)

  const data: StatementsData = {
    symbol,
    currency: symbol.toUpperCase().endsWith('.T') ? 'JPY' : 'USD',
    periodType: 'annual',
    periods,
    source: 'Yahoo Finance（fundamentalsTimeSeries・年次決算）',
  }
  writeCache(cacheKey, data)
  return data
}

// ── 決算（次回予定＋EPS実績vs予想）────────────────────────────────────────
// 銘柄詳細の「決算情報」パネル用。quoteSummary の2モジュールから拾う:
//   earningsHistory  … 直近四半期のEPS実績・予想・サプライズ率
//   calendarEvents   … 次回決算の予定日
// どちらも欠けることがある（新規上場・ETF・日本株など）ので、片方だけでも返す。
export interface EarningsData {
  nextEarningsDate?: number      // UNIX秒。パネルが「あと何日」を出すのに使う
  nextEarningsDateStr?: string
  epsHistory: Array<{
    date: string
    actual: number | null
    estimate: number | null
    surprise: number | null      // %
  }>
}

const EARNINGS_TTL_MS = 3_600_000 // 1時間（四半期に一度しか動かない）

export async function getEarnings(symbol: string): Promise<EarningsData> {
  const cacheKey = `earnings:${symbol}`
  const cached = readCache<EarningsData>(cacheKey, EARNINGS_TTL_MS)
  if (cached) return cached

  const client = await yf()
  // 片方のモジュールが落ちても、もう片方は返す。決算パネルは «予定» と «実績» の
  // どちらか一方でも十分に意味があるため、まとめて失敗させない。
  const [histRes, calRes] = await Promise.allSettled([
    client.quoteSummary(symbol, { modules: ['earningsHistory'] }),
    client.quoteSummary(symbol, { modules: ['calendarEvents'] }),
  ])

  const out: EarningsData = { epsHistory: [] }

  if (histRes.status === 'fulfilled') {
    const rows: any[] = histRes.value?.earningsHistory?.history ?? []
    out.epsHistory = rows
      .map((r) => ({
        date: fmtQuarter(r?.quarter),
        actual: numOrNull(r?.epsActual),
        estimate: numOrNull(r?.epsEstimate),
        // surprisePercent は 0.05 = 5% の «比» で来ることがあるので百分率に揃える。
        surprise: toPercent(r?.surprisePercent),
      }))
      .filter((r) => r.date)
      .slice(-4)
      .reverse()
  }

  if (calRes.status === 'fulfilled') {
    const dates: any[] = calRes.value?.calendarEvents?.earnings?.earningsDate ?? []
    const first = dates[0]
    const d = first instanceof Date ? first : first ? new Date(first) : null
    if (d && !Number.isNaN(d.getTime())) {
      out.nextEarningsDate = Math.floor(d.getTime() / 1000)
      out.nextEarningsDateStr = d.toISOString().slice(0, 10)
    }
  }

  writeCache(cacheKey, out)
  return out
}

function numOrNull(v: unknown): number | null {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : null
}

function toPercent(v: unknown): number | null {
  const n = numOrNull(v)
  if (n === null) return null
  // |値| <= 1 は比（0.05=5%）、それより大きいものは既に%で来ているとみなす。
  return Math.abs(n) <= 1 ? n * 100 : n
}

function fmtQuarter(v: unknown): string {
  const d = v instanceof Date ? v : v ? new Date(v as string) : null
  if (!d || Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

// Exposed for a targeted cache flush if ever needed (not used in hot paths).
export function _clearYahoo2Cache(): void {
  cache.clear()
}
