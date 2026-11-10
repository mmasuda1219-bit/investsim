import type { HistoricalBar } from '@/types'
import { BIG_MOVE_PCT } from '@/lib/review/base-rates'
import { dayKey } from './outcome'
import type { SceneRule, SceneRuleKey, SceneTrend, SimilarScenes } from './types'

/**
 * 「過去の似た場面では、こうだった」（Phase 1b-1・2026-11-09・docs/review-redesign/PLAN-phase1b.md）を
 * **同じ銘柄の日足だけから** 数える純関数。AI は使わない。決まった規則（v0）で、同じ入力には毎回同じ答え。
 *
 * 規則:
 *  - 基準日 = 買った日より前の最後の営業日（日足の日付で決める。買った日そのものの足は使わない）
 *  - 区分 (i)  基準日までの TREND_BARS(20) 営業日の終値の変化: −5%以下 / −5%〜+5% / +5%以上
 *         (ii) その日の終値が前日の終値から ±BIG_MOVE_PCT(3)% 以上動いたか（base-rates.ts の値を再利用）
 *  - 探す範囲 = 基準日から遡る固定の SEARCH_YEARS(3) 年（暦）〜基準日。「今日から」にしない（同じ記録の答えが日ごとに変わらない）
 *  - 範囲の中で基準日と同じ区分の日を古い順に探す。1つ当てはまったら、期間が過ぎる（期間の終わりの足に届く）まで次を数えない
 *    （期間の終わりの足そのものは、次の場面の候補になってよい＝期間どうしは端だけが接し、重ならない）
 *  - 各場面は「その日の終値」と「期間の終わりの足の終値」（default＝20本あと＝20営業日後の当日／written＝その日＋N暦日の日、
 *    休みの日なら次の営業日）を比べて 上 / 下 / 同じ（終値が完全に等しいときだけ同じ）
 *  - 期間の終わりの足が買った日以降になる場面は数えない（買った日以降の日足を一切読まない＝法務 (2)）。基準日そのものは数えない
 *  - 数えた場面が MIN_SIMILAR_SCENES 未満なら null（節ごと出さない。「あと◯回」を作らない）
 *
 * 期間（holdDays）の単位:
 *  - holdSource 'written' … 本人が書いた予定の期間。planned-hold.ts の PlannedHold.days と同じ**暦日**
 *    （outcome.ts の「買った日＋予定の日数」と同じ数え方）。終わり＝その日＋holdDays 暦日の日以降の最初の足
 *  - holdSource 'default' … 予定の期間が書かれていない記録（オーナー決定② 2026-11-09）。DEFAULT_HOLD_DAYS **営業日**
 *    （日足の本数）。終わり＝その日から holdDays 本あとの足
 *  文は text.ts の similarHoldSentence・similarHoldSpanText・similarCompareDayText がこの2通りを書き分ける
 *  （written「あなたが書いた予定の期間は「1か月」（30日）です。」「30日後（休みの日なら次の営業日）」／
 *   default「予定の期間が書かれていないので、20営業日で数えました。」「20営業日後」）。holdLabel は文のためだけに通す
 *
 * 日足の扱い（決めたこと）:
 *  - 並び順に依らない（中で time の昇順に並べ替える）。入力の配列は書き換えない
 *  - 欠損: time・close が数でない足、close が 0 以下の足は捨てる（値で埋めない・前後から作らない＝原則9）。
 *    捨てた足は営業日に数えない（20営業日＝使える足 20 本）
 *  - 重複: 同じ暦日の足が2本以上あれば、time が大きいほう（同じ time なら close が大きいほう）を1本だけ残す。
 *    どちらを残すかが入力の順に依らないようにするための決まりで、値の良し悪しではない
 *  - 日付は outcome.ts の dayKey（UTC の暦日）。/review の結果の定義・base-rates.ts と同じ基準にそろえる。
 *    日本時間の早朝（00:00〜09:00）の買いや米国株の引け後の買いでは、UTC の暦日が「本人の買った日」より前か同じになり、
 *    基準日が1営業日早くなることがある＝買った日以降を読まない側（保守的な側）のずれ。直さない（検査 (12)）
 *  - 日足は今日から約5年しか取れない（/api/stocks/[symbol]/history?period=5y）。買った日から約2年を過ぎた記録は
 *    範囲（3年）の頭を覆えず null になる＝節が出なくなる。だから「同じ記録に毎回同じ答え」は言えず、言えるのは「同じ日足からは同じ答え」
 *  - 範囲の頭: 使える足のうち最初の足が「基準日の3年前の同じ日」以前に無ければ null（範囲を覆えていない。
 *    覆えていない範囲で数えると、取得した日足の長さで答えが変わる）。3年前の同じ日が無い（2/29）ときは Date.UTC の繰り上げで 3/1
 *  - 区分 (i) の 20 営業日前の足は範囲の中から取る（範囲の最初の 20 本は場面の候補にならない）
 *  - 境目: 浮動小数の丸めで「ちょうど −5%・+5%・±3%」が外れないよう、比較に EPS（1e-9 %）の余裕を持たせる
 *
 * 戻り値に騰落率・平均・終値を持たせない（types.ts の SimilarScenes）。
 * 入力に持たないもの: 現在時刻・乱数・利用者・通信。検査: scripts/check-review-similar.ts・scripts/check-review-report.ts (5)。
 */

