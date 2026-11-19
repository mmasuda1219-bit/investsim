import { MATERIAL_LABEL } from '@/lib/review/habits/text'
import { PROCESS_THRESHOLD } from './score'
import { JST_OFFSET_MS } from './types'
import { BIG_MOVE_PCT } from '@/lib/review/base-rates'
import { TREND_BARS, TREND_THRESHOLD_PCT } from './similar'
import { EARNINGS_ITEM, EARNINGS_WINDOW_DAYS } from './sec-events'
import type {
  Completeness,
  CompletenessKey,
  MaterialBucket,
  OutcomeKind,
  PendingReason,
  PriceSource,
  QuadrantKey,
  RadarAxis,
  ScoreKey,
  UnpricedReason,
} from './types'

/**
 * 「振り返りのレポート」の画面の文（Phase 1・2026-11-07）。**画面に出る固定の文はこのファイルだけに置く**。
 * 部品（components/review-report/**・次のスライス）はここから引くだけで、自分で文を作らない。
 *
 * 書き方の決まり（PLAN-phase1.md・SPEC.md A・legal 2026-10-24 の線を引き継ぐ）:
 *  - 割合は必ず「N件のうちM件（P%）」（ofText）。件数を落として割合だけにしない
 *  - 点と4マスには SCOPE_NOTE を組にする（点は材料と過程の点で、銘柄や売買の良し悪しではない）
 *  - 10件に満たないときは TENDENCY_MIN_NOTE。「あと◯件」と書かない（R12・カウントダウンにしない）
 *  - 05 の3行は軸ごとの固定文。行き先は /trade の欄名だけ（銘柄・売買の向きに触れない）
 *  - 4マスの言葉はホームにそろえる（オーナー決定 2026-11-19）: マスの名前は呼び名（QUADRANT_SUB）だけ、段と列は軸（QUADRANT_AXIS_LABEL）。
 *    点は「書いた中身」の点なので、点の高い・低いを判断の良し悪しの言葉で呼ばない（旧ラベル QUADRANT_LABEL は消した）。「運」だけ画面側で縁取り
 * 禁止語の検査: scripts/check-review-report.ts (6)（一覧は検査側）。
 */

// ── 見出し・節 ───────────────────────────────────────────────────────────────

export const REPORT_HEADING = '振り返りのレポート'

export const SECTION_IDS = ['accumulation', 'tendency', 'luck', 'analysis'] as const
export type SectionId = (typeof SECTION_IDS)[number]

/** 目次と節の見出し（並びは SECTION_IDS の順で固定） */
export const SECTION_TITLE: Readonly<Record<SectionId, string>> = {
  accumulation: 'これまでの蓄積',
  tendency: '見えてきた傾向',
  /** 旧「運と実力の切り分け」。ホームの4マスの見出し「結果と、／書いた過程は別もの。」と同じ言い方にそろえた（オーナー決定 2026-11-19） */
  luck: '結果と、書いた過程を分けて見る',
  /** 旧「今回の分析」。「分析」が scripts/lib/habits-forbidden.ts の語に当たるため、MC 決定（2026-11-07）で改名 */
  analysis: '前回からの変化',
}

// ── 断り（常時） ─────────────────────────────────────────────────────────────

/** 点と4マスに添える1文。点が出る場所には常に組にする */
export const SCOPE_NOTE = 'この点は、書いた材料と過程についての点で、銘柄や売買の良し悪しではありません。'

/** 点のある記録が10件に満たないとき（aggregate.ts の MIN_RECORDS_FOR_TENDENCY＝10 と同じ数。検査が一致を見る） */
export const TENDENCY_MIN_NOTE = '記録が10件に満たないため、件数だけを並べています。'

/** 元の指示書の「逆のシナリオ」の欄は、いまの「書く」画面に無い。無いものを作った値で埋めない（PLAN D1） */
// 2026-11-08 legal-compliance: 「まだ」を外した（作る予定を約束する読み方にしない。文は法務の文のまま）
export const NO_CONTRA_FIELD_NOTE = '『外れるとしたら』を書く欄は、いまの「書く」画面にはありません。'

/** 見出しの無い記録（旧形式）の扱い */
export function unscoredNote(n: number): string {
  return `見出しの無い${n}件は、点を付けず件数だけ数えています。`
}

/** 点は本人が書いた欄から決まった規則で付ける。何を数えたかの1文 */
export const SCORE_SOURCE_NOTE =
  '点は、あなたが買う前に書いた【見立て】【注目】【降りる条件】の文だけから、決まった規則で付けています。株価や損益は読んでいません。'

