/**
 * 「過去の似た場面では」1b-2（2026-11-10・PLAN-phase1b.md「1b-2 のファイル」）の取得口: SEC EDGAR の submissions から 8-K の
 * form・items・acceptanceDateTime を読む。計算（反応日・回数）は lib/review/report/sec-events.ts の純関数で、ここは I/O だけ。
 *
 * 再利用: sec.ts の padCik・normalizeTicker・parseTickerMap・SEC_TICKERS_URL・SEC_SUBMISSIONS_BASE・SEC_TICKERS_TTL_MS、
 * allowlist.ts の isFetchSourceUrl、store.ts の defaultCache・isFailedPayload・FAILED_CACHE_TTL_MS。
 * sec.ts の控えの読み書き（fetchCached）は外から使えず、sec.ts は変えない方針なので、同じ作法をここに写した（計画のリスク5）。
 *
 * 控え: 既存の primary_source_cache を共用（表の形は変えない・スキーマ変更なし）。
 *   - ティッカー表: source='sec'・key='company_tickers'（sec.ts と同じ鍵・同じ形 SecTickerMap なので、どちらが書いても読める）。
 *     2026-11-10 reviewer W2: **共用の鍵には成功だけを書く**（失敗を書くと sec.ts の一次情報の節まで 24 時間止まる）。
 *     ティッカー表の取得の失敗は sec-events 専用の鍵 key='8k-items:company_tickers'（SEC_EVENTS_TICKERS_FAIL_KEY）にだけ書き、次の呼び出しで読む。
 *     sec.ts が共用の鍵に書いた失敗は読むだけ（信じて取りに行かない。sec.ts の挙動は変えない）
 *   - 8-K の一覧: source='sec'・key='8k-items:CIK##########'（sec.ts の鍵 'CIK' だけの控えには items が無いので鍵を分ける）
 *   - 古い分割ファイル: key='8k-items:CIK##########-submissions-001.json'
 *   成功は 6 時間（SEC_EVENTS_CACHE_TTL_MS）、失敗は FAILED_CACHE_TTL_MS（24 時間）信じる。連絡先が無い失敗は控えない（sec.ts と同じ）。
 *   失敗の控えは sec-events 専用の鍵（8k-items: で始まる鍵）にだけ書く
 *
 * 全体の締め切り（2026-11-10 reviewer S2）: 1 回の呼び出しは FETCH_DEADLINE_MS（45 秒・route の maxDuration=60 未満）まで。
 *   超えたら残りを取りに行かず failed を返す（途中まで読んだ一覧を ok で返さない＝欠けた一覧で数えない）。1 本ごとの待ち時間も残り時間で切る。
 *   **締め切り切れは失敗の控えに書かない**（決めたこと: 締め切りは相手の不調ではなく、この呼び出しで読む本数が多かったという一時的な事情。
 *   24 時間の失敗の控えにすると、次の呼び出しで取れるはずの一覧まで止まる。それまでに取れた本は成功として控えてあるので、次の呼び出しは続きから読む）
 *
 * 守っていること（sec.ts と同じ）:
 *   - User-Agent は `investsim (<連絡先>)`。連絡先（SEC_CONTACT_EMAIL）は呼ぶ側が渡す。無ければ **取りに行かず failed**
 *   - 1 秒 10 件を超えない: 直列で、通信の間に REQUEST_GAP_MS 空ける。1 回の呼び出しで最大 2＋MAX_PAGES 本
 *   - 取得に失敗したら 1 回だけやり直し、それでも駄目なら failed（空に化けさせない）
 *   - 取れた一覧がどこまで遡ってそろっているか（coveredFrom）を必ず返す。届出の多い会社で recent が足りなければ分割ファイルを読み、
 *     それでも届かなければそのまま返す（純関数が「範囲を覆えていない」として節を出さない）
 *   - coveredFrom は分割ファイルの filingFrom（提出日＝filingDate の基準）で、純関数が比べる受付時刻（acceptanceDateTime の UTC の暦日）とは
 *     基準が違い、1 日ずれうる（例: 17:30 ET 以降の受付は filingDate が次の営業日になることがある）。必要な遡り（needFrom）は範囲の頭より
 *     COVER_MARGIN_DAYS（40 日）前、純関数の側も EVENTS_COVER_MARGIN_DAYS（7 日）の余裕を見ているので、1 日のずれは余裕の中で吸収される（2026-11-10 reviewer S6）
 */