/** 区分 (i) を見る営業日の数 */
export const TREND_BARS = 20
/** 区分 (i) の境目（%）。−TREND_THRESHOLD_PCT 以下＝down、+TREND_THRESHOLD_PCT 以上＝up、その間（両端を含まない）＝flat */
export const TREND_THRESHOLD_PCT = 5
/** 探す範囲（基準日から遡る暦の年数）。オーナー決定① 2026-11-09 */
export const SEARCH_YEARS = 3
/** 予定の期間が書かれていない記録で使う期間（営業日）。オーナー決定② 2026-11-09 */
export const DEFAULT_HOLD_DAYS = 20
/** これ未満の回数なら節ごと出さない。仮の値（オーナー決定③ 2026-11-09: 1b-1 の実測の後に決め直す） */
export const MIN_SIMILAR_SCENES = 10

/** 境目の比較の余裕（%）。ちょうど 5% や 3% が丸めで外れないように */
const EPS = 1e-9
const DAY_MS = 86_400_000

export interface SimilarScenesInput {
  bars: readonly HistoricalBar[]
  /** 買った時刻（ms） */
  entryAt: number
  /** 比べる期間。written なら暦日、default なら営業日（上の注釈） */
  holdDays: number
  holdSource: 'written' | 'default'
  /**
   * 本人の言葉の期間（planned-hold.ts の PlannedHold.label。例「1か月」）。文に「「1か月」（30日）」と出すためだけに通す。
   * 数え方には使わない。written のときだけ読み、default では捨てる（null）。空・文字列でなければ null
   */
  holdLabel?: string | null
}

export const barDay = (b: HistoricalBar) => dayKey(b.time * 1000)

/** 'YYYY-MM-DD' の n 年前の同じ日（UTC の暦日）。2/29 は Date.UTC の繰り上げで 3/1 */
export function yearsBefore(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return dayKey(Date.UTC(y - n, m - 1, d))
}

/** 'YYYY-MM-DD' の n 暦日後 */
export function daysAfter(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return dayKey(Date.UTC(y, m - 1, d) + n * DAY_MS)
}

/** 欠損を捨て、同じ暦日を1本にし、time の昇順に並べる（入力は書き換えない） */
export function cleanBars(bars: readonly HistoricalBar[]): HistoricalBar[] {
  const byDay = new Map<string, HistoricalBar>()
  for (const b of bars) {
    if (!b || !Number.isFinite(b.time) || !Number.isFinite(b.close) || !(b.close > 0)) continue
    const k = barDay(b)
    const had = byDay.get(k)
    if (!had || b.time > had.time || (b.time === had.time && b.close > had.close)) byDay.set(k, b)
  }
  return [...byDay.values()].sort((a, b) => a.time - b.time)
}

function trendOf(pct: number): SceneTrend {
  if (pct <= -TREND_THRESHOLD_PCT + EPS) return 'down'
  if (pct >= TREND_THRESHOLD_PCT - EPS) return 'up'
  return 'flat'
}

