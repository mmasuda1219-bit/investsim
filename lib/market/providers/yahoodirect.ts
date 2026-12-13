// Yahoo Finance v8 Chart API — no API key required, works for US + Japan stocks
import type { StockQuote, HistoricalBar, FundamentalsData, SearchResult } from '@/types'
import { barsFromChartArrays, changeFromPrevClose, previousCloseFromBars, toFiniteNumber } from '@/lib/market/previous-close'

const CHART_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart'
const SEARCH_BASE = 'https://query2.finance.yahoo.com/v1/finance/search'
const QUOTE_SUMMARY_BASE = 'https://query1.finance.yahoo.com/v11/finance/quoteSummary'

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': 'application/json',
}

// ── Shared fetch retry (rate limits / transient server errors) ─────────────
// Retries ONLY on 429 + 5xx (500/502/503/504/529) with short exponential
// backoff + jitter. Everything else (404 etc.) returns immediately so callers
// keep their existing throw behaviour.
//
// IMPORTANT: this fetch layer is shared with the AI-session tick (engine.ts),
// which runs ~6 symbols × multiple fetches in parallel under Vercel's 60s
// function limit. Backoff is therefore deliberately small and hard-capped:
// max 3 attempts, waits ~300ms → ~800ms (+ up to 40% jitter), Retry-After
// honoured but clamped, total added wait per request <= ~3s worst case.
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504, 529])
const MAX_ATTEMPTS = 3
const BACKOFF_BASE_MS = [300, 800] // wait before retry #1, #2
const MAX_WAIT_PER_RETRY_MS = 1500
const MAX_TOTAL_WAIT_MS = 3000

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/** Parse a Retry-After header (seconds or HTTP-date) into milliseconds. */
function parseRetryAfterMs(res: Response): number | undefined {
  const raw = res.headers.get('retry-after')
  if (!raw) return undefined
  const secs = Number(raw)
  if (Number.isFinite(secs)) return Math.max(0, secs * 1000)
  const at = Date.parse(raw)
  if (!Number.isNaN(at)) return Math.max(0, at - Date.now())
  return undefined
}

/**
 * fetch with bounded retry on 429/5xx. Returns the final Response (ok or not);
 * callers decide how to throw — behaviour is backward compatible.
 */
async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  let totalWaitMs = 0
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, init)
    if (res.ok || !RETRYABLE_STATUS.has(res.status) || attempt >= MAX_ATTEMPTS) {
      return res
    }

    const base = BACKOFF_BASE_MS[Math.min(attempt - 1, BACKOFF_BASE_MS.length - 1)]
    const jittered = base + Math.random() * base * 0.4
    const retryAfter = parseRetryAfterMs(res)
    let waitMs = retryAfter !== undefined ? Math.max(jittered, retryAfter) : jittered
    waitMs = Math.min(waitMs, MAX_WAIT_PER_RETRY_MS, MAX_TOTAL_WAIT_MS - totalWaitMs)
    if (waitMs <= 0) return res // wait budget exhausted — surface the response

    // Release the failed response body before retrying (frees the socket).
    void res.body?.cancel().catch(() => {})
    totalWaitMs += waitMs
    await sleep(waitMs)
  }
}

function periodToParams(period: string): { range: string; interval: string } {
  const map: Record<string, { range: string; interval: string }> = {
    '1m':   { range: '1d',  interval: '1m' },
    '5m':   { range: '1d',  interval: '5m' },
    '15m':  { range: '5d',  interval: '15m' },
    '30m':  { range: '5d',  interval: '30m' },
    '1h':   { range: '1mo', interval: '60m' },
    '1d':   { range: '1d',  interval: '5m' },
    '5d':   { range: '5d',  interval: '30m' },
    '1mo':  { range: '1mo', interval: '1d' },
    '3mo':  { range: '3mo', interval: '1d' },
    '6mo':  { range: '6mo', interval: '1d' },
    '1y':   { range: '1y',  interval: '1d' },
    '2y':   { range: '2y',  interval: '1wk' },
    '5y':   { range: '5y',  interval: '1d' },
  }
  return map[period] ?? { range: '3mo', interval: '1d' }
}

function detectMarket(symbol: string): StockQuote['market'] {
  if (symbol.endsWith('.T')) return 'JP'
  if (/^[A-Z]{1,5}$/.test(symbol)) return 'US'
  return 'OTHER'
}

async function yfFetch(url: string): Promise<any> {
  const res = await fetchWithRetry(url, { headers: HEADERS, next: { revalidate: 60 } })
  if (!res.ok) throw new Error(`Yahoo Finance HTTP ${res.status}`)
  const json = await res.json()
  const result = json?.chart?.result?.[0]
  if (!result) {
    const err = json?.chart?.error?.description ?? 'No data returned'
    throw new Error(err)
  }
  return result
}

