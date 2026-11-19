import { MATERIAL_KINDS, type MaterialKind } from '@/lib/review/habits/types'
import { PROCESS_THRESHOLD, SCORE_WEIGHTS, entryFields, exitRuleLevel, materialsOfThesis, plannedHoldOf, scoreRecord, hasCatalystField, type EntryFields } from './score'
import {
  COMPLETENESS_KEYS,
  JST_OFFSET_MS,
  MATERIAL_BUCKETS,
  QUADRANT_KEYS,
  RADAR_AXES,
  type AnalysisPick,
  type Completeness,
  type MaterialBreakdown,
  type MaterialBucket,
  type MaterialReturn,
  type MonthBucket,
  type QuadrantKey,
  type Quadrants,
  type Radar,
  type RadarAxis,
  type RadarAxisValue,
  type RadarShape,
  type ReportAggregate,
  type ReportItem,
  type ScoreResult,
} from './types'

/**
 * 「振り返りのレポート」の集計（純関数・PLAN-phase1.md 2026-11-07）。
 *
 * 受け取るのは ReportItem（点の入力＋結果の札）だけ。価格はここに無い。点は score.ts の scoreRecord で付け、
 * 結果は outcome.ts で先に決めてある（このファイルは kind と returnPct を読むだけ）。
 *
 * 守っていること:
 *  - 入力の並び順に依らない（entryAt → id で並べ替えてから見る）。時計・乱数を持たない（いまの時刻は引数 now で受ける）
 *  - 月・週の鍵は日本時間（UTC+9 の固定オフセット。text.ts の recentDateText と同じ方式。2026-11-08 reviewer W6）
 *  - 区分は0件でも全部・固定順で返す
 *  - 架空の値で埋めない: 0件の月の点は null、3件未満の材料の平均は null、10件に満たないレーダーは null
 *  - 点の無い記録（見出しの無い旧形式）は件数だけ数え、点の平均・4マス・レーダーに入れない
 * 検査: scripts/check-review-report.ts。
 */

/** 傾向（02①・02②・05）を出す下限。満たなければ件数だけ（text.ts の TENDENCY_MIN_NOTE と同じ数） */
export const MIN_RECORDS_FOR_TENDENCY = 10
/** 根拠別の平均を出す下限（1区分あたり） */
export const MIN_RECORDS_PER_MATERIAL = 3
/** レーダーの1つの形を作る件数（今回＝新しい順に10件、前回＝その前の10件） */
export const RADAR_WINDOW = 10

const DAY_MS = 86_400_000

