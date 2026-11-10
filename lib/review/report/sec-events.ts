import type { HistoricalBar } from '@/types'
import { dayKey } from './outcome'
import { SEARCH_YEARS, barDay, cleanBars, daysAfter, endIndexOf, yearsBefore } from './similar'
import type { EarningsScenes, Sec8kEvent } from './types'

/**
 * 「過去の似た場面では」の 1b-2（2026-11-10・docs/review-redesign/PLAN-phase1b.md「1b-2 のファイル」・DECISIONS 2026-11-09 オーナー決定④）。
 * **業績の発表の届出（SEC 8-K の区分 2.02）から5営業日以内に買った記録**について、同じ銘柄のそれより前の 2.02 の届出ごとに
 * 「受け付けの後に最初に付いた終値」と「期間が過ぎた日の終値」を比べ、上・下・同じの回数を数える純関数。AI は使わない。
 * 通信・時計・環境変数を持たない（取得は lib/review/scenes/sec-events-fetch.ts、検査は scripts/check-review-sec-events.ts）。
 *
 * 決めたこと（2026-11-10 builder。理由つき）:
 *  - 数える届出: form がちょうど '8-K' で、items に '2.02' がある（前後の空白は落とす）もの。
 *    9.01（財務諸表と添付）は 2.02 の添付として毎回付くので見ない＝9.01 だけの 8-K は数えない。8.01・5.02 などは v0 で使わない。
 *    **8-K/A（訂正）は数えない**: 訂正は前に出した 2.02 の発表の直し・差し替えで、同じ1回の決算発表を2回に数えてしまう。
 *    また訂正の受付時刻は「決算の数字が初めて公になった時刻」ではないので、基点の終値の日がずれる（AAPL は 2015〜2026 で 2.02 の 8-K/A が 0 件）
 *  - 受付時刻（acceptanceDateTime）: SEC の submissions は '2026-11-02T21:30:23.000Z' の形で、**末尾の Z どおり UTC**。
 *    （実測 2026-11-10: AAPL の決算発表は米国東部の 16:30 で、夏時間の 7/30 は 20:30Z、冬時間の 11/2 は 21:30Z と季節で1時間ずれる＝UTC。
 *    計画のリスク5「acceptanceDateTime は米国東部時間」は、値の意味ではなく「東部時間に直して見る」の意味で読んだ）。
 *    形が違う文字列（Z の無いもの等）は捨てる（Date.parse が端末の時間帯で読んでしまい、答えが端末で変わるため）
 *  - 米国東部時間への直し方: 2007 年からの米国の夏時間（3月の第2日曜 2:00 から 11月の第1日曜 2:00 まで UTC−4、それ以外 UTC−5）を
 *    式で計算する（Intl に頼らない＝ICU の版で答えが変わらない。検査で Intl と突き合わせる）。2006 年以前の規則は持たない
 *    （日足は今日から約5年しか取れないので使わない）
 *  - 反応日（基点の終値の日）: 東部時間で **16:00:00 ちょうどか、それより後** の受付は次の暦日から、16:00 より前の受付はその日から数えて、
 *    最初に日足がある日。土日・休日の受付も「次に日足がある日」になる。営業日は渡された日足で決める（祝日の表を持たない）。
 *    計画の文は「16時より後は翌営業日」だが、16:00:00 ちょうどの受付は引け（16:00）の終値にはもう間に合わないので、次の日の終値を基点にする
 *    ＝計画の追加文「受け付けの後の最初の終値」に合わせた
 *  - 買った日以降を読まない: 数える過去の届出は **受付の UTC の暦日が買った日（UTC の暦日・similar.ts と同じ dayKey）より前** のものだけ使う。
 *    日足も買った日より前の足だけ。
 *    **引き金（直前の 2.02）だけは時刻で比べる**（オーナー決定 2026-11-10）: 受付時刻 < 買った時刻（entryAt）の届出のうち、いちばん遅いもの。
 *    寄り前に発表する会社（例: KO 受付 2025-02-11T11:59:06Z＝06:59 ET・買った 2025-02-11T15:00Z）の当日買いは k=0 になる。
 *    同じ日でも受付が買った時刻より後（引け後の届出に昼に買った）なら引き金にならない。引き金の届出そのものは数えない。
 *    取得口へは画面が before=買った日の翌日 を渡す（買った日の届出も届く）ので、ここで時刻で切る（URL に時刻を載せない）
 *  - 「5営業日以内」: 0〜5 を含む。k＝反応日から買った日までの営業日の数＝買った日より前の日足のうち反応日以後の本数。
 *    反応日に買った（反応日の足が買った日の足そのもの）なら 0。買った日の前の営業日が反応日なら 1
 *  - 数える場面: 買った日の直前の 2.02（受付がいちばん遅いもの）の反応日より前に反応日がある 2.02 だけ。直前の 2.02 そのものは数えない。
 *    反応日が同じ届出は1回に数える。探す範囲・期間の終わり・重ねない数え方は similar.ts と同じ部品（cleanBars・endIndexOf）と同じ決まり:
 *    範囲は基準日から遡る固定の3年（範囲の頭を日足が覆えていなければ null）／期間の終わりの足が買った日以降になる場面は数えない（そこで打ち切る）／
 *    1つ数えたら期間の終わりの足までは次を数えない（終わりの足そのものは次の候補になってよい）
 *  - 届出の一覧がどこまで遡ってそろっているか（eventsFrom）を受け取り、範囲の頭より EVENTS_COVER_MARGIN_DAYS 日前まで届いていなければ null
 *    （届出が多い会社は submissions の recent が数か月分しかないことがある。欠けた一覧で数えると回数が少なく出るだけで、それと分からない）
 *  - 最小回数 MIN_EARNINGS_SCENES は 10（オーナー決定 2026-11-10・下の注釈）
 *
 * 戻り値に騰落率・平均・終値を持たせない（types.ts の EarningsScenes）。並び順に依らない・入力を書き換えない。
 */