export async function yfDirectGetQuote(symbol: string): Promise<StockQuote> {
  const result = await yfFetch(`${CHART_BASE}/${encodeURIComponent(symbol)}?range=5d&interval=1d`)
  const meta = result.meta ?? {}

  // 価格が取れなければ 0 や古い終値で埋めず失敗にする（lib/market/index.ts が次の取得元へ回す。原則9）
  const price = toFiniteNumber(meta.regularMarketPrice)
  if (price === null || price <= 0) throw new Error(`Yahoo Finance: no price for ${symbol}`)
  const currency: string = meta.currency ?? (symbol.endsWith('.T') ? 'JPY' : 'USD')
  // 前日比の基準は前日の終値（lib/market/previous-close.ts）。meta.chartPreviousClose は range=5d の
  // 期間が始まる前（約5営業日前）の終値なので使わない。決められなければ change/changePercent は null。
  const prevClose = previousCloseFromBars(
    barsFromChartArrays(result.timestamp, result.indicators?.quote?.[0]?.close),
    toFiniteNumber(meta.regularMarketTime),
    toFiniteNumber(meta.gmtoffset),
  )
  const { change, changePercent } = changeFromPrevClose(price, prevClose, currency === 'JPY' ? 1 : 2)

  return {
    symbol,
    name: meta.longName ?? meta.shortName ?? symbol,
    price,
    change,
    changePercent,
    volume: meta.regularMarketVolume ?? 0,
    currency,
    market: detectMarket(symbol),
    isMarketOpen: meta.marketState === 'REGULAR',
    // 取得元が返した時点。読めないときは ''（いまの時刻で埋めない。画面は「時点が分かりません」と書く）
    lastUpdated: Number.isFinite(meta.regularMarketTime) ? new Date(meta.regularMarketTime * 1000).toISOString() : '',
  }
}

export async function yfDirectGetHistory(symbol: string, period: string): Promise<HistoricalBar[]> {
  const { range, interval } = periodToParams(period)
  const result = await yfFetch(
    `${CHART_BASE}/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`
  )

  const timestamps: number[] = result.timestamp ?? []
  const ohlcv = result.indicators?.quote?.[0]
  if (!ohlcv || timestamps.length === 0) return []

  return timestamps.map((t: number, i: number) => ({
    time:   t,
    open:   ohlcv.open?.[i]   ?? ohlcv.close?.[i] ?? 0,
    high:   ohlcv.high?.[i]   ?? ohlcv.close?.[i] ?? 0,
    low:    ohlcv.low?.[i]    ?? ohlcv.close?.[i] ?? 0,
    close:  ohlcv.close?.[i]  ?? 0,
    volume: ohlcv.volume?.[i] ?? 0,
  })).filter(b => b.close > 0)
}

export async function yfDirectGetFundamentals(symbol: string): Promise<FundamentalsData> {
  try {
    const url = `${QUOTE_SUMMARY_BASE}/${encodeURIComponent(symbol)}?modules=summaryDetail,defaultKeyStatistics,financialData`
    const res = await fetchWithRetry(url, { headers: HEADERS, next: { revalidate: 3600 } })
    if (!res.ok) throw new Error(`Yahoo Finance quoteSummary HTTP ${res.status}`)
    const json = await res.json()
    const result = json?.quoteSummary?.result?.[0]
    if (!result) throw new Error('No quoteSummary data')

    const sd = result.summaryDetail ?? {}
    const ks = result.defaultKeyStatistics ?? {}
    const fd = result.financialData ?? {}

    return {
      pe:             sd.trailingPE?.raw           ?? undefined,
      // PBR は summaryDetail から取れないことがある（2026-09-11 実測）。defaultKeyStatistics へフォールバック。
      pb:             sd.priceToBook?.raw          ?? ks.priceToBook?.raw ?? undefined,
      pegRatio:       ks.pegRatio?.raw             ?? undefined,
      evToEbitda:     ks.enterpriseToEbitda?.raw   ?? undefined,
      roe:            fd.returnOnEquity?.raw        ?? undefined,
      roa:            fd.returnOnAssets?.raw        ?? undefined,
      operatingMargin: fd.operatingMargins?.raw    ?? undefined,
      grossMargin:    fd.grossMargins?.raw          ?? undefined,
      profitMargin:   fd.profitMargins?.raw         ?? undefined,
      eps:            ks.trailingEps?.raw           ?? undefined,
      freeCashflow:   fd.freeCashflow?.raw          ?? undefined,
      debtToEquity:   fd.debtToEquity?.raw          ?? undefined,
      currentRatio:   fd.currentRatio?.raw          ?? undefined,
      revenueGrowth:  fd.revenueGrowth?.raw         ?? undefined,
      earningsGrowth: fd.earningsGrowth?.raw        ?? undefined,
      marketCap:      sd.marketCap?.raw             ?? undefined,
      dividendYield:  sd.dividendYield?.raw         ?? undefined,
      week52High:     sd.fiftyTwoWeekHigh?.raw      ?? undefined,
      week52Low:      sd.fiftyTwoWeekLow?.raw       ?? undefined,
    }
  } catch (err) {
    // 原則9: 実データ取得失敗時にモック（架空PER/ROE）を返すと、AI投資家がニセ指標で
    // 売買判断してしまう。フォールバックせず空を返し「データなし」として扱わせる。
    console.warn(`[yahoodirect] fundamentals unavailable for ${symbol}:`, String(err))
    return {}
  }
}

export async function yfDirectSearch(query: string): Promise<SearchResult[]> {
  try {
    const res = await fetchWithRetry(
      `${SEARCH_BASE}?q=${encodeURIComponent(query)}&quotesCount=10&newsCount=0`,
      { headers: HEADERS, next: { revalidate: 300 } }
    )
    if (!res.ok) return []
    const json = await res.json()
    const quotes: any[] = json?.finance?.result?.[0]?.quotes ?? []
    const seen = new Set<string>()
    return quotes
      .filter((q: any) => q.quoteType === 'EQUITY' || q.quoteType === 'ETF')
      .filter((q: any) => {
        if (seen.has(q.symbol)) return false
        seen.add(q.symbol)
        return true
      })
      .map((q: any) => ({
        symbol: q.symbol,
        name:   q.longname ?? q.shortname ?? q.symbol,
        type:   q.quoteType ?? 'EQUITY',
        market: detectMarket(q.symbol),
      }))
      .slice(0, 8)
  } catch {
    return []
  }
}