/** ms → 'YYYY-MM'（日本時間。UTC に9時間を足して読む＝端末の時間帯に依らない） */
export function monthKey(ms: number): string {
  const d = new Date(ms + JST_OFFSET_MS)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** 'YYYY-MM' の次の月 */
function nextMonth(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
}

/** ms → 月曜はじまりの週の通し番号（日本時間。1970-01-01 は木曜なので 3 日ずらす） */
export function weekIndex(ms: number): number {
  return Math.floor((Math.floor((ms + JST_OFFSET_MS) / DAY_MS) + 3) / 7)
}

/** 4マスの位置。点が PROCESS_THRESHOLD 以上なら上の段（判断プロセス点 60点以上＝good）、未満なら下の段（判断プロセス点 60点未満＝rough） */
export function quadrantOf(total: number, kind: 'win' | 'loss'): QuadrantKey {
  const good = total >= PROCESS_THRESHOLD
  if (kind === 'win') return good ? 'goodWin' : 'roughWin'
  return good ? 'goodLoss' : 'roughLoss'
}

/** 点のある記録（見出し付き）を1件ぶん読んだもの */
interface Scored {
  item: ReportItem
  fields: EntryFields
  score: ScoreResult
  materials: MaterialKind[]
}

const mean = (xs: readonly number[]) => (xs.length === 0 ? null : xs.reduce((a, b) => a + b, 0) / xs.length)

function bucketsOf(materials: readonly MaterialKind[]): MaterialBucket[] {
  return materials.length === 0 ? ['none'] : [...materials]
}

// ── レーダー ─────────────────────────────────────────────────────────────────

function radarShape(window: readonly Scored[]): RadarShape {
  const specificity = mean(window.map(s => (s.score.items.find(i => i.key === 'specificity')?.earned ?? 0) / SCORE_WEIGHTS.specificity)) as number

  const withCatalyst = window.filter(s => hasCatalystField(s.item.source))
  const catalyst = withCatalyst.length === 0 ? null : withCatalyst.filter(s => s.fields.catalyst.length > 0).length / withCatalyst.length

  const exitPlan = mean(
    window.map(s => {
      const level = exitRuleLevel(s.fields.exitRule)
      return level === 'numeric' ? 1 : level === 'text' ? 0.5 : 0
    }),
  ) as number

  const kinds = new Set<MaterialKind>()
  for (const s of window) for (const m of s.materials) kinds.add(m)
  const breadth = kinds.size / MATERIAL_KINDS.length

  const weeks = window.map(s => weekIndex(s.item.entryAt))
  const span = Math.max(...weeks) - Math.min(...weeks) + 1
  const continuity = new Set(weeks).size / span

  const values: Record<RadarAxis, number | null> = { specificity, catalyst, exitPlan, breadth, continuity }
  const axes: RadarAxisValue[] = RADAR_AXES.map(key => {
    const v = values[key]
    return { key, value: v === null ? null : v * 100 }
  })
  const dates = window.map(s => s.item.entryAt)
  return { count: window.length, from: Math.min(...dates), to: Math.max(...dates), axes }
}

/** 今回の形から、いちばん高い軸と低い軸（同じ値なら固定順で先のもの）。全部同じなら両方 null */
export function pickAnalysis(current: RadarShape): AnalysisPick {
  const known = current.axes.filter((a): a is { key: RadarAxis; value: number } => a.value !== null)
  if (known.length === 0) return { good: null, issue: null }
  let good = known[0]
  let issue = known[0]
  for (const a of known) {
    if (a.value > good.value) good = a
    if (a.value < issue.value) issue = a
  }
  if (good.value === issue.value) return { good: null, issue: null }
  return { good: good.key, issue: issue.key }
}

// ── 集計 ─────────────────────────────────────────────────────────────────────

/**
 * @param items 集計の入力（点の入力＋結果の札）
 * @param now   いまの時刻（ms）。月の並びを「今月」まで延ばすのに使う（今月に記録が無くても今月の行を持つ。2026-11-08 reviewer W4）
 */
export function aggregateReport(items: readonly ReportItem[], now: number): ReportAggregate {
  const sorted = [...items].sort((a, b) => a.entryAt - b.entryAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))

  const scored: Scored[] = []
  let unscoredCount = 0
  for (const item of sorted) {
    const fields = entryFields(item.entryReason)
    if (!fields) {
      unscoredCount++
      continue
    }
    scored.push({ item, fields, score: scoreRecord(item), materials: materialsOfThesis(fields.thesis) })
  }
  const scoreOf = new Map<string, ScoreResult>(scored.map(s => [s.item.id, s.score]))

  // 月ごと: 最初の買いの月から今月（now の月。最後の買いの月の方が後ならその月）まで、途切れなく並べる（0件の月も行として持つ。点は null）
  const months: MonthBucket[] = []
  if (sorted.length > 0) {
    const first = monthKey(sorted[0].entryAt)
    const lastEntry = monthKey(sorted[sorted.length - 1].entryAt)
    const thisMonth = monthKey(now)
    const last = thisMonth > lastEntry ? thisMonth : lastEntry
    for (let m = first; ; m = nextMonth(m)) {
      const mine = sorted.filter(it => monthKey(it.entryAt) === m)
      const totals = mine.map(it => scoreOf.get(it.id)?.total ?? null).filter((t): t is number => t !== null)
      months.push({ month: m, count: mine.length, scoredCount: totals.length, averageTotal: mean(totals) })
      if (m === last) break
    }
  }

  // 根拠の内訳（延べ数）
  const matTally = new Map<MaterialBucket, number>()
  let thesisCount = 0
  for (const s of scored) {
    if (!s.fields.thesis) continue
    thesisCount++
    for (const b of bucketsOf(s.materials)) matTally.set(b, (matTally.get(b) ?? 0) + 1)
  }
  const shares = MATERIAL_BUCKETS.map(key => ({ key, count: matTally.get(key) ?? 0 }))
  const materials: MaterialBreakdown = { thesisCount, mentions: shares.reduce((a, s) => a + s.count, 0), shares }

  // 書けている割合
  const withCatalyst = scored.filter(s => hasCatalystField(s.item.source))
  const completenessOf: Record<(typeof COMPLETENESS_KEYS)[number], Completeness> = {
    thesis: { key: 'thesis', total: scored.length, written: scored.filter(s => s.fields.thesis.length > 0).length },
    plannedHold: { key: 'plannedHold', total: scored.length, written: scored.filter(s => plannedHoldOf(s.fields) !== null).length },
    exitRule: { key: 'exitRule', total: scored.length, written: scored.filter(s => exitRuleLevel(s.fields.exitRule) !== 'none').length },
    catalyst: { key: 'catalyst', total: withCatalyst.length, written: withCatalyst.filter(s => s.fields.catalyst.length > 0).length },
  }
  const completeness = COMPLETENESS_KEYS.map(k => completenessOf[k])

  // 4マス
  const cellTally = new Map<QuadrantKey, number>()
  let placed = 0
  let flatCount = 0
  let unscoredDecided = 0
  let pendingCount = 0
  let unpricedCount = 0
  let notFetchedCount = 0
  let decidedCount = 0
  for (const it of sorted) {
    const k = it.outcome.kind
    if (k === 'pending') { pendingCount++; continue }
    // 取りに行っていない記録は「取れなかった」に数えない（二重計上しない。2026-11-08 reviewer W1）
    if (k === 'unpriced') { if (it.outcome.reason === 'notFetched') notFetchedCount++; else unpricedCount++; continue }
    decidedCount++
    if (k === 'flat') { flatCount++; continue }
    const total = scoreOf.get(it.id)?.total ?? null
    if (total === null) { unscoredDecided++; continue }
    const q = quadrantOf(total, k)
    cellTally.set(q, (cellTally.get(q) ?? 0) + 1)
    placed++
  }
  const quadrants: Quadrants = {
    placed,
    cells: QUADRANT_KEYS.map(key => ({ key, count: cellTally.get(key) ?? 0 })),
    flatCount,
    unscoredCount: unscoredDecided,
    pendingCount,
    unpricedCount,
    notFetchedCount,
  }

  // 根拠別の平均の騰落率（結果が出た・見立てのある記録。3件未満の区分は平均を出さない）
  const retTally = new Map<MaterialBucket, number[]>()
  for (const s of scored) {
    const pct = s.item.outcome.returnPct
    if (pct === null || !s.fields.thesis) continue
    for (const b of bucketsOf(s.materials)) {
      const arr = retTally.get(b) ?? []
      arr.push(pct)
      retTally.set(b, arr)
    }
  }
  const materialReturns: MaterialReturn[] = MATERIAL_BUCKETS.map(key => {
    const xs = retTally.get(key) ?? []
    return { key, count: xs.length, averageReturnPct: xs.length >= MIN_RECORDS_PER_MATERIAL ? mean(xs) : null }
  })

  // レーダー: 新しい順に 10件（今回）、その前の 10件（前回）
  const newestFirst = [...scored].reverse()
  const current = newestFirst.length >= RADAR_WINDOW ? radarShape(newestFirst.slice(0, RADAR_WINDOW)) : null
  const previous = newestFirst.length >= RADAR_WINDOW * 2 ? radarShape(newestFirst.slice(RADAR_WINDOW, RADAR_WINDOW * 2)) : null
  const radar: Radar = { current, previous }

  return {
    total: sorted.length,
    scoredCount: scored.length,
    unscoredCount,
    decidedCount,
    enoughForTendency: scored.length >= MIN_RECORDS_FOR_TENDENCY,
    months,
    materials,
    completeness,
    quadrants,
    materialReturns,
    radar,
    analysis: current ? pickAnalysis(current) : null,
  }
}