/** sorted[i] の区分。20営業日前の足が無ければ null */
export function sceneRuleAt(sorted: readonly HistoricalBar[], i: number): SceneRule | null {
  if (i < TREND_BARS || i >= sorted.length) return null
  const cur = sorted[i].close
  const past = sorted[i - TREND_BARS].close
  const prev = sorted[i - 1].close
  const trendPct = ((cur - past) / past) * 100
  const dayPct = ((cur - prev) / prev) * 100
  return { trend: trendOf(trendPct), bigMove: Math.abs(dayPct) >= BIG_MOVE_PCT - EPS }
}

export function sceneRuleKey(r: SceneRule): SceneRuleKey {
  return `${r.trend}|${r.bigMove ? 'big' : 'calm'}`
}

/** sorted[i] を始まりとする場面の、期間の終わりの足の添え字。範囲（＝買った日より前）の中に無ければ null */
export function endIndexOf(sorted: readonly HistoricalBar[], i: number, holdDays: number, holdSource: 'written' | 'default'): number | null {
  if (holdSource === 'default') {
    const j = i + holdDays
    return j < sorted.length ? j : null
  }
  const deadline = daysAfter(barDay(sorted[i]), holdDays)
  for (let j = i + 1; j < sorted.length; j++) if (barDay(sorted[j]) >= deadline) return j
  return null
}

/** 節に出す答え。数えた場面が MIN_SIMILAR_SCENES 未満なら null（節ごと出さない） */
export function similarScenesOf(input: SimilarScenesInput): SimilarScenes | null {
  return countScenes(input, MIN_SIMILAR_SCENES)
}

/**
 * **検査専用**: 最小回数で切らない答え（scripts/check-review-similar.ts の手計算の例が、2〜3個の場面を直書きの期待値と比べるため）。
 * 画面（app/**・components/**）からは呼ばない（検査 (11) が見る）。数え方は similarScenesOf と同じ1本の関数
 */
export function similarScenesUncapped(input: SimilarScenesInput): SimilarScenes | null {
  return countScenes(input, 0)
}

function countScenes(input: SimilarScenesInput, minCount: number): SimilarScenes | null {
  const { entryAt, holdDays, holdSource } = input
  if (!Array.isArray(input.bars) || !Number.isFinite(entryAt)) return null
  if (!Number.isInteger(holdDays) || holdDays < 1) return null
  if (holdSource !== 'written' && holdSource !== 'default') return null

  const entryDay = dayKey(entryAt)
  // 買った日より前の足だけ。ここで切るので、これより後の処理は買った日以降の日足を一切読まない
  const before = cleanBars(input.bars).filter(b => barDay(b) < entryDay)
  if (before.length === 0) return null

  const baseDate = barDay(before[before.length - 1])
  const fromDay = yearsBefore(baseDate, SEARCH_YEARS)
  // 範囲の頭を覆えていない（3年前の同じ日以前の足が無い）
  if (barDay(before[0]) > fromDay) return null
  const start = before.findIndex(b => barDay(b) >= fromDay)
  const win = before.slice(start)
  const base = win.length - 1

  const baseRule = sceneRuleAt(win, base)
  if (!baseRule) return null
  const ruleKey = sceneRuleKey(baseRule)

  let up = 0
  let down = 0
  let same = 0
  // 基準日そのもの（base）は候補にしない
  for (let i = TREND_BARS; i < base; ) {
    const r = sceneRuleAt(win, i)
    if (!r || sceneRuleKey(r) !== ruleKey) { i++; continue }
    const end = endIndexOf(win, i, holdDays, holdSource)
    // 期間の終わりが範囲（買った日より前）に無い。これより後の日はもっと遅く終わるので、ここで打ち切る
    if (end === null) break
    const a = win[i].close
    const b = win[end].close
    if (b > a) up++
    else if (b < a) down++
    else same++
    i = end
  }

  const count = up + down + same
  if (count < minCount) return null
  const label = holdSource === 'written' && typeof input.holdLabel === 'string' ? input.holdLabel.trim() : ''
  return {
    window: { from: barDay(win[0]), to: baseDate, bars: win.length },
    ruleKey,
    baseDate,
    count,
    up,
    down,
    same,
    holdDays,
    holdSource,
    holdLabel: label === '' ? null : label,
  }
}