// ── 数の書き方 ───────────────────────────────────────────────────────────────

/** 「24件のうち7件（29%）」。分母が0なら「0件のうち0件」 */
export function ofText(total: number, count: number): string {
  if (total <= 0) return `${total}件のうち${count}件`
  return `${total}件のうち${count}件（${Math.round((count / total) * 100)}%）`
}

/** 件数「24件」（件数を出す場所はすべてこれ。2026-11-08 に materialReturnCountText の流用から分けた） */
export function countText(n: number): string {
  return `${n}件`
}

/** 「72点」。無ければ「点なし」 */
export function scoreText(total: number | null): string {
  return total === null ? '点なし' : `${Math.round(total)}点`
}

/** 騰落率「+3.2%」「−1.0%」「±0%」（マイナスは U+2212・小数1桁） */
export function returnText(pct: number): string {
  const a = Math.round(Math.abs(pct) * 10) / 10
  const sign = a === 0 ? '±' : pct > 0 ? '+' : '−'
  return `${sign}${a % 1 === 0 ? String(a) : a.toFixed(1)}%`
}

/** 'YYYY-MM' → '2026年7月' */
export function monthText(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return `${y}年${m}月`
}

/** 'YYYY-MM' → '7月'（棒の下の短いラベル） */
export function monthShortText(key: string): string {
  return `${Number(key.split('-')[1])}月`
}

/** 先月との差「先月から +5」「先月から −3」「先月と同じ」。比べる月が無ければその旨（「今月」は aggregateReport に渡した now の月） */
export function monthDeltaText(current: number | null, previous: number | null): string {
  if (current === null) return '今月は、点のある記録がありません。'
  if (previous === null) return '先月は、点のある記録がありません。'
  const d = Math.round(current) - Math.round(previous)
  if (d === 0) return '先月と同じ'
  return `先月から ${d > 0 ? '+' : '−'}${Math.abs(d)}`
}

// ── 01 これまでの蓄積 ─────────────────────────────────────────────────────────

export const KPI_LABEL = {
  written: '書いた記録',
  decided: '結果が出た記録',
  monthScore: '今月の判断プロセス点',
} as const

/** 日足の取得中に「結果が出た記録」の数の場所に出す（取得中の記録を「出せなかった」と見せない。2026-11-08 reviewer W8） */
export const OUTCOME_LOADING_VALUE = '株価を取得中'
/** 日足の取得中に 02②（4マス・材料別）の場所に出す */
export const OUTCOME_LOADING_NOTE = '株価を取得しています。4マスと材料ごとの騰落率は、取得が終わってから出します。'

export const MONTH_COUNT_TITLE = '月ごとに書いた記録の数'
export const MONTH_SCORE_TITLE = '判断プロセス点の月平均'
export const MONTH_SCORE_GAP_NOTE = '点のある記録が無い月は、線を切っています。'
export const RECENT_TITLE = '最近の記録'

/**
 * 最近の記録の1行の「いまの状態」（2026-11-08）。outcome.ts の isClosed（1株も残っていない）で分ける。
 * 一部だけ売った記録は open（まだ持っている）。売買の向きの良し悪しには触れない。
 */
export const RECENT_SIDE_LABEL = { open: '買い（保有中）', closed: '売り終えた' } as const

/**
 * 最近の記録の日付「2026-07-07」。/review の一覧（formatDate の YYYY-MM-DD）と同じ形で、日本時間の暦日。
 * 端末の時間帯に依らない（サーバーと画面で同じ答え）ように、UTC に9時間を足して読む。
 */
export function recentDateText(ms: number): string {
  return new Date(ms + JST_OFFSET_MS).toISOString().slice(0, 10)
}

export const SCORE_TITLE = '判断プロセス点'
export const SCORE_ITEM_LABEL: Readonly<Record<ScoreKey, string>> = {
  specificity: '根拠の具体性',
  exitRule: '降りる条件',
  plannedHold: '予定の期間',
  materialBreadth: '材料が2種類以上',
  catalyst: '【注目】',
}
/** 配点の規則（点の近くに置く説明） */
export const SCORE_ITEM_RULE: Readonly<Record<ScoreKey, string>> = {
  specificity: '【見立て】に単位つきの数字があり、会社の数字を理由にした文もある＝30。片方＝15。',
  exitRule: '【降りる条件】が買値からの%や株価など数字で書かれている＝25。数字の無い文だけ＝12。空欄や「決めていなかった」＝0。',
  plannedHold: '【降りる条件】か【見立て】に「半年は持つ」のような予定の期間がある＝15。',
  materialBreadth: '【見立て】に使った材料が2種類以上＝15。',
  catalyst: '【注目】が書かれている＝15。',
}
/** 過去の取引の記録では【注目】を分母から外す */
export const SCORE_PAST_NOTE = '過去の取引を入れる画面には【注目】の欄が無いため、その記録では【注目】を分母から外し、85点満点を100点に換算しています。'