import { isFetchSourceUrl } from '@/lib/review/primary-sources/allowlist'
import { marketOf } from '@/lib/review/primary-sources/index'
import {
  SEC_SUBMISSIONS_BASE,
  SEC_TICKERS_TTL_MS,
  SEC_TICKERS_URL,
  normalizeTicker,
  padCik,
  parseTickerMap,
  type SecTickerMap,
} from '@/lib/review/primary-sources/sec'
import { FAILED_CACHE_TTL_MS, defaultCache, isFailedPayload, type SourceCache } from '@/lib/review/primary-sources/store'
import { earningsFilingsBefore } from '@/lib/review/report/sec-events'
import { SEARCH_YEARS, daysAfter, yearsBefore } from '@/lib/review/report/similar'

/** 成功した控えを信じる時間（6 時間） */
export const SEC_EVENTS_CACHE_TTL_MS = 6 * 60 * 60 * 1000
/** 8-K の控えの鍵の頭 */
export const SEC_EVENTS_KEY_PREFIX = '8k-items:'
/** 1 回に読む分割ファイルの上限 */
export const MAX_PAGES = 4
/** 通信の間の空き（1 秒 10 件を超えないため） */
export const REQUEST_GAP_MS = 120
/** 一覧が遡ってそろっていてほしい日: before の SEARCH_YEARS 年前からさらにこの日数前（基準日が before より前にずれる分の余裕） */
export const COVER_MARGIN_DAYS = 40
/**
 * 全部の提出を読み切った（もっと古い提出が無い）ときの coveredFrom は、もう使わない（2026-11-10 オーナー決定）。
 * 今は「読んだ一覧の中でいちばん古い提出日」を返す。CIK が変わって古い届出が今の CIK に無い会社（実測: XOM）で
 * '0000-01-01'（全部そろっている）と言うと、範囲の頭の近くの届出が欠けたまま数えて回数が少なく出る。
 * いちばん古い提出日を返せば、範囲の頭より後からしか届出が無い一覧は、純関数が「範囲を覆えない」として null にする。
 * 提出が1件も無いときは NO_FILINGS（どの日より後＝数えきれない）
 */
export const NO_FILINGS = '9999-12-31'
/** ティッカー表の取得に失敗したことを控える sec-events 専用の鍵（共用の 'company_tickers' には失敗を書かない。reviewer W2） */
export const SEC_EVENTS_TICKERS_FAIL_KEY = '8k-items:company_tickers'
/** 1 回の呼び出し全体の締め切り（45 秒。route の maxDuration=60 より短く、失敗の返事を返す時間を残す。reviewer S2） */
export const FETCH_DEADLINE_MS = 45_000
/** 1 本の通信の待ち時間の上限 */
export const REQUEST_TIMEOUT_MS = 15_000
/**
 * API の before が受け付ける範囲（reviewer S1）: 今日の BEFORE_MAX_YEARS 年前から、今日の翌日まで。
 * 日足は今日から約 5 年しか取れない（/api/stocks/[symbol]/history?period=5y）ので、それより前の買いは節が出ない。取りに行かない
 */
export const BEFORE_MAX_YEARS = 5