/** 数える届出の様式（ちょうど一致。8-K/A は数えない） */
export const EARNINGS_FORM = '8-K'
/** 数える区分（業績の発表。四半期決算のほか、業績の速報なども含む）。9.01 は見ない */
export const EARNINGS_ITEM = '2.02'
/** 反応日から何営業日後までの買いを対象にするか（0〜5 を含む）。オーナー決定④ 2026-11-09 */
export const EARNINGS_WINDOW_DAYS = 5
/**
 * これ未満の回数なら節ごと出さない。**10（オーナー決定 2026-11-10）**（1b-1 の MIN_SIMILAR_SCENES と同じ値。qa の実測＝米国8社112記録で、
 * 最小10なら 20/30/60日で 64%・90日で 32% の記録に節が出て、片側80%以上の並びは最大21%、を見て決めた）。
 * 2026-11-10 builder の仮の値は 8 だったが、legal-compliance 2026-11-10 の指摘で 10 に上げた: 8 だと「上7・下1」「上8・下0」のような
 * 片寄った並びが出やすく、出来事に絞った回数が「この銘柄は決算の後に上がる」と読まれやすい。
 * 決算発表は年4回なので、3年の範囲で数えられるのは多くて約12回（実測 2026-11-10: AAPL の実データで 11〜12 回）。
 * 10 は範囲の頭で1〜2回欠けると届かない（その記録には節が出ない）。出す／出さないは回数だけで決め、上・下の比では変えない
 */
export const MIN_EARNINGS_SCENES = 10
/** 届出の一覧が範囲の頭よりこの日数だけ前までそろっていること（範囲の頭の直前の休みの日に受け付けた届出の反応日が範囲に入るため） */
export const EVENTS_COVER_MARGIN_DAYS = 7
/** 東部時間の引け（16:00）。この秒数以上の受付は次の日の終値が基点 */
export const ET_CLOSE_SECONDS = 16 * 3600
/** 東部時間の寄り付き（09:30）。日付だけの記録はこの時刻に買ったとみなす（easternOpenOf） */
export const ET_OPEN_SECONDS = 9 * 3600 + 30 * 60

const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000
const ACCEPTANCE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** SEC の受付時刻 → ms。形が違えば null（Z の無い文字列を端末の時間帯で読まない） */
export function parseAcceptance(s: unknown): number | null {
  if (typeof s !== 'string' || !ACCEPTANCE_RE.test(s)) return null
  const ms = Date.parse(s)
  return Number.isFinite(ms) ? ms : null
}

/** その年の m 月（0 始まり）の第 n 日曜日（1 始まり）の日 */
function nthSunday(year: number, month: number, n: number): number {
  const dow = new Date(Date.UTC(year, month, 1)).getUTCDay()
  return 1 + ((7 - dow) % 7) + (n - 1) * 7
}

/** 米国東部時間の UTC からのずれ（時間）。夏時間（2007 年からの規則）なら −4、それ以外 −5 */
export function easternOffsetHours(ms: number): -4 | -5 {
  const y = new Date(ms).getUTCFullYear()
  // 3月の第2日曜 2:00 EST（= 07:00 UTC）から、11月の第1日曜 2:00 EDT（= 06:00 UTC）まで
  const start = Date.UTC(y, 2, nthSunday(y, 2, 2), 7)
  const end = Date.UTC(y, 10, nthSunday(y, 10, 1), 6)
  return ms >= start && ms < end ? -4 : -5
}