// ── 02① 見えてきた傾向 ───────────────────────────────────────────────────────

export const COMPLETENESS_TITLE = '記録に書けている項目'
export const COMPLETENESS_LABEL: Readonly<Record<CompletenessKey, string>> = {
  thesis: '見立て',
  plannedHold: '予定の期間',
  exitRule: '降りる条件',
  catalyst: '注目',
}
/** 【注目】の分母は練習の記録だけ */
export const COMPLETENESS_CATALYST_NOTE = '「注目」の分母は、【注目】の欄がある練習の記録だけです。'

/**
 * 02① の見出し。いちばん書けていない項目（書けた割合が最も低い。同じなら固定順で先）から型どおりに作る。
 * 分母が0の項目は飛ばす。全部書けていれば、その旨。
 */
export function tendencyHeading(items: readonly Completeness[]): string {
  const known = items.filter(i => i.total > 0)
  if (known.length === 0) return '書けている項目を数えられる記録が、まだありません。'
  let weakest = known[0]
  for (const i of known) if (i.written / i.total < weakest.written / weakest.total) weakest = i
  const blank = weakest.total - weakest.written
  if (blank === 0) return `4つの項目は、どの記録にも書けていました。`
  return `いちばん書けていないのは「${COMPLETENESS_LABEL[weakest.key]}」です。${ofText(weakest.total, blank)}で空欄でした。`
}

export const MATERIAL_TITLE = '見立てに使った材料の内訳'
export const MATERIAL_LEAD =
  '【見立て】の文のうち、材料の語のあとに「ので」「から」「ため」が続いていたものを数えています。1件の見立てが2つ以上の材料に当たるときは、それぞれに数えます。割合は延べ数で出しています。'
/**
 * ドーナツの中央の数と、凡例の割合の分母が何かを、同じ視界で言う1文（2026-11-08 qa Q4）。
 * 中央は見立てを書いた記録の数、割合の分母は材料の延べ数（1件の見立てが2つ以上の材料に当たると、それぞれに数える）で、数が違うため。
 */
export function materialCountsText(thesisCount: number, mentions: number): string {
  return `真ん中の${countText(thesisCount)}は、見立てを書いた記録の数です。割合の分母は、材料の延べ数${countText(mentions)}です。`
}
export const MATERIAL_BUCKET_LABEL: Readonly<Record<MaterialBucket, string>> = {
  ...MATERIAL_LABEL,
  none: 'どれにも当たらない',
}

// ── 02② 結果と、書いた過程を分けて見る（4マス） ───────────────────────────────────────────────────

export function quadrantLead(placed: number): string {
  return `結果が出た${placed}件を、判断プロセス点（${PROCESS_THRESHOLD}点以上か、未満か）と結果（買った値より上で終えたか、下で終えたか）で4つに分けています。`
}

/** 4マスの名前（マスの主の文字。ホームの4マスと同じ呼び名。旧ラベルの行は 2026-11-19 に外した） */
export const QUADRANT_SUB: Readonly<Record<QuadrantKey, string>> = {
  goodLoss: '不運',
  goodWin: '実力',
  roughLoss: '学びの宝庫',
  roughWin: '運',
}
/**
 * 4マスの直下・SCOPE_NOTE の前に出す1文（2026-11-08 legal-compliance。法務の文のまま・一字も変えない）。
 * 「実力」「運」の呼び名が次の売買の当たり外れを言うものと読まれないようにする。SCOPE_NOTE と同じ扱い（12px 以上・--muted 以上・畳まない・地の上）
 */
export const QUADRANT_NAME_NOTE = '「実力」「運」などは、点と結果の組み合わせに付けた呼び名で、次の売買の結果を示すものではありません。'

/** 「運」のマスだけ画面側で縁取りする */
export const QUADRANT_EMPHASIS: QuadrantKey = 'roughWin'

/** 段の軸は「判断プロセス点 60点以上／未満」（2026-11-08 legal-compliance: 何の点かを軸そのものに書く。60 は PROCESS_THRESHOLD から） */
export const QUADRANT_AXIS_LABEL = {
  good: `判断プロセス点 ${PROCESS_THRESHOLD}点以上`,
  rough: `判断プロセス点 ${PROCESS_THRESHOLD}点未満`,
  win: '上で終えた',
  loss: '下で終えた',
} as const