/** before（YYYY-MM-DD）が受け付ける範囲にあるか。today（YYYY-MM-DD・UTC の暦日）は呼ぶ側（route）が時計から渡す（ここは時計を持たない） */
export function isBeforeInRange(before: string, today: string): boolean {
  if (!DAY_RE.test(before) || !DAY_RE.test(today)) return false
  return before >= yearsBefore(today, BEFORE_MAX_YEARS) && before <= daysAfter(today, 1)
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const PAGE_NAME_RE = /^CIK\d{10}-submissions-\d{3}\.json$/

/** 8-K の1行（控えに入れる形） */
export type Sec8kRow = { form: string; acceptanceDateTime: string; items: string[]; filingDate: string }
/** submissions を 8-K だけに削った形 */
export type Sec8kSlim = {
  cik: string
  rows: Sec8kRow[]
  /** recent に入っている提出（8-K 以外も含む）のいちばん古い提出日 */
  oldestFilingDate: string
  files: { name: string; filingFrom: string; filingTo: string }[]
}
/** 分割ファイルを 8-K だけに削った形 */
export type Sec8kPage = { rows: Sec8kRow[] }

/** 列ごとの配列（recent・分割ファイル）→ 8-K と 8-K/A の行。いちばん古い提出日も返す（純関数） */
function zip8k(r: Record<string, unknown>): { rows: Sec8kRow[]; oldest: string } | null {
  const form = r.form
  const acc = r.acceptanceDateTime
  const items = r.items
  const fd = r.filingDate
  if (!Array.isArray(form) || !Array.isArray(acc) || !Array.isArray(items) || !Array.isArray(fd)) return null
  const n = Math.min(form.length, acc.length, items.length, fd.length)
  const rows: Sec8kRow[] = []
  let oldest = NO_FILINGS
  for (let i = 0; i < n; i++) {
    const d = fd[i]
    if (typeof d === 'string' && DAY_RE.test(d) && d < oldest) oldest = d
    const f = form[i]
    if (typeof f !== 'string' || (f !== '8-K' && f !== '8-K/A')) continue
    const a = acc[i]
    const it = items[i]
    if (typeof a !== 'string' || typeof it !== 'string' || typeof d !== 'string') continue
    rows.push({ form: f, acceptanceDateTime: a, items: it.split(',').map(s => s.trim()).filter(s => s !== ''), filingDate: d })
  }
  return { rows, oldest }
}

/** submissions JSON → 8-K だけの形（純関数）。形が違えば null */
export function parse8kSubmissions(json: unknown): Sec8kSlim | null {
  if (typeof json !== 'object' || json === null) return null
  const j = json as { cik?: unknown; filings?: { recent?: Record<string, unknown>; files?: unknown[] } }
  const recent = j.filings?.recent
  if (!recent) return null
  const z = zip8k(recent)
  if (!z) return null
  const files = Array.isArray(j.filings?.files)
    ? j.filings!.files!
        .map(f => f as { name?: unknown; filingFrom?: unknown; filingTo?: unknown })
        .filter(f => typeof f.name === 'string' && typeof f.filingFrom === 'string' && typeof f.filingTo === 'string')
        .map(f => ({ name: f.name as string, filingFrom: f.filingFrom as string, filingTo: f.filingTo as string }))
    : []
  return {
    cik: padCik(typeof j.cik === 'string' || typeof j.cik === 'number' ? j.cik : ''),
    rows: z.rows,
    oldestFilingDate: z.oldest,
    files,
  }
}

/** 分割ファイル（filings の包みが無い列の形）→ 8-K だけ（純関数）。形が違えば null */
export function parse8kPage(json: unknown): Sec8kPage | null {
  if (typeof json !== 'object' || json === null) return null
  const z = zip8k(json as Record<string, unknown>)
  return z ? { rows: z.rows } : null
}

const isSlim = (p: unknown): p is Sec8kSlim =>
  typeof p === 'object' && p !== null && Array.isArray((p as Sec8kSlim).rows) && typeof (p as Sec8kSlim).oldestFilingDate === 'string' && Array.isArray((p as Sec8kSlim).files)
const isPage = (p: unknown): p is Sec8kPage => typeof p === 'object' && p !== null && Array.isArray((p as Sec8kPage).rows)
const isTickerMap = (p: unknown): p is SecTickerMap => typeof p === 'object' && p !== null && !Array.isArray(p)

export interface SecEventsDeps {
  fetch: typeof fetch
  cache: SourceCache
  now: () => number
  sleep: (ms: number) => Promise<void>
  /** SEC_CONTACT_EMAIL。未設定なら取りに行かない */
  contactEmail: string | undefined
}

export type SecEventsFetchResult =
  | { status: 'ok'; rows: Sec8kRow[]; coveredFrom: string; fetchedAt: string }
  | { status: 'empty'; reason: 'not-us' | 'not-in-sec' }
  | { status: 'failed'; error: string }

class SecEventsError extends Error {}
/** 全体の締め切りを過ぎた（一時的なので失敗の控えに書かない） */
class SecEventsDeadlineError extends SecEventsError {}

/** 1 回の呼び出しの中の通信の数え（1 秒 10 件を超えないように間を空ける）と、全体の締め切り（deps.now の ms） */
interface Session { deps: SecEventsDeps; sent: number; deadline: number }

function remainingMs(s: Session): number {
  return s.deadline - s.deps.now()
}
function assertBeforeDeadline(s: Session): void {
  if (remainingMs(s) <= 0) throw new SecEventsDeadlineError(`全体の締め切り（${FETCH_DEADLINE_MS / 1000} 秒）を過ぎた`)
}

async function fetchJsonWithRetry(s: Session, url: string): Promise<unknown> {
  if (!isFetchSourceUrl(url)) throw new SecEventsError(`取得用ホストでない URL: ${url}`)
  if (!s.deps.contactEmail) throw new SecEventsError('SEC_CONTACT_EMAIL が未設定')
  const headers = { 'User-Agent': `investsim (${s.deps.contactEmail})`, Accept: 'application/json' }
  let lastError = ''
  for (let attempt = 0; attempt < 2; attempt++) {
    assertBeforeDeadline(s)
    if (s.sent > 0) await s.deps.sleep(REQUEST_GAP_MS)
    assertBeforeDeadline(s)
    s.sent++
    try {
      const wait = Math.max(1, Math.min(REQUEST_TIMEOUT_MS, remainingMs(s)))
      const res = await s.deps.fetch(url, { headers, cache: 'no-store', signal: AbortSignal.timeout(wait) })
      if (!res.ok) { lastError = `HTTP ${res.status}`; continue }
      return await res.json()
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e)
    }
  }
  // 待ち時間を残り時間で切ったせいで落ちたのか、相手の失敗かを分ける（前者は控えに書かない）
  assertBeforeDeadline(s)
  throw new SecEventsError(lastError || '取得に失敗')
}

