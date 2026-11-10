// 「過去の似た場面では、こうだった」（Phase 1b-1・2026-11-09・docs/review-redesign/PLAN-phase1b.md）の計算と文の検査。
//   $env:PATH = "C:\Program Files\nodejs;$env:PATH"; npx tsx scripts/check-review-similar.ts
//
// 見るもの（計画の「検査」節のうち 1b-1 の分。(1)〜(8) は計算・文、(9)〜(11) は画面の部品・ページ・保有中では出ないこと）:
//  (1) 同じ入力で同じ答え（日足を逆順・固定シードのシャッフル 30 通りでも）・同じ入力を 50 回で同一・入力を書き換えない
//  (2) 買った日以降の日足を全部書き換えても（値を変える・消す・足す）同じ答え
//  (3) 期間の終わりが買った日以降になる場面は 0 件（別に書いた素朴な数え方と突き合わせ、全場面の終わりが買った日より前・場面どうしが重ならない）
//  (4) up + down + same = count・戻り値のキーが決まった10（holdLabel を足した）で順も固定・騰落率や平均や終値を持たない
//  (5) 最小回数（MIN_SIMILAR_SCENES＝10）に1つ足りなければ null・ちょうどなら出る
//  (6) 文に「%」「平均」「上がりやすい」「下がりやすい」「確率」「勝率」「傾向」「あと」が無い
//      （例外: 規則の全文の「−5%以下／−5%〜+5%／+5%以上」と「±3% 以上」は規則そのものの説明なので、その2か所だけ取り除いてから見る）
//      ＋ scripts/lib/habits-forbidden.ts の語も無い・文が計画のまま（1か所の言い換えは text.ts の注釈）
//  (7) 期間の2通り（2026-11-09 点検の後）: default は「予定の期間が書かれていないので、20営業日で数えました。」と「20営業日後」、
//      written は「あなたが書いた予定の期間は「1か月」（30日）です。」と「30日後（休みの日なら次の営業日）」（本人の言葉 holdLabel を通す）
//  (8) 境目と欠損: ちょうど −5%・+5%・±3% の扱い／重複日・欠損値・0 以下の終値／範囲の頭が足りなければ null／期間の値が不正なら null
//
//  (9)  節を出す条件（2026-11-09 後半）: components/review-report/SimilarScenes.tsx の similarScenesForRecord（ページと開発用ページが使う）が
//       売り終えた記録だけで出し、保有中・一部売り・スイッチ off・日足なし・最小未満では null。SHOW_SIMILAR_SCENES は false の直値
//  (10) 部品: 見出し・規則の全文・結果の文・常時の1文・出所が畳まれず（details／summary が無い）そのまま出る。3つの数は 上→下→同じ・同じ class。
//       緑・赤の色・「%」の直書き・リンク・選ばせる欄・動きが無い。字は 12px 以上。390px で崩れない形（3列の格子・折り返し）
//  (11) ページ: fetch は既存の3本＋決算発表の届出（1b-2・2026-11-10）の1本だけ（似た場面のための新しい取得が無い）・既に取った bars を渡す・
//       null なら描かない・置く位置。1b-2 の1本はスイッチが off なら URL が null で呼ばない（動きは check-review-sec-events.ts (16)）。
//       開発用ページ: 似た場面の区画は実データ（getHistory・5y・allowMock: false）で、見本の合成の日足を読まない
//  (12) 日付の境目（reviewer S1）: 日本時間の早朝の買い・米国株の引け後の買い。いまの UTC の暦日の扱いのまま、現挙動で固定
//  (13) 手計算の例（reviewer S4）: 30本の日足で場面が3個。期待値（基準日・count・up/down/same）を直書き（素朴な数え方とは別）
//
// 検査用の日足はこのファイルの中で決定的に作る（乱数は固定シード）。これは検査の入力であって、画面に出すデータではない（原則9）。
// 実ネットワーク不要。

import fs from 'fs'
import path from 'path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { BIG_MOVE_PCT } from '../lib/review/base-rates'
import { dayKey } from '../lib/review/report/outcome'
import { DEFAULT_HOLD_DAYS, MIN_SIMILAR_SCENES, SEARCH_YEARS, TREND_BARS, TREND_THRESHOLD_PCT, sceneRuleAt, sceneRuleKey, similarScenesOf, similarScenesUncapped, type SimilarScenesInput } from '../lib/review/report/similar'
import * as TEXT from '../lib/review/report/text'
import type { SimilarScenes } from '../lib/review/report/types'
import { HABITS_FORBIDDEN_ALL } from './lib/habits-forbidden'
import type { HistoricalBar } from '../types'
import type { ReviewRecord } from '../lib/review/record'
import { SHOW_SIMILAR_SCENES } from '../lib/features'
import { entryFields, plannedHoldOf } from '../lib/review/report/score'
import { parsePlannedHold } from '../lib/review/planned-hold'
import { SimilarScenes as SimilarScenesView, similarScenesForRecord } from '../components/review-report/SimilarScenes'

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

// ── 検査用の日足（決定的） ─────────────────────────────────────────────────────
const DAY = 86_400_000
/** 固定シードの乱数（mulberry32） */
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
/** startMs（00:00 UTC）から平日だけ n 本。終値は close(i) */
function weekdayBars(startMs: number, n: number, close: (i: number) => number): HistoricalBar[] {
  const out: HistoricalBar[] = []
  for (let d = 0; out.length < n; d++) {
    const ms = startMs + d * DAY
    const dow = new Date(ms).getUTCDay()
    if (dow === 0 || dow === 6) continue
    const c = close(out.length)
    out.push({ time: Math.floor(ms / 1000), open: c, high: c, low: c, close: c, volume: 1000 })
  }
  return out
}
/** 乱歩の終値（1日 ±2.5% 前後、ときどき ±4%）。最後の flatTail 本は ±0.1% に抑えて基準日を「−5%〜+5%・±3%未満」に寄せる */
function walkCloses(seed: number, n: number, flatTail = 25): (i: number) => number {
  const r = rng(seed)
  const xs: number[] = []
  let c = 1000
  for (let i = 0; i < n; i++) {
    const tail = i >= n - flatTail
    const big = !tail && r() < 0.08
    const step = tail ? (r() - 0.5) * 0.002 : big ? (r() < 0.5 ? -0.04 : 0.04) : (r() - 0.5) * 0.05
    c = Math.max(1, Math.round(c * (1 + step) * 100) / 100)
    xs.push(c)
  }
  return i => xs[i]
}

/** 2021-01-04（月）00:00 UTC から 4 年ぶんの平日（約 1043 本）＋買った日以降 120 本 */
const START = Date.UTC(2021, 0, 4)
const PRE = 1043
const POST = 120
function series(seed: number, flatTail = 25): { bars: HistoricalBar[]; entryAt: number } {
  const f = walkCloses(seed, PRE + POST, flatTail)
  // flatTail は買った日の直前に置きたいので、PRE 本目までを乱歩＋平ら、その後は別の乱歩
  const g = walkCloses(seed + 1000, POST, 0)
  const bars = weekdayBars(START, PRE + POST, i => (i < PRE ? f(i + POST) : g(i - PRE)))
  // 買った日 = PRE 本目の足の日の 10:00 UTC（その日の足は「買った日以降」）
  const entryAt = bars[PRE].time * 1000 + 10 * 3_600_000
  return { bars, entryAt }
}
const barDay = (b: HistoricalBar) => dayKey(b.time * 1000)
const shuffle = <T,>(xs: readonly T[], r: () => number) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]] } return a }

/**
 * 素朴な数え方（突き合わせ用・別に書く）。最小回数で切らず、場面の一覧を返す。
 * 計算の本体と同じ規則を、添え字ではなく日付の文字列で素直に書き下す。
 */