/**
 * マスの読み上げ名「判断プロセス点 60点以上・下で終えた：不運」（段・列：呼び名。ホームの4マスの aria-label と同じ組み方・2026-11-19）。
 * マスから旧ラベルの行を外したので、目で見れば段と列の見出しで分かる位置を、読み上げでも言えるようにする。
 * 段と列はキーの形（good／rough × Win／Loss＝aggregate.ts の quadrantOf と同じ対応）から引く
 */
export function quadrantCellName(k: QuadrantKey): string {
  const row = k === 'goodLoss' || k === 'goodWin' ? QUADRANT_AXIS_LABEL.good : QUADRANT_AXIS_LABEL.rough
  const col = k === 'goodWin' || k === 'roughWin' ? QUADRANT_AXIS_LABEL.win : QUADRANT_AXIS_LABEL.loss
  return `${row}・${col}：${QUADRANT_SUB[k]}`
}

export function flatText(n: number): string {
  return `買った値と同じ値で終えた${n}件は、4マスに入れず件数だけ数えています。`
}
export function unscoredDecidedText(n: number): string {
  return `結果は出たが見出しの無い${n}件は、点が無いので4マスに入れていません。`
}

export const OUTCOME_LABEL: Readonly<Record<OutcomeKind, string>> = {
  win: '買った値より上で終えた',
  loss: '買った値より下で終えた',
  flat: '買った値と同じ値で終えた',
  pending: '結果待ち',
  unpriced: '株価が取れず、結果を出せなかった',
}
export const PENDING_REASON_LABEL: Readonly<Record<PendingReason, string>> = {
  noPlan: '予定の期間が書かれていないので、売り終えるまで結果待ち',
  planNotYet: '予定の期間がまだ過ぎていないので、結果待ち',
}
export const UNPRICED_REASON_LABEL: Readonly<Record<UnpricedReason, string>> = {
  noBars: 'この銘柄の日足を取得できなかった',
  noEntryBar: '買った日の終値が日足に無い',
  noAfterBar: '予定の期間が過ぎた日の終値が、まだ日足に無い',
  noPrice: '買値が記録に残っていない',
  notFetched: '株価をまだ取りに行っていない',
  badBar: '日足の終値が0以下で、比べられなかった',
}

/** 結果の決め方（02② の下に常時） */
export const OUTCOME_DEFINITION =
  '結果は、売り終えた記録では、売った株数で重み付けした売値の平均と、あなたの記録の買値を比べています。保有中で予定の期間が過ぎた記録では、買った日（休みの日なら、その直前の営業日）の終値と、予定の期間が過ぎた最初の日の終値を、日足どうしで比べています。予定の期間が書かれていない保有中の記録は結果待ちで、決まった期間を当てはめることはしません。'

export function pendingText(n: number): string {
  return `結果待ち ${n}件`
}
export function unpricedText(n: number): string {
  return `株価が取れず、結果を出せなかった ${n}件`
}
/** 日足を取りに行っていない（画面側の上限で後回しにした）件数。unpricedText（取れなかった）とは重ならない（Quadrants.notFetchedCount） */
export function notFetchedText(n: number): string {
  return `株価をまだ取りに行っていません ${n}件`
}

export const MATERIAL_RETURN_TITLE = '材料ごとの、1件あたりの平均の騰落率'
export const MATERIAL_RETURN_LEAD =
  '結果が出た記録を、見立てに使った材料ごとに分け、騰落率を平均しています。1件の見立てが2つ以上の材料に当たるときは、それぞれに数えます。'
export const MATERIAL_RETURN_MIN_NOTE = '3件に満たない材料は、平均を出していません。'
/**
 * 材料別の棒の直下・出所の行の前に出す1文（2026-11-08 legal-compliance。法務の文のまま・一字も変えない）。
 * 平均の騰落率を「この材料で買えば上がる」と読ませない。SCOPE_NOTE と同じ扱い（12px 以上・--muted 以上・畳まない・地の上）。
 * 「上がりやすい」を含むが否定文（「示すものではありません。」で終わる）なので、禁止語の検査 (6) はこの定数だけ例外にする（検査側にも理由）
 */
export const MATERIAL_RETURN_NOTE = '数件ずつの平均で、どの材料で買うと上がりやすいかを示すものではありません。'

