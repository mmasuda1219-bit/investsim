import type { ReviewRecord, ReviewSell } from '@/lib/review/record'
import type { MaterialKind } from '@/lib/review/habits/types'

/**
 * 「振り返りのレポート」（/review の上部・Phase 1・2026-11-07）の型。
 *
 * 判断プロセス点（score.ts）が受け取るのは ReviewRecord から **書いた欄と日付と帳簿だけ** を取り出した ScoreInput。
 * 買値・売値・株数・損益はこの型に入っていないので、点は型の上で価格を読めない
 * （不変条件「点は損益を読まない」。scripts/check-review-report.ts (1) が Pick の中身を文字列で見る）。
 *
 * 結果（outcome.ts）だけが価格と日足を読む。結果は点とは別の関数で作り、集計（aggregate.ts）には
 * 「上で終えた／下で終えた／同じ値／結果待ち／出せなかった」の札と騰落率と理由の札（ReportOutcome）だけが渡る。
 * 買値・売値・終値を持つ basis は集計の入力に入れない（reportOutcomeOf で落とす。2026-11-08 reviewer S1）。
 *
 * この層は純関数だけ。I/O・時計・乱数を持たない（時刻は引数 now で受ける）。
 * 出典: docs/review-redesign/PLAN-phase1.md（オーナー承認 2026-11-07）。
 */

// ── 点 ───────────────────────────────────────────────────────────────────────

/** 点の入力: id・通し番号・帳簿・買った日・買う前に書いたこと。価格と株数は無い */
export type ScoreInput = Pick<ReviewRecord, 'id' | 'seq' | 'source' | 'entryAt' | 'entryReason'>

/** 配点の5項目（画面の並びもこの順で固定） */
export const SCORE_KEYS = ['specificity', 'exitRule', 'plannedHold', 'materialBreadth', 'catalyst'] as const
export type ScoreKey = (typeof SCORE_KEYS)[number]

export interface ScoreItem {
  key: ScoreKey
  /** この記録で得た点 */
  earned: number
  /** 配点（SCORE_WEIGHTS の値） */
  max: number
  /** 入力欄に無い項目は false（分母から外す）。過去の取引を入れる画面には【注目】の欄が無い */
  applicable: boolean
}

export interface ScoreResult {
  /** 100点換算（applicable な項目の配点の合計を 100 として丸めた整数）。見出しの無い記録は null */
  total: number | null
  items: ScoreItem[]
}

// ── 結果 ─────────────────────────────────────────────────────────────────────

/**
 * 結果の札。
 *  win      買った値より上で終えた（騰落率 > 0）
 *  loss     買った値より下で終えた（騰落率 < 0）
 *  flat     同じ値で終えた（騰落率 = 0。4マスに入れず件数だけ）
 *  pending  結果待ち（保有中で、予定の期間が書かれていない／まだ過ぎていない）
 *  unpriced 出せなかった（予定の期間は過ぎたが、日足が無い／取りに行っていない＝reason が notFetched）
 */
export type OutcomeKind = 'win' | 'loss' | 'flat' | 'pending' | 'unpriced'

export type OutcomeBasis =
  /** 売り終えた記録: 売った株数で重み付けした売値の平均 vs 本人の記録の買値 */
  | { kind: 'sold'; soldShares: number; averageExitPrice: number; entryPrice: number }
  /** 予定の期間が過ぎた保有中: 買った日の日足終値 vs 予定の期間が過ぎた最初の日足終値（同じ取得元） */
  | { kind: 'held'; plannedDays: number; from: { day: string; close: number }; to: { day: string; close: number } }
  /** 結果を出していない理由 */
  | { kind: 'none'; reason: PendingReason | UnpricedReason }

export type PendingReason = 'noPlan' | 'planNotYet'
/**
 * 出せなかった理由。
 *  notFetched 画面側の上限で日足を取りに行っていない（取れなかったのではない。unpricedCount に数えず notFetchedCount に数える＝二重計上しない。2026-11-08 reviewer W1）
 *  badBar     日足の終値が 0 以下で比べられない（2026-11-08 reviewer S3）
 */
export type UnpricedReason = 'noBars' | 'noEntryBar' | 'noAfterBar' | 'noPrice' | 'notFetched' | 'badBar'

export interface Outcome {
  kind: OutcomeKind
  /** 騰落率（%）。win / loss / flat のとき数値、それ以外は null */
  returnPct: number | null
  basis: OutcomeBasis
}

/** 結果の入力: 買った日・買値・株数・書いたこと（予定の期間を読む）・売り */
export type OutcomeInput = Pick<ReviewRecord, 'entryAt' | 'entryPrice' | 'shares' | 'entryReason'> & {
  sells: readonly Pick<ReviewSell, 'exitAt' | 'exitPrice' | 'shares'>[]
}

// ── 集計 ─────────────────────────────────────────────────────────────────────

/**
 * 集計に渡す結果: 札・騰落率・理由の札だけ。価格を持つ basis は入れない（型で「集計は価格を持たない」を守る。2026-11-08 reviewer S1）
 * reason は basis が none のときの理由（pending／unpriced）。結果が出たもの（win・loss・flat）は null
 */
