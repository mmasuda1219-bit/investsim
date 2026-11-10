// 「過去の似た場面では」1b-2（業績の発表の届出＝SEC 8-K の区分 2.02・2026-11-10・docs/review-redesign/PLAN-phase1b.md）の検査。
//   $env:PATH = "C:\Program Files\nodejs;$env:PATH"; npx tsx scripts/check-review-sec-events.ts
//
// 見るもの:
//  (1) 受付時刻 → 反応日: 東部時間 16:01 は翌営業日・15:59 は当日・16:00:00 ちょうどは翌営業日。夏時間と冬時間の両方・切り替わりの前後。
//      金曜の引け後は月曜。東部時間への直し方を Intl（America/New_York）と 2015〜2027 年の 2 万点以上で突き合わせる。Z の無い時刻は捨てる
//  (2) 数える届出: 9.01 だけの 8-K・8.01・8-K/A（2.02 を含んでも）は数えない。区分は文字列でも配列でも読める
//  (3) 素朴な数え方（Intl で東部時間に直す・日付の文字列で書き下す・別に書いた）と、シード×期間×k で回数が一致
//  (4) 同じ入力で同じ答え（日足・届出の逆順・シャッフル）・入力を書き換えない
//  (5) 買った日以降の 8-K や日足を書き換えても（足す・消す・値を変える）答えが同じ。（確かめ）買った日より前を変えると変わる。
//      2026-11-10 オーナー決定: 引き金（直前の 2.02）は時刻で比べる＝買った日の寄り前の受付は引き金（k=0）・買った時刻より後の受付は使わない。
//      点検 S4: 買う前に同じ日の 2.02 が2件。数える届出の切り方は答えでは見分けられないのでソースの形で固定。
//      (12) にも点検 S4: 取得口（before＝買った日の翌日）に同じ日の朝と引け後が両方届き、純関数が引け後を捨てる
//  (6) 5営業日の境目: k=0・5 は出る・6 は null。k=0 は前の日の引け後の受付で買った日が反応日。
//      2026-11-10 reviewer W3: 金曜の引け後の受付・土曜（日曜）に買った記録も k=0 で、数え方は月曜に買ったときと同じ（基点の決め方は変わらない）
//  (7) 最小回数（MIN_EARNINGS_SCENES・10＝オーナー決定 2026-11-10）の境目: ちょうどなら出る・1つ足りなければ null。
//      2026-11-10 legal-compliance: 偏りで表示を変えない＝同じ回数なら、上・下・同じの比をどう変えても出る／出ないが同じ
//  (8) 期間の終わりが買った日以降の届出は数えない・重ねない・範囲の頭／届出の一覧の遡りが足りなければ null・不正な入力は null
//  (9) 手計算の例（届出 4 つ・期待値は直書き）
//  (10) 戻り値のキーが固定・騰落率や平均や終値を持たない
//  (11) 文: 決めた文のまま（1b-2 だけの常時の1文 EARNINGS_NOTE を含む）・「%」「平均」「上がりやすい」「下がりやすい」「確率」「勝率」「傾向」「あと」・scripts/lib/habits-forbidden.ts の語が無い
//  (12) 取得口（lib/review/scenes/sec-events-fetch.ts）: 差し込んだ fetch と控えで。連絡先が無ければ通信しない／日本株は通信しない／
//       控えの鍵 8k-items:CIK##########／6 時間の控え／失敗も控える／2.02 だけ・before より前だけ返す／遡りが足りなければ分割ファイルを読む／
//       2026-11-10 オーナー決定: coveredFrom は読んだ一覧のいちばん古い提出日（'0000-01-01' にしない）＝CIK が変わり古い届出が無い会社（XOM）は null／
//       User-Agent・通信の間の空き。
//       2026-11-10 reviewer W2: ティッカー表（sec.ts と共用の鍵 company_tickers）には成功だけ書く・失敗は 8k-items: の専用の鍵だけ・sec.ts の失敗は読むだけ。
//       reviewer S2: 全体の締め切り（FETCH_DEADLINE_MS）を過ぎたら残りを取りに行かず failed・締め切り切れは控えに書かない・次の呼び出しは続きから。
//       2026-11-10 legal-compliance: SEC へ送る URL・ヘッダ・控えの鍵に before（買った日）が入らない（CIK で一覧を取るだけ）
//  (13) API ルート: 実際に GET を呼ぶ（通信しない入力だけ）＋ソースの形（runtime・params が Promise・before だけ読む）。
//       2026-11-10 reviewer S1: before が今日の5年前より前・今日の翌日より後は 400。reviewer S3: 成功の応答は private, max-age=21600
//  (14) 縛り: sec-events.ts は純関数（fetch・process.env・時計なし）・検査専用の earningsScenesUncapped を app/**・components/** から呼ばない
//  (15) 画面の門（2026-11-10 後半・components/review-report/EarningsScenes.tsx）: isUsSymbol が marketOf の 'us' と同じ答え／
//       earningsEventsUrl はスイッチ off・保有中・一部売り・日本株で null（通信しない）・売り終えた米国株で before=買った日の翌日 の URL（2026-11-10）／
//       earningsScenesForRecord は同じ条件で null・出るときは earningsScenesOf と同じ答え（期間はレポートと同じ読み方）／応答の読み方（ok 以外は null）。
//       2026-11-10 点検 W1: 日付だけの過去の記録（source='past'・12:00Z）は 09:30 ET に買ったとみなす（冬・夏で同じ答え・past でない記録は実際の時刻）。
//       点検 S1: 控えの取得時点が比べる時刻以前なら null
//  (16) スイッチ: SHOW_EARNINGS_SCENES は false の直値・ページは SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES。いまの値でページの門に通すと
//       どの記録でも URL が null（差し込んだ fetch が 0 回）
//  (17) 部品: 位置の文・比べ方・決まりの全文・結果・常時の2文（SIMILAR_NOTE → EARNINGS_NOTE）・出所2つ（日足と SEC）が畳まれずに出る。
//       2026-11-10 legal-compliance: 2つの節を囲む共通の見出しが無い・常時の文は節ごと・節の外枠と見出しと常時の文の class が 1b-1 と同じ。
//       上下の比を変えて描いても、数字のほかは同じ文（偏りで文を変えない）。3つの数は 上→下→同じ・同じ class。
//       緑・赤・「%」の直書き・リンク・選ばせる欄・動き・12px 未満が無い。390px の形。開発用ページは実物の SEC（getSecEarningsEvents）と実日足
//
// 検査用の日足と 8-K はこのファイルの中で決定的に作る（乱数は固定シード）。画面に出すデータではない（原則9）。実ネットワーク不要。

import fs from 'fs'
import path from 'path'
import { dayKey } from '../lib/review/report/outcome'
import { SEARCH_YEARS, daysAfter, yearsBefore } from '../lib/review/report/similar'
import {
  EARNINGS_FORM,
  EARNINGS_ITEM,
  EARNINGS_WINDOW_DAYS,
  ET_CLOSE_SECONDS,
  ET_OPEN_SECONDS,
  EVENTS_COVER_MARGIN_DAYS,
  easternOffsetHours,
  easternOpenOf,
  MIN_EARNINGS_SCENES,
  earningsFilingsBefore,
  earningsScenesOf,
  earningsScenesUncapped,
  easternWallClock,
  isEarningsFiling,
  parseAcceptance,
  reactionFromDay,
  type EarningsScenesInput,
} from '../lib/review/report/sec-events'
import * as TEXT from '../lib/review/report/text'
import type { EarningsScenes, Sec8kEvent } from '../lib/review/report/types'
import { HABITS_FORBIDDEN_ALL } from './lib/habits-forbidden'
import type { HistoricalBar } from '../types'
import {
  MAX_PAGES,
  REQUEST_GAP_MS,
  SEC_EVENTS_CACHE_TTL_MS,
  SEC_EVENTS_KEY_PREFIX,
  SEC_EVENTS_TICKERS_FAIL_KEY,
  FETCH_DEADLINE_MS,
  BEFORE_MAX_YEARS,
  isBeforeInRange,
  fetchSec8kRows,
  getSecEarningsEvents,
  parse8kSubmissions,
  type SecEventsDeps,
} from '../lib/review/scenes/sec-events-fetch'
import type { CacheEntry, SourceCache } from '../lib/review/primary-sources/store'
import { FAILED_CACHE_TTL_MS } from '../lib/review/primary-sources/store'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { marketOf } from '../lib/review/primary-sources/index'
import type { ReviewRecord } from '../lib/review/record'
import { SHOW_EARNINGS_SCENES, SHOW_SIMILAR_SCENES } from '../lib/features'
import { entryFields, plannedHoldOf } from '../lib/review/report/score'
import {
  EarningsScenes as EarningsScenesView,
  earningsBodyOf,
  earningsEventsUrl,
  earningsScenesForRecord,
  isUsSymbol,
  readEarningsEvents,
  secFetchedAtOf,
} from '../components/review-report/EarningsScenes'

let passed = 0
let failed = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) {
    passed++
    console.log(`  PASS ${name}`)
  } else {
    failed++
    console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`)
  }
}
const j = (v: unknown) => JSON.stringify(v)
const ROOT = process.cwd()
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
function stripComments(src: string): string {
  let out = ''
  let i = 0
  while (i < src.length) {
    const c = src[i]
    const n = src[i + 1]
    if (c === '"' || c === "'" || c === '`') {
      out += c; i++
      while (i < src.length && src[i] !== c) { if (src[i] === '\\') { out += src[i]; i++ } out += src[i] ?? ''; i++ }
      out += src[i] ?? ''; i++
      continue
    }
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (c === '/' && n === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue }
    out += c; i++
  }
  return out
}

// ── 検査用の日足と届出（決定的） ─────────────────────────────────────────────────
const DAY = 86_400_000
const H = 3_600_000
function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const shuffle = <T,>(xs: readonly T[], r: () => number) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]] } return a }
/** startMs（00:00 UTC）から平日だけ n 本。米国株の日足の形にそろえ、時刻は寄り付き 14:30 UTC */
function weekdayBars(startMs: number, n: number, close: (i: number) => number): HistoricalBar[] {
  const out: HistoricalBar[] = []
  for (let d = 0; out.length < n; d++) {
    const ms = startMs + d * DAY
    const dow = new Date(ms).getUTCDay()
    if (dow === 0 || dow === 6) continue
    const c = close(out.length)
    out.push({ time: Math.floor((ms + 14.5 * H) / 1000), open: c, high: c, low: c, close: c, volume: 1000 })
  }
  return out
}
function walk(seed: number, n: number): (i: number) => number {
  const r = rng(seed)
  const xs: number[] = []
  let c = 100
  for (let i = 0; i < n; i++) { c = Math.max(1, Math.round(c * (1 + (r() - 0.5) * 0.06) * 100) / 100); xs.push(c) }
  return i => xs[i]
}
const barDay = (b: HistoricalBar) => dayKey(b.time * 1000)
const iso = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, '.000Z')
/** その足の日の UTC 時刻 hh:mm の受付 */
const accAt = (b: HistoricalBar, hourUtc: number) => iso(Date.parse(`${barDay(b)}T00:00:00Z`) + hourUtc * H)

const START = Date.UTC(2021, 0, 4)
const PRE = 1043
const POST = 120
const SPACING = 63

type Scn = { bars: HistoricalBar[]; entryAt: number; events: Sec8kEvent[] }
/**
 * 買った日 = PRE 本目の足の日（10:00 ET ごろ）。直前の 2.02 の反応日は PRE − k 本目。それより前の 2.02 は SPACING 本ごとに n 個。
 * 受付は反応日の前の足の日の 21:30 UTC（冬は 16:30 EST・夏は 17:30 EDT＝どちらも引け後 → 次の営業日が反応日）。
 * 混ぜ物: 9.01 だけ・8.01・2.02 を含む 8-K/A・買った日以降の 2.02
 */
function scenario(seed: number, k = 2, n = 10, noise = true): Scn {
  const bars = weekdayBars(START, PRE + POST, walk(seed, PRE + POST))
  const entryAt = Date.parse(`${barDay(bars[PRE])}T15:00:00Z`)
  const ev: Sec8kEvent[] = []
  const rt = PRE - k
  ev.push({ form: '8-K', acceptanceDateTime: accAt(bars[rt - 1], 21.5), items: ['2.02', '9.01'] })
  for (let q = 1; q <= n; q++) {
    const r = rt - SPACING * q
    ev.push({ form: '8-K', acceptanceDateTime: accAt(bars[r - 1], 21.5), items: ['2.02', '9.01'] })
    if (noise) {
      ev.push({ form: '8-K', acceptanceDateTime: accAt(bars[r + 10], 13), items: ['9.01'] })
      ev.push({ form: '8-K', acceptanceDateTime: accAt(bars[r + 20], 13), items: ['8.01', '9.01'] })
      ev.push({ form: '8-K/A', acceptanceDateTime: accAt(bars[r + 30], 15), items: ['2.02', '9.01'] })
    }
  }
  if (noise) {
    ev.push({ form: '8-K', acceptanceDateTime: accAt(bars[PRE + 2], 21.5), items: ['2.02', '9.01'] })
    ev.push({ form: '8-K', acceptanceDateTime: accAt(bars[PRE + 60], 21.5), items: ['2.02'] })
  }
  return { bars, entryAt, events: ev }
}
const inputOf = (s: Scn, holdDays = 20, holdSource: 'written' | 'default' = 'default'): EarningsScenesInput =>
  ({ bars: s.bars, entryAt: s.entryAt, events: s.events, eventsFrom: '2000-01-01', holdDays, holdSource })