/** UTC の ms → 米国東部時間の暦日と、その日の 0:00 からの秒数 */
export function easternWallClock(ms: number): { day: string; seconds: number } {
  const local = ms + easternOffsetHours(ms) * HOUR_MS
  const day = dayKey(local)
  const seconds = Math.floor((local - Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)))) / 1000)
  return { day, seconds }
}

/**
 * 東部時間でその暦日（YYYY-MM-DD）の寄り付き 09:30 の UTC の ms。形が違えば null。
 * 夏時間と冬時間は easternOffsetHours で決める（切り替えは日曜 02:00 ET なので、09:30 ET はどの日も1つに決まる）。
 * 日付だけの過去の記録（source='past'・時刻は 12:00Z で保存）の引き金の比較に使う（2026-11-10 点検 W1・EarningsScenes.tsx）
 */
export function easternOpenOf(day: string): number | null {
  if (!DAY_RE.test(day)) return null
  const wall = Date.parse(`${day}T00:00:00Z`) + ET_OPEN_SECONDS * 1000
  if (!Number.isFinite(wall)) return null
  const edt = wall + 4 * HOUR_MS
  return easternOffsetHours(edt) === -4 ? edt : wall + 5 * HOUR_MS
}

/** 反応日を探し始める暦日: 東部時間 16:00 より前の受付はその日、16:00 ちょうどか後なら次の日 */
export function reactionFromDay(acceptanceMs: number): string {
  const { day, seconds } = easternWallClock(acceptanceMs)
  return seconds >= ET_CLOSE_SECONDS ? daysAfter(day, 1) : day
}

function itemsOf(e: Sec8kEvent): string[] {
  const raw: unknown = (e as { items?: unknown }).items
  if (typeof raw === 'string') return raw.split(',').map(s => s.trim())
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string').map(s => s.trim()) : []
}

/** 数える届出か（form がちょうど 8-K（無ければ 8-K とみなす）・区分 2.02 がある・受付時刻が読める） */
export function isEarningsFiling(e: Sec8kEvent): boolean {
  if (!e || typeof e !== 'object') return false
  if (e.form !== undefined && e.form !== EARNINGS_FORM) return false
  return parseAcceptance(e.acceptanceDateTime) !== null && itemsOf(e).includes(EARNINGS_ITEM)
}

/**
 * 数える届出のうち、受付の UTC の暦日が beforeDay（YYYY-MM-DD）より前のもの。受付の早い順・同じ受付時刻は1つ。
 * API（app/api/stocks/[symbol]/sec-events/route.ts）の `?before=` と earningsScenesOf の数える過去の届出がこれで切る（同じ切り方）。
 * 引き金だけは earningsFilingsBeforeAt（時刻で切る）
 */
export function earningsFilingsBefore(events: readonly Sec8kEvent[], beforeDay: string): { acceptanceDateTime: string; items: string[]; at: number }[] {
  if (!Array.isArray(events) || !DAY_RE.test(beforeDay)) return []
  const seen = new Set<string>()
  const out: { acceptanceDateTime: string; items: string[]; at: number }[] = []
  for (const e of events) {
    if (!isEarningsFiling(e)) continue
    const at = parseAcceptance(e.acceptanceDateTime)!
    if (dayKey(at) >= beforeDay || seen.has(e.acceptanceDateTime)) continue
    seen.add(e.acceptanceDateTime)
    out.push({ acceptanceDateTime: e.acceptanceDateTime, items: itemsOf(e), at })
  }
  return out.sort((a, b) => a.at - b.at)
}

/**
 * 数える届出のうち、受付時刻が atMs（買った時刻）より前のもの。受付の早い順・同じ受付時刻は1つ。
 * 引き金（直前の 2.02）を選ぶためだけに使う（オーナー決定 2026-11-10: 寄り前の発表の当日買いを日付でなく時刻で比べる）
 */
export function earningsFilingsBeforeAt(events: readonly Sec8kEvent[], atMs: number): { acceptanceDateTime: string; items: string[]; at: number }[] {
  if (!Number.isFinite(atMs)) return []
  // 時刻 atMs の UTC の暦日の次の日より前（＝その日まで）を日付で切ってから、時刻で切る（切り方の本体は1つ）
  return earningsFilingsBefore(events, daysAfter(dayKey(atMs), 1)).filter(f => f.at < atMs)
}