export type ReportOutcome = Pick<Outcome, 'kind' | 'returnPct'> & { reason: PendingReason | UnpricedReason | null }

/** 集計の入力1件: 点の入力＋結果の札。価格はここにも無い */
export type ReportItem = ScoreInput & { outcome: ReportOutcome }

/** 日本時間（UTC+9 の固定オフセット）。月・週の鍵と日付の文がこれで読む（端末の時間帯に依らない。2026-11-08 reviewer W6） */
export const JST_OFFSET_MS = 9 * 3_600_000

/**
 * 「材料ごとの平均の騰落率」の出所と時点（R8・2026-11-08 reviewer W3）。画面は text.ts の materialReturnSourceText で文にする。
 *  yahoo  保有中の記録の日足を Yahoo Finance から取れた。at は応答の Date ヘッダ（読めなければ null＝時点が分からない）
 *  failed 取りに行ったが1銘柄も取れなかった
 *  none   日足を取りに行く記録が無かった（売り終えた記録だけ）
 *  label  取得元の名前をそのまま出す（開発用ページの見本の SEED_SOURCE_LABEL など）
 */
export type PriceSource =
  | { kind: 'yahoo'; at: number | null }
  | { kind: 'failed' }
  | { kind: 'none' }
  | { kind: 'label'; label: string }

export interface MonthBucket {
  /** 'YYYY-MM'（日本時間） */
  month: string
  /** その月に買った記録の件数（見出しの無い記録も含む） */
  count: number
  /** そのうち点のある記録の件数 */
  scoredCount: number
  /** 点の月平均。点のある記録が0件の月は null（線を切る） */
  averageTotal: number | null
}

/** 根拠の内訳の区分: materialsOf の5区分＋「どれにも当たらない」 */
export type MaterialBucket = MaterialKind | 'none'
export const MATERIAL_BUCKETS: readonly MaterialBucket[] = ['company', 'momentum', 'fame', 'forecast', 'opinion', 'none']

export interface MaterialShare {
  key: MaterialBucket
  /** 延べ数（1件の見立てが2つ以上に当たるときは、それぞれに数える） */
  count: number
}

export interface MaterialBreakdown {
  /** 見立てが書かれた記録の件数 */
  thesisCount: number
  /** 延べ数の合計（割合の分母） */
  mentions: number
  /** 固定順・0件でも全部 */
  shares: MaterialShare[]
}

/** 書けている割合の4項目（画面の並びもこの順で固定） */
export const COMPLETENESS_KEYS = ['thesis', 'plannedHold', 'exitRule', 'catalyst'] as const
export type CompletenessKey = (typeof COMPLETENESS_KEYS)[number]

export interface Completeness {
  key: CompletenessKey
  /** 分母（その欄がある記録の件数。【注目】は練習の記録だけ） */
  total: number
  written: number
}

/** 4マス（画面の並びもこの順で固定: 左上→右上→左下→右下） */
export const QUADRANT_KEYS = ['goodLoss', 'goodWin', 'roughLoss', 'roughWin'] as const
export type QuadrantKey = (typeof QUADRANT_KEYS)[number]

export interface QuadrantCell {
  key: QuadrantKey
  count: number
}

export interface Quadrants {
  /** 4マスに入れた件数（点があり、結果が上か下のもの） */
  placed: number
  cells: QuadrantCell[]
  /** 同じ値で終えた（4マスに入れない） */
  flatCount: number
  /** 結果は出たが点が無い（見出しの無い記録） */
  unscoredCount: number
  pendingCount: number
  /** 日足が取れず結果を出せなかった（notFetched を含まない） */
  unpricedCount: number
  /** 日足を取りに行っていない（画面側の上限。unpricedCount と重ならない） */
  notFetchedCount: number
}

export interface MaterialReturn {
  key: MaterialBucket
  /** 結果が出た記録のうち、この材料に当たった件数 */
  count: number
  /** 1件あたりの平均の騰落率（%）。件数が MIN_RECORDS_PER_MATERIAL 未満は null */
  averageReturnPct: number | null
}

/** レーダーの5軸（画面の並びもこの順で固定） */
export const RADAR_AXES = ['specificity', 'catalyst', 'exitPlan', 'breadth', 'continuity'] as const
export type RadarAxis = (typeof RADAR_AXES)[number]

export interface RadarAxisValue {
  key: RadarAxis
  /** 0〜100。出せない軸（【注目】の欄がある記録が1件も無い）は null */
  value: number | null
}

export interface RadarShape {
  /** この形を作った記録の件数（RADAR_WINDOW） */
  count: number
  /** いちばん古い買いの日 */
  from: number
  /** いちばん新しい買いの日 */
  to: number
  axes: RadarAxisValue[]
}

export interface Radar {
  /** 今回＝新しい順に10件。10件に満たなければ null */
  current: RadarShape | null
  /** 前回＝その前の10件。無ければ null */
  previous: RadarShape | null
}

/** 05 の「良かった／課題」に使う軸。今回の形の中で値がいちばん高い軸と低い軸。全部同じなら両方 null */
export interface AnalysisPick {
  good: RadarAxis | null
  issue: RadarAxis | null
}