/** 控えが直近の失敗なら投げる */
async function throwIfRecentFailure(s: Session, key: string): Promise<void> {
  const entry = await s.deps.cache.get('sec', key)
  if (!entry || !isFailedPayload(entry.payload)) return
  const age = s.deps.now() - Date.parse(entry.fetchedAt)
  if (Number.isFinite(age) && age < FAILED_CACHE_TTL_MS) throw new SecEventsError(`直近の取得に失敗した控え: ${entry.payload.error}`)
}

/**
 * 控えを読み、新しければそれを返す。無ければ取って控える。返す fetchedAt は控えに入っている取得時点。
 * 成功は key に書く。失敗は failKey（sec-events 専用の鍵）にだけ書き、取りに行く前に failKey の直近の失敗も読む。
 * 連絡先が無い失敗・締め切り切れは控えない
 */
async function fetchCached<T>(
  s: Session,
  key: string,
  failKey: string,
  url: string,
  parse: (json: unknown) => T | null,
  valid: (p: unknown) => p is T,
  ttlMs: number,
): Promise<{ value: T; fetchedAt: string }> {
  if (!failKey.startsWith(SEC_EVENTS_KEY_PREFIX)) throw new SecEventsError(`失敗を書く鍵が sec-events 専用でない: ${failKey}`)
  const entry = await s.deps.cache.get('sec', key)
  if (entry) {
    const age = s.deps.now() - Date.parse(entry.fetchedAt)
    if (Number.isFinite(age)) {
      if (isFailedPayload(entry.payload)) {
        // 共用の鍵に sec.ts が書いた失敗も読む（信じて取りに行かない）。共用の鍵に失敗を書くのは sec.ts だけ
        if (age < FAILED_CACHE_TTL_MS) throw new SecEventsError(`直近の取得に失敗した控え: ${entry.payload.error}`)
      } else if (age < ttlMs && valid(entry.payload)) {
        return { value: entry.payload, fetchedAt: entry.fetchedAt }
      }
    }
  }
  if (failKey !== key) await throwIfRecentFailure(s, failKey)
  const fetchedAt = new Date(s.deps.now()).toISOString()
  try {
    const parsed = parse(await fetchJsonWithRetry(s, url))
    if (parsed === null) throw new SecEventsError('応答の形が想定と違う')
    await s.deps.cache.put('sec', key, parsed, fetchedAt)
    return { value: parsed, fetchedAt }
  } catch (e) {
    if (e instanceof SecEventsDeadlineError) throw e
    const message = e instanceof Error ? e.message : String(e)
    if (!/SEC_CONTACT_EMAIL/.test(message)) await s.deps.cache.put('sec', failKey, { failed: true, error: message }, fetchedAt)
    throw new SecEventsError(message)
  }
}

/**
 * ティッカーの 8-K の一覧を、before（YYYY-MM-DD）の SEARCH_YEARS 年前より少し前まで遡って取る。
 * 米国株でない → empty('not-us')（通信しない）／SEC の表に無い → empty('not-in-sec')／連絡先なし・通信の失敗・壊れた応答 → failed
 */