export interface EarningsScenesInput {
  bars: readonly HistoricalBar[]
  /** 買った時刻（ms） */
  entryAt: number
  /** 同じ銘柄の 8-K（2.02 以外や買った日以降が混ざっていてよい。中で切る） */
  events: readonly Sec8kEvent[]
  /** 届出の一覧がこの日（YYYY-MM-DD・UTC の暦日）以後は全部そろっている。API の応答の coveredFrom */
  eventsFrom: string
  /** similar.ts と同じ（written は暦日・default は営業日） */
  holdDays: number
  holdSource: 'written' | 'default'
  holdLabel?: string | null
}

/** 節に出す答え。買った日が直前の 2.02 の反応日から5営業日以内でなければ null。数えた回数が MIN_EARNINGS_SCENES 未満なら null */
export function earningsScenesOf(input: EarningsScenesInput): EarningsScenes | null {
  return countEarnings(input, MIN_EARNINGS_SCENES)
}

/**
 * **検査専用**: 最小回数で切らない答え（scripts/check-review-sec-events.ts の手計算の例のため）。
 * 画面（app/**・components/**）からは呼ばない（検査が見る）。数え方は earningsScenesOf と同じ1本の関数
 */
export function earningsScenesUncapped(input: EarningsScenesInput): EarningsScenes | null {
  return countEarnings(input, 0)
}

function countEarnings(input: EarningsScenesInput, minCount: number): EarningsScenes | null {
  const { entryAt, holdDays, holdSource } = input
  if (!Array.isArray(input.bars) || !Array.isArray(input.events) || !Number.isFinite(entryAt)) return null
  if (!Number.isInteger(holdDays) || holdDays < 1) return null
  if (holdSource !== 'written' && holdSource !== 'default') return null
  if (typeof input.eventsFrom !== 'string' || !DAY_RE.test(input.eventsFrom)) return null

  const entryDay = dayKey(entryAt)
  // 買った日より前の足だけ。ここで切るので、これより後の処理は買った日以降の日足を一切読まない
  const before = cleanBars(input.bars).filter(b => barDay(b) < entryDay)
  if (before.length === 0) return null
  const baseDate = barDay(before[before.length - 1])
  const fromDay = yearsBefore(baseDate, SEARCH_YEARS)
  if (barDay(before[0]) > fromDay) return null
  if (input.eventsFrom > daysAfter(fromDay, -EVENTS_COVER_MARGIN_DAYS)) return null
  const start = before.findIndex(b => barDay(b) >= fromDay)

  // 引き金は、買った時刻より前に受け付けた 2.02 のうちいちばん遅いもの（時刻で比べる。買った時刻より後の届出は一切読まない）
  const triggers = earningsFilingsBeforeAt(input.events, entryAt)
  if (triggers.length === 0) return null
  const trigger = triggers[triggers.length - 1]
  // 数える過去の届出は、買った日より前（UTC の暦日）に受け付けたものだけ・引き金そのものは除く（今までどおり）
  const past = earningsFilingsBefore(input.events, entryDay).filter(f => f.at < trigger.at)

  /** 反応日の添え字（before の中）。買った日より前に日足が無ければ −1（＝反応日は買った日か、それより後） */
  const reactionIndex = (at: number): number => {
    const from = reactionFromDay(at)
    return before.findIndex(b => barDay(b) >= from)
  }

  const ti = reactionIndex(trigger.at)
  const k = ti < 0 ? 0 : before.length - ti
  if (k > EARNINGS_WINDOW_DAYS) return null
  const eventDay = ti < 0 ? entryDay : barDay(before[ti])
  const limit = ti < 0 ? before.length : ti

  // それより前の 2.02 の反応日（範囲の中・重複なし・古い順）
  const starts = [...new Set(past.map(f => reactionIndex(f.at)))]
    .filter(i => i >= start && i >= 0 && i < limit)
    .sort((a, b) => a - b)

  let up = 0
  let down = 0
  let same = 0
  let nextFrom = start
  for (const i of starts) {
    if (i < nextFrom) continue
    const end = endIndexOf(before, i, holdDays, holdSource)
    // 期間の終わりが買った日より前に無い。これより後の反応日はもっと遅く終わるので、ここで打ち切る
    if (end === null) break
    const a = before[i].close
    const b = before[end].close
    if (b > a) up++
    else if (b < a) down++
    else same++
    nextFrom = end
  }

  const count = up + down + same
  if (count < minCount) return null
  const label = holdSource === 'written' && typeof input.holdLabel === 'string' ? input.holdLabel.trim() : ''
  return {
    window: { from: barDay(before[start]), to: baseDate, bars: before.length - start },
    baseDate,
    eventDay,
    daysSinceEvent: k,
    count,
    up,
    down,
    same,
    holdDays,
    holdSource,
    holdLabel: label === '' ? null : label,
  }
}