// ── 素朴な数え方（Intl で東部時間に直す・日付の文字列で書き下す） ──────────────────
const ET_FMT = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
function intlEt(ms: number): { day: string; seconds: number } {
  const p = Object.fromEntries(ET_FMT.formatToParts(new Date(ms)).map(x => [x.type, x.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, seconds: Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second) }
}
const plusDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10)
function naive(inp: EarningsScenesInput): { k: number; eventDay: string; up: number; down: number; same: number; count: number } | null {
  const entryDay = new Date(inp.entryAt).toISOString().slice(0, 10)
  const m = new Map<string, HistoricalBar>()
  for (const b of inp.bars) { if (!(b.close > 0)) continue; const d = barDay(b); const h = m.get(d); if (!h || b.time > h.time || (b.time === h.time && b.close > h.close)) m.set(d, b) }
  const w = [...m.entries()].filter(([d]) => d < entryDay).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([d, b]) => ({ d, c: b.close }))
  if (w.length === 0) return null
  const base = w[w.length - 1].d
  const from = `${Number(base.slice(0, 4)) - SEARCH_YEARS}${base.slice(4)}`
  if (w[0].d > from || inp.eventsFrom > plusDays(from, -EVENTS_COVER_MARGIN_DAYS)) return null
  const startI = w.findIndex(x => x.d >= from)
  const all = [...new Set(inp.events
    .filter(e => (e.form ?? '8-K') === '8-K' && /Z$/.test(e.acceptanceDateTime) && (typeof e.items === 'string' ? (e.items as string).split(',') : [...e.items]).map(s => s.trim()).includes('2.02'))
    .map(e => Date.parse(e.acceptanceDateTime)))]
    .sort((a, b) => a - b)
  // 引き金: 受付時刻 < 買った時刻 のうちいちばん遅いもの（オーナー決定 2026-11-10）
  const trig = all.filter(t => t < inp.entryAt)
  if (trig.length === 0) return null
  const tt = trig[trig.length - 1]
  // 数える過去の届出: 受付の UTC の暦日 < 買った日・引き金より前
  const evs = [...all.filter(t => new Date(t).toISOString().slice(0, 10) < entryDay && t < tt), tt]
  const reactIdx = (t: number) => { const e = intlEt(t); const f = e.seconds >= 16 * 3600 ? plusDays(e.day, 1) : e.day; return w.findIndex(x => x.d >= f) }
  const ti = reactIdx(tt)
  const k = ti < 0 ? 0 : w.length - ti
  if (k > 5) return null
  const lim = ti < 0 ? w.length : ti
  const starts = [...new Set(evs.slice(0, -1).map(reactIdx))].filter(i => i >= startI && i < lim).sort((a, b) => a - b)
  let up = 0, down = 0, same = 0, next = -1
  for (const i of starts) {
    if (i < next) continue
    let e = -1
    if (inp.holdSource === 'default') e = i + inp.holdDays < w.length ? i + inp.holdDays : -1
    else { const dl = plusDays(w[i].d, inp.holdDays); e = w.findIndex((x, q) => q > i && x.d >= dl) }
    if (e < 0) break
    if (w[e].c > w[i].c) up++; else if (w[e].c < w[i].c) down++; else same++
    next = e
  }
  return { k, eventDay: ti < 0 ? entryDay : w[ti].d, up, down, same, count: up + down + same }
}
const core = (s: EarningsScenes | null) => (s ? { k: s.daysSinceEvent, eventDay: s.eventDay, up: s.up, down: s.down, same: s.same, count: s.count } : null)

// ═════════════════════════════════════════════════════════════════════════════
console.log('■ (0) 前提')
const BASE = scenario(7)
const IN = inputOf(BASE)
const OUT = earningsScenesOf(IN)
check(`検査用の場面（シード 7・k=2・前の 2.02 が 10 個）で答えが出る（count=${OUT?.count ?? 'null'}）`, OUT !== null && OUT.count === 10 && OUT.daysSinceEvent === 2)
check('定数: 様式 8-K・区分 2.02・5営業日・引け 16:00・最小回数は 10（オーナー決定 2026-11-10・1b-1 と同じ値）・遡りの余裕 7 日・探す範囲は similar.ts と同じ 3 年',
  EARNINGS_FORM === '8-K' && EARNINGS_ITEM === '2.02' && EARNINGS_WINDOW_DAYS === 5 && ET_CLOSE_SECONDS === 57600 && MIN_EARNINGS_SCENES === 10 && EVENTS_COVER_MARGIN_DAYS === 7 && SEARCH_YEARS === 3)

console.log('■ (1) 受付時刻 → 反応日（夏時間・冬時間）')
{
  // 冬時間（EST = UTC−5）: 2024-01-09（火）
  check('冬: 16:01 ET（21:01Z）は翌日から', reactionFromDay(Date.parse('2024-01-09T21:01:00Z')) === '2024-01-10')
  check('冬: 15:59 ET（20:59Z）は当日', reactionFromDay(Date.parse('2024-01-09T20:59:00Z')) === '2024-01-09')
  check('冬: 16:00:00 ちょうど（21:00:00Z）は翌日から・15:59:59 は当日', reactionFromDay(Date.parse('2024-01-09T21:00:00Z')) === '2024-01-10' && reactionFromDay(Date.parse('2024-01-09T20:59:59Z')) === '2024-01-09')
  // 夏時間（EDT = UTC−4）: 2024-07-09（火）
  check('夏: 16:01 ET（20:01Z）は翌日から', reactionFromDay(Date.parse('2024-07-09T20:01:00Z')) === '2024-07-10')
  check('夏: 15:59 ET（19:59Z）は当日', reactionFromDay(Date.parse('2024-07-09T19:59:00Z')) === '2024-07-09')
  check('夏の 20:30Z は 16:30 EDT（翌日）・冬の 20:30Z は 15:30 EST（当日）＝同じ UTC でも季節で分かれる',
    reactionFromDay(Date.parse('2024-07-09T20:30:00Z')) === '2024-07-10' && reactionFromDay(Date.parse('2024-01-09T20:30:00Z')) === '2024-01-09')
  // 切り替わりの前後: 2024-03-10（日）に夏時間へ・2024-11-03（日）に冬時間へ
  check('切り替わり（3月）: 3/8（金）20:30Z は 15:30 EST で当日・3/11（月）20:30Z は 16:30 EDT で翌日',
    reactionFromDay(Date.parse('2024-03-08T20:30:00Z')) === '2024-03-08' && reactionFromDay(Date.parse('2024-03-11T20:30:00Z')) === '2024-03-12')
  check('切り替わり（11月）: 11/1（金）20:30Z は 16:30 EDT で翌日（土）・11/4（月）20:30Z は 15:30 EST で当日',
    reactionFromDay(Date.parse('2024-11-01T20:30:00Z')) === '2024-11-02' && reactionFromDay(Date.parse('2024-11-04T20:30:00Z')) === '2024-11-04')
  check('東部時間の日付の境目: 2024-01-10 03:00Z は 1/9 22:00 EST（翌日 1/10 から）', j(easternWallClock(Date.parse('2024-01-10T03:00:00Z'))) === j({ day: '2024-01-09', seconds: 22 * 3600 }) && reactionFromDay(Date.parse('2024-01-10T03:00:00Z')) === '2024-01-10')
  // Intl と突き合わせ（2015〜2027 年・約 7 時間おき＋切り替わりの前後 1 分）
  const pts: number[] = []
  for (let t = Date.UTC(2015, 0, 1); t < Date.UTC(2028, 0, 1); t += 7 * H + 13 * 60_000) pts.push(t)
  for (let y = 2015; y <= 2027; y++) for (const [mo, from, to] of [[2, 8, 15], [10, 1, 8]]) for (let d = from; d <= to; d++) for (let h = 5; h <= 8; h++) for (const mi of [-1, 0, 1]) pts.push(Date.UTC(y, mo, d, h) + mi * 60_000)
  const diff = pts.filter(t => j(easternWallClock(t)) !== j(intlEt(t)))
  check(`東部時間への直し方が Intl（America/New_York）と ${pts.length.toLocaleString('en-US')} 点で一致`, pts.length > 15000 && diff.length === 0, diff.slice(0, 3).map(t => new Date(t).toISOString()).join(', '))
  check('受付時刻の形: Z の無い時刻・空・数は捨てる（端末の時間帯で読まない）',
    parseAcceptance('2024-01-09T21:01:00') === null && parseAcceptance('') === null && parseAcceptance(123) === null && parseAcceptance('2024-01-09T21:01:00.000Z') === Date.UTC(2024, 0, 9, 21, 1) && parseAcceptance('2024-01-09T21:01:00Z') === Date.UTC(2024, 0, 9, 21, 1))

  // 日足の上での反応日: 金曜の引け後 → 月曜／16:01 と 15:59 で k が 1 つ違う
  const s = scenario(3, 2, 10, false)
  const rt = PRE - 2
  const trig = s.events[0]
  // 買った日の 6 本前〜2 本前の金曜（月曜が反応日なら k は 1〜5）
  const fri = s.bars.findIndex((b, i) => i >= PRE - 6 && i <= PRE - 2 && new Date(b.time * 1000).getUTCDay() === 5)
  const onDay = (i: number, et: string, winter: boolean) => `${barDay(s.bars[i])}T${String(Number(et.slice(0, 2)) + (winter ? 5 : 4)).padStart(2, '0')}${et.slice(2)}:00.000Z`
  const winterTrig = barDay(s.bars[rt - 1]) < '2024-03-10' || barDay(s.bars[rt - 1]) >= '2024-11-03'
  const late = earningsScenesUncapped({ ...inputOf(s), events: [...s.events.slice(1), { ...trig, acceptanceDateTime: onDay(rt - 1, '16:01', winterTrig) }] })
  const early = earningsScenesUncapped({ ...inputOf(s), events: [...s.events.slice(1), { ...trig, acceptanceDateTime: onDay(rt - 1, '15:59', winterTrig) }] })
  check(`日足の上で: 16:01 ET の受付は次の足が反応日（k=2）・15:59 ET はその日の足（k=3）`, late?.daysSinceEvent === 2 && early?.daysSinceEvent === 3 && late.eventDay === barDay(s.bars[rt]) && early?.eventDay === barDay(s.bars[rt - 1]), j([core(late), core(early)]))
  const friEv = { form: '8-K', acceptanceDateTime: `${barDay(s.bars[fri])}T22:00:00.000Z`, items: ['2.02'] }
  const fr = earningsScenesUncapped({ ...inputOf(s), events: [...s.events.slice(1), friEv] })
  check(`金曜（${barDay(s.bars[fri])}）の引け後の受付は月曜の足が反応日`, fri > 0 && fr?.eventDay === barDay(s.bars[fri + 1]) && new Date(s.bars[fri + 1].time * 1000).getUTCDay() === 1, j(core(fr)))
}

console.log('■ (2) 数える届出')
{
  const A = '2024-01-09T21:30:00.000Z'
  check('2.02,9.01 は数える・9.01 だけは数えない・8.01 は数えない', isEarningsFiling({ form: '8-K', acceptanceDateTime: A, items: ['2.02', '9.01'] }) && !isEarningsFiling({ form: '8-K', acceptanceDateTime: A, items: ['9.01'] }) && !isEarningsFiling({ form: '8-K', acceptanceDateTime: A, items: ['8.01', '9.01'] }))
  check('8-K/A は 2.02 を含んでも数えない・10-Q も数えない・form が無ければ 8-K とみなす', !isEarningsFiling({ form: '8-K/A', acceptanceDateTime: A, items: ['2.02'] }) && !isEarningsFiling({ form: '10-Q', acceptanceDateTime: A, items: ['2.02'] }) && isEarningsFiling({ acceptanceDateTime: A, items: ['2.02'] }))
  check('区分は SEC の文字列（"2.02,9.01"）でも読む・"12.02" や "2.020" は 2.02 にしない',
    isEarningsFiling({ acceptanceDateTime: A, items: '2.02, 9.01' as unknown as string[] }) && !isEarningsFiling({ acceptanceDateTime: A, items: ['12.02'] }) && !isEarningsFiling({ acceptanceDateTime: A, items: ['2.020'] }))
  // 9.01 だけの 8-K を、2.02 の代わりに置いても数に入らない
  const s = scenario(11, 2, 9, false)
  const with901 = { ...inputOf(s), events: s.events.map((e, i) => (i === 3 ? { ...e, items: ['9.01'] } : e)) }
  const a = naive(inputOf(s))
  const b = earningsScenesUncapped(with901)
  check('前の 2.02 の1つを 9.01 だけにすると、回数が1つ減る（その届出は数えない）', !!a && !!b && b.count === a.count - 1 && j(core(b)) === j(naive(with901)), j([a, core(b)]))
  const allNoise = { ...inputOf(s), events: s.events.map(e => ({ ...e, items: ['9.01'] })) }
  check('2.02 が1つも無い（9.01 だけ）なら null', earningsScenesUncapped(allNoise) === null)
  const amend = { ...inputOf(s), events: s.events.map((e, i) => (i === 0 ? { ...e, form: '8-K/A' } : e)) }
  const am = earningsScenesUncapped(amend)
  check('直前の 2.02 を 8-K/A にすると、それは直前の届出にならない（その前の 2.02 から 63 営業日後＝5営業日を越えて null）', am === null)
  const ef = earningsFilingsBefore(s.events, '2099-01-01')
  check('earningsFilingsBefore は 2.02 の 8-K だけ・受付の早い順・同じ受付時刻は1つ', ef.length === 10 && ef.every((e, i) => i === 0 || ef[i - 1].at < e.at) && earningsFilingsBefore([...s.events, ...s.events], '2099-01-01').length === 10)
}

console.log('■ (3) 素朴な数え方と突き合わせ')
{
  const bad: string[] = []
  let compared = 0
  let shown = 0
  for (let seed = 1; seed <= 30; seed++) for (const k of [0, 1, 3, 5, 6]) for (const [h, src] of [[20, 'default'], [5, 'default'], [70, 'default'], [30, 'written'], [120, 'written']] as const) {
    const s = scenario(seed, k, 6 + (seed % 7), seed % 2 === 0)
    const inp = inputOf(s, h, src)
    const got = core(earningsScenesUncapped(inp))
    const ref = naive(inp)
    compared++
    if (j(got) !== j(ref)) bad.push(`seed ${seed} k ${k} ${src}${h}: 本体=${j(got)} 素朴=${j(ref)}`)
    if (got) shown++
  }
  check(`30 シード × k 5 通り × 期間 5 通り（${compared} 件・答えが出た ${shown} 件）で本体と素朴な数え方が一致`, bad.length === 0 && shown > 400, bad.slice(0, 4).join(' / '))
}

console.log('■ (4) 同じ入力で同じ答え')
{
  const want = j(OUT)
  const r = rng(42)
  let same = true
  for (let i = 0; i < 30; i++) if (j(earningsScenesOf({ ...IN, bars: shuffle(IN.bars, r), events: shuffle(IN.events, r) })) !== want) { same = false; break }
  check('日足と届出を逆順にしても同じ', j(earningsScenesOf({ ...IN, bars: [...IN.bars].reverse(), events: [...IN.events].reverse() })) === want)
  check('日足と届出を固定シードで 30 回シャッフルしても同じ', same)
  check('同じ入力を 50 回で同一', Array.from({ length: 50 }, () => j(earningsScenesOf(IN))).every(x => x === want))
  const cb = j(IN.bars)
  const ce = j(IN.events)
  earningsScenesOf({ ...IN, bars: [...IN.bars].reverse() })
  check('入力の日足と届出を書き換えない', j(IN.bars) === cb && j(IN.events) === ce)
}