export async function fetchSec8kRows(symbol: string, before: string, deps: SecEventsDeps): Promise<SecEventsFetchResult> {
  const market = marketOf(symbol)
  if (market.kind !== 'us') return { status: 'empty', reason: 'not-us' }
  if (!deps.contactEmail) return { status: 'failed', error: 'SEC_CONTACT_EMAIL が未設定' }
  if (!DAY_RE.test(before)) return { status: 'failed', error: 'before の形が違う' }
  const s: Session = { deps, sent: 0, deadline: deps.now() + FETCH_DEADLINE_MS }
  try {
    const { value: map } = await fetchCached<SecTickerMap>(s, 'company_tickers', SEC_EVENTS_TICKERS_FAIL_KEY, SEC_TICKERS_URL, j => {
      const m = parseTickerMap(j)
      return Object.keys(m).length > 0 ? m : null
    }, isTickerMap, SEC_TICKERS_TTL_MS)
    const hit = map[normalizeTicker(market.ticker)]
    if (!hit) return { status: 'empty', reason: 'not-in-sec' }

    const cik = padCik(hit.cik)
    const subsKey = `${SEC_EVENTS_KEY_PREFIX}CIK${cik}`
    const { value: subs, fetchedAt } = await fetchCached<Sec8kSlim>(
      s, subsKey, subsKey, `${SEC_SUBMISSIONS_BASE}CIK${cik}.json`, parse8kSubmissions, isSlim, SEC_EVENTS_CACHE_TTL_MS,
    )
    const rows = [...subs.rows]
    const pages = subs.files.filter(f => PAGE_NAME_RE.test(f.name) && DAY_RE.test(f.filingFrom)).sort((a, b) => (a.filingFrom < b.filingFrom ? 1 : -1))
    // 分割ファイルが無い会社も、いちばん古い提出日まで（recent に1件も無ければ NO_FILINGS＝数えきれない）
    let coveredFrom = subs.oldestFilingDate
    const needFrom = daysAfter(yearsBefore(before, SEARCH_YEARS), -COVER_MARGIN_DAYS)
    for (let i = 0; i < pages.length && i < MAX_PAGES && coveredFrom > needFrom; i++) {
      const p = pages[i]
      const pageKey = `${SEC_EVENTS_KEY_PREFIX}${p.name}`
      const { value: page } = await fetchCached<Sec8kPage>(
        s, pageKey, pageKey, `${SEC_SUBMISSIONS_BASE}${p.name}`, parse8kPage, isPage, SEC_EVENTS_CACHE_TTL_MS,
      )
      rows.push(...page.rows)
      // 最後の分割ファイルまで読んでも、そのファイルの始まり（filingFrom）までしかそろっていない（'0000-01-01' にしない）
      coveredFrom = p.filingFrom < coveredFrom ? p.filingFrom : coveredFrom
    }
    return { status: 'ok', rows, coveredFrom, fetchedAt }
  } catch (e) {
    return { status: 'failed', error: e instanceof Error ? e.message : String(e) }
  }
}

/** API の応答の中身（app/api/stocks/[symbol]/sec-events/route.ts がそのまま返す） */
export type SecEventsBody =
  | { status: 'ok'; events: { acceptanceDateTime: string; items: string[] }[]; coveredFrom: string; fetchedAt: string }
  | { status: 'empty'; events: []; coveredFrom: null; fetchedAt: null; reason: 'not-us' | 'not-in-sec' }
  | { status: 'failed'; error: string }

/**
 * before より前（受付の UTC の暦日）に受け付けた、区分 2.02 を含む 8-K だけを {acceptanceDateTime, items} で返す。
 * 2.02 以外（8.01・5.02・9.01 だけ等）と 8-K/A は返さない（v0 の計算が使わない。使わない情報を画面側に渡さない）。
 * 切り方は純関数 earningsFilingsBefore と同じ（同じ関数を呼ぶ）
 */
export async function getSecEarningsEvents(
  symbol: string,
  before: string,
  deps: Partial<SecEventsDeps> & { contactEmail: string | undefined },
): Promise<SecEventsBody> {
  const full: SecEventsDeps = {
    fetch: deps.fetch ?? fetch,
    cache: deps.cache ?? defaultCache(),
    now: deps.now ?? (() => Date.now()),
    sleep: deps.sleep ?? (ms => new Promise<void>(r => setTimeout(r, ms))),
    contactEmail: deps.contactEmail,
  }
  const r = await fetchSec8kRows(symbol, before, full)
  if (r.status === 'failed') return { status: 'failed', error: r.error }
  if (r.status === 'empty') return { status: 'empty', events: [], coveredFrom: null, fetchedAt: null, reason: r.reason }
  const events = earningsFilingsBefore(r.rows, before).map(e => ({ acceptanceDateTime: e.acceptanceDateTime, items: e.items }))
  return { status: 'ok', events, coveredFrom: r.coveredFrom, fetchedAt: r.fetchedAt }
}