/** 「9/11 15:00」（日本時間。recentDateText と同じく UTC に9時間を足して読む） */
export function clockText(ms: number): string {
  const d = new Date(ms + JST_OFFSET_MS)
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

const SOLD_SOURCE = '売り終えた記録はあなたの記録の売値。'

/**
 * 材料ごとの棒の直下に出す出所と時点（R8・2026-11-08 reviewer W3）。warning が true の行は --warning-ink で出す（取得できなかった）。
 * 時点は応答の Date ヘッダ。読めなければ「取得時点が分かりません」（時刻を作らない）。
 */
export function materialReturnSourceText(src: PriceSource): { text: string; warning: boolean }[] {
  switch (src.kind) {
    case 'yahoo':
      return [{
        text: src.at === null
          ? `保有中の記録は Yahoo Finance の日足の終値（取得時点が分かりません）。${SOLD_SOURCE}`
          : `保有中の記録は Yahoo Finance の日足の終値・${clockText(src.at)} 時点。${SOLD_SOURCE}`,
        warning: false,
      }]
    case 'failed':
      return [
        { text: '保有中の記録の日足は、Yahoo Finance から取得できませんでした。', warning: true },
        { text: SOLD_SOURCE, warning: false },
      ]
    case 'none':
      return [{ text: SOLD_SOURCE, warning: false }]
    case 'label':
      return [{ text: `保有中の記録は${src.label}の日足の終値。${SOLD_SOURCE}`, warning: false }]
  }
}
/** 材料ごとの棒に添える件数（中身は countText と同じ。件数一般には countText を使う） */
export function materialReturnCountText(n: number): string {
  return countText(n)
}

// ── 05 前回からの変化（旧 今回の分析）────────────────────────────────────────────────────────────

export const RADAR_TITLE = '5つの軸で見た、今回と前回'
export const RADAR_LEAD = '今回は新しい順に10件、前回はその前の10件から、5つの軸をそれぞれ0〜100で出しています。'
export const RADAR_NO_PREVIOUS = '前回にあたる10件は、まだありません。'
export const RADAR_LEGEND = { current: '今回', previous: '前回' } as const

export const RADAR_AXIS_LABEL: Readonly<Record<RadarAxis, string>> = {
  specificity: '具体性',
  catalyst: '注目を書いた割合',
  exitPlan: '出口の計画',
  breadth: '材料の幅',
  continuity: '記録の継続',
}
export const RADAR_AXIS_RULE: Readonly<Record<RadarAxis, string>> = {
  specificity: '根拠の具体性の点（30点満点）の平均を100に換算',
  catalyst: '【注目】の欄がある記録のうち、書いた記録の割合',
  exitPlan: '【降りる条件】を数字で書いた＝1.0、文だけ＝0.5、無し＝0 の平均',
  breadth: '見立てに使った材料の種類の数 ÷ 5',
  continuity: '記録を書いた週の数 ÷ 期間の週の数',
}
/** 出せない軸（【注目】の欄がある記録が1件も無い） */
export const RADAR_AXIS_NA = '過去の取引の記録だけなので、この軸は出せません。'

export const ANALYSIS_HEAD = { good: '良かった', issue: '課題', next: '次に活かす' } as const
export const ANALYSIS_NONE = '5つの軸の値がすべて同じだったので、良かった点と課題を分けていません。'

/** 良かった: 今回の形でいちばん高い軸 */
export const ANALYSIS_GOOD: Readonly<Record<RadarAxis, string>> = {
  specificity: '【見立て】に、単位つきの数字と会社の数字を理由にした文の両方が入っている記録が中心でした。',
  catalyst: '【注目】を書いた記録が中心でした。',
  exitPlan: '【降りる条件】を数字で書いた記録が中心でした。',
  breadth: '見立てに使った材料が、いくつかの種類にわたっていました。',
  continuity: '期間の中の週の大半で、記録を書いていました。',
}
/** 課題: 今回の形でいちばん低い軸 */
export const ANALYSIS_ISSUE: Readonly<Record<RadarAxis, string>> = {
  specificity: '【見立て】に、単位つきの数字か会社の数字を理由にした文の、どちらかが入っていない記録が中心でした。',
  catalyst: '【注目】を書いていない記録が中心でした。',
  exitPlan: '【降りる条件】が空欄か、数字の無い文だけの記録が中心でした。',
  breadth: '見立てに使った材料が、1〜2種類に寄っていました。',
  continuity: '記録を書いていない週が、期間の中にありました。',
}
/** 次に活かす: 課題の軸に対応する /trade の欄。銘柄・売買の向きには触れない */
export const ANALYSIS_NEXT: Readonly<Record<RadarAxis, string>> = {
  specificity: '/trade の【見立て】に、見た数字を単位つきで1つと、会社で起きた事実を1つ書くと、この軸に数えられます。',
  catalyst: '/trade の【注目】に、次に見る出来事（決算・新製品・金利など）を1つ書くと、この軸に数えられます。',
  exitPlan: '/trade の【降りる条件】に、買値からの%か株価を1つ書くと、この軸に数えられます。',
  breadth: '/trade の【見立て】に、見た事実を2種類以上に分けて書くと、この軸に数えられます。',
  continuity: '/trade で書いた記録が、期間の中の週にまんべんなく並ぶと、この軸に数えられます。',
}

// ── 過去の似た場面（Phase 1b-1・2026-11-09・docs/review-redesign/PLAN-phase1b.md「画面の文」）─────────────
//  文は計画のまま。差し込むのは日付・本数・期間・回数だけ。規則の全文・常時の1文・出所は畳まずに出す（部品側の決まり）。
//  1b-2（SEC 8-K 2.02）の文はこの節の末尾（2026-11-10）。
//  禁止語の検査: scripts/check-review-similar.ts（「−5%」「±3%」は規則の説明として例外）・scripts/check-review-report.ts (6)。
//  計画から変えたところ（2026-11-09 builder）:
//   - 「{H}が過ぎるまで次は数えません」→「その日から{期間}が過ぎるまで、次の場面は数えません」（「次は」が scripts/lib/habits-forbidden.ts の語に当たるため）
//   - 点検の後（reviewer 2026-11-09）: {H} を文に埋めると「…ので、20営業日が過ぎた最初の日の終値」とねじれるので、期間の説明を
//     独立した1文（similarHoldSentence）にし、比べる日は計算と一致する言い方（similarCompareDayText）にした。
//     「過ぎた最初の日」は default（20本あとの足＝20営業日後の当日）と合わないのでやめた。
//     「同じ記録には毎回同じ答え」→「同じ日足からは、毎回同じ答え」（日足は今日から約5年しか取れず、買って約2年を過ぎると節が出なくなるため）

/** 節の見出し（1件のページの h2）。上・下のどちらかを見出しにしない */
export const SIMILAR_HEADING = '過去の似た場面では'

/** 3つの数の並び（固定の順: 上 → 下 → 同じ）と札。部品はこの順のまま並べ、並べ替えない・どれかを大きくしない */
export const SIMILAR_COUNT_ORDER = ['up', 'down', 'same'] as const
export const SIMILAR_COUNT_LABEL: Readonly<Record<(typeof SIMILAR_COUNT_ORDER)[number], string>> = { up: '上', down: '下', same: '同じ' }

/** 回数の書き方「19回」 */
export function similarCountText(n: number): string {
  return `${n}回`
}

/** 常時の1文（畳まない） */
export const SIMILAR_NOTE ='過去に起きた回数で、この先の値動きを示すものではありません。'

/** 期間の書き分けに要る3つ（SimilarScenes の同じ名前の値） */
export interface SimilarHoldArgs {
  holdDays: number
  holdSource: 'written' | 'default'
  /** 本人の言葉（PlannedHold.label）。written のときだけ使う。null なら日数だけを書く */
  holdLabel: string | null
}

/**
 * 期間の説明（独立した1文・結果の文の頭に置く）。
 *  written: 「あなたが書いた予定の期間は「1か月」（30日）です。」（言葉が無ければ「…期間は30日です。」）
 *  default: 「予定の期間が書かれていないので、20営業日で数えました。」
 */
export function similarHoldSentence(a: SimilarHoldArgs): string {
  if (a.holdSource === 'default') return `予定の期間が書かれていないので、${a.holdDays}営業日で数えました。`
  return a.holdLabel ? `あなたが書いた予定の期間は「${a.holdLabel}」（${a.holdDays}日）です。` : `あなたが書いた予定の期間は${a.holdDays}日です。`
}

/** 期間の長さ（規則の全文の「◯が過ぎるまで」）: written「予定の期間（30日）」／default「20営業日」 */
export function similarHoldSpanText(a: Pick<SimilarHoldArgs, 'holdDays' | 'holdSource'>): string {
  return a.holdSource === 'written' ? `予定の期間（${a.holdDays}日）` : `${a.holdDays}営業日`
}

/**
 * 比べる日（similar.ts の endIndexOf と同じ決め方）:
 *  written: 「30日後（休みの日なら次の営業日）」＝その日＋30暦日の日以降の最初の足
 *  default: 「20営業日後」＝その日から20本あとの足
 */
export function similarCompareDayText(a: Pick<SimilarHoldArgs, 'holdDays' | 'holdSource'>): string {
  return a.holdSource === 'written' ? `${a.holdDays}日後（休みの日なら次の営業日）` : `${a.holdDays}営業日後`
}

/** 'YYYY-MM-DD' → '9/1' */
function monthDayText(day: string): string {
  const [, m, d] = day.split('-')
  return `${Number(m)}/${Number(d)}`
}

/** 規則の全文の差し込み（SimilarScenes から部品が詰める。barCount は SimilarScenes.window の本数） */
export interface SimilarRuleTextArgs {
  baseDate: string
  from: string
  to: string
  barCount: number
  holdDays: number
  holdSource: 'written' | 'default'
}

/** 規則の全文（畳まない） */
export function similarRuleText(a: SimilarRuleTextArgs): string {
  const span = similarHoldSpanText(a)
  const t = TREND_THRESHOLD_PCT
  return (
    `似た場面の決め方（決まった規則で数えています。同じ日足からは、毎回同じ答えになります）: ` +
    `あなたが買った日の前の営業日（${monthDayText(a.baseDate)}）を基準にしました。` +
    `(1) その日までの${TREND_BARS}営業日で、終値が「−${t}%以下／−${t}%〜+${t}%／+${t}%以上」のどれだったか、` +
    `(2) その日の終値が前日の終値から ±${BIG_MOVE_PCT}% 以上動いたかどうか、の2つが基準の日と同じ日を、同じ銘柄の日足から探しました。` +
    `探した範囲は ${a.from}〜${a.to}（日足 ${a.barCount.toLocaleString('en-US')}本。すべてあなたが買った日より前）です。` +
    `1つ当てはまったら、その日から${span}が過ぎるまで、次の場面は数えません。` +
    `${similarCompareDayText(a)}が買った日か、それより後になる場面は数えません。`
  )
}

/** 結果の文。期間の説明を独立した1文で先に置き、比べる文は短く。3つの数は部品側で別の要素・同じ大きさにする（上だけを見出しにしない） */
export function similarResultText(s: { count: number; up: number; down: number; same: number } & SimilarHoldArgs): string {
  return (
    `似た場面は${s.count}回。${similarHoldSentence(s)}` +
    `それぞれの日の終値と、${similarCompareDayText(s)}の終値を比べると、上が${s.up}回、下が${s.down}回、同じが${s.same}回でした。`
  )
}

/** 出所と時点「日足: Yahoo Finance（取得 9/11 15:00）」。時点が読めなければ時刻を作らない */
export function similarSourceText(at: number | null): string {
  return at === null ? '日足: Yahoo Finance（取得時点が分かりません）' : `日足: Yahoo Finance（取得 ${clockText(at)}）`
}

// ── 業績の発表の届出のあと（Phase 1b-2・2026-11-10・PLAN-phase1b.md「1b-2 の追加文」）──────────────────────
//  計算は sec-events.ts の earningsScenesOf。言い方は 1b-1 の点検の後の形にそろえる（期間の説明は独立した1文＝similarHoldSentence、
//  比べる日は similarCompareDayText「20営業日後」「30日後（休みの日なら次の営業日）」、決まりの文は「同じ日足と届出の一覧からは」）。
//  計画の追加文から変えたところ（2026-11-10 builder）:
//   - 「受け付けられた日から{k}営業日後」→「受け付けられた後、最初に終値が付いた日から{k}営業日後」（k は反応日から数える。
//     東部時間 16 時より後や休みの日の受付では、受け付けた日と反応日が別の日になり、元の言い方では日数が合わない）。k が 0 のときは別の文（下）
//   - 点検の後（reviewer 2026-11-10 W3）: k=0 は「買った日より前に、受け付けの後の終値が1本も無い」ときで、買った日が最初に終値が付く日そのもの
//     （前の日の引け後の受付）のことも、それより前（金曜 16:30 ET の受付・土曜に買った）のこともある。「最初に終値が付いた日でした」は後者で事実と合わない。
//     買った日以降の日足は読まない決まり（買った日に足があるかで文を変えると、買った日以降の日足で答えが変わる）なので、両方で正しい1文にした
//   - 「{H}が過ぎた最初の日の終値」→「その日から{比べる日}の終値」（1b-1 で「過ぎた最初の日」をやめたのと同じ理由）
//  禁止語の検査: scripts/check-review-sec-events.ts・scripts/check-review-report.ts (6)。

//  呼び名（オーナー決定 2026-11-10）: 「決算発表の届出」→「業績の発表の届出」。区分 2.02（Results of Operations and Financial Condition）は
//  四半期決算のほか、業績の速報なども含むため、「決算」と呼ぶと中身より狭く読まれる。
const EARNINGS_FILING_NAME = `業績の発表の届出（8-K の区分 ${EARNINGS_ITEM}）`

/**
 * 節の見出し（1件のページの h2・2026-11-10 後半）。「過去の似た場面では」と並べて読めるように同じ形にした。
 * 「あと」（「あと◯回」に読まれる語）を使わないので「業績の発表のあとでは」にしない。上・下のどちらかを見出しにしない。
 * 「決算」でなく「業績の発表」（オーナー決定 2026-11-10・上の EARNINGS_FILING_NAME と同じ理由）
 */
export const EARNINGS_HEADING = '過去の業績の発表の届出では'

/**
 * 1文目: 買った日が、直前の 2.02 の反応日から何営業日後か（k は 0〜5）。
 * k=0（買った日より前に、受け付けの後の終値が無い）は、買った日が最初に終値が付く日か、それより前（休みの日の買い）なので、その両方で正しい文
 */
export function earningsLeadText(k: number): string {
  if (k === 0) return `あなたが買ったのは、${EARNINGS_FILING_NAME}が受け付けられた後から、最初に終値が付く日までの間でした（その日を含みます。${EARNINGS_WINDOW_DAYS}営業日以内のときだけ数えます）。`
  return `あなたが買った日は、${EARNINGS_FILING_NAME}が受け付けられた後、最初に終値が付いた日から${k}営業日後でした（${EARNINGS_WINDOW_DAYS}営業日以内のときだけ数えます）。`
}

/** 2文目: 何と何を比べたか */
export function earningsCompareText(a: Pick<SimilarHoldArgs, 'holdDays' | 'holdSource'>): string {
  return `この銘柄のそれより前の ${EARNINGS_ITEM} の届出それぞれについて、受け付けの後の最初の終値と、その日から${similarCompareDayText(a)}の終値を比べました。`
}

/**
 * 1b-2 だけの常時の1文（畳まない・SIMILAR_NOTE の直後・同じ字の大きさと色）。legal-compliance 2026-11-10:
 * 出来事に絞った回数は「この銘柄は決算の後に上がる」と読まれやすい。偏った回数でも表示を変えず（出す／出さないは回数だけで決める）、
 * どの記録にも同じ一般の事実の1文で受ける（上・下の比で文を変えない）
 */
export const EARNINGS_NOTE = '回数は、その3年間の株価全体の向きに左右されます。業績の発表の届出が値動きの理由だったかどうかは、この回数からは分かりません。'

/** 決まりの全文（畳まない） */
export function earningsRuleText(a: Omit<SimilarRuleTextArgs, 'baseDate'>): string {
  const span = similarHoldSpanText(a)
  return (
    `届出の数え方（決まった規則で数えています。同じ日足と届出の一覧からは、毎回同じ答えになります）: ` +
    `数えるのは、区分 ${EARNINGS_ITEM} を含む 8-K だけです（区分 9.01 だけの 8-K と、訂正の届出 8-K/A は数えません）。` +
    `受け付けが米国東部時間の16時より前なら、その日かその後に最初に付いた終値を、16時かそれより後なら、次の日かその後に最初に付いた終値を基点にします。` +
    `探した範囲は ${a.from}〜${a.to}（日足 ${a.barCount.toLocaleString('en-US')}本。すべてあなたが買った日より前）です。` +
    `1つ数えたら、その日から${span}が過ぎるまで、次の届出は数えません。` +
    `${similarCompareDayText(a)}が買った日か、それより後になる届出は数えません。`
  )
}

/** 結果の文。3つの数は部品側で別の要素・同じ大きさ（上だけを見出しにしない） */
export function earningsResultText(s: { count: number; up: number; down: number; same: number } & SimilarHoldArgs): string {
  return `数えた届出は${s.count}回。${similarHoldSentence(s)}上が${s.up}回、下が${s.down}回、同じが${s.same}回でした。`
}

/** 出所と時点「出来事: SEC EDGAR の 8-K（提出書類の区分 2.02）（取得 11/10 15:00）」。時点が読めなければ時刻を作らない */
export function earningsSourceText(at: number | null): string {
  const head = `出来事: SEC EDGAR の 8-K（提出書類の区分 ${EARNINGS_ITEM}）`
  return at === null ? `${head}（取得時点が分かりません）` : `${head}（取得 ${clockText(at)}）`
}