console.log('■ (5) 買った日以降の 8-K・日足を書き換えても同じ答え')
{
  const want = j(OUT)
  const entryDay = dayKey(IN.entryAt)
  const after = (b: HistoricalBar) => barDay(b) >= entryDay
  const r = rng(99)
  check('買った日以降の終値をすべて乱数に書き換えても同じ', j(earningsScenesOf({ ...IN, bars: IN.bars.map(b => (after(b) ? { ...b, close: Math.round(r() * 100000) / 100 + 0.01 } : b)) })) === want)
  check('買った日以降の足をすべて消しても同じ', j(earningsScenesOf({ ...IN, bars: IN.bars.filter(b => !after(b)) })) === want)
  const evAfter = (e: Sec8kEvent) => dayKey(Date.parse(e.acceptanceDateTime)) >= entryDay
  check('（前提）買った日以降の 2.02 が混ざっている', IN.events.filter(e => evAfter(e) && e.items.includes('2.02')).length === 2)
  check('買った日以降の 8-K をすべて消しても同じ', j(earningsScenesOf({ ...IN, events: IN.events.filter(e => !evAfter(e)) })) === want)
  const extra: Sec8kEvent[] = Array.from({ length: 40 }, (_, i) => ({ form: '8-K', acceptanceDateTime: iso(IN.entryAt + i * 2 * DAY + 60_000), items: ['2.02', '9.01'] }))
  check('買った日以降に 2.02 を 40 件足しても同じ（買った時刻の1分後からを含む）', j(earningsScenesOf({ ...IN, events: [...IN.events, ...extra] })) === want)
  check('買った日以降の 8-K の区分・受付時刻を書き換えても同じ', j(earningsScenesOf({ ...IN, events: IN.events.map(e => (evAfter(e) ? { ...e, items: ['2.02'], acceptanceDateTime: iso(Date.parse(e.acceptanceDateTime) + 3 * H) } : e)) })) === want)
  // 2026-11-10 オーナー決定: 引き金は時刻で比べる。買った日の寄り前（買う前）の受付は引き金になる（k=0）
  const sameDay: Sec8kEvent = { form: '8-K', acceptanceDateTime: `${entryDay}T12:00:00.000Z`, items: ['2.02'] }
  const sd = earningsScenesOf({ ...IN, events: [...IN.events, sameDay] })
  check('買った日と同じ暦日・買う前（07:00 ET 前後）の 2.02 は引き金になる（k=0・反応日は買った日・素朴な数え方と同じ）',
    Date.parse(sameDay.acceptanceDateTime) < IN.entryAt && sd !== null && sd.daysSinceEvent === 0 && sd.eventDay === entryDay && j(core(sd)) === j(naive({ ...IN, events: [...IN.events, sameDay] })), j(core(sd)))
  check('引き金が買った日の届出でも、範囲・基準日は同じ（買った日の日足を読まない・基点の決め方を変えない）', !!sd && !!OUT && j(sd.window) === j(OUT.window) && sd.baseDate === OUT.baseDate)
  const sameDayLate: Sec8kEvent = { form: '8-K', acceptanceDateTime: iso(IN.entryAt + 60_000), items: ['2.02'] }
  check('買った日と同じ暦日でも、受付が買った時刻より後（1分後）の 2.02 は使わない（答えが同じ）', dayKey(Date.parse(sameDayLate.acceptanceDateTime)) === entryDay && j(earningsScenesOf({ ...IN, events: [...IN.events, sameDayLate] })) === want)
  const sameDayEvening: Sec8kEvent = { form: '8-K', acceptanceDateTime: `${entryDay}T21:30:00.000Z`, items: ['2.02', '9.01'] }
  check('同じ日の引け後の届出（21:30Z）に、その日の昼（15:00Z）に買った: 引き金にならない（答えが同じ）', Date.parse(sameDayEvening.acceptanceDateTime) > IN.entryAt && j(earningsScenesOf({ ...IN, events: [...IN.events, sameDayEvening] })) === want)
  check('買った時刻ちょうどの受付は使わない（「より前」だけ）', j(earningsScenesOf({ ...IN, events: [...IN.events, { form: '8-K', acceptanceDateTime: iso(IN.entryAt), items: ['2.02'] }] })) === want)
  // 2026-11-10 点検 S4: 説明と中身をそろえた（前の日に買う比較はしていなかった）。いま見ているのは
  // 「その届出が数える過去の届出の一覧（買った日より前）に入らない」と「回数が素朴な数え方と同じ」の2つ
  check('買った日の寄り前の届出は、数える過去の届出（受付が買った日より前）の一覧に入らない（引き金そのものは数えない）・回数は素朴な数え方と同じ',
    !!sd && !earningsFilingsBefore([...IN.events, sameDay], entryDay).some(f => f.acceptanceDateTime === sameDay.acceptanceDateTime) &&
      j(core(sd)) === j(naive({ ...IN, events: [...IN.events, sameDay] })))
  // 2026-11-10 点検 S4: 買う前に同じ日の 2.02 が2件（11:00Z と 12:00Z）。引き金は遅い方・早い方も数えない
  const twoA: Sec8kEvent = { form: '8-K', acceptanceDateTime: `${entryDay}T11:00:00.000Z`, items: ['2.02'] }
  const two = earningsScenesOf({ ...IN, events: [...IN.events, twoA, sameDay] })
  check('買う前に同じ日の 2.02 が2件: k=0・答えは1件（遅い方）だけのときと同じ・素朴な数え方と同じ',
    two !== null && two.daysSinceEvent === 0 && j(two) === j(sd) && j(core(two)) === j(naive({ ...IN, events: [...IN.events, twoA, sameDay] })), j(core(two)))
  // 数える届出の切り方（受付が買った日より前）は、答えでは見分けられない（同じ日の受付の反応日は必ず買った日以後＝数える範囲の外）。
  // daysAfter(entryDay, 1) に変えても答えは同じだったので（2026-11-10 builder が確かめた）、切り方はソースの形で固定する
  const pureSrc = stripComments(read('lib/review/report/sec-events.ts'))
  check('数える過去の届出は earningsFilingsBefore(input.events, entryDay)（買った日より前・翌日にしない）',
    pureSrc.includes('const past = earningsFilingsBefore(input.events, entryDay).filter(f => f.at < trigger.at)') && !/earningsFilingsBefore\(input\.events,\s*daysAfter/.test(pureSrc))
  const ra = rng(5)
  check('（確かめ）買った日より前の終値を書き換えると答えが変わる', j(earningsScenesOf({ ...IN, bars: IN.bars.map(b => (!after(b) ? { ...b, close: Math.round(ra() * 100000) / 100 + 0.01 } : b)) })) !== want)
  const prevDay = IN.bars.filter(b => !after(b)).at(-1)!
  check('（確かめ）買った日の前の日（引け後）に 2.02 を足すと、それが直前の届出になる（k=0）', earningsScenesOf({ ...IN, events: [...IN.events, { form: '8-K', acceptanceDateTime: accAt(prevDay, 21.5), items: ['2.02'] }] })?.daysSinceEvent === 0)
}

console.log('■ (6) 5営業日の境目（0〜5 を含む）')
{
  const at = (k: number) => earningsScenesOf(inputOf(scenario(21, k, 10)))
  const ks = [0, 1, 2, 3, 4, 5].map(k => at(k)?.daysSinceEvent ?? null)
  check(`k=0〜5 はどれも出て、daysSinceEvent がその k（実測 ${j(ks)}）`, j(ks) === j([0, 1, 2, 3, 4, 5]))
  check('k=6 は null（5営業日を越える）・k=7 も null', at(6) === null && at(7) === null)
  const s0 = scenario(21, 0, 10)
  const r0 = earningsScenesOf(inputOf(s0))
  check('k=0: 買った日の前の足の日の引け後の受付で、反応日＝買った日（eventDay が買った日）', r0?.eventDay === dayKey(s0.entryAt))
  const s1 = scenario(21, 1, 10)
  check('k=1: 反応日＝買った日の前の営業日（基準日と同じ日）', earningsScenesOf(inputOf(s1))?.eventDay === earningsScenesOf(inputOf(s1))?.baseDate)

  // 2026-11-10 reviewer W3: 休みの日の買い。金曜の引け後（16:30 ET）に受け付け、土曜・日曜に買った記録と、月曜に買った記録
  const base = scenario(21, 2, 10)
  let fi = PRE - 1
  while (new Date(base.bars[fi].time * 1000).getUTCDay() !== 5) fi--
  const fri = base.bars[fi]
  const friDay = barDay(fri)
  const trig: Sec8kEvent = { form: '8-K', acceptanceDateTime: accAt(fri, 21.5), items: ['2.02', '9.01'] }
  const evs = [trig, ...base.events.slice(1)]
  const onDay = (day: string): EarningsScenesInput => ({ ...inputOf(base), events: evs, entryAt: Date.parse(`${day}T15:00:00Z`) })
  const sat = earningsScenesOf(onDay(plusDays(friDay, 1)))
  const sun = earningsScenesOf(onDay(plusDays(friDay, 2)))
  const mon = earningsScenesOf(onDay(barDay(base.bars[fi + 1])))
  const counts = (x: EarningsScenes | null) => (x ? { window: x.window, baseDate: x.baseDate, k: x.daysSinceEvent, up: x.up, down: x.down, same: x.same, count: x.count } : null)
  check(`（前提）金曜 ${friDay} の 21:30 UTC（${intlEt(Date.parse(trig.acceptanceDateTime)).seconds / 3600} 時 ET）の受付・次の足は月曜`,
    intlEt(Date.parse(trig.acceptanceDateTime)).seconds >= 16 * 3600 && new Date(base.bars[fi + 1].time * 1000).getUTCDay() === 1)
  check('土曜に買った記録: 節が出て k=0（買った日より前に、受け付けの後の終値が無い）', sat !== null && sat.daysSinceEvent === 0, j(core(sat)))
  check('日曜に買った記録も k=0', sun !== null && sun.daysSinceEvent === 0, j(core(sun)))
  check('土曜・日曜・月曜に買った記録で、範囲・基準日・回数が同じ（基点＝それより前の届出の反応日の決め方は変わらない）',
    sat !== null && j(counts(sat)) === j(counts(mon)) && j(counts(sun)) === j(counts(mon)), j([counts(sat), counts(mon)]))
  check('土曜に買った記録の答えは素朴な数え方と同じ', j(core(sat)) === j(naive(onDay(plusDays(friDay, 1)))), j([core(sat), naive(onDay(plusDays(friDay, 1)))]))
  // 2026-11-10 オーナー決定: 寄り前に発表する会社（例: KO 受付 2025-02-11T11:59:06Z＝06:59 ET・買った 15:00Z）の当日買い
  const pre = scenario(21, 2, 10)
  const preDay = dayKey(pre.entryAt)
  const preTrig: Sec8kEvent = { form: '8-K', acceptanceDateTime: `${preDay}T11:59:06.000Z`, items: ['2.02', '9.01'] }
  const preIn: EarningsScenesInput = { ...inputOf(pre), events: [preTrig, ...pre.events.slice(1)] }
  const preOut = earningsScenesOf(preIn)
  check(`寄り前の受付（${preDay}T11:59:06Z）の当日 15:00Z に買った: 節が出て k=0・反応日は買った日・素朴な数え方と同じ`,
    preOut !== null && preOut.daysSinceEvent === 0 && preOut.eventDay === preDay && j(core(preOut)) === j(naive(preIn)), j(core(preOut)))
  check('同じ届出で、買ったのが受付より前（同じ日の 10:00Z）なら引き金にならない（その前の 2.02 から 63 営業日以上＝null）',
    earningsScenesOf({ ...preIn, entryAt: Date.parse(`${preDay}T10:00:00Z`) }) === null)
  check('寄り前の当日買いの k=0 の文は事実どおり（受け付けの後から、最初に終値が付く日までの間・その日を含む）',
    TEXT.earningsLeadText(0) === 'あなたが買ったのは、業績の発表の届出（8-K の区分 2.02）が受け付けられた後から、最初に終値が付く日までの間でした（その日を含みます。5営業日以内のときだけ数えます）。')
  check('k=0 の位置の文は「最初に終値が付いた日でした」と書かず、「最初に終値が付く日までの間」（その日を含む）と書く',
    !TEXT.earningsLeadText(0).includes('付いた日でした') && TEXT.earningsLeadText(0).includes('最初に終値が付く日までの間') && TEXT.earningsLeadText(0).includes('その日を含みます'))
}

console.log('■ (7) 最小回数の境目')
{
  const at = (n: number) => earningsScenesOf(inputOf(scenario(31, 2, n)))
  check(`前の 2.02 がちょうど ${MIN_EARNINGS_SCENES} 回なら出る（count=${at(MIN_EARNINGS_SCENES)?.count}）`, at(MIN_EARNINGS_SCENES)?.count === MIN_EARNINGS_SCENES)
  check(`1つ足りない ${MIN_EARNINGS_SCENES - 1} 回なら null（最小で切らない答えは ${MIN_EARNINGS_SCENES - 1} 回）`, at(MIN_EARNINGS_SCENES - 1) === null && earningsScenesUncapped(inputOf(scenario(31, 2, MIN_EARNINGS_SCENES - 1)))?.count === MIN_EARNINGS_SCENES - 1)

  // 偏りで表示を変えない（legal-compliance 2026-11-10）: 届出の日付は同じまま、終値の並びだけを
  // 「ずっと上がる」「ずっと下がる」「動かない」「乱数の歩き」に差し替える。回数が同じなら、出る／出ないが同じ
  const N = PRE + POST
  const shapes: [string, (i: number) => number][] = [
    ['上だけ', i => 100 + i * 0.1], ['下だけ', i => 1000 - i * 0.1], ['同じだけ', () => 100], ['歩き', walk(31, N)], ['歩き2', walk(99, N)],
  ]
  const rows: string[] = []
  let sameShow = true
  let spread = true
  for (const n of [MIN_EARNINGS_SCENES - 1, MIN_EARNINGS_SCENES, MIN_EARNINGS_SCENES + 1]) {
    const ev = scenario(31, 2, n).events
    const rs = shapes.map(([name, c]) => {
      const inp: EarningsScenesInput = { ...inputOf(scenario(31, 2, n)), bars: weekdayBars(START, N, c), events: ev }
      return { name, out: earningsScenesOf(inp), raw: earningsScenesUncapped(inp) }
    })
    const counts = new Set(rs.map(r => r.raw?.count))
    const shown = new Set(rs.map(r => r.out !== null))
    if (counts.size !== 1 || shown.size !== 1) sameShow = false
    const allUp = rs[0].raw, allDown = rs[1].raw
    if (!allUp || !allDown || allUp.up !== allUp.count || allDown.down !== allDown.count) spread = false
    rows.push(`n=${n}: ${rs.map(r => `${r.name}=${r.out ? `出る(${r.out.up}/${r.out.down}/${r.out.same})` : `null(${r.raw?.count})`}`).join(' ')}`)
  }
  check('（前提）終値の並びを差し替えると、上だけ（上＝回数）と下だけ（下＝回数）に分かれる', spread, rows.join(' | '))
  check(`偏りで表示を変えない: 回数が ${MIN_EARNINGS_SCENES - 1}・${MIN_EARNINGS_SCENES}・${MIN_EARNINGS_SCENES + 1} のそれぞれで、上下の比を変えても回数と出る／出ないが同じ`, sameShow, rows.join(' | '))
  const pure = stripComments(read('lib/review/report/sec-events.ts'))
  const tail = pure.slice(pure.indexOf('const count = up + down + same'), pure.indexOf('return {', pure.indexOf('const count = up + down + same')))
  check('数えた後に null を返すのは「count < minCount」の1か所だけ（up・down・same の比で出す／出さないを決める式が無い）',
    tail.length > 0 && (tail.match(/return null/g) ?? []).length === 1 && tail.includes('if (count < minCount) return null') && !/\b(?:up|down|same)\b/.test(tail.replace('const count = up + down + same', '')), tail)
  const comp = stripComments(read('components/review-report/EarningsScenes.tsx'))
  const gateFn = /export function earningsScenesForRecord[\s\S]*?\n}/.exec(comp)?.[0] ?? ''
  check('画面の門（earningsScenesForRecord）は up・down・same を読まない', gateFn.length > 0 && !/\.(?:up|down|same)\b/.test(gateFn))
}