export interface ReportAggregate {
  /** 記録の件数（全部） */
  total: number
  /** 点のある記録（見出し付き） */
  scoredCount: number
  /** 見出しの無い記録（点を付けない） */
  unscoredCount: number
  /** 結果が出た記録（上・下・同じ値）。点の有無を問わない */
  decidedCount: number
  /** scoredCount >= MIN_RECORDS_FOR_TENDENCY */
  enoughForTendency: boolean
  months: MonthBucket[]
  materials: MaterialBreakdown
  completeness: Completeness[]
  quadrants: Quadrants
  materialReturns: MaterialReturn[]
  radar: Radar
  /** radar.current が無ければ null */
  analysis: AnalysisPick | null
}

// ── 過去の似た場面（Phase 1b-1・2026-11-09・docs/review-redesign/PLAN-phase1b.md）─────────────

/**
 * 似た場面の区分の (i)。基準日までの20営業日の終値の変化（similar.ts の TREND_* の境目で分ける）。
 *  down −5%以下 / flat −5%〜+5%（両端を含まない） / up +5%以上
 */
export type SceneTrend = 'down' | 'flat' | 'up'

/** 似た場面の区分: (i) 20営業日の終値の変化の3区分 ×（ii）その日の前日比が ±BIG_MOVE_PCT 以上か */
export interface SceneRule {
  trend: SceneTrend
  bigMove: boolean
}

/** 区分の鍵（例 'flat|big'）。同じ鍵の日を「似た場面」として数える */
export type SceneRuleKey = `${SceneTrend}|${'big' | 'calm'}`

/**
 * 過去の似た場面の回数（similar.ts の similarScenesOf の答え）。
 * **騰落率・平均・終値は持たない**（上・下・同じの回数だけ。法務 2026-11-08: 回数を「この先の値動き」に読ませない）。
 * 日付はすべて UTC の暦日 YYYY-MM-DD（outcome.ts の dayKey と同じ基準）。
 */
export interface SimilarScenes {
  /** 探した範囲（基準日から遡る固定の3年のうち、実際にあった日足の最初と最後と本数。すべて買った日より前） */
  window: { from: string; to: string; bars: number }
  ruleKey: SceneRuleKey
  /** 基準日＝買った日より前の最後の営業日（日足の日付） */
  baseDate: string
  /** 数えた場面の数（= up + down + same） */
  count: number
  up: number
  down: number
  same: number
  /** 比べた期間。holdSource が written なら本人の予定の期間（暦日）、default なら DEFAULT_HOLD_DAYS 営業日 */
  holdDays: number
  holdSource: 'written' | 'default'
  /** 本人の言葉の期間（planned-hold.ts の PlannedHold.label。例「1か月」「半年」）。written のときだけ。default・渡されなかったときは null */
  holdLabel: string | null
}

// ── 決算発表の届出（Phase 1b-2・2026-11-10・SEC 8-K の区分 2.02）──────────────────────────────────

/**
 * SEC の 8-K 1件（submissions の filings.recent の form・items・acceptanceDateTime を読んだ形）。
 * acceptanceDateTime は SEC の書き方のまま（例 '2026-11-02T21:30:23.000Z'。末尾 Z の UTC。sec-events.ts の注釈）。
 * items は SEC の区分の番号（例 ['2.02', '9.01']）。form は取得口の中だけで使い、API の応答には載せない（応答は 8-K だけに絞ってある）
 */
export interface Sec8kEvent {
  form?: string
  acceptanceDateTime: string
  items: readonly string[]
}

/**
 * 決算発表の届出のあとの値動きの回数（sec-events.ts の earningsScenesOf の答え）。SimilarScenes と同じく
 * **騰落率・平均・終値は持たない**。日付はすべて UTC の暦日 YYYY-MM-DD（日足の日付）。
 */
export interface EarningsScenes {
  /** 探した範囲（基準日から遡る固定の3年。similar.ts と同じ決め方。すべて買った日より前） */
  window: { from: string; to: string; bars: number }
  /** 基準日＝買った日より前の最後の営業日 */
  baseDate: string
  /**
   * 買った日の直前の 2.02 の反応日（受け付けの後に最初に終値が付いた日）。買った日そのものなら買った日。
   * **注意（2026-11-10 点検 S3）**: 買った日より前に、受け付けの後の終値が1本も無いとき（sec-events.ts の ti<0。k=0）は、
   * 反応日を探さずに**買った日をそのまま入れる**（買った日以降の日足を読まないため）。土日に買った記録では、実際の反応日（月曜）ではなく
   * 土日の日付になる。つまり「反応日」とは限らない。画面はこの値を読まない（位置は daysSinceEvent で書く）。反応日として使わないこと
   */
  eventDay: string
  /** 反応日から買った日までの営業日の数（0〜EARNINGS_WINDOW_DAYS） */
  daysSinceEvent: number
  /** 数えた届出の数（= up + down + same） */
  count: number
  up: number
  down: number
  same: number
  holdDays: number
  holdSource: 'written' | 'default'
  holdLabel: string | null
}