function naive(input: SimilarScenesInput): { baseDate: string; scenes: { start: string; end: string; dir: 'up' | 'down' | 'same' }[] } | null {
  const entryDay = dayKey(input.entryAt)
  const ok = input.bars.filter(b => Number.isFinite(b.time) && Number.isFinite(b.close) && b.close > 0)
  const days = new Map<string, HistoricalBar>()
  for (const b of ok) { const k = barDay(b); const h = days.get(k); if (!h || b.time > h.time || (b.time === h.time && b.close > h.close)) days.set(k, b) }
  const all = [...days.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).filter(([d]) => d < entryDay)
  if (all.length === 0) return null
  const baseDate = all[all.length - 1][0]
  const [y, m, d] = baseDate.split('-').map(Number)
  const from = new Date(Date.UTC(y - SEARCH_YEARS, m - 1, d)).toISOString().slice(0, 10)
  if (all[0][0] > from) return null
  const w = all.filter(([d]) => d >= from).map(([d, b]) => ({ d, c: b.close }))
  const cls = (i: number) => {
    if (i < TREND_BARS) return null
    const t = ((w[i].c - w[i - TREND_BARS].c) / w[i - TREND_BARS].c) * 100
    const p = ((w[i].c - w[i - 1].c) / w[i - 1].c) * 100
    const tr = t <= -TREND_THRESHOLD_PCT + 1e-9 ? 'down' : t >= TREND_THRESHOLD_PCT - 1e-9 ? 'up' : 'flat'
    return `${tr}|${Math.abs(p) >= BIG_MOVE_PCT - 1e-9 ? 'big' : 'calm'}`
  }
  const key = cls(w.length - 1)
  if (!key) return null
  const scenes: { start: string; end: string; dir: 'up' | 'down' | 'same' }[] = []
  let nextFrom = ''
  for (let i = 0; i < w.length - 1; i++) {
    if (w[i].d < nextFrom || cls(i) !== key) continue
    let e = -1
    if (input.holdSource === 'default') e = i + input.holdDays < w.length ? i + input.holdDays : -1
    else {
      const [yy, mm, dd] = w[i].d.split('-').map(Number)
      const dl = new Date(Date.UTC(yy, mm - 1, dd) + input.holdDays * DAY).toISOString().slice(0, 10)
      e = w.findIndex((x, k) => k > i && x.d >= dl)
    }
    if (e < 0) break
    scenes.push({ start: w[i].d, end: w[e].d, dir: w[e].c > w[i].c ? 'up' : w[e].c < w[i].c ? 'down' : 'same' })
    nextFrom = w[e].d
  }
  return { baseDate, scenes }
}

const base = series(7)
const IN: SimilarScenesInput = { bars: base.bars, entryAt: base.entryAt, holdDays: DEFAULT_HOLD_DAYS, holdSource: 'default' }
const OUT = similarScenesOf(IN)

// ═════════════════════════════════════════════════════════════════════════════
console.log('■ (0) 前提: 検査用の日足で節が出る')
{
  check(`検査用の日足（シード 7）で答えが出る（count=${OUT?.count ?? 'null'}・ruleKey=${OUT?.ruleKey ?? '-'}）`, OUT !== null)
  check('基準日 = 買った日より前の最後の足の日', OUT?.baseDate === barDay(base.bars[PRE - 1]))
  check(`範囲の終わり = 基準日・範囲の頭は基準日の ${SEARCH_YEARS} 年前の同じ日以後`, !!OUT && OUT.window.to === OUT.baseDate && OUT.window.from >= `${Number(OUT.baseDate.slice(0, 4)) - SEARCH_YEARS}${OUT.baseDate.slice(4)}`)
  check('定数: 20営業日・±5%・3年・既定の期間 20 営業日・最小 10 回・±3% は base-rates.ts の BIG_MOVE_PCT',
    TREND_BARS === 20 && TREND_THRESHOLD_PCT === 5 && SEARCH_YEARS === 3 && DEFAULT_HOLD_DAYS === 20 && MIN_SIMILAR_SCENES === 10 && BIG_MOVE_PCT === 3)
}

console.log('■ (1) 同じ入力で同じ答え')
{
  const want = j(OUT)
  check('日足を逆順にしても同じ', j(similarScenesOf({ ...IN, bars: [...IN.bars].reverse() })) === want)
  const r = rng(42)
  let same = true
  for (let k = 0; k < 30; k++) if (j(similarScenesOf({ ...IN, bars: shuffle(IN.bars, r) })) !== want) { same = false; break }
  check('日足を固定シードで 30 回シャッフルしても同じ', same)
  check('同じ入力を 50 回で同一', Array.from({ length: 50 }, () => j(similarScenesOf(IN))).every(x => x === want))
  const copy = j(IN.bars)
  similarScenesOf({ ...IN, bars: [...IN.bars].reverse() })
  similarScenesOf(IN)
  check('入力の日足を書き換えない', j(IN.bars) === copy)
  check('written の期間でも逆順・シャッフルで同じ', (() => {
    const w = { ...IN, holdDays: 28, holdSource: 'written' as const }
    const a = j(similarScenesOf(w))
    return j(similarScenesOf({ ...w, bars: [...w.bars].reverse() })) === a && j(similarScenesOf({ ...w, bars: shuffle(w.bars, rng(3)) })) === a
  })())
}

console.log('■ (2) 買った日以降の日足を全部書き換えても同じ答え')
{
  const want = j(OUT)
  const entryDay = dayKey(IN.entryAt)
  const isAfter = (b: HistoricalBar) => barDay(b) >= entryDay
  const r = rng(99)
  const rewritten = IN.bars.map(b => (isAfter(b) ? { ...b, close: Math.round(r() * 100000) / 100 + 0.01 } : b))
  check('買った日以降の終値をすべて乱数に書き換えても同じ', j(similarScenesOf({ ...IN, bars: rewritten })) === want)
  // 空振りでないことの確かめ: 同じ書き換えを買った日より前の足にすると答えが変わる
  const r2 = rng(99)
  const rewrittenBefore = IN.bars.map(b => (!isAfter(b) ? { ...b, close: Math.round(r2() * 100000) / 100 + 0.01 } : b))
  check('（確かめ）同じ書き換えを買った日より前の足にすると答えが変わる', j(similarScenesOf({ ...IN, bars: rewrittenBefore })) !== want)
  check('買った日以降の足をすべて消しても同じ',j(similarScenesOf({ ...IN, bars: IN.bars.filter(b => !isAfter(b)) })) === want)
  const extra = weekdayBars(IN.bars[IN.bars.length - 1].time * 1000 + DAY, 500, i => 1 + i * 13)
  check('買った日以降に 500 本足しても同じ', j(similarScenesOf({ ...IN, bars: [...IN.bars, ...extra] })) === want)
  // 買った日の足そのもの（同じ日の 00:00 UTC）は基準日にしない
  const entryBar = IN.bars[PRE]
  check('買った日と同じ暦日の足は基準日にならない（買った日の 00:00 の足があっても基準日は前の営業日）', OUT?.baseDate !== barDay(entryBar) && barDay(entryBar) === entryDay)
  const wr = { ...IN, holdDays: 28, holdSource: 'written' as const }
  const wWant = j(similarScenesOf(wr))
  check('written の期間でも、買った日以降を書き換えて同じ', j(similarScenesOf({ ...wr, bars: rewritten })) === wWant && j(similarScenesOf({ ...wr, bars: IN.bars.filter(b => !isAfter(b)) })) === wWant)
}

console.log('■ (3) 期間の終わりが買った日以降の場面は 0 件（素朴な数え方と突き合わせ）')
{
  const bad: string[] = []
  let compared = 0
  let shown = 0
  for (let seed = 1; seed <= 40; seed++) {
    for (const [holdDays, holdSource] of [[20, 'default'], [10, 'default'], [28, 'written'], [45, 'written'], [7, 'written']] as const) {
      const s = series(seed, seed % 2 === 0 ? 25 : 0)
      const input: SimilarScenesInput = { bars: s.bars, entryAt: s.entryAt, holdDays, holdSource }
      const got = similarScenesOf(input)
      const ref = naive(input)
      compared++
      if (!ref) { if (got !== null) bad.push(`seed ${seed}/${holdSource}${holdDays}: 素朴=null・本体=${got.count}`); continue }
      const entryDay = dayKey(s.entryAt)
      if (ref.scenes.some(sc => sc.end >= entryDay)) bad.push(`seed ${seed}: 素朴な数え方で買った日以降に終わる場面`)
      for (let k = 1; k < ref.scenes.length; k++) if (ref.scenes[k].start < ref.scenes[k - 1].end) bad.push(`seed ${seed}: 場面が重なる`)
      if (ref.scenes.some(sc => sc.start === ref.baseDate)) bad.push(`seed ${seed}: 基準日を数えた`)
      const n = ref.scenes.length
      const want = n < MIN_SIMILAR_SCENES ? null : {
        count: n,
        up: ref.scenes.filter(x => x.dir === 'up').length,
        down: ref.scenes.filter(x => x.dir === 'down').length,
        same: ref.scenes.filter(x => x.dir === 'same').length,
      }
      const g = got === null ? null : { count: got.count, up: got.up, down: got.down, same: got.same }
      if (j(g) !== j(want)) bad.push(`seed ${seed}/${holdSource}${holdDays}: 本体=${j(g)} 素朴=${j(want)}`)
      if (got) shown++
    }
  }
  check(`40 シード × 5 通りの期間（${compared} 件・うち節が出た ${shown} 件）で、本体と素朴な数え方の回数が一致し、どの場面も買った日より前に終わり重ならない`, bad.length === 0 && shown > 20, bad.slice(0, 5).join(' / '))

  // 狙った形: 終値がずっと同じ → 毎日が「−5%〜+5%・±3%未満」。範囲の本数 N のとき、場面の始まりは 20, 40, …、終わりが N−1（基準日）以下のものだけ
  const flat = weekdayBars(START, PRE + POST, () => 500)
  const fIn: SimilarScenesInput = { bars: flat, entryAt: flat[PRE].time * 1000, holdDays: 20, holdSource: 'default' }
  const f = similarScenesOf(fIn)
  const N = f?.window.bars ?? 0
  check(`終値が一定: 回数 = floor((N − 1 − 20) / 20)（N=${N}・期間の終わりが基準日を越える場面を数えない）・全部「同じ」`,
    !!f && f.count === Math.floor((N - 1 - TREND_BARS) / 20) && f.same === f.count && f.up === 0 && f.down === 0 && f.ruleKey === 'flat|calm')
}