console.log('■ (8) 期間の終わり・重ねない・範囲の頭・不正な入力')
{
  // 期間 70 営業日 > 間隔 63: 1つおきにしか数えられず、直前の届出の 63 本前の届出は終わりが買った日を越える
  const s = scenario(41, 2, 10)
  const long = earningsScenesUncapped(inputOf(s, 70))
  check('期間 70 営業日（間隔 63 本）: 重ねないので 1 つおき・終わりが買った日以降の届出は数えない（10 個のうち 5 回）', long?.count === 5, j(core(long)))
  const written = earningsScenesUncapped(inputOf(s, 95, 'written'))
  check('written 95 日（平日 68 本ほど）でも 1 つおき（5 回）', written?.count === 5, j(core(written)))
  const huge = earningsScenesUncapped(inputOf(s, 1000))
  check('期間 1000 営業日: どの届出も終わりが買った日以降 → 0 回（最小で切らない答えでも count 0）', huge?.count === 0)
  // 範囲の頭: 日足が 3 年を覆えない
  const short = { ...IN, bars: IN.bars.slice(400) }
  check('日足が基準日の 3 年前を覆えなければ null', earningsScenesUncapped(short) === null)
  // 届出の一覧の遡り
  const fromDay = OUT ? OUT.window.from : ''
  const cutoff = OUT ? `${Number(OUT.baseDate.slice(0, 4)) - 3}${OUT.baseDate.slice(4)}` : ''
  check('届出の一覧が範囲の頭の 7 日前までそろっていれば出る・6 日前からしか無ければ null',
    !!OUT && fromDay >= cutoff && earningsScenesOf({ ...IN, eventsFrom: plusDays(cutoff, -7) }) !== null && earningsScenesOf({ ...IN, eventsFrom: plusDays(cutoff, -6) }) === null)
  check('範囲より前の 2.02 は数えない（3 年より前に 2.02 を 20 個足しても同じ）', j(earningsScenesOf({ ...IN, events: [...IN.events, ...Array.from({ length: 20 }, (_, i) => ({ form: '8-K', acceptanceDateTime: accAt(IN.bars[5 + i * 10], 21.5), items: ['2.02'] }))] })) === j(OUT))
  check('不正な入力は null（期間 0・小数・holdSource 違い・eventsFrom の形・entryAt が NaN・配列でない）',
    [
      { ...IN, holdDays: 0 }, { ...IN, holdDays: 2.5 }, { ...IN, holdSource: 'x' as 'default' }, { ...IN, eventsFrom: '2020/01/01' },
      { ...IN, entryAt: Number.NaN }, { ...IN, events: null as unknown as Sec8kEvent[] }, { ...IN, bars: null as unknown as HistoricalBar[] },
    ].every(x => earningsScenesUncapped(x) === null))
  check('欠損の足（終値 0・NaN）を混ぜても同じ', j(earningsScenesOf({ ...IN, bars: [...IN.bars, { ...IN.bars[100], close: 0, time: IN.bars[100].time + 1 }, { ...IN.bars[200], close: Number.NaN }] })) === j(OUT))
}

console.log('■ (9) 手計算の例（届出 4 つ・期待値は直書き）')
{
  // 2021-01-04 から平日 800 本・終値は 100。添え字ごとに書いた終値:
  //   届出 A の反応日 500（100）→ 2 本後 502（110）: 上
  //   届出 B の反応日 600（100）→ 602（90）: 下
  //   届出 C の反応日 700（100）→ 702（100）: 同じ
  //   直前の届出 D の反応日 797（買った日 800 の 3 営業日前）→ k=3。D は数えない
  // 受付は反応日の前の足の日の 21:30 UTC（引け後）。A だけ反応日の当日 14:00 UTC（9:00/10:00 ET＝引け前）にして、当日扱いも見る
  const C: Record<number, number> = { 502: 110, 602: 90 }
  const bars = weekdayBars(START, 810, i => C[i] ?? 100)
  const ev: Sec8kEvent[] = [
    { form: '8-K', acceptanceDateTime: accAt(bars[500], 14), items: ['2.02', '9.01'] },
    { form: '8-K', acceptanceDateTime: accAt(bars[599], 21.5), items: ['2.02'] },
    { form: '8-K', acceptanceDateTime: accAt(bars[699], 21.5), items: ['2.02', '9.01'] },
    { form: '8-K', acceptanceDateTime: accAt(bars[796], 21.5), items: ['2.02', '9.01'] },
    { form: '8-K', acceptanceDateTime: accAt(bars[650], 21.5), items: ['9.01'] },
  ]
  const hand: EarningsScenesInput = { bars, entryAt: Date.parse(`${barDay(bars[800])}T15:00:00Z`), events: ev, eventsFrom: '2000-01-01', holdDays: 2, holdSource: 'default' }
  const g = earningsScenesUncapped(hand)
  check(`基準日 ${barDay(bars[799])}・反応日 ${barDay(bars[797])}・k=3`, g?.baseDate === barDay(bars[799]) && g.eventDay === barDay(bars[797]) && g.daysSinceEvent === 3, j(g))
  check('count 3・上 1・下 1・同じ 1', !!g && g.count === 3 && g.up === 1 && g.down === 1 && g.same === 1, j(g))
  check(`最小回数（${MIN_EARNINGS_SCENES}）に届かないので earningsScenesOf は null`, earningsScenesOf(hand) === null)
  check('範囲は基準日の 3 年前から（日足の本数つき）', !!g && g.window.to === g.baseDate && g.window.from >= `${Number(g.baseDate.slice(0, 4)) - 3}${g.baseDate.slice(4)}` && g.window.bars === 800 - bars.findIndex(b => barDay(b) >= g.window.from))
}

console.log('■ (10) 戻り値のキー')
{
  const KEYS = ['window', 'baseDate', 'eventDay', 'daysSinceEvent', 'count', 'up', 'down', 'same', 'holdDays', 'holdSource', 'holdLabel']
  check(`キーは ${KEYS.join('・')} の順で、それだけ`, !!OUT && j(Object.keys(OUT)) === j(KEYS) && j(Object.keys(OUT.window)) === j(['from', 'to', 'bars']))
  check('騰落率・平均・終値・割合を持たない', !!OUT && !/pct|avg|mean|return|close|ratio|rate/i.test(j(OUT).replace(/"(?:baseDate|eventDay)":"[^"]*"/g, '')))
  check('holdLabel は written のときだけ（default では null）', earningsScenesOf({ ...IN, holdLabel: '1か月' })?.holdLabel === null && earningsScenesOf({ ...IN, holdDays: 28, holdSource: 'written', holdLabel: ' 1か月 ' })?.holdLabel === '1か月')
}

console.log('■ (11) 文')
{
  const WORDS = ['%', '％', '平均', '上がりやすい', '下がりやすい', '確率', '勝率', '傾向', 'あと']
  const D = { holdDays: 20, holdSource: 'default' as const, holdLabel: null }
  const W = { holdDays: 30, holdSource: 'written' as const, holdLabel: '1か月' }
  const range = { from: '2021-12-30', to: '2024-12-30', barCount: 755 }
  const texts = [
    ...[0, 1, 3, 5].map(TEXT.earningsLeadText),
    TEXT.earningsCompareText(D), TEXT.earningsCompareText(W),
    TEXT.earningsRuleText({ ...range, ...D }), TEXT.earningsRuleText({ ...range, ...W }),
    TEXT.earningsResultText({ count: 11, up: 6, down: 4, same: 1, ...D }), TEXT.earningsResultText({ count: 8, up: 0, down: 8, same: 0, ...W }),
    TEXT.earningsSourceText(Date.UTC(2026, 10, 10, 6, 0)), TEXT.earningsSourceText(null),
    TEXT.EARNINGS_NOTE,
  ]
  const bad = texts.flatMap(s => WORDS.filter(w => s.includes(w)).map(w => `「${s.slice(0, 30)}…」: ${w}`))
  check('どの文にも「%」「平均」「上がりやすい」「下がりやすい」「確率」「勝率」「傾向」「あと」が無い', bad.length === 0, bad.join(' / '))
  const bad2 = texts.flatMap(s => HABITS_FORBIDDEN_ALL.filter(w => s.includes(w)).map(w => `「${s.slice(0, 30)}…」: ${w}`))
  check(`scripts/lib/habits-forbidden.ts の語（${HABITS_FORBIDDEN_ALL.length} 語）も無い`, bad2.length === 0, bad2.join(' / '))
  check('1文目（k=3）', TEXT.earningsLeadText(3) === 'あなたが買った日は、業績の発表の届出（8-K の区分 2.02）が受け付けられた後、最初に終値が付いた日から3営業日後でした（5営業日以内のときだけ数えます）。', TEXT.earningsLeadText(3))
  check('1文目（k=0）は「0営業日後」と書かず、休みの日の買い（買った日に終値が無い）でも事実と合う文（reviewer W3）', TEXT.earningsLeadText(0) === 'あなたが買ったのは、業績の発表の届出（8-K の区分 2.02）が受け付けられた後から、最初に終値が付く日までの間でした（その日を含みます。5営業日以内のときだけ数えます）。', TEXT.earningsLeadText(0))
  check('2文目（default・written）は 1b-1 の比べる日の言い方', TEXT.earningsCompareText(D) === 'この銘柄のそれより前の 2.02 の届出それぞれについて、受け付けの後の最初の終値と、その日から20営業日後の終値を比べました。' &&
    TEXT.earningsCompareText(W) === 'この銘柄のそれより前の 2.02 の届出それぞれについて、受け付けの後の最初の終値と、その日から30日後（休みの日なら次の営業日）の終値を比べました。')
  const rule = TEXT.earningsRuleText({ ...range, ...D })
  check('決まりの全文（default）', rule ===
    '届出の数え方（決まった規則で数えています。同じ日足と届出の一覧からは、毎回同じ答えになります）: 数えるのは、区分 2.02 を含む 8-K だけです（区分 9.01 だけの 8-K と、訂正の届出 8-K/A は数えません）。' +
    '受け付けが米国東部時間の16時より前なら、その日かその後に最初に付いた終値を、16時かそれより後なら、次の日かその後に最初に付いた終値を基点にします。' +
    '探した範囲は 2021-12-30〜2024-12-30（日足 755本。すべてあなたが買った日より前）です。1つ数えたら、その日から20営業日が過ぎるまで、次の届出は数えません。20営業日後が買った日か、それより後になる届出は数えません。', rule)
  check('結果の文は期間の説明を独立した1文で（1b-1 の similarHoldSentence と同じ）', TEXT.earningsResultText({ count: 11, up: 6, down: 4, same: 1, ...W }) === '数えた届出は11回。あなたが書いた予定の期間は「1か月」（30日）です。上が6回、下が4回、同じが1回でした。' &&
    TEXT.earningsResultText({ count: 11, up: 6, down: 4, same: 1, ...D }) === '数えた届出は11回。予定の期間が書かれていないので、20営業日で数えました。上が6回、下が4回、同じが1回でした。')
  check('出所「出来事: SEC EDGAR の 8-K（提出書類の区分 2.02）（取得 11/10 15:00）」（日本時間）・時点が無ければ時刻を作らない',
    TEXT.earningsSourceText(Date.UTC(2026, 10, 10, 6, 0)) === '出来事: SEC EDGAR の 8-K（提出書類の区分 2.02）（取得 11/10 15:00）' && TEXT.earningsSourceText(null) === '出来事: SEC EDGAR の 8-K（提出書類の区分 2.02）（取得時点が分かりません）')
  check('1b-2 だけの常時の1文（legal-compliance 2026-11-10）', TEXT.EARNINGS_NOTE === '回数は、その3年間の株価全体の向きに左右されます。業績の発表の届出が値動きの理由だったかどうかは、この回数からは分かりません。', TEXT.EARNINGS_NOTE)
  check('常時の1文に数字の差し込みが無い（定数の文字列・関数でない＝上下の比で文が変わらない）', typeof TEXT.EARNINGS_NOTE === 'string' && !/[{}$]/.test(TEXT.EARNINGS_NOTE) && (TEXT.EARNINGS_NOTE as string) !== TEXT.SIMILAR_NOTE)
  check('呼び名は「業績の発表の届出」（オーナー決定 2026-11-10）: 見出しとどの文にも「決算」が無い（区分 2.02 は四半期決算のほか業績の速報なども含む）',
    [...texts, TEXT.EARNINGS_HEADING].every(t => !t.includes('決算')) && TEXT.EARNINGS_HEADING === '過去の業績の発表の届出では' && TEXT.earningsLeadText(3).includes('業績の発表の届出（8-K の区分 2.02）'))
  check('見出しにも「%」「平均」「あと」と habits-forbidden の語が無い', ![...WORDS, ...HABITS_FORBIDDEN_ALL].some(w => TEXT.EARNINGS_HEADING.includes(w)))
  check('ねじれた形「過ぎた最初の日」「同じ記録には」がどの文にも無い', texts.every(t => !t.includes('過ぎた最初の日') && !t.includes('同じ記録には')))
}

async function fetchChecks() {
  console.log('■ (12) 取得口（差し込んだ fetch と控え）')
  const CIK = '0000320193'
  const tickers = { 0: { cik_str: 320193, ticker: 'AAPL', title: 'Apple Inc.' }, 1: { cik_str: 1, ticker: 'BIGF', title: 'Big Filer' }, 2: { cik_str: 2, ticker: 'MRNG', title: 'Morning Filer' } }
  const col = (rows: { form: string; acc: string; items: string; fd: string }[]) => ({
    form: rows.map(r => r.form), acceptanceDateTime: rows.map(r => r.acc), items: rows.map(r => r.items), filingDate: rows.map(r => r.fd), accessionNumber: rows.map((_, i) => `a-${i}`),
  })
  const recentRows = [
    { form: '8-K', acc: '2026-07-30T20:30:28.000Z', items: '2.02,9.01', fd: '2026-07-30' },
    { form: '8-K', acc: '2026-05-01T20:30:21.000Z', items: '5.07', fd: '2026-05-01' },
    { form: '8-K', acc: '2026-04-30T20:30:41.000Z', items: '2.02,9.01', fd: '2026-04-30' },
    { form: '8-K/A', acc: '2026-02-03T20:30:41.000Z', items: '2.02', fd: '2026-02-03' },
    { form: '8-K', acc: '2026-01-29T21:30:33.000Z', items: '9.01', fd: '2026-01-29' },
    { form: '10-Q', acc: '2026-01-30T18:00:00.000Z', items: '', fd: '2026-01-30' },
    { form: '8-K', acc: '2026-01-29T21:30:00.000Z', items: '2.02,9.01', fd: '2026-01-29' },
    { form: '4', acc: '2015-10-05T18:00:00.000Z', items: '', fd: '2015-10-05' },
  ]
  const subs = { cik: CIK, name: 'Apple Inc.', filings: { recent: col(recentRows), files: [] } }
  // 届出の多い会社: recent は 2025 年から。分割ファイル 2 本
  const big = { cik: '0000000001', filings: { recent: col([{ form: '8-K', acc: '2026-01-10T21:30:00.000Z', items: '2.02', fd: '2026-01-10' }, { form: '424B2', acc: '2025-06-01T12:00:00.000Z', items: '', fd: '2025-06-01' }]),
    files: [{ name: 'CIK0000000001-submissions-001.json', filingFrom: '2023-01-01', filingTo: '2025-05-31' }, { name: 'CIK0000000001-submissions-002.json', filingFrom: '2019-01-01', filingTo: '2022-12-31' }] } }
  const page1 = col([{ form: '8-K', acc: '2024-01-10T21:30:00.000Z', items: '2.02', fd: '2024-01-10' }, { form: '424B2', acc: '2023-01-01T12:00:00.000Z', items: '', fd: '2023-01-01' }])
  const page2 = col([{ form: '8-K', acc: '2022-01-10T21:30:00.000Z', items: '2.02', fd: '2022-01-10' }])
  const BODIES: Record<string, unknown> = {
    'https://www.sec.gov/files/company_tickers.json': tickers,
    [`https://data.sec.gov/submissions/CIK${CIK}.json`]: subs,
    'https://data.sec.gov/submissions/CIK0000000001.json': big,
    'https://data.sec.gov/submissions/CIK0000000001-submissions-001.json': page1,
    'https://data.sec.gov/submissions/CIK0000000001-submissions-002.json': page2,
  }
  // 2026-11-10 点検 S4: 取得口と純関数を通す例。買った日の朝（12:30Z）と引け後（21:30Z）の 2.02 が両方ある会社
  const mScn = scenario(21, 2, 10, false)
  const mDay = dayKey(mScn.entryAt)
  const mMorning = `${mDay}T12:30:00.000Z`
  const mEvening = `${mDay}T21:30:00.000Z`
  BODIES['https://data.sec.gov/submissions/CIK0000000002.json'] = { cik: '0000000002', filings: { files: [], recent: col([
    { form: '8-K', acc: mEvening, items: '2.02,9.01', fd: mDay },
    { form: '8-K', acc: mMorning, items: '2.02,9.01', fd: mDay },
    ...mScn.events.map(e => ({ form: e.form ?? '8-K', acc: e.acceptanceDateTime, items: e.items.join(','), fd: e.acceptanceDateTime.slice(0, 10) })).reverse(),
    { form: '4', acc: '2015-10-05T18:00:00.000Z', items: '', fd: '2015-10-05' },
  ]) } }
  const mk = (opt: { email?: string | undefined; fail?: boolean; now?: number; failTickers?: boolean; failSubs?: boolean; costMs?: number } = {}) => {
    const calls: { url: string; ua: string }[] = []
    const sleeps: number[] = []
    const store = new Map<string, CacheEntry>()
    const cache: SourceCache = {
      async get(src, key) { return store.get(`${src}|${key}`) ?? null },
      async put(src, key, payload, fetchedAt) { store.set(`${src}|${key}`, { payload, fetchedAt }) },
    }
    let now = opt.now ?? Date.UTC(2026, 10, 10, 6)
    const deps: SecEventsDeps = {
      fetch: (async (url: string, init?: RequestInit) => {
        calls.push({ url, ua: String((init?.headers as Record<string, string>)?.['User-Agent'] ?? '') })
        if (opt.costMs) now += opt.costMs
        if (opt.fail) return new Response('no', { status: 503 })
        if (opt.failTickers && url.endsWith('company_tickers.json')) return new Response('no', { status: 503 })
        if (opt.failSubs && url.includes('/submissions/')) return new Response('no', { status: 503 })
        const b = BODIES[url]
        return b === undefined ? new Response('nf', { status: 404 }) : new Response(JSON.stringify(b), { status: 200 })
      }) as typeof fetch,
      cache,
      now: () => now,
      sleep: async ms => { sleeps.push(ms) },
      contactEmail: 'email' in opt ? opt.email : 'dev@example.com',
    }
    return { calls, sleeps, store, deps, tick: (ms: number) => { now += ms } }
  }

  {
    const t = mk({ email: undefined })
    const r = await fetchSec8kRows('AAPL', '2026-11-01', t.deps)
    check('連絡先（SEC_CONTACT_EMAIL）が無ければ通信せず failed・控えも書かない', r.status === 'failed' && t.calls.length === 0 && t.store.size === 0)
  }
  {
    const t = mk()
    const jp = await getSecEarningsEvents('7203.T', '2026-11-01', t.deps)
    const idx = await getSecEarningsEvents('^GSPC', '2026-11-01', t.deps)
    check('日本株（7203.T）・指数は通信せず empty（events は空）', jp.status === 'empty' && jp.events.length === 0 && idx.status === 'empty' && t.calls.length === 0)
    const none = await getSecEarningsEvents('ZZZZ', '2026-11-01', t.deps)
    check('SEC の表に無い銘柄は empty（not-in-sec）', none.status === 'empty' && none.reason === 'not-in-sec')
  }
  {
    const t = mk()
    const r = await getSecEarningsEvents('aapl', '2026-07-30', t.deps)
    check('2.02 の 8-K だけ・before（2026-07-30）より前の受付だけ・{acceptanceDateTime, items} だけを返す（9.01 だけ・5.07・8-K/A・10-Q・7/30 の受付は返さない）',
      r.status === 'ok' && j(r.events) === j([{ acceptanceDateTime: '2026-01-29T21:30:00.000Z', items: ['2.02', '9.01'] }, { acceptanceDateTime: '2026-04-30T20:30:41.000Z', items: ['2.02', '9.01'] }]), j(r))
    check('分割ファイルが無い会社は coveredFrom が一覧の中でいちばん古い提出日（2015-10-05・8-K 以外も含む）・fetchedAt は取得の時点（オーナー決定 2026-11-10）', r.status === 'ok' && r.coveredFrom === '2015-10-05' && r.fetchedAt === '2026-11-10T06:00:00.000Z', j(r.status === 'ok' ? r.coveredFrom : r))
    check('控えの鍵: sec / company_tickers（sec.ts と共用）と sec / 8k-items:CIK0000320193', t.store.has('sec|company_tickers') && t.store.has(`sec|${SEC_EVENTS_KEY_PREFIX}CIK${CIK}`) && t.store.size === 2 && SEC_EVENTS_KEY_PREFIX === '8k-items:')
    check('User-Agent は investsim (<連絡先>)・取得は許可されたホストだけ・通信の間に空き', t.calls.every(c => c.ua === 'investsim (dev@example.com)') && t.calls.length === 2 && j(t.sleeps) === j([REQUEST_GAP_MS]) && REQUEST_GAP_MS >= 100)
    const before = t.calls.length
    t.tick(SEC_EVENTS_CACHE_TTL_MS - 60_000)
    const again = await getSecEarningsEvents('AAPL', '2026-07-30', t.deps)
    check('6 時間より新しい控えがあれば通信しない（fetchedAt は控えの時点のまま）', t.calls.length === before && again.status === 'ok' && again.fetchedAt === '2026-11-10T06:00:00.000Z' && SEC_EVENTS_CACHE_TTL_MS === 6 * 3_600_000)
    t.tick(2 * 60_000)
    await getSecEarningsEvents('AAPL', '2026-07-30', t.deps)
    check('6 時間を過ぎたら submissions を取り直す（ティッカー表は 7 日の控えのまま）', t.calls.length === before + 1 && t.calls.at(-1)!.url.endsWith(`CIK${CIK}.json`))
  }
  {
    // 2026-11-10 点検 S4: 画面と同じ before＝買った日の翌日で取ると、買った日の朝と引け後の受付が両方届き、純関数が引け後の方を捨てる
    const t = mk()
    const r = await getSecEarningsEvents('MRNG', daysAfter(mDay, 1), t.deps)
    const got = r.status === 'ok' ? r.events.map(e => e.acceptanceDateTime) : []
    check('取得口（before＝買った日の翌日）: 買った日の朝（12:30Z）と引け後（21:30Z）の 2.02 が両方届く・翌日以降は届かない',
      r.status === 'ok' && got.includes(mMorning) && got.includes(mEvening) && got.every(a => a.slice(0, 10) <= mDay), j(r.status === 'ok' ? got.slice(-3) : r))
    if (r.status === 'ok') {
      const inp: EarningsScenesInput = { bars: mScn.bars, entryAt: mScn.entryAt, events: r.events, eventsFrom: r.coveredFrom, holdDays: 20, holdSource: 'default' }
      const out = earningsScenesOf(inp)
      const noEvening = earningsScenesOf({ ...inp, events: r.events.filter(e => e.acceptanceDateTime !== mEvening) })
      const noMorning = earningsScenesOf({ ...inp, events: r.events.filter(e => e.acceptanceDateTime !== mMorning) })
      check('純関数（その日の 15:00Z に買った）: 朝の受付が引き金（k=0）・引け後の受付は捨てる（引け後を消しても同じ答え・朝を消すと k が変わる）',
        out !== null && out.daysSinceEvent === 0 && j(out) === j(noEvening) && noMorning?.daysSinceEvent !== 0, j([core(out), core(noMorning)]))
    }
  }
  {
    const t = mk({ fail: true })
    const r = await fetchSec8kRows('AAPL', '2026-11-01', t.deps)
    check('取得に失敗したら 1 回だけやり直して failed・失敗は sec-events 専用の鍵（8k-items:company_tickers）に控える',
      r.status === 'failed' && t.calls.length === 2 && (t.store.get(`sec|${SEC_EVENTS_TICKERS_FAIL_KEY}`)?.payload as { failed?: boolean })?.failed === true && SEC_EVENTS_TICKERS_FAIL_KEY.startsWith(SEC_EVENTS_KEY_PREFIX))
    check('（W2）ティッカー表の失敗を sec.ts と共用の鍵 company_tickers に書かない', !t.store.has('sec|company_tickers') && t.store.size === 1, j([...t.store.keys()]))
    const n = t.calls.length
    const r2 = await fetchSec8kRows('AAPL', '2026-11-01', t.deps)
    check('失敗の控えがある間（24 時間）は通信せず failed', r2.status === 'failed' && t.calls.length === n)
    t.tick(FAILED_CACHE_TTL_MS + 60_000)
    await fetchSec8kRows('AAPL', '2026-11-01', t.deps)
    check('24 時間を過ぎたら取り直す', t.calls.length === n + 2)
  }
  {
    // W2: 共用の鍵に sec.ts が成功を書いてある・submissions が落ちる → 失敗は 8k-items:CIK… だけ。共用の鍵はそのまま
    const t = mk({ failSubs: true })
    const shared = { payload: { AAPL: { cik: '320193', title: 'Apple Inc.' } }, fetchedAt: '2026-11-10T05:00:00.000Z' }
    t.store.set('sec|company_tickers', shared)
    const r = await fetchSec8kRows('AAPL', '2026-11-01', t.deps)
    const fk = t.store.get(`sec|${SEC_EVENTS_KEY_PREFIX}CIK${CIK}`)?.payload as { failed?: boolean } | undefined
    check('（W2）submissions の失敗は sec-events 専用の鍵 8k-items:CIK… にだけ書き、共用の company_tickers は書き換えない（通信はティッカー表を控えから＝submissions の 2 本だけ）',
      r.status === 'failed' && fk?.failed === true && t.store.get('sec|company_tickers') === shared && t.store.size === 2 && t.calls.length === 2 && t.calls.every(c => c.url.includes('/submissions/')), j([...t.store.keys()]))
  }
  {
    // W2: 共用の鍵に sec.ts が失敗を書いてある → 読むだけ（取りに行かない・書き換えない）
    const t = mk()
    const sharedFail = { payload: { failed: true, error: 'HTTP 503' }, fetchedAt: '2026-11-10T05:00:00.000Z' }
    t.store.set('sec|company_tickers', sharedFail)
    const r = await fetchSec8kRows('AAPL', '2026-11-01', t.deps)
    check('（W2）sec.ts が共用の鍵に書いた失敗は読むだけ（通信 0 回・failed・共用の鍵も専用の鍵も書かない）',
      r.status === 'failed' && t.calls.length === 0 && t.store.get('sec|company_tickers') === sharedFail && t.store.size === 1)
  }
  {
    const io = stripComments(read('lib/review/scenes/sec-events-fetch.ts'))
    const puts = [...io.matchAll(/cache\.put\('sec',\s*(\w+)/g)].map(m => m[1])
    check('（W2）取得口のソース: 控えに書くのは成功を key・失敗を failKey だけ（失敗を key に書く行が無い）・failKey は 8k-items: で始まらなければ投げる',
      j(puts) === j(['key', 'failKey']) && io.includes("put('sec', failKey, { failed: true") && !/put\('sec',\s*key,\s*\{\s*failed/.test(io) && io.includes('failKey.startsWith(SEC_EVENTS_KEY_PREFIX)'), j(puts))
  }
  {
    // S2: 1 本の通信に 20 秒かかる相手。BIGF は 表・submissions・分割 2 本の 4 本が要る → 3 本目の後で 45 秒を越え、4 本目は取りに行かない
    const t = mk({ costMs: 20_000 })
    const r = await fetchSec8kRows('BIGF', '2026-01-01', t.deps)
    const failedKeys = [...t.store.entries()].filter(([, v]) => (v.payload as { failed?: boolean })?.failed === true).map(([k2]) => k2)
    check(`（S2）全体の締め切り（${FETCH_DEADLINE_MS / 1000} 秒）を過ぎたら残りを取りに行かず failed（通信 3 本で止まる）`,
      r.status === 'failed' && t.calls.length === 3 && FETCH_DEADLINE_MS === 45_000 && /締め切り/.test(r.status === 'failed' ? r.error : ''), j({ r, n: t.calls.length }))
    check('（S2）締め切り切れは失敗の控えに書かない（それまでに取れた 3 本は成功として控えてある）',
      failedKeys.length === 0 && t.store.has('sec|company_tickers') && t.store.has('sec|8k-items:CIK0000000001') && t.store.has('sec|8k-items:CIK0000000001-submissions-001.json') && !t.store.has('sec|8k-items:CIK0000000001-submissions-002.json'), j([...t.store.keys()]))
    const n = t.calls.length
    const r2 = await fetchSec8kRows('BIGF', '2026-01-01', t.deps)
    check('（S2）次の呼び出しは控えから続きを読み、残りの 1 本だけ取って ok', r2.status === 'ok' && t.calls.length === n + 1 && t.calls.at(-1)!.url.endsWith('-submissions-002.json') && r2.coveredFrom === '2019-01-01')
    const route = stripComments(read('app/api/stocks/[symbol]/sec-events/route.ts'))
    const md = Number(/export const maxDuration = (\d+)/.exec(route)?.[1])
    check(`（S2）締め切り ${FETCH_DEADLINE_MS / 1000} 秒は route の maxDuration（${md} 秒）より短い`, md > 0 && FETCH_DEADLINE_MS < md * 1000)
  }
  {
    const t = mk()
    const r = await fetchSec8kRows('BIGF', '2026-01-01', t.deps)
    const names = t.calls.map(c => c.url.split('/').pop())
    check('recent が足りない会社は分割ファイルを新しい順に読み、遡りがそろったら止める（2026-01-01 の 3 年＋40 日前まで → 2 本目まで・最後の分割ファイルまで読んだら coveredFrom はその始まり 2019-01-01＝0000-01-01 にしない）',
      r.status === 'ok' && j(names) === j(['company_tickers.json', 'CIK0000000001.json', 'CIK0000000001-submissions-001.json', 'CIK0000000001-submissions-002.json']) && r.coveredFrom === '2019-01-01' && r.rows.filter(x => x.items.includes('2.02')).length === 3, j({ names, r }))
    const t2 = mk()
    const r2 = await fetchSec8kRows('BIGF', '2028-02-01', t2.deps)
    check('遡りが足りた時点で止める（2028-02-01 なら 1 本目まで・coveredFrom は 1 本目の始まり）', r2.status === 'ok' && r2.coveredFrom === '2023-01-01' && t2.calls.length === 3)
    check('分割ファイルの控えの鍵は 8k-items:CIK…-submissions-001.json・読む上限は MAX_PAGES 本', t.store.has('sec|8k-items:CIK0000000001-submissions-001.json') && MAX_PAGES === 4)
  }
  {
    // 2026-11-10 オーナー決定 (b): CIK が変わって古い届出が今の CIK に無い会社（実測: XOM）。files が空・2.02 が少ない・いちばん古い届出が範囲より後 → null
    const young = { cik: '0000000002', filings: { recent: col([
      { form: '8-K', acc: '2026-10-31T11:00:00.000Z', items: '2.02,9.01', fd: '2026-10-31' },
      { form: '8-K', acc: '2026-08-01T11:00:00.000Z', items: '2.02,9.01', fd: '2026-08-01' },
      { form: '10-Q', acc: '2026-05-02T18:00:00.000Z', items: '', fd: '2026-05-02' },
      { form: '8-K', acc: '2026-05-01T11:00:00.000Z', items: '2.02,9.01', fd: '2026-05-01' },
      { form: '8-K', acc: '2025-01-31T11:00:00.000Z', items: '2.02', fd: '2025-01-31' },
    ]), files: [] } }
    const empty = { cik: '0000000003', filings: { recent: col([]), files: [] } }
    BODIES['https://data.sec.gov/submissions/CIK0000000002.json'] = young
    BODIES['https://data.sec.gov/submissions/CIK0000000003.json'] = empty
    ;(tickers as Record<number, unknown>)[2] = { cik_str: 2, ticker: 'YNG', title: 'Young CIK' }
    ;(tickers as Record<number, unknown>)[3] = { cik_str: 3, ticker: 'NONE', title: 'No filings' }
    const t = mk()
    const r = await getSecEarningsEvents('YNG', '2026-11-04', t.deps)
    check('（b）分割ファイルが無く、いちばん古い提出が 2025-01-31 の会社: coveredFrom は 2025-01-31（0000-01-01 にしない）・2.02 は4件',
      r.status === 'ok' && r.coveredFrom === '2025-01-31' && r.events.length === 4, j(r))
    // 純関数に渡すと、範囲（買った日の約3年前から）を覆えないので null
    const bars = weekdayBars(Date.UTC(2021, 0, 4), 1540, () => 100)
    const entryAt = Date.parse('2026-11-03T15:00:00Z')
    const inp: EarningsScenesInput = { bars, entryAt, events: r.status === 'ok' ? r.events : [], eventsFrom: r.status === 'ok' ? r.coveredFrom : '', holdDays: 2, holdSource: 'default' }
    check('（b）その一覧で数えると、範囲の始まりより後からしか届出が無いので null（最小で切らない答えでも null＝回数を少なく出さない）',
      bars.at(-1)!.time * 1000 > entryAt && earningsScenesOf(inp) === null && earningsScenesUncapped(inp) === null)
    check('（b・確かめ）同じ届出でも、一覧が古くからそろっている（coveredFrom 2000-01-01）なら最小で切らない答えは出る＝null の理由は遡りの不足',
      earningsScenesUncapped({ ...inp, eventsFrom: '2000-01-01' }) !== null)
    const r0 = await getSecEarningsEvents('NONE', '2026-11-04', t.deps)
    check('（b）提出が1件も無い会社: coveredFrom はどの日より後（9999-12-31）＝数えきれない扱い・純関数は null',
      r0.status === 'ok' && r0.coveredFrom === '9999-12-31' && earningsScenesUncapped({ ...inp, events: r0.status === 'ok' ? r0.events : [], eventsFrom: r0.status === 'ok' ? r0.coveredFrom : '' }) === null, j(r0))
    const io = stripComments(read('lib/review/scenes/sec-events-fetch.ts'))
    check("（b）取得口のソースに '0000-01-01'（全部そろっている）が無い", !io.includes("'0000-01-01'") && !io.includes('COVERED_ALL'))
  }
  {
    // legal-compliance 2026-11-10: SEC へ送る問い合わせに本人の買った日・取引を含めない（CIK で一覧を取るだけ）
    const seen: { url: string; headers: string; body: unknown; method: unknown }[] = []
    const wrap = (t: ReturnType<typeof mk>) => {
      const inner = t.deps.fetch
      t.deps.fetch = (async (url: string, init?: RequestInit) => {
        seen.push({ url: String(url), headers: JSON.stringify(init?.headers ?? {}), body: init?.body, method: init?.method })
        return inner(url, init)
      }) as typeof fetch
      return t
    }
    const befores = ['2026-07-30', '2026-01-01']
    const aaplUrls: string[] = []
    const problems: string[] = []
    for (const b of befores) {
      for (const sym of ['AAPL', 'BIGF']) {
        const t = wrap(mk())
        const from = seen.length
        const r = await getSecEarningsEvents(sym, b, t.deps)
        if (r.status !== 'ok') problems.push(`${sym} ${b}: ${r.status}`)
        if (sym === 'AAPL') aaplUrls.push(seen.slice(from).map(x => x.url).join(' '))
        for (const k of t.store.keys()) if (k.includes(b) || k.includes(b.replace(/-/g, ''))) problems.push(`控えの鍵に before: ${k}`)
      }
    }
    const pieces = befores.flatMap(b => [b, b.replace(/-/g, ''), b.slice(0, 7), 'before'])
    const leaks = seen.filter(x => pieces.some(p => x.url.includes(p) || x.headers.includes(p)))
    check(`SEC へ送る URL・ヘッダに before（買った日）が入らない（${seen.length} 本・ホストは sec.gov だけ・GET で本文なし）`,
      seen.length >= 10 && leaks.length === 0 && seen.every(x => /^https:\/\/(?:www|data)\.sec\.gov\//.test(x.url) && x.body === undefined && (x.method === undefined || x.method === 'GET')), j(leaks))
    check('SEC へ送るヘッダは User-Agent と Accept の2つだけ（連絡先のほかに記録の情報を載せない）',
      seen.every(x => j(Object.keys(JSON.parse(x.headers))) === j(['User-Agent', 'Accept'])))
    check('before を変えても AAPL で SEC に問い合わせる URL は同じ（ティッカー表と CIK の一覧だけ）・控えの鍵にも before が無い',
      aaplUrls.length === 2 && aaplUrls[0] === aaplUrls[1] && aaplUrls[0] === `https://www.sec.gov/files/company_tickers.json https://data.sec.gov/submissions/CIK${CIK}.json` && problems.length === 0, j({ aaplUrls, problems }))
    const io = stripComments(read('lib/review/scenes/sec-events-fetch.ts'))
    const fetchCalls = io.match(/\.fetch\([^\n]*\)/g) ?? []
    check('取得口のソースで SEC へ渡す fetch は1か所だけ（url と headers・cache・signal だけ）',
      fetchCalls.length === 1 && fetchCalls[0] === `.fetch(url, { headers, cache: 'no-store', signal: AbortSignal.timeout(wait) })` && /const headers = \{ 'User-Agent': `investsim \(\$\{s\.deps\.contactEmail\}\)`, Accept: 'application\/json' \}/.test(io), fetchCalls.join(' / '))
  }
  {
    const p = parse8kSubmissions(subs)
    check('parse8kSubmissions: 8-K と 8-K/A だけ・区分は配列・いちばん古い提出日は 8-K 以外も見る', !!p && p.rows.length === 6 && j(p.rows[0].items) === j(['2.02', '9.01']) && p.oldestFilingDate === '2015-10-05' && parse8kSubmissions({}) === null)
  }
}

async function routeChecks() {
  console.log('■ (13) API ルート')
  const ROUTE = 'app/api/stocks/[symbol]/sec-events/route.ts'
  const src = stripComments(read(ROUTE))
  check("runtime='nodejs'・params は Promise を await（history ルートと同じ形）", src.includes("export const runtime = 'nodejs'") && src.includes('params: Promise<{ symbol: string }>') && src.includes('await params'))
  check('クエリは before だけ読む・SEC_CONTACT_EMAIL を process.env から渡す・取得元のエラー本文を応答に載せない',
    (src.match(/searchParams\.get\(/g) ?? []).length === 1 && src.includes("searchParams.get('before')") && src.includes('process.env.SEC_CONTACT_EMAIL') && src.includes("error: 'fetch_failed'") && !/body\.error\s*}/.test(src.replace(/console\.error\([^)]*\)/g, '')))
  const { GET } = await import('../app/api/stocks/[symbol]/sec-events/route')
  const call = async (sym: string, qs: string) => {
    const res = await GET(new Request(`http://localhost/api/stocks/${encodeURIComponent(sym)}/sec-events${qs}`) as never, { params: Promise.resolve({ symbol: sym }) })
    return { status: res.status, body: await res.json(), cc: res.headers.get('Cache-Control') }
  }
  const bads = await Promise.all([
    call('AAPL', ''), call('AAPL', '?before=2026-1-1'), call('AAPL', '?before=2026-02-30'), call('AAPL', '?before=20260101'), call('AA PL', '?before=2026-01-01'), call('<script>', '?before=2026-01-01'), call('ABCDEFGHIJKLMNOP', '?before=2026-01-01'),
  ])
  check('形の違う before（無い・桁違い・実在しない日・区切りなし）と銘柄（空白・記号・長すぎ）は 400・no-store',
    bads.every(b => b.status === 400 && b.cc === 'no-store') && bads.slice(0, 4).every(b => b.body.error === 'bad_before') && bads.slice(4).every(b => b.body.error === 'bad_symbol'), j(bads.map(b => b.body)))
  const today = new Date().toISOString().slice(0, 10)
  const jp = await call('7203.T', `?before=${today}`)
  check('日本株は 200 で空（events: []）', jp.status === 200 && jp.body.status === 'empty' && j(jp.body.events) === '[]')
  check('（S3）成功の応答は Cache-Control: private, max-age=21600（買った日が URL に載るので共有の配信網に置かない）・ソースに public が無い',
    jp.cc === 'private, max-age=21600' && !/public/.test(src), String(jp.cc))
  // S1: 範囲（今日の5年前〜今日の翌日）。日付は今日から作る（日が経っても検査の意味が変わらない）
  const lo = yearsBefore(today, BEFORE_MAX_YEARS)
  const edges = await Promise.all([call('7203.T', `?before=${lo}`), call('7203.T', `?before=${daysAfter(today, 1)}`)])
  const outs = await Promise.all([call('AAPL', `?before=${daysAfter(lo, -1)}`), call('AAPL', `?before=${daysAfter(today, 2)}`), call('AAPL', '?before=1990-01-01'), call('AAPL', '?before=2999-12-31')])
  check(`（S1）before が今日の${BEFORE_MAX_YEARS}年前（${lo}）と今日の翌日（${daysAfter(today, 1)}）ちょうどは通る`, edges.every(e => e.status === 200), j(edges.map(e => e.body)))
  check('（S1）今日の5年前の前日・今日の2日後・1990 年・2999 年は 400 before_out_of_range・no-store（取りに行かない）',
    outs.every(o => o.status === 400 && o.body.error === 'before_out_of_range' && o.cc === 'no-store'), j(outs.map(o => o.body)))
  check('（S1）isBeforeInRange は today を引数で受ける（時計を持たない）: 2026-11-10 なら 2021-11-10〜2026-11-11',
    isBeforeInRange('2021-11-10', '2026-11-10') && !isBeforeInRange('2021-11-09', '2026-11-10') && isBeforeInRange('2026-11-11', '2026-11-10') && !isBeforeInRange('2026-11-12', '2026-11-10') &&
    !isBeforeInRange('2026-1-1', '2026-11-10') && !isBeforeInRange('2026-11-10', 'today') && isBeforeInRange('2024-02-29', '2026-11-10'))
  check('（S1）今日は route の中で時計から取る（取得口の isBeforeInRange の本体に Date.now・new Date() が無い）',
    /new Date\(\)\.toISOString\(\)\.slice\(0, 10\)/.test(src) && src.includes('isBeforeInRange(before, today)') &&
    !/Date\.now|new Date\(\s*\)/.test(/export function isBeforeInRange[\s\S]*?\n}/.exec(stripComments(read('lib/review/scenes/sec-events-fetch.ts')))?.[0] ?? 'Date.now'))
  const saved = process.env.SEC_CONTACT_EMAIL
  delete process.env.SEC_CONTACT_EMAIL
  const realFetch = globalThis.fetch
  let fetched = 0
  globalThis.fetch = (async () => { fetched++; throw new Error('通信してはいけない') }) as typeof fetch
  const origErr = console.error
  console.error = () => {}
  try {
    const noMail = await call('AAPL', `?before=${today}`)
    check('SEC_CONTACT_EMAIL が無ければ取得しない（通信 0 回）・502 fetch_failed・no-store', noMail.status === 502 && noMail.body.error === 'fetch_failed' && noMail.body.events === null && noMail.cc === 'no-store' && fetched === 0, j(noMail))
  } finally {
    console.error = origErr
    globalThis.fetch = realFetch
    if (saved !== undefined) process.env.SEC_CONTACT_EMAIL = saved
  }
}

function staticChecks() {
  console.log('■ (14) 縛り')
  const pure = stripComments(read('lib/review/report/sec-events.ts'))
  const hit = /Date\.now|Math\.random|new Date\(\s*\)|\bfetch\s*\(|process\.env|localStorage|supabase|Intl\.|from ['"]react/.exec(pure)?.[0]
  check('sec-events.ts: Date.now・Math.random・引数なしの new Date()・fetch・process.env・supabase・Intl・react が無い', !hit, hit)
  const io = stripComments(read('lib/review/scenes/sec-events-fetch.ts'))
  check('sec-events-fetch.ts: process.env を読まない（連絡先は差し込み）・sec.ts の部品と store の控えを import して使う',
    !io.includes('process.env') && /from '@\/lib\/review\/primary-sources\/sec'/.test(io) && /from '@\/lib\/review\/primary-sources\/store'/.test(io) && io.includes('isFetchSourceUrl') && io.includes('isFailedPayload') && io.includes('FAILED_CACHE_TTL_MS'))
  const ui: string[] = []
  const walkDir = (rel: string) => { for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) { const r = `${rel}/${e.name}`; if (e.isDirectory()) walkDir(r); else if (/\.(tsx?|jsx?)$/.test(e.name)) ui.push(r) } }
  walkDir('app'); walkDir('components')
  const used = ui.filter(f => read(f).includes('earningsScenesUncapped'))
  check(`検査専用の earningsScenesUncapped を app/**・components/**（${ui.length} ファイル）から呼ばない`, ui.length > 0 && used.length === 0, used.join(', '))
}

async function screenChecks() {
  const COMP = 'components/review-report/EarningsScenes.tsx'
  const sc = scenario(7, 2, 10)
  const rec = (symbol: string, shares: number, sold: number[], reason: string | null = '【見立て】売上が伸びているので買う。'): ReviewRecord => ({
    id: '00000000-0000-4000-8000-000000000002',
    symbol,
    name: '検査用',
    source: 'practice',
    entryAt: sc.entryAt,
    entryPrice: 100,
    shares,
    entryReason: reason,
    sells: sold.map((s, k) => ({ id: `s${k}`, exitAt: sc.entryAt + (k + 1) * 30 * DAY, exitPrice: 100, shares: s, exitReason: null })),
    seq: 1,
  })
  const secOk = { events: sc.events, coveredFrom: '2000-01-01', fetchedAt: '2026-11-10T06:00:00.000Z' }
  const closedUs = rec('AAPL', 10, [10])
  const entryDay = dayKey(sc.entryAt)

  console.log('■ (15) 画面の門（EarningsScenes.tsx）')
  {
    const syms = ['AAPL', 'aapl', ' MSFT ', 'BRK.B', 'BRK-B', '7203.T', '9983.t', '130A.T', '^GSPC', 'EURUSD=X', '', '1234', 'A', 'ABCDEFGHIJK', 'T', 'X.TO', 'GOOGL']
    const diff = syms.filter(s => isUsSymbol(s) !== (marketOf(s).kind === 'us'))
    check(`isUsSymbol は marketOf(symbol).kind === 'us' と同じ答え（${syms.length} 銘柄）`, diff.length === 0, diff.join(', '))
    check('ページは primary-sources/index.ts を import しない（取得口と控えを画面の束に連れてこない）', !/from '[^']*primary-sources/.test(stripComments(read(COMP))) && !/from '[^']*primary-sources(?:\/index)?'/.test(stripComments(read('app/review/[recordId]/page.tsx'))))
    check(`売り終えた米国株: URL は /api/stocks/AAPL/sec-events?before=${daysAfter(entryDay, 1)}（買った日の翌日・UTC の暦日。時刻は載せない）`, earningsEventsUrl({ show: true, record: closedUs }) === `/api/stocks/AAPL/sec-events?before=${daysAfter(entryDay, 1)}`)
    check('スイッチ off: 売り終えた米国株でも URL は null（通信しない）', earningsEventsUrl({ show: false, record: closedUs }) === null)
    check('保有中・一部売り: null', earningsEventsUrl({ show: true, record: rec('AAPL', 10, []) }) === null && earningsEventsUrl({ show: true, record: rec('AAPL', 10, [6]) }) === null && earningsEventsUrl({ show: true, record: rec('AAPL', 10, [3, 3]) }) === null)
    check('2回に分けて全部売った米国株: URL がある', earningsEventsUrl({ show: true, record: rec('AAPL', 10, [4, 6]) }) !== null)
    check('日本株・指数など SEC に無い銘柄: null（取りに行かない）', ['7203.T', '9983.T', '^GSPC'].every(s => earningsEventsUrl({ show: true, record: rec(s, 100, [100]) }) === null))
    check('銘柄は大文字にして URL の部品として符号化する', earningsEventsUrl({ show: true, record: rec(' brk.b ', 10, [10]) }) === `/api/stocks/BRK.B/sec-events?before=${daysAfter(entryDay, 1)}`)

    const gate = (r: ReviewRecord, o: Partial<{ show: boolean; bars: HistoricalBar[] | null; sec: typeof secOk | null }> = {}) =>
      earningsScenesForRecord({ show: o.show ?? true, record: r, bars: o.bars === undefined ? sc.bars : o.bars, sec: o.sec === undefined ? secOk : o.sec })
    const want = earningsScenesOf({ ...inputOf(sc), eventsFrom: '2000-01-01' })
    check(`前提: 検査用のシナリオ（k=2・届出 10）で節が出る（count=${want?.count ?? 'null'}）`, want !== null && want.daysSinceEvent === 2)
    check('売り終えた米国株: earningsScenesOf と同じ答え（予定の期間なし → default 20営業日）', j(gate(closedUs)) === j(want))
    check('スイッチ off・保有中・一部売り・日本株・日足なし・届出なし: null',
      gate(closedUs, { show: false }) === null && gate(rec('AAPL', 10, [])) === null && gate(rec('AAPL', 10, [6])) === null &&
        gate(rec('7203.T', 100, [100])) === null && gate(closedUs, { bars: null }) === null && gate(closedUs, { sec: null }) === null)
    check('届出の一覧の遡りが範囲に届かない（coveredFrom が新しい）: null', gate(closedUs, { sec: { ...secOk, coveredFrom: '2025-01-01' } }) === null)
    const w = gate(rec('AAPL', 10, [10], '【見立て】売上が伸びているので買う。4週間は持つ。'))
    const fw = entryFields('【見立て】売上が伸びているので買う。4週間は持つ。')
    check('予定の期間はレポートと同じ plannedHoldOf(entryFields(...))（「4週間」＝28日・written）', !!w && !!fw && plannedHoldOf(fw)?.days === 28 && w.holdSource === 'written' && w.holdDays === 28 && w.holdLabel === '4週間' &&
      j(w) === j(earningsScenesOf({ ...inputOf(sc, 28, 'written'), eventsFrom: '2000-01-01', holdLabel: '4週間' })))
    check('旧形式（見出しなし）の記録は期間を読まず default', gate(rec('AAPL', 10, [10], '3年は持つつもりで買う。'))?.holdSource === 'default')

    // 2026-11-10 点検 W1: 日付だけの過去の記録（source='past'・12:00Z で保存）は、その日の 09:30 ET に買ったとみなす
    const days: string[] = []
    for (let ms = Date.UTC(2015, 0, 1); ms < Date.UTC(2028, 0, 1); ms += DAY) days.push(dayKey(ms))
    const openBad = days.filter(d => { const o = easternOpenOf(d); if (o === null) return true; const e = intlEt(o); return e.day !== d || e.seconds !== ET_OPEN_SECONDS || dayKey(o) !== d })
    check(`easternOpenOf: 2015〜2027 年の ${days.length} 日すべてで Intl（America/New_York）の 09:30 と一致・UTC でも同じ暦日・形が違えば null`,
      openBad.length === 0 && ET_OPEN_SECONDS === 9.5 * 3600 && easternOpenOf('2025-1-1') === null && easternOpenOf('x') === null, openBad.slice(0, 3).join(', '))
    const base = scenario(21, 2, 10, false)
    /** idx 本目の足の日の 12:00Z に買った記録（source を選ぶ）と、その日の受付 hh:mm（UTC）の 2.02 を足した SEC の答え */
    const caseOf = (idx: number, source: 'past' | 'practice', accHourUtc: number | null, fetchedAt = '2026-11-10T06:00:00.000Z') => {
      const day = barDay(base.bars[idx])
      const entryAt = Date.parse(`${day}T12:00:00Z`)
      const r: ReviewRecord = { ...rec('AAPL', 10, [10]), source, entryAt, sells: [{ id: 's0', exitAt: entryAt + 30 * DAY, exitPrice: 100, shares: 10, exitReason: null }] }
      const extra: Sec8kEvent[] = accHourUtc === null ? [] : [{ form: '8-K', acceptanceDateTime: iso(Date.parse(`${day}T00:00:00Z`) + accHourUtc * H), items: ['2.02', '9.01'] }]
      const events = [...base.events, ...extra]
      const out = earningsScenesForRecord({ show: true, record: r, bars: base.bars, sec: { events, coveredFrom: '2000-01-01', fetchedAt } })
      return { day, entryAt, events, out, plain: (at: number, evs = events) => earningsScenesOf({ bars: base.bars, entryAt: at, events: evs, eventsFrom: '2000-01-01', holdDays: 20, holdSource: 'default' }) }
    }
    let summer = PRE
    while (easternOffsetHours(Date.parse(`${barDay(base.bars[summer])}T12:00:00Z`)) !== -4) summer++
    const winterCase = caseOf(PRE, 'past', 12.5)
    const summerCase = caseOf(summer, 'past', 12.5)
    check(`（前提）冬の日 ${winterCase.day} は 12:00Z＝07:00 ET・12:30Z＝07:30 ET／夏の日 ${summerCase.day} は 12:30Z＝08:30 ET`,
      intlEt(winterCase.entryAt).seconds === 7 * 3600 && intlEt(winterCase.entryAt + 0.5 * H).seconds === 7.5 * 3600 && intlEt(summerCase.entryAt + 0.5 * H).seconds === 8.5 * 3600)
    check('過去の記録（12:00Z）・冬時間 07:30 ET（12:30Z）の受付: 買う前の届出として引き金になり k=0・反応日は買った日',
      winterCase.out !== null && winterCase.out.daysSinceEvent === 0 && winterCase.out.eventDay === winterCase.day, j(core(winterCase.out)))
    check('夏時間でも同じ答え（08:30 ET の受付で k=0）・09:30 ET に買ったときの earningsScenesOf と同じ',
      summerCase.out !== null && summerCase.out.daysSinceEvent === 0 && j(summerCase.out) === j(summerCase.plain(easternOpenOf(summerCase.day)!)) &&
        j(winterCase.out) === j(winterCase.plain(easternOpenOf(winterCase.day)!)), j(core(summerCase.out)))
    const practiceCase = caseOf(PRE, 'practice', 12.5)
    check('source が past でない記録は今までどおり実際の時刻（12:00Z）で比べる: 12:30Z の受付は買った後なので引き金にならない（k=2）',
      practiceCase.out !== null && practiceCase.out.daysSinceEvent === 2 && j(practiceCase.out) === j(practiceCase.plain(practiceCase.entryAt)), j(core(practiceCase.out)))
    for (const [label, h] of [['取引時間中（15:00Z＝10:00 ET）', 15], ['引け後（21:30Z＝16:30 ET）', 21.5]] as const) {
      const c = caseOf(PRE, 'past', h)
      check(`過去の記録でも、09:30 ET より後の受付（${label}）は引き金にならない（その届出が無いときと同じ答え）`,
        c.out !== null && c.out.daysSinceEvent === 2 && j(c.out) === j(caseOf(PRE, 'past', null).out), j(core(c.out)))
    }
    const openMs = easternOpenOf(winterCase.day)!
    check('過去の記録でも、09:30 ET ちょうどの受付は「より前」でないので引き金にならない', caseOf(PRE, 'past', (openMs - Date.parse(`${winterCase.day}T00:00:00Z`)) / H).out?.daysSinceEvent === 2)

    // 2026-11-10 点検 S1: 控え（fetchedAt）が比べる時刻以前に作られていたら出さない
    check('控えの取得時点が比べる時刻（過去の記録は 09:30 ET）ちょうど・より前なら null、1ms 後なら出る・読めない時点も null',
      caseOf(PRE, 'past', 12.5, new Date(openMs).toISOString()).out === null && caseOf(PRE, 'past', 12.5, new Date(openMs - DAY).toISOString()).out === null &&
        caseOf(PRE, 'past', 12.5, new Date(openMs + 1).toISOString()).out !== null && caseOf(PRE, 'past', 12.5, 'x').out === null &&
        caseOf(PRE, 'practice', 12.5, new Date(winterCase.entryAt).toISOString()).out === null && caseOf(PRE, 'practice', 12.5, new Date(winterCase.entryAt + 1).toISOString()).out !== null)

    check('応答の読み方: ok だけ通す（empty・失敗・形が違うものは null）',
      j(earningsBodyOf({ status: 'ok', ...secOk })) === j(secOk) && earningsBodyOf({ status: 'empty', events: [], coveredFrom: null, fetchedAt: null }) === null &&
        earningsBodyOf({ events: null, error: 'fetch_failed' }) === null && earningsBodyOf({ status: 'ok', events: 'x', coveredFrom: '2000-01-01', fetchedAt: 'x' }) === null && earningsBodyOf(null) === null)
    const r502 = await readEarningsEvents(new Response(JSON.stringify({ events: null, error: 'fetch_failed' }), { status: 502 }))
    const r200 = await readEarningsEvents(new Response(JSON.stringify({ status: 'ok', ...secOk }), { status: 200 }))
    check('502 は null（何も書かずに節を出さない）・200 ok は中身', r502 === null && j(r200) === j(secOk))
    check('SEC の取得時点: ISO を ms に・読めなければ null（時刻を作らない）', secFetchedAtOf(secOk) === Date.UTC(2026, 10, 10, 6, 0) && secFetchedAtOf({ ...secOk, fetchedAt: 'x' }) === null && secFetchedAtOf(null) === null)
    const gsrc = stripComments(read(COMP))
    const body = gsrc.slice(gsrc.indexOf('export function isUsSymbol'), gsrc.indexOf('export function EarningsScenes('))
    check('門の関数（isUsSymbol〜secFetchedAtOf）に session／user／cookies／headers／auth／Date.now／process.env が無い・fetch は呼ばない（読むだけ）',
      body.length > 0 && !/session|\buser\b|cookies|headers|\bauth\b|Date\.now|process\.env|fetch\(/.test(body))
  }

  console.log('■ (16) スイッチ')
  {
    check('SHOW_EARNINGS_SCENES は false（最小回数は 10 に決まった＝2026-11-10。本番は E21 と 1b-2 の法務の条件の後）', SHOW_EARNINGS_SCENES === false)
    const feat = read('lib/features.ts')
    const line = /export const SHOW_EARNINGS_SCENES[^\n]*/.exec(feat)?.[0] ?? ''
    check('SHOW_EARNINGS_SCENES は boolean の直値（右辺に session 等が無い）・注釈に E21 と SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES',
      line === 'export const SHOW_EARNINGS_SCENES: boolean = false' && /E21/.test(feat.slice(feat.indexOf(line) - 900, feat.indexOf(line))) && feat.includes('SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES'))
    const page = stripComments(read('app/review/[recordId]/page.tsx'))
    check('ページの門は SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES（1b-1 の門を飛び越えない）', page.includes('const SHOW_EARNINGS = SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES'))
    // いまの値でページと同じ門に通し、差し込んだ fetch を数える（ページの効果と同じ形: URL が null なら fetch の前に戻る）
    const realFetch = globalThis.fetch
    let calls = 0
    globalThis.fetch = (async () => { calls++; throw new Error('通信してはいけない') }) as typeof fetch
    try {
      const show = SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES
      for (const r of [closedUs, rec('AAPL', 10, [4, 6]), rec('MSFT', 5, [5]), rec('7203.T', 100, [100]), rec('AAPL', 10, [])]) {
        const url = earningsEventsUrl({ show, record: r })
        if (!url) continue
        await fetch(url).catch(() => null)
      }
      check(`いまのスイッチ（${show}）では、売り終えた米国株の記録でも SEC の取得口への fetch が 0 回`, show === false && calls === 0, `calls=${calls}`)
      for (const s of [true, false]) {
        for (const sim of [true, false]) {
          const url = earningsEventsUrl({ show: sim && s, record: closedUs })
          if ((sim && s) !== (url !== null)) calls += 1000
        }
      }
      check('2つのスイッチの4通り: 両方 on のときだけ URL がある', calls === 0, `calls=${calls}`)
    } finally {
      globalThis.fetch = realFetch
    }
  }

  console.log('■ (17) 部品（EarningsScenes.tsx）と開発用ページ')
  {
    const raw = read(COMP)
    const c = stripComments(raw)
    const scenes = earningsScenesForRecord({ show: true, record: closedUs, bars: sc.bars, sec: secOk })!
    const barsAt = Date.UTC(2026, 10, 10, 5, 0)
    const html = renderToStaticMarkup(React.createElement(EarningsScenesView, { scenes, barsFetchedAt: barsAt, secFetchedAt: secFetchedAtOf(secOk) }))
    const rule = TEXT.earningsRuleText({ from: scenes.window.from, to: scenes.window.to, barCount: scenes.window.bars, holdDays: scenes.holdDays, holdSource: scenes.holdSource })
    check(`見出し「${TEXT.EARNINGS_HEADING}」（h2）・「あと」を含まない`, html.includes(`>${TEXT.EARNINGS_HEADING}</h2>`) && TEXT.EARNINGS_HEADING === '過去の業績の発表の届出では' && !TEXT.EARNINGS_HEADING.includes('あと'))
    const parts = [TEXT.earningsLeadText(scenes.daysSinceEvent), TEXT.earningsCompareText(scenes), rule, TEXT.earningsResultText(scenes), TEXT.SIMILAR_NOTE, TEXT.EARNINGS_NOTE, '日足: Yahoo Finance（取得 11/10 14:00）', '出来事: SEC EDGAR の 8-K（提出書類の区分 2.02）（取得 11/10 15:00）']
    check('位置の文・比べ方・決まりの全文・結果の文・常時の2文・出所2つ（日足と SEC）がそのまま出る', parts.every(t => html.includes(t)), parts.filter(t => !html.includes(t)).map(t => t.slice(0, 20)).join(' / '))
    const pos = parts.map(t => html.indexOf(t))
    const cnt = html.indexOf('data-earnings-counts')
    check('並び: 位置の文 → 比べ方 → 決まりの全文 → 結果の文 → 3つの数 → 常時の1文（SIMILAR_NOTE）→ 1b-2 の常時の1文（EARNINGS_NOTE）→ 日足の出所 → SEC の出所',
      pos.slice(0, 4).every((v, i) => i === 0 || v > pos[i - 1]) && pos[3] < cnt && cnt < pos[4] && pos[4] < pos[5] && pos[5] < pos[6] && pos[6] < pos[7])
    const notes = [...html.matchAll(/<p class="([^"]*)" data-earnings-note="([^"]*)">([^<]*)<\/p>/g)]
    const simRaw = stripComments(read('components/review-report/SimilarScenes.tsx'))
    const simNoteCls = /<p className="([^"]*)" data-similar-note=""/.exec(simRaw)?.[1]
    check('常時の2文はそれぞれ1回だけ・別の <p>・SIMILAR_NOTE の <p> の直後に EARNINGS_NOTE の <p>（間に何も無い）',
      notes.length === 2 && notes[0][3] === TEXT.SIMILAR_NOTE && notes[1][3] === TEXT.EARNINGS_NOTE && notes[1][2] === 'bias' &&
        html.split(TEXT.EARNINGS_NOTE).length === 2 && html.includes(`${TEXT.SIMILAR_NOTE}</p><p class="${notes[1][1]}" data-earnings-note="bias">`), j(notes.map(m => m.slice(1))))
    check('常時の2文は同じ class（同じ字の大きさ・同じ色）で、1b-1 の常時の1文とも同じ class（色や大きさの差を付けない）',
      notes.length === 2 && notes[0][1] === notes[1][1] && notes[0][1] === simNoteCls && notes[0][1] === 'text-caption text-muted max-w-[42rem]', j([notes.map(m => m[1]), simNoteCls]))
    check('部品のソースで EARNINGS_NOTE は条件の中に無い（三項・&& で出し分けない）', /\n\s*<p className="text-caption text-muted max-w-\[42rem\]" data-earnings-note="bias">\{EARNINGS_NOTE\}<\/p>/.test(c) && (c.match(/EARNINGS_NOTE/g) ?? []).length === 2)
    // 偏りで文を変えない: 同じ回数で上下の比だけ違う答えを描いて、数字を除けば同じ
    const flip = (u: number, d: number) => renderToStaticMarkup(React.createElement(EarningsScenesView, { scenes: { ...scenes, up: u, down: d, same: scenes.count - u - d }, barsFetchedAt: barsAt, secFetchedAt: secFetchedAtOf(secOk) })).replace(/\d+回/g, 'N回')
    check(`上下の比を変えて描いても（${scenes.count}/0/0・0/${scenes.count}/0・半々）、回数のほかは同じ HTML（偏りで文・常時の文を変えない）`,
      flip(scenes.count, 0) === flip(0, scenes.count) && flip(scenes.count, 0) === flip(Math.floor(scenes.count / 2), scenes.count - Math.floor(scenes.count / 2)) && flip(0, scenes.count).includes(TEXT.EARNINGS_NOTE))
    // 2つの節を囲む共通の見出しを作らない（ページで兄弟に並べるだけ）・外枠と見出しと札の class が同じ
    const pageSrc = read('app/review/[recordId]/page.tsx')
    const a = pageSrc.indexOf('{similar && <SimilarScenes')
    const b = pageSrc.indexOf('{earnings && <EarningsScenes')
    const between = stripComments(pageSrc.slice(a, b)).replace('{similar && <SimilarScenes scenes={similar} fetchedAt={quotedAt} />}', '').replace(/\{\s*\}/g, '').trim()
    check('ページ: 2つの節は兄弟に並ぶだけ（間に見出し・包む要素が無い）', a > 0 && b > a && between === '' && (stripComments(pageSrc).match(/<SimilarScenes\b/g) ?? []).length === 1 && (stripComments(pageSrc).match(/<EarningsScenes\b/g) ?? []).length === 1, between)
    const shell = (src: string, tag: string) => new RegExp(`<${tag}[^>]*className="([^"]*)"`).exec(src.slice(src.indexOf('return (')))?.[1]
    check('2つの節の外枠（section）・見出し（h2）・中の箱（div）の class が同じ（片方を目立たせない）',
      ['section', 'h2', 'div'].every(t => shell(c, t) !== undefined && shell(c, t) === shell(simRaw, t)) && (html.match(/<h2/g) ?? []).length === 1 && !/<h1|<h3/.test(html),
      ['section', 'h2', 'div'].map(t => `${shell(c, t)} | ${shell(simRaw, t)}`).join(' / '))
    const nulls = renderToStaticMarkup(React.createElement(EarningsScenesView, { scenes, barsFetchedAt: null, secFetchedAt: null }))
    check('時点が読めなければ両方とも「取得時点が分かりません」', nulls.includes('日足: Yahoo Finance（取得時点が分かりません）') && nulls.includes('出来事: SEC EDGAR の 8-K（提出書類の区分 2.02）（取得時点が分かりません）'))
    check('部品のソースに <details・<summary・Collapse・aria-expanded・hidden が無い（畳まない）', !/<details|<summary|Collapse|aria-expanded|\bhidden\b|open=/.test(c))
    check('描いた結果に <details・<summary が無い', !/<details|<summary/.test(html))
    const cells = [...html.matchAll(/<div[^>]*data-earnings-count="(up|down|same)"[^>]*>([\s\S]*?)<\/div>/g)]
    check('3つの数は 上 → 下 → 同じ の順', cells.map(m => m[1]).join(',') === 'up,down,same')
    const cls = (s: string, tag: string) => new RegExp(`<${tag}[^>]*class="([^"]*)"`).exec(s)?.[1] ?? ''
    check('3つの箱・札・数の class がそれぞれ同じ（字の大きさと色が同じ）',
      cells.length === 3 && new Set(cells.map(m => /class="([^"]*)"/.exec(m[0])?.[1])).size === 1 && new Set(cells.map(m => cls(m[2], 'dt'))).size === 1 && new Set(cells.map(m => cls(m[2], 'dd'))).size === 1)
    check('3つの数の中身は「上／下／同じ」と「N回」', cells.map(m => m[2].replace(/<[^>]+>/g, '|')).join(' ') === `|上||${scenes.up}回| |下||${scenes.down}回| |同じ||${scenes.same}回|`)
    const colorHits = [/--success/, /--danger/, /success/i, /danger/i, /\bgreen\b/i, /\bred\b/i, /#2F8A57/i, /#D2502C/i, /emerald|rose-|lime-|teal-/].map(re => re.exec(c)?.[0]).filter(Boolean)
    check('部品に緑・赤が無い（上下を色で示さない）', colorHits.length === 0, colorHits.join(' / '))
    check('部品のソースに「%」「％」の直書きが無い', !/[%％]/.test(c))
    check('描いた結果に「%」が無い（届出の決まりの全文にも区分の境目の % は無い）', !/[%％]/.test(html))
    check('部品にリンク・選ばせる欄が無い（<a・href・Link・<input・<select・<button・onClick）', !/<a\b|\bhref\b|\bLink\b|<input|<select|<button|onClick/.test(c))
    check('部品の描く側に銘柄名・記号を出さない（.symbol／.name を描かない）', !/\.symbol\b|\.name\b/.test(c.slice(c.indexOf('export function EarningsScenes('))))
    check('部品に動きが無い', !/useRevealOnce|transition|animate-|opacity-0|IntersectionObserver|requestAnimationFrame/.test(c))
    check('部品の文字は 12px 以上（text-[…px]・text-xs を使わない）', !/text-\[\d|text-xs\b|text-\[0\./.test(c))
    const plain = html.replace(/<[^>]+>/g, ' ')
    const bad = ['平均', '確率', '勝率', '傾向', '上がりやすい', '下がりやすい', 'あと', ...HABITS_FORBIDDEN_ALL].filter(w => plain.includes(w))
    check('描いた結果に「平均」「確率」「勝率」「傾向」「上がりやすい」「下がりやすい」「あと」と habits-forbidden の語が無い', bad.length === 0, bad.join(' / '))
    check('390px: 3列の格子（grid-cols-3）・文は折り返す（break-words）・横幅の固定（w-[…]・min-w-[…]・nowrap）が無い', c.includes('grid grid-cols-3') && c.includes('break-words') && !/(?<![\w-])w-\[\d|min-w-\[\d|whitespace-nowrap/.test(c))
    check('部品は earningsScenesOf を直接呼ぶのは門の関数の中だけ・検査専用の earningsScenesUncapped を使わない', !c.includes('earningsScenesUncapped') && (c.match(/earningsScenesOf\(/g) ?? []).length === 2)

    const dev = stripComments(read('app/dev/review-report/page.tsx'))
    const ev = dev.slice(dev.indexOf('async function earningsView'))
    const br = ev.indexOf("if (process.env.NODE_ENV !== 'production') {")
    check('開発用ページ: earningsView は NODE_ENV の分岐の中で getHistory（5y・allowMock: false）と getSecEarningsEvents（実物の SEC・既存の控え）を await import()',
      br >= 0 && ev.indexOf("await import('@/lib/market')") > br && ev.indexOf("await import('@/lib/review/scenes/sec-events-fetch')") > br &&
        ev.includes("getHistory(c.symbol, '5y', { allowMock: false })") && ev.includes('getSecEarningsEvents(c.symbol, daysAfter(c.entry, 1), { contactEmail })') && !ev.includes('getSecEarningsEvents(c.symbol, c.entry,') && !/cache\s*:/.test(ev))
    check('開発用ページ: 架空の 8-K・日足を作らない（seed・fixtures・acceptanceDateTime の直書き・mock が無い）', !/SEED_|seed\.|fixtures|mockGet|providers\/mock|acceptanceDateTime|items:\s*\[/.test(ev))
    check('開発用ページ: 連絡先は process.env.SEC_CONTACT_EMAIL・無ければ「取得できませんでした」で止まる', ev.includes('process.env.SEC_CONTACT_EMAIL || undefined') && ev.includes('8-K を取得できませんでした') && ev.includes("'SEC_CONTACT_EMAIL が未設定'"))
    check('開発用ページ: AAPL 2026-05-01（k=0）・2026-05-08（k=5）・2026-05-11（k=6）・KO の寄り前の受付の当日買い（2026-11-10）と日本株1件',
      ["symbol: 'AAPL', entry: '2026-05-01'", "symbol: 'AAPL', entry: '2026-05-08'", "symbol: 'AAPL', entry: '2026-05-11'", "symbol: 'KO', entry: '", "symbol: '7203.T'"].every(x => ev.includes(x)))
    check('開発用ページ: 出すかどうかはページと同じ earningsScenesForRecord（show: true）・earningsScenesOf を直接呼ばない',
      ev.includes('earningsScenesForRecord({ show: true, record, bars: b, sec })') && !ev.includes('earningsScenesOf('))
    check('開発用ページ: 区画の外枠に data-dev-earnings="DEV-EARNINGS-DO-NOT-SHIP"（similarView の文字列を使い回さない）',
      ev.includes('data-dev-earnings="DEV-EARNINGS-DO-NOT-SHIP"') && ev.indexOf('DEV-EARNINGS-DO-NOT-SHIP') > br && !ev.includes('DEV-SIMILAR-DO-NOT-SHIP'))
  }
}

;(async () => {
  await fetchChecks()
  await routeChecks()
  staticChecks()
  await screenChecks()
  console.log(`\n${passed} passed, ${failed} failed`)
  if (failed > 0) process.exit(1)
})()