console.log('■ (4) 3つの数がそろう・キーが固定')
{
  const KEYS = ['window', 'ruleKey', 'baseDate', 'count', 'up', 'down', 'same', 'holdDays', 'holdSource', 'holdLabel']
  check(`戻り値のキーは ${KEYS.join('・')} の順で、それだけ`, !!OUT && j(Object.keys(OUT)) === j(KEYS))
  check('window のキーは from・to・bars だけ', !!OUT && j(Object.keys(OUT.window)) === j(['from', 'to', 'bars']))
  check('up + down + same = count（シード 7）', !!OUT && OUT.up + OUT.down + OUT.same === OUT.count)
  let all = true
  for (let seed = 1; seed <= 40; seed++) {
    const s = series(seed)
    const g = similarScenesOf({ bars: s.bars, entryAt: s.entryAt, holdDays: 20, holdSource: 'default' })
    if (g && (g.up + g.down + g.same !== g.count || ![g.up, g.down, g.same].every(n => Number.isInteger(n) && n >= 0))) all = false
  }
  check('up + down + same = count（40 シード）・どれも 0 以上の整数', all)
  const flatText = j(OUT)
  check('騰落率・平均・終値・割合を持たない（pct・avg・mean・return・close・ratio の語がキーに無い）', !/pct|avg|mean|return|close|ratio|rate/i.test(flatText.replace(/"(?:ruleKey|baseDate)":"[^"]*"/g, '')) && OUT?.holdLabel === null)
}

console.log('■ (5) 最小回数')
{
  // 終値が一定の日足で、範囲の本数 N から回数が floor((N−21)/H) と決まる。回数がちょうど 10 と 9 になる期間 H を探す
  const flat = weekdayBars(START, PRE + POST, () => 500)
  const input = (h: number): SimilarScenesInput => ({ bars: flat, entryAt: flat[PRE].time * 1000, holdDays: h, holdSource: 'default' })
  const refCount = (h: number) => naive(input(h))?.scenes.length ?? -1
  let h10 = -1
  let h9 = -1
  for (let h = 1; h < 200; h++) {
    const c = refCount(h)
    if (c === MIN_SIMILAR_SCENES && h10 < 0) h10 = h
    if (c === MIN_SIMILAR_SCENES - 1 && h9 < 0) h9 = h
  }
  const at10 = h10 > 0 ? similarScenesOf(input(h10)) : null
  check(`ちょうど ${MIN_SIMILAR_SCENES} 回（期間 ${h10} 営業日）なら出る`, h10 > 0 && at10 !== null && at10.count === MIN_SIMILAR_SCENES)
  check(`1つ足りない ${MIN_SIMILAR_SCENES - 1} 回（期間 ${h9} 営業日）なら null`, h9 > 0 && similarScenesOf(input(h9)) === null)
  // 乱歩の日足でも: 素朴な数え方が 9 回のものは null、10 回のものは出る（40 シード×いくつかの期間から拾う）
  let saw9 = false
  let saw10 = false
  let ok = true
  for (let seed = 1; seed <= 20; seed++) for (let h = 20; h <= 90; h += 2) {
    const s = series(seed)
    const inp: SimilarScenesInput = { bars: s.bars, entryAt: s.entryAt, holdDays: h, holdSource: 'default' }
    const n = naive(inp)?.scenes.length ?? 0
    const g = similarScenesOf(inp)
    if (n === MIN_SIMILAR_SCENES - 1) { saw9 = true; if (g !== null) ok = false }
    if (n === MIN_SIMILAR_SCENES) { saw10 = true; if (g === null || g.count !== n) ok = false }
  }
  check(`乱歩の日足でも 9 回は null・10 回は出る（9 回の例 ${saw9 ? 'あり' : 'なし'}・10 回の例 ${saw10 ? 'あり' : 'なし'}）`, ok && saw9 && saw10)
}

console.log('■ (6) 文に「%」「平均」「上がりやすい」「下がりやすい」「確率」「勝率」「傾向」「あと」が無い')
function ruleArgs(s: SimilarScenes): TEXT.SimilarRuleTextArgs {
  return { baseDate: s.baseDate, from: s.window.from, to: s.window.to, barCount: s.window.bars, holdDays: s.holdDays, holdSource: s.holdSource }
}
{
  const WORDS = ['%', '％', '平均', '上がりやすい', '下がりやすい', '確率', '勝率', '傾向', 'あと']
  // 例外（規則の全文の中の、規則そのものの説明の2か所だけ）。数を出す文（結果・期間・出所・常時の1文）には例外を当てない
  const RULE_EXCEPTIONS = [
    `「−${TREND_THRESHOLD_PCT}%以下／−${TREND_THRESHOLD_PCT}%〜+${TREND_THRESHOLD_PCT}%／+${TREND_THRESHOLD_PCT}%以上」`,
    `±${BIG_MOVE_PCT}% 以上`,
  ]
  check('例外は規則の全文の2か所だけ（「−5%以下／−5%〜+5%／+5%以上」と「±3% 以上」）', RULE_EXCEPTIONS.length === 2 && RULE_EXCEPTIONS[0] === '「−5%以下／−5%〜+5%／+5%以上」' && RULE_EXCEPTIONS[1] === '±3% 以上')
  const strip = (s: string) => RULE_EXCEPTIONS.reduce((t, e) => t.split(e).join(''), s)
  const samples: SimilarScenes[] = [
    OUT!,
    { ...OUT!, holdDays: 182, holdSource: 'written', holdLabel: '半年' },
    { ...OUT!, holdDays: 30, holdSource: 'written', holdLabel: '1か月' },
    { ...OUT!, holdDays: 30, holdSource: 'written', holdLabel: null },
    { ...OUT!, count: 10, up: 10, down: 0, same: 0 },
    { ...OUT!, count: 37, up: 0, down: 37, same: 0 },
  ]
  const rules = samples.map(s => TEXT.similarRuleText(ruleArgs(s)))
  const others = [
    ...samples.map(s => TEXT.similarResultText(s)),
    ...samples.map(s => TEXT.similarHoldSentence(s)),
    ...samples.map(s => TEXT.similarHoldSpanText(s)),
    ...samples.map(s => TEXT.similarCompareDayText(s)),
    TEXT.SIMILAR_NOTE,
    TEXT.similarSourceText(Date.UTC(2026, 10, 9, 6, 0)),
    TEXT.similarSourceText(null),
  ]
  check('規則の全文は例外の2か所を含む（例外が空振りしていない）', rules.every(r => RULE_EXCEPTIONS.every(e => r.includes(e))))
  const bad = [...rules.map(strip), ...others].flatMap(s => WORDS.filter(w => s.includes(w)).map(w => `「${s.slice(0, 30)}…」: ${w}`))
  check('規則の全文（例外を除いて）・結果の文・期間の文・常時の1文・出所に禁止の語が無い', bad.length === 0, bad.join(' / '))
  const bad2 = [...rules, ...others].flatMap(s => HABITS_FORBIDDEN_ALL.filter(w => s.includes(w)).map(w => `「${s.slice(0, 30)}…」: ${w}`))
  check('scripts/lib/habits-forbidden.ts の語も無い', bad2.length === 0, bad2.join(' / '))
  check('常時の1文「過去に起きた回数で、この先の値動きを示すものではありません。」', TEXT.SIMILAR_NOTE === '過去に起きた回数で、この先の値動きを示すものではありません。')
  check('出所「日足: Yahoo Finance（取得 11/9 15:00）」（日本時間）', TEXT.similarSourceText(Date.UTC(2026, 10, 9, 6, 0)) === '日足: Yahoo Finance（取得 11/9 15:00）')
  check('出所の時点が読めなければ時刻を作らない', TEXT.similarSourceText(null) === '日足: Yahoo Finance（取得時点が分かりません）')
  // 規則の全文（2026-11-09 点検の後の形。言い換えの理由は text.ts の注釈）
  const ruleHead =
    '似た場面の決め方（決まった規則で数えています。同じ日足からは、毎回同じ答えになります）: あなたが買った日の前の営業日（12/30）を基準にしました。' +
    '(1) その日までの20営業日で、終値が「−5%以下／−5%〜+5%／+5%以上」のどれだったか、(2) その日の終値が前日の終値から ±3% 以上動いたかどうか、の2つが基準の日と同じ日を、同じ銘柄の日足から探しました。' +
    '探した範囲は 2021-12-30〜2024-12-30（日足 1,045本。すべてあなたが買った日より前）です。'
  const ruleArgsFixed = { baseDate: '2024-12-30', from: '2021-12-30', to: '2024-12-30', barCount: 1045 }
  const gotRuleD = TEXT.similarRuleText({ ...ruleArgsFixed, holdDays: 20, holdSource: 'default' })
  check('規則の全文（default）が決めた文のまま', gotRuleD === ruleHead +
    '1つ当てはまったら、その日から20営業日が過ぎるまで、次の場面は数えません。' +
    '20営業日後が買った日か、それより後になる場面は数えません。', gotRuleD)
  const gotRuleW = TEXT.similarRuleText({ ...ruleArgsFixed, holdDays: 30, holdSource: 'written' })
  check('規則の全文（written 30日）が決めた文のまま', gotRuleW === ruleHead +
    '1つ当てはまったら、その日から予定の期間（30日）が過ぎるまで、次の場面は数えません。' +
    '30日後（休みの日なら次の営業日）が買った日か、それより後になる場面は数えません。', gotRuleW)
  check('規則の全文に「同じ記録には毎回同じ答え」が無く「同じ日足からは、毎回同じ答え」がある（日足は約5年しか取れず、買って約2年を過ぎると節が消えるため・reviewer W2）',
    [gotRuleD, gotRuleW].every(r => !r.includes('同じ記録には') && r.includes('同じ日足からは、毎回同じ答えになります')))
  const gotResW = TEXT.similarResultText({ count: 12, up: 5, down: 6, same: 1, holdDays: 30, holdSource: 'written', holdLabel: '1か月' })
  check('結果の文（written・本人の言葉あり）', gotResW ===
    '似た場面は12回。あなたが書いた予定の期間は「1か月」（30日）です。それぞれの日の終値と、30日後（休みの日なら次の営業日）の終値を比べると、上が5回、下が6回、同じが1回でした。', gotResW)
  const gotResD = TEXT.similarResultText({ count: 12, up: 5, down: 6, same: 1, holdDays: 20, holdSource: 'default', holdLabel: null })
  check('結果の文（default）', gotResD ===
    '似た場面は12回。予定の期間が書かれていないので、20営業日で数えました。それぞれの日の終値と、20営業日後の終値を比べると、上が5回、下が6回、同じが1回でした。', gotResD)
  check('結果の文（written・本人の言葉が無い）は日数だけ', TEXT.similarResultText({ count: 12, up: 5, down: 6, same: 1, holdDays: 30, holdSource: 'written', holdLabel: null }).includes('あなたが書いた予定の期間は30日です。それぞれの日の終値と、30日後'))
  check('ねじれた形「ので、20営業日が過ぎた」「過ぎた最初の日」がどの文にも無い（reviewer 2026-11-09）',
    [gotRuleD, gotRuleW, gotResW, gotResD, ...rules, ...samples.map(x => TEXT.similarResultText(x))].every(t => !t.includes('ので、20営業日が') && !t.includes('過ぎた最初の日')))
}

console.log('■ (7) 予定の期間の2通り')
{
  const D = { holdDays: DEFAULT_HOLD_DAYS, holdSource: 'default' as const, holdLabel: null }
  check('default の期間の文「予定の期間が書かれていないので、20営業日で数えました。」・比べる日「20営業日後」・長さ「20営業日」',
    TEXT.similarHoldSentence(D) === '予定の期間が書かれていないので、20営業日で数えました。' && TEXT.similarCompareDayText(D) === '20営業日後' && TEXT.similarHoldSpanText(D) === '20営業日')
  check('default の結果の文にその期間の文と「20営業日後の終値」が出る', !!OUT && OUT.holdSource === 'default' && TEXT.similarResultText(OUT).includes('予定の期間が書かれていないので、20営業日で数えました。それぞれの日の終値と、20営業日後の終値'))
  const W = { holdDays: 182, holdSource: 'written' as const, holdLabel: '半年' }
  check('written の期間の文「あなたが書いた予定の期間は「半年」（182日）です。」・比べる日「182日後（休みの日なら次の営業日）」',
    TEXT.similarHoldSentence(W) === 'あなたが書いた予定の期間は「半年」（182日）です。' && TEXT.similarCompareDayText(W) === '182日後（休みの日なら次の営業日）' && TEXT.similarHoldSpanText(W) === '予定の期間（182日）')
  // 本人の言葉は written のときだけ通る。default では捨てる・空白だけなら null
  const lw = similarScenesOf({ ...IN, holdDays: 28, holdSource: 'written', holdLabel: '4週間' })
  const ld = similarScenesOf({ ...IN, holdLabel: '4週間' })
  const lb = similarScenesOf({ ...IN, holdDays: 28, holdSource: 'written', holdLabel: '  ' })
  check('holdLabel は written のときだけ答えに入る（default では null・空白だけなら null・数え方は変わらない）',
    lw?.holdLabel === '4週間' && ld?.holdLabel === null && lb?.holdLabel === null && !!lw && !!lb && lw.count === lb.count && j(ld) === j(OUT))
  // 比べる日の言い方が計算と一致する: default は i+20 本目（20営業日後の当日）。終値一定でない形で、場面ごとの終わりの足を素朴な数え方と比べる
  {
    const ref = naive(IN)
    const ends = ref?.scenes.map(sc => {
      const bi = IN.bars.findIndex(b => barDay(b) === sc.start)
      return IN.bars.findIndex(b => barDay(b) === sc.end) - bi
    }) ?? []
    check('default の比べる日は「20営業日後」＝その日から20本あとの足（祝日の無い日足で、どの場面も終わりの足まで20本）', ends.length > 0 && ends.every(n => n === DEFAULT_HOLD_DAYS), j(ends.slice(0, 5)))
    // written: 終わりの日が休みの日（土日）なら次の営業日
    const wIn: SimilarScenesInput = { ...IN, holdDays: 30, holdSource: 'written' }
    const wRef = naive(wIn)
    const okW = (wRef?.scenes ?? []).every(sc => {
      const [y, m, d] = sc.start.split('-').map(Number)
      const target = new Date(Date.UTC(y, m - 1, d) + 30 * DAY)
      const dow = target.getUTCDay()
      const want = new Date(target.getTime() + (dow === 6 ? 2 : dow === 0 ? 1 : 0) * DAY).toISOString().slice(0, 10)
      return sc.end === want
    })
    check('written 30日の比べる日は「30日後（休みの日なら次の営業日）」（土日なら次の月曜）', (wRef?.scenes.length ?? 0) > 0 && okW)
  }
  // 祝日の無い検査用の日足では、28 暦日 ＝ 平日 20 本。written 28 日と default 20 営業日は同じ回数になる
  const w28 = similarScenesOf({ ...IN, holdDays: 28, holdSource: 'written' })
  check('written は暦日で数える（祝日の無い日足で 28 暦日 = 20 営業日と同じ回数・holdSource は written のまま）',
    !!w28 && !!OUT && w28.count === OUT.count && w28.up === OUT.up && w28.down === OUT.down && w28.holdSource === 'written' && w28.holdDays === 28)
}

console.log('■ (8) 境目・欠損・範囲の頭・不正な期間')
{
  // sceneRuleAt の境目: 21 本（20 本前と比べる）
  const mk = (past: number, prev: number, cur: number) => weekdayBars(START, 21, i => (i === 20 ? cur : i === 19 ? prev : past))
  const rule = (past: number, prev: number, cur: number) => { const r = sceneRuleAt(mk(past, prev, cur), 20); return r ? sceneRuleKey(r) : null }
  check('ちょうど +5% は up・ちょうど −5% は down（境目を含む）', rule(100, 105, 105) === 'up|calm' && rule(100, 95, 95) === 'down|calm')
  check('+4.99% と −4.99% は flat（両端を含まない）', rule(100, 104.99, 104.99) === 'flat|calm' && rule(100, 95.01, 95.01) === 'flat|calm')
  check('前日比ちょうど +3%・−3% は big、+2.99% は calm', rule(100, 100, 103) === 'flat|big' && rule(100, 100, 97) === 'flat|big' && rule(100, 100, 102.99) === 'flat|calm')
  check('20 本前が無い足は区分しない', sceneRuleAt(mk(100, 100, 100), 19) === null)

  const want = j(OUT)
  // 重複: 同じ日に time の小さい別の値の足を足しても、time の大きいほうが残る
  // 足は 00:00 UTC なので、同じ暦日のまま time を後ろへずらした足を「大きいほう」にする
  const dup = IN.bars.flatMap((b, i) => (i % 7 === 0 ? [{ ...b, time: b.time + 7200 }, { ...b, time: b.time + 3600, close: b.close * 3 }] : [b]))
  check('同じ暦日の足が2本あれば time の大きいほうを残す（小さいほうの値に引きずられない）', j(similarScenesOf({ ...IN, bars: dup })) === want)
  const dupSame = IN.bars.flatMap((b, i) => (i % 11 === 0 ? [{ ...b, close: b.close / 2 }, b] : [b]))
  const dupSameRev = IN.bars.flatMap((b, i) => (i % 11 === 0 ? [b, { ...b, close: b.close / 2 }] : [b]))
  check('同じ time の重複は close の大きいほう（入れる順に依らない）', j(similarScenesOf({ ...IN, bars: dupSame })) === want && j(similarScenesOf({ ...IN, bars: dupSameRev })) === want)
  // 欠損: 既にある日に NaN・0・負の終値の足を重ねても捨てられる
  const junk = IN.bars.flatMap((b, i) => (i % 13 === 0 ? [b, { ...b, time: b.time + 60, close: i % 2 ? NaN : 0 }, { ...b, time: b.time + 120, close: -5 }] : [b]))
  check('NaN・0・負の終値の足は捨てる（同じ日の正しい足が使われる）', j(similarScenesOf({ ...IN, bars: junk })) === want)
  const noTime = [...IN.bars, { time: NaN, open: 1, high: 1, low: 1, close: 1, volume: 1 }]
  check('time が数でない足は捨てる', j(similarScenesOf({ ...IN, bars: noTime })) === want)
  // 欠損の足を捨てると、その日は営業日に数えない（素朴な数え方と一致する）
  const holes = IN.bars.map((b, i) => (i % 17 === 0 && i < PRE ? { ...b, close: NaN } : b))
  const hIn = { ...IN, bars: holes }
  const hRef = naive(hIn)
  const hGot = similarScenesOf(hIn)
  check('欠損の足は営業日に数えない（素朴な数え方と一致）', !!hRef && (hRef.scenes.length < MIN_SIMILAR_SCENES ? hGot === null : hGot?.count === hRef.scenes.length))

  // 範囲の頭: 3年前の同じ日以前の足が無ければ null。ちょうどその日の足があれば出る
  const s = OUT!
  const fromDay = `${Number(s.baseDate.slice(0, 4)) - SEARCH_YEARS}${s.baseDate.slice(4)}`
  const cutAfter = IN.bars.filter(b => barDay(b) > fromDay)
  check(`範囲の頭（${fromDay}）以前の足が無ければ null`, similarScenesOf({ ...IN, bars: cutAfter }) === null)
  // 範囲の頭の日が休みの日でも、その日以前の最後の足が1本あれば覆えている（その足は範囲に入らない）
  const lastOnOrBefore = barDay([...IN.bars].reverse().find(b => barDay(b) <= fromDay)!)
  const cutAt = IN.bars.filter(b => barDay(b) >= lastOnOrBefore)
  check(`範囲の頭の日（${fromDay}）以前の最後の足（${lastOnOrBefore}）から始まる日足なら出て、答えは同じ`, j(similarScenesOf({ ...IN, bars: cutAt })) === want)
  // 範囲の頭の日に足がある場合（月曜 2024-01-08 に買った記録 → 基準日 2024-01-05 → 範囲の頭 2021-01-05（火））。終値一定の日足で見る
  const flat2 = weekdayBars(START, PRE + POST, () => 500)
  const monIdx = flat2.findIndex(b => barDay(b) === '2024-01-08')
  const monIn: SimilarScenesInput = { bars: flat2, entryAt: flat2[monIdx].time * 1000 + 10 * 3_600_000, holdDays: 20, holdSource: 'default' }
  const monAll = similarScenesOf(monIn)
  const monCut = similarScenesOf({ ...monIn, bars: flat2.filter(b => barDay(b) >= '2021-01-05') })
  const monShort = similarScenesOf({ ...monIn, bars: flat2.filter(b => barDay(b) >= '2021-01-06') })
  check('範囲の頭の日（2021-01-05）に足があれば、その足から始まる日足で覆えていて答えは同じ・1日遅れて始まる日足なら null',
    monIdx > 0 && monAll !== null && monAll.baseDate === '2024-01-05' && monAll.window.from === '2021-01-05' && j(monCut) === j(monAll) && monShort === null, j(monAll))
  check('範囲より古い足を足しても減らしても答えが同じ（範囲は買った日から固定）', j(similarScenesOf({ ...IN, bars: IN.bars.filter(b => barDay(b) >= '2021-06-01') })) === want)

  check('日足が空・買った日より前の足が無ければ null', similarScenesOf({ ...IN, bars: [] }) === null && similarScenesOf({ ...IN, entryAt: IN.bars[0].time * 1000 }) === null)
  check('期間が 0・負・小数・NaN なら null', [0, -1, 1.5, NaN].every(h => similarScenesOf({ ...IN, holdDays: h }) === null))
  check('買った日が数でなければ null', similarScenesOf({ ...IN, entryAt: NaN }) === null)
  // 休みの日に買った: 基準日は直前の金曜（買った日より前の最後の足）
  let k = PRE - 1
  while (new Date(IN.bars[k].time * 1000).getUTCDay() !== 5) k--
  const fri = barDay(IN.bars[k])
  const satEntry = IN.bars[k].time * 1000 + DAY + 5 * 3_600_000
  const satIn = { ...IN, entryAt: satEntry }
  const sat = similarScenesOf(satIn)
  check(`土曜（${dayKey(satEntry)}）に買った記録の基準日は前の金曜（${fri}）`,
    new Date(satEntry).getUTCDay() === 6 && naive(satIn)?.baseDate === fri && (sat === null || sat.baseDate === fri))
}

// ── 画面の部品・ページ・開発用ページ（Phase 1b-1 の後半・2026-11-09）──────────────────────────────
const ROOT = process.cwd()
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
/** 注釈を落とす。文字列の中の // は残す（check-review-report.ts と同じ） */
function stripComments(src: string): string {
  let out = ''
  let i = 0
  while (i < src.length) {
    const c = src[i]
    const n = src[i + 1]
    if (c === '"' || c === "'" || c === '`') {
      out += c; i++
      while (i < src.length && src[i] !== c) {
        if (src[i] === '\\') { out += src[i]; i++ }
        out += src[i] ?? ''; i++
      }
      out += src[i] ?? ''; i++
      continue
    }
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (c === '/' && n === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue }
    out += c; i++
  }
  return out
}
const COMP_FILE = 'components/review-report/SimilarScenes.tsx'
const PAGE_FILE = 'app/review/[recordId]/page.tsx'
const DEV_FILE = 'app/dev/review-report/page.tsx'

console.log('■ (9) 節を出す条件（similarScenesForRecord・ページと開発用ページが同じ関数を使う）')
{
  const rec = (shares: number, sold: number[], reason: string | null = '【見立て】売上が伸びているので買う。'): ReviewRecord => ({
    id: '00000000-0000-4000-8000-000000000001',
    symbol: 'TEST',
    name: '検査用',
    source: 'practice',
    entryAt: IN.entryAt,
    entryPrice: 100,
    shares,
    entryReason: reason,
    sells: sold.map((s, k) => ({ id: `s${k}`, exitAt: IN.entryAt + (k + 1) * 30 * DAY, exitPrice: 100, shares: s, exitReason: null })),
    seq: 1,
  })
  const gate = (r: ReviewRecord, o: Partial<{ show: boolean; bars: HistoricalBar[] | null }> = {}) =>
    similarScenesForRecord({ show: o.show ?? true, record: r, bars: o.bars === undefined ? IN.bars : o.bars })
  check('前提: 検査用の日足で節が出る（OUT が null でない）', OUT !== null)
  check('売り終えた記録（1回で全部）: similarScenesOf と同じ答え（予定の期間なし → default 20営業日）', j(gate(rec(10, [10]))) === j(OUT))
  check('売り終えた記録（2回に分けて全部）: 出る', j(gate(rec(10, [4, 6]))) === j(OUT))
  check('保有中（売っていない）: null', gate(rec(10, [])) === null)
  check('一部売り（残り 4株）: null', gate(rec(10, [6])) === null && gate(rec(10, [3, 3])) === null)
  check('表示スイッチ off: 売り終えた記録でも null', gate(rec(10, [10]), { show: false }) === null)
  check('日足が null（まだ無い・取れなかった）: null', gate(rec(10, [10]), { bars: null }) === null)
  const w28 = gate(rec(10, [10], '【見立て】売上が伸びているので買う。4週間は持つ。'))
  check('予定の期間あり（「4週間は持つ」＝28日）: written・holdDays 28・本人の言葉「4週間」で数える', !!w28 && w28.holdSource === 'written' && w28.holdDays === 28 && w28.holdLabel === '4週間' &&
    j(w28) === j(similarScenesOf({ ...IN, holdDays: 28, holdSource: 'written', holdLabel: '4週間' })))
  // reviewer W4: 予定の期間はレポートと同じ読み方（score.ts の plannedHoldOf(entryFields(...))）。ページの parsePlannedHold(全文) とは食い違う記録で確かめる
  {
    // (a) 見出しの無い旧形式: 全文読みなら「3年」、レポートの読み方では読まない → default
    const legacy = '3年は持つつもりで買う。'
    // (b) 【見立て】と【降りる条件】で期間が違う: 全文読みは「決められない」で null、レポートの読み方は【降りる条件】を先に読む → 「4週間」
    const twoSpans = '【見立て】半年は持つ。\n【降りる条件】4週間は持つ。'
    const a = gate(rec(10, [10], legacy))
    const b = gate(rec(10, [10], twoSpans))
    const fa = entryFields(legacy)
    const fb = entryFields(twoSpans)
    check('予定の期間はレポートと同じ plannedHoldOf(entryFields(...)) で読む（旧形式は全文読みでは3年でも default・二つ書いた記録は全文読みでは読めなくても【降りる条件】の4週間）',
      parsePlannedHold(legacy)?.days === 1095 && fa === null && a?.holdSource === 'default' && j(a) === j(OUT) &&
      parsePlannedHold(twoSpans) === null && !!fb && plannedHoldOf(fb)?.days === 28 && b?.holdSource === 'written' && b.holdDays === 28 && b.holdLabel === '4週間',
      `a=${a?.holdSource}/${a?.holdDays} b=${b?.holdSource}/${b?.holdDays}/${b?.holdLabel}`)
  }
  check('回数が最小未満なら null（範囲の頭が足りない日足）', gate(rec(10, [10]), { bars: IN.bars.slice(400) }) === null)
  check('lib/features.ts の SHOW_SIMILAR_SCENES は false（本番は弁護士確認 E21 の後）', SHOW_SIMILAR_SCENES === false)
  const feat = read('lib/features.ts')
  const featLine = /export const SHOW_SIMILAR_SCENES[^\n]*/.exec(feat)?.[0] ?? ''
  check('SHOW_SIMILAR_SCENES は boolean の直値（右辺に session／user／cookies／headers／auth が無い）・注釈に E21', featLine === 'export const SHOW_SIMILAR_SCENES: boolean = false' && /E21/.test(feat.slice(Math.max(0, feat.indexOf(featLine) - 800), feat.indexOf(featLine))))
  const gateSrc = stripComments(read(COMP_FILE))
  const fnBody = gateSrc.slice(gateSrc.indexOf('export function similarScenesForRecord'), gateSrc.indexOf('export function SimilarScenes('))
  check('similarScenesForRecord の中に session／user／cookies／headers／auth／Date.now／fetch が無い', fnBody.length > 0 && !/session|\buser\b|cookies|headers|\bauth\b|Date\.now|fetch\(/.test(fnBody))
  check('similarScenesForRecord は plannedHoldOf(entryFields(g.record.entryReason)) で期間を読み、parsePlannedHold を使わない・引数に期間を受けない',
    fnBody.includes('entryFields(g.record.entryReason)') && fnBody.includes('plannedHoldOf(f)') && !gateSrc.includes('parsePlannedHold') && !gateSrc.includes('plannedHoldDays'))
}

console.log('■ (10) 部品（components/review-report/SimilarScenes.tsx）')
{
  const raw = read(COMP_FILE)
  const c = stripComments(raw)
  const scenes = OUT!
  const at = Date.UTC(2026, 10, 9, 6, 0)
  const html = renderToStaticMarkup(React.createElement(SimilarScenesView, { scenes, fetchedAt: at }))
  const rule = TEXT.similarRuleText(ruleArgs(scenes))
  check('見出し「過去の似た場面では」（h2）', html.includes(`>${TEXT.SIMILAR_HEADING}</h2>`) && TEXT.SIMILAR_HEADING === '過去の似た場面では')
  check('規則の全文・結果の文・常時の1文・出所と時点がそのまま出る', html.includes(rule) && html.includes(TEXT.similarResultText(scenes)) && html.includes(TEXT.SIMILAR_NOTE) && html.includes('日足: Yahoo Finance（取得 11/9 15:00）'))
  check('時点が読めなければ「取得時点が分かりません」', renderToStaticMarkup(React.createElement(SimilarScenesView, { scenes, fetchedAt: null })).includes('日足: Yahoo Finance（取得時点が分かりません）'))
  // 畳まない: details／summary／開閉の部品が部品のソースにも描いた結果にも無い
  check('部品のソースに <details・<summary・Collapse・aria-expanded・hidden が無い（畳まない）', !/<details|<summary|Collapse|aria-expanded|\bhidden\b|open=/.test(c))
  check('描いた結果に <details・<summary が無い（常時の1文・規則の全文・出所が畳みの中に入りようがない）', !/<details|<summary/.test(html))
  // 3つの数: 固定の順・同じ class
  const cells = [...html.matchAll(/<div[^>]*data-similar-count="(up|down|same)"[^>]*>([\s\S]*?)<\/div>/g)]
  check('3つの数は 上 → 下 → 同じ の順（data-similar-count）', cells.map(m => m[1]).join(',') === 'up,down,same' && TEXT.SIMILAR_COUNT_ORDER.join(',') === 'up,down,same')
  const cls = (s: string, tag: string) => new RegExp(`<${tag}[^>]*class="([^"]*)"`).exec(s)?.[1] ?? ''
  check('3つの箱・札・数の class がそれぞれ同じ（字の大きさと色が同じ）',
    cells.length === 3 && new Set(cells.map(m => /class="([^"]*)"/.exec(m[0])?.[1])).size === 1 && new Set(cells.map(m => cls(m[2], 'dt'))).size === 1 && new Set(cells.map(m => cls(m[2], 'dd'))).size === 1)
  check('3つの数の中身は「上／下／同じ」と「N回」', cells.map(m => m[2].replace(/<[^>]+>/g, '|')).join(' ') === `|上||${scenes.up}回| |下||${scenes.down}回| |同じ||${scenes.same}回|`, cells.map(m => m[2]).join(' / '))
  // 色: 緑・赤（成否・損益の色）を使わない。上下を色で示さない（§6-4）
  const colorHits = [/--success/, /--danger/, /success/i, /danger/i, /\bgreen\b/i, /\bred\b/i, /#2F8A57/i, /#D2502C/i, /emerald|rose-|lime-|teal-/].map(re => re.exec(c)?.[0]).filter(Boolean)
  check('部品に緑・赤（--success・--danger・success・danger・green・red・#2F8A57・#D2502C・emerald・rose 等）が無い', colorHits.length === 0, colorHits.join(' / '))
  check('部品のソースに「%」「％」の直書きが無い（規則の % は text.ts の規則の全文だけから来る）', !/[%％]/.test(c))
  check('部品にリンク・選ばせる欄が無い（<a・href・Link・<input・<select・<button・onClick）', !/<a\b|\bhref\b|\bLink\b|<input|<select|<button|onClick/.test(c))
  check('部品に銘柄名・記号を出さない（scenes 以外に symbol／name を描かない）', !/\.symbol\b|\.name\b/.test(c.slice(c.indexOf('export function SimilarScenes('))))
  check('部品に動きが無い（useRevealOnce・transition・animate-・opacity-0・IntersectionObserver を使わない）', !/useRevealOnce|transition|animate-|opacity-0|IntersectionObserver|requestAnimationFrame/.test(c))
  check('部品の文字は 12px 以上（text-caption 以上・text-[…px] や text-xs を使わない）', !/text-\[\d|text-xs\b|text-\[0\./.test(c))
  check('平均・割合・騰落率を描かない（描いた結果に「平均」「確率」「勝率」「傾向」「上がりやすい」「下がりやすい」が無い）', !/平均|確率|勝率|傾向|上がりやすい|下がりやすい/.test(html))
  const outside = html.split(rule).join('')
  check('規則の全文の外に「%」が無い（3つの数・結果の文・常時の1文・出所）', !/[%％]/.test(outside))
  const hits = HABITS_FORBIDDEN_ALL.filter(w => outside.replace(/<[^>]+>/g, '').includes(w))
  check('描いた結果（規則の全文の外）に habits-forbidden の語が無い', hits.length === 0, hits.join(' / '))
  check('新しい文の定数（見出し・札・回数）に禁止の語が無い', [TEXT.SIMILAR_HEADING, ...Object.values(TEXT.SIMILAR_COUNT_LABEL), TEXT.similarCountText(12)].every(s => !/[%％]|平均|確率|勝率|傾向|あと/.test(s) && HABITS_FORBIDDEN_ALL.every(w => !s.includes(w))))
  check('390px: 3つの数は3列の格子（grid-cols-3）・文は折り返す（break-words）・横幅の固定（w-[…]・min-w-[…]・nowrap）を持たない（上限の max-w は可）', c.includes('grid grid-cols-3') && c.includes('break-words') && !/(?<![\w-])w-\[\d|min-w-\[\d|whitespace-nowrap/.test(c))
}

console.log('■ (11) ページ（app/review/[recordId]/page.tsx）と開発用ページ')
{
  const raw = read(PAGE_FILE)
  const p = stripComments(raw)
  const fetches = [...p.matchAll(/fetch\(([^,)]*)/g)].map(m => m[1].trim())
  // 2026-11-10 Phase 1b-2: 決算発表の届出の1本（secUrl）を足したので4本。似た場面（1b-1）のための取得は今も無い
  check(`ページの fetch は4本だけ（日足 /history?period=5y・一次情報の GET と POST・決算発表の届出 secUrl）。似た場面（1b-1）のための新しい取得が無い（実測: ${fetches.join(' ／ ')}）`,
    fetches.length === 4 && fetches[0].includes('/history?period=5y') && fetches[1] === 'url' && fetches[2] === 'url' && fetches[3] === 'secUrl' && !/similar/i.test(fetches.join(' ')))
  check('4本目（secUrl）は earningsEventsUrl({ show: SHOW_EARNINGS, record }) だけから作る・SHOW_EARNINGS は SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES・URL が null なら fetch の前に戻る（スイッチ off なら増えない）',
    p.includes('const SHOW_EARNINGS = SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES') && p.includes('const secUrl = record ? earningsEventsUrl({ show: SHOW_EARNINGS, record }) : null') &&
      (p.match(/secUrl\s*=/g) ?? []).length === 1 && /useEffect\(\(\) => \{\s*if \(!secUrl\) return\s*let alive = true\s*fetch\(secUrl\)/.test(p) &&
      !p.includes('sec-events') && /import \{[^}]*\bSHOW_EARNINGS_SCENES\b[^}]*\} from '@\/lib\/features'/.test(p) && !/SHOW_EARNINGS_SCENES\s*=/.test(p))
  check('決算発表の届出の節（1b-2）は「過去の似た場面では」の直後・一次情報の前・null なら描かない・同じ bars と日足の時点を使う',
    p.indexOf('<SimilarScenes') < p.indexOf('<EarningsScenes') && p.indexOf('<EarningsScenes') < p.indexOf('<PrimarySources') && (p.match(/<EarningsScenes\b/g) ?? []).length === 1 &&
      p.slice(p.indexOf('<SimilarScenes'), p.indexOf('<EarningsScenes')).replace(/\{\s*\}/g, '').replace(/<SimilarScenes[^>]*\/>\}/, '').trim() === '{earnings &&' &&
      p.includes('{earnings && <EarningsScenes scenes={earnings} barsFetchedAt={quotedAt} secFetchedAt={secFetchedAtOf(secBody)} />}') &&
      p.includes('earningsScenesForRecord({ show: SHOW_EARNINGS, record, bars, sec: secBody })') && !p.includes('earningsScenesOf'))
  check('ページは similarScenesForRecord に SHOW_SIMILAR_SCENES・record・既に取った bars を渡すだけ（予定の期間はページの parsePlannedHold の値を渡さない・reviewer W4）',
    p.includes('similarScenesForRecord({ show: SHOW_SIMILAR_SCENES, record, bars })') && !p.includes('plannedHoldDays') &&
      p.includes("const bars = figure === 'loading' ? null : figure.bars") && p.indexOf("const bars = figure === 'loading'") < p.indexOf('similarScenesForRecord('))
  check('ページは similar が null なら描かない（{similar && <SimilarScenes …}）・時点は日足の応答の Date ヘッダ（quotedAt）', p.includes('{similar && <SimilarScenes scenes={similar} fetchedAt={quotedAt} />}') && (p.match(/<SimilarScenes\b/g) ?? []).length === 1)
  check('ページは similarScenesOf を直接呼ばない（条件の関数を通す）・「あと」の回数を書かない', !p.includes('similarScenesOf') && !/あと\s*\{|あと\d+回|あと◯回/.test(p))
  check('置く位置: 「起きたことの頻度」の後・一次情報（PrimarySources）と「あなたの記録の数字」の前',
    p.indexOf('>起きたことの頻度<') > 0 && p.indexOf('>起きたことの頻度<') < p.indexOf('<SimilarScenes') && p.indexOf('<SimilarScenes') < p.indexOf('<PrimarySources') && p.indexOf('<SimilarScenes') < p.indexOf('>あなたの記録の数字<'))
  check('ページの SHOW_SIMILAR_SCENES は lib/features から import（ページで値を作らない）', /import \{[^}]*\bSHOW_SIMILAR_SCENES\b[^}]*\} from '@\/lib\/features'/.test(p) && !/SHOW_SIMILAR_SCENES\s*=/.test(p))

  const dRaw = read(DEV_FILE)
  const d = stripComments(dRaw)
  const sv = d.slice(d.indexOf('async function similarView'))
  check('開発用ページ: similarView は NODE_ENV !== \'production\' の分岐の中で lib/market の getHistory を await import()・5y・allowMock: false',
    /async function similarView[\s\S]*?if \(process\.env\.NODE_ENV !== 'production'\) \{\s*const \{ getHistory \} = await import\('@\/lib\/market'\)/.test(d) && sv.includes("getHistory(c.symbol, '5y', { allowMock: false })"))
  check('開発用ページ: 似た場面の区画は見本の合成の日足（SEED_BARS）・seed を読まない（架空の日足を出さない＝原則9）', sv.length > 0 && !/SEED_|seed\.|fixtures|mockGet|providers\/mock/.test(sv))
  check('開発用ページ: 出すかどうかはページと同じ similarScenesForRecord で決める', sv.includes('similarScenesForRecord(') && !sv.includes('similarScenesOf('))
  check('開発用ページ: 見本の見分け用の文字列・取得元ラベルを直書きしない（(11) の出荷の門を壊さない）', !dRaw.includes('SEED-FIXTURE-DO-NOT-SHIP') && !dRaw.includes('開発用の見本'))
  check('開発用ページ: 似た場面の区画の外枠に data-dev-similar="DEV-SIMILAR-DO-NOT-SHIP"（NODE_ENV の分岐の中・check-review-report (11) が本番の束で探す）',
    sv.includes('data-dev-similar="DEV-SIMILAR-DO-NOT-SHIP"') && sv.indexOf('DEV-SIMILAR-DO-NOT-SHIP') > sv.indexOf("if (process.env.NODE_ENV !== 'production') {") &&
      read('scripts/check-review-report.ts').includes("const DEV_SIMILAR_DO_NOT_SHIP = 'DEV-SIMILAR-DO-NOT-SHIP'"))
  check('開発用ページ: similarScenesForRecord に期間を渡さない（ページと同じ読み方）', sv.includes('similarScenesForRecord({ show: true, record, bars: got.bars })') && !d.includes('parsePlannedHold'))
  // 検査専用の similarScenesUncapped を画面から呼ばない
  const uiFiles = ['app', 'components'].flatMap(dir => {
    const out: string[] = []
    const walk = (rel: string) => { for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) { const r = path.join(rel, e.name); if (e.isDirectory()) walk(r); else if (/\.(tsx?|jsx?)$/.test(e.name)) out.push(r) } }
    walk(dir)
    return out
  })
  const uncappedHits = uiFiles.filter(r => read(r).includes('similarScenesUncapped'))
  check(`検査専用の similarScenesUncapped を app/**・components/**（${uiFiles.length} ファイル）から呼ばない`, uiFiles.length > 0 && uncappedHits.length === 0, uncappedHits.join(', '))
}

console.log('■ (12) 日付の境目（いまの UTC の暦日の扱いのまま・現挙動で固定）')
{
  // 基準日・買った日は outcome.ts の dayKey（UTC の暦日）で決める。outcome.ts・base-rates.ts とそろえるため変えない。
  // 下の2つは、本人の暦日（日本時間・米国東部時間）で数えるより基準日が1営業日早くなる例。どちらも「買った時点でもう分かっていた
  // 1本を読まない」側で、買った日以降の日足を読む側には決してずれない＝保守的な側のずれ（reviewer S1・2026-11-09）。
  const H = 3_600_000
  // (a) 日本時間の早朝の買い。検査用の日足は 00:00 UTC（＝日本時間 9:00）の足
  const tue = IN.bars.findIndex(b => barDay(b) === '2024-01-09')
  const jstEarly = IN.bars[tue].time * 1000 - 2 * H // 2024-01-09 07:00 JST ＝ 2024-01-08 22:00 UTC
  const jIn: SimilarScenesInput = { ...IN, entryAt: jstEarly }
  const jGot = similarScenesUncapped(jIn)
  const jMon = IN.bars.findIndex(b => barDay(b) === '2024-01-08')
  check('日本時間 2024-01-09 07:00 の買い: UTC の暦日は 2024-01-08 → 基準日は 2024-01-05（金）。日本時間で数えれば 2024-01-08（月）だが、その1本を読まない（保守的な側のずれ）',
    tue > 0 && dayKey(jstEarly) === '2024-01-08' && jGot?.baseDate === '2024-01-05', j(jGot))
  const jRewritten = IN.bars.map((b, i) => (i === jMon ? { ...b, close: b.close * 7 } : b))
  check('（同じ買い）2024-01-08 の足を書き換えても答えが同じ＝その足を読んでいない', j(similarScenesUncapped({ ...jIn, bars: jRewritten })) === j(jGot))
  check('（比べ）日本時間 2024-01-09 09:30（UTC の 00:30・同じ暦日）の買いは基準日 2024-01-08', similarScenesUncapped({ ...IN, entryAt: IN.bars[tue].time * 1000 + 0.5 * H })?.baseDate === '2024-01-08')
  check('日本時間 00:00〜09:00 のどの時刻の買いも、基準日は 2024-01-05（境目は 09:00 JST ＝ 00:00 UTC）',
    [0, 1, 4, 8.99].every(h => similarScenesUncapped({ ...IN, entryAt: IN.bars[tue].time * 1000 - 9 * H + h * H })?.baseDate === '2024-01-05') &&
      similarScenesUncapped({ ...IN, entryAt: IN.bars[tue].time * 1000 })?.baseDate === '2024-01-08')

  // (b) 米国株を引け後に買った。米国株の日足は寄り付き（9:30 ET ＝ 冬は 14:30 UTC）の時刻で来る形にする
  const usBars = IN.bars.map(b => ({ ...b, time: b.time + 14.5 * 3600 }))
  const usD = usBars.findIndex(b => barDay(b) === '2024-01-09')
  const afterClose = Date.UTC(2024, 0, 9, 21, 30) // 2024-01-09 16:30 ET（引け 16:00 の後）＝ 21:30 UTC・同じ暦日
  const uIn: SimilarScenesInput = { ...IN, bars: usBars, entryAt: afterClose }
  const uGot = similarScenesUncapped(uIn)
  check('米国株を 2024-01-09 16:30 ET（引け後）に買った: 基準日は 2024-01-08。その日の終値（1/9）はもう出ていたが読まない（保守的な側のずれ）',
    usD > 0 && dayKey(afterClose) === '2024-01-09' && uGot?.baseDate === '2024-01-08', j(uGot))
  const uRewritten = usBars.map((b, i) => (i === usD ? { ...b, close: b.close * 7 } : b))
  check('（同じ買い）2024-01-09 の足を書き換えても答えが同じ＝その足を読んでいない', j(similarScenesUncapped({ ...uIn, bars: uRewritten })) === j(uGot))
  check('（比べ）2024-01-09 20:00 ET（＝01:00 UTC の翌日）の買いは UTC の暦日が 1/10 になり、基準日は 2024-01-09', similarScenesUncapped({ ...uIn, entryAt: Date.UTC(2024, 0, 10, 1, 0) })?.baseDate === '2024-01-09')
}

console.log('■ (13) 手計算の例（30本の日足・場面が3個・期待値は直書き）')
{
  // 2024-01-01（月）から平日30本（2024-01-01〜2024-02-09）。添え字ごとの終値（書いていない添え字は 100）:
  //   20: 103  21: 100  22: 104.1  23: 100  24: 104.1  25: 101  26: 101  27: 101  28: 104.1  29: 100（基準日 2024-02-09）
  // 基準日 29 の区分: 20本前（9）の 100 と比べ 0%（flat）・前日（28）の 104.1 から −3.94%（big）→ flat|big。期間は default 2営業日。
  //   20: 前日比 +3%（big）・20本前比 +3%（flat）→ 当てはまる。2本後の 22（104.1）と比べて「上」。21 は前日比 −2.91%（calm）
  //   22: +4.1%（big・flat）→ 当てはまる（前の場面の終わりの足なので候補になる）。24（104.1）と比べて「同じ」
  //   23: −3.94%（big・flat）だが 22〜24 の場面の中なので数えない（重ねない）
  //   24: +4.1%（big・flat）→ 当てはまる。26（101）と比べて「下」
  //   25〜27: 前日比 −2.98%・0%・0%（calm）
  //   28: +3.07%（big・flat）→ 当てはまるが、2本後は 30＝買った日（2024-02-12）なので数えない
  // → 場面は 20・22・24 の3個。上1・下1・同じ1
  const C: Record<number, number> = { 20: 103, 21: 100, 22: 104.1, 23: 100, 24: 104.1, 25: 101, 26: 101, 27: 101, 28: 104.1, 29: 100 }
  const thirty = weekdayBars(Date.UTC(2024, 0, 1), 30, i => C[i] ?? 100)
  // 範囲（基準日から3年）の頭を覆うための古い1本（範囲の外なので数えない）と、買った日以降の足
  const anchor = weekdayBars(Date.UTC(2021, 0, 4), 1, () => 100)
  const after = weekdayBars(Date.UTC(2024, 1, 12), 5, i => [104.1, 100, 103, 100, 104.1][i])
  const hand: SimilarScenesInput = { bars: [...anchor, ...thirty, ...after], entryAt: Date.UTC(2024, 1, 12, 10), holdDays: 2, holdSource: 'default' }
  const got = similarScenesUncapped(hand)
  check('30本の日付が 2024-01-01〜2024-02-09', barDay(thirty[0]) === '2024-01-01' && barDay(thirty[29]) === '2024-02-09')
  check('基準日 2024-02-09・区分 flat|big・範囲 2024-01-01〜2024-02-09（30本）',
    got?.baseDate === '2024-02-09' && got.ruleKey === 'flat|big' && j(got.window) === j({ from: '2024-01-01', to: '2024-02-09', bars: 30 }), j(got))
  check('count 3・上 1・下 1・同じ 1', !!got && got.count === 3 && got.up === 1 && got.down === 1 && got.same === 1, j(got))
  check('最小回数（10）に届かないので、節に出す答え（similarScenesOf）は null', similarScenesOf(hand) === null)
  check('買った日以降の5本を消しても同じ', j(similarScenesUncapped({ ...hand, bars: [...anchor, ...thirty] })) === j(got))
}

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
