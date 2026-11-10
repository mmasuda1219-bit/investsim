import type { HistoricalBar } from '@/types'
import { openShares, type ReviewRecord } from '@/lib/review/record'
import { dayKey } from '@/lib/review/report/outcome'
import { entryFields, plannedHoldOf } from '@/lib/review/report/score'
import { earningsScenesOf, easternOpenOf } from '@/lib/review/report/sec-events'
import { DEFAULT_HOLD_DAYS, daysAfter } from '@/lib/review/report/similar'
import {
  EARNINGS_HEADING,
  EARNINGS_NOTE,
  SIMILAR_COUNT_LABEL,
  SIMILAR_COUNT_ORDER,
  SIMILAR_NOTE,
  earningsCompareText,
  earningsLeadText,
  earningsResultText,
  earningsRuleText,
  earningsSourceText,
  similarCountText,
  similarSourceText,
} from '@/lib/review/report/text'
import type { EarningsScenes as EarningsScenesData, Sec8kEvent } from '@/lib/review/report/types'

/**
 * 「過去の業績の発表の届出では」（Phase 1b-2・2026-11-10・docs/review-redesign/PLAN-phase1b.md・DESIGN.md §6-22）。
 * 1件のページ /review/[recordId] の、売り終えた米国株の記録で、買った日が業績の発表の届出（SEC 8-K の区分 2.02）の反応日から
 * 5営業日以内のときだけ出す節。計算は lib/review/report/sec-events.ts の純関数、文は text.ts、取得は /api/stocks/[symbol]/sec-events。
 *
 * SimilarScenes.tsx（1b-1）と別のファイルにした理由（2026-11-10 builder）:
 *  - 2つの節は**別々に null になる**（似た場面は回数が足りないが決算の届出は足りる、またはその逆）。1つの節の中の区画にすると、
 *    片方だけのときの見出しと並びの決まりが2通りになる
 *  - 決算の節だけが新しい通信（SEC）を持ち、その門（earningsEventsUrl）が要る。1b-1 の部品は「通信を増やさない」ことを
 *    scripts/check-review-similar.ts (9)〜(11) が部品のソースの形で固定しているので、そこに通信の門を混ぜない
 *
 * 守っていること（1b-1 と同じ・legal-compliance 2026-11-08 の制約・DECISIONS 2026-11-09 の不変条件）:
 *  - 買った日の位置の文・比べ方の文・決まりの全文・結果の文・3つの数・常時の2文（SIMILAR_NOTE と EARNINGS_NOTE）・出所と時点（日足と SEC の2つ）を**すべて畳まない**
 *  - 上・下・同じの3つは**同じ字の大きさ・同じ色・固定の順（上 → 下 → 同じ）**。札と回数の書き方は 1b-1 と同じ定数。色で上下を示さない（§6-4）
 *  - リンク・選ばせる欄・銘柄名を置かない。割合・平均・騰落率を出さない（型に無い）。動きを付けない。文字は 12px 以上
 *  - 390px: 3つの数は3列の格子。文は折り返す。横スクロールを作らない
 * 検査: scripts/check-review-sec-events.ts (15)〜(17)・scripts/check-review-similar.ts (11)（ページの fetch の本数）。
 */

/**
 * 米国株か。lib/review/primary-sources/index.ts の marketOf(symbol).kind === 'us' と同じ式。
 * index.ts は SEC・EDINET の取得口と控え（Supabase）を連れてくるので、画面（'use client' のページ）からは import しない。
 * 同じ答えになることは scripts/check-review-sec-events.ts (15) が銘柄の並びで突き合わせる
 */
export function isUsSymbol(symbol: string): boolean {
  const s = symbol.trim().toUpperCase()
  if (/^([0-9][0-9A-Z]{3})\.T$/.test(s)) return false
  return /^[A-Z][A-Z0-9.-]{0,9}$/.test(s) && !s.includes('.T')
}

/** 売り終えた記録（1回以上売っていて、残りの株が無い＝ページの closed と同じ定義） */
function isClosed(r: ReviewRecord): boolean {
  return r.sells.length > 0 && openShares(r) <= 0
}

/** 取得口の門の入力 */
export interface EarningsFetchGate {
  /** ページは SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES（lib/features.ts）を渡す。session／user などを組み合わせない */
  show: boolean
  record: ReviewRecord
}

/**
 * ページが SEC の取得口を呼ぶ URL。**スイッチ off・保有中・一部売り・米国株でない（日本株など SEC に無い銘柄）なら null＝通信しない**。
 * before は**買った日の翌日**（買った日は UTC の暦日・similar.ts と同じ dayKey）。取得口はそれより前に受け付けた 2.02 を返すので、
 * 買った日の届出までが画面に来て、買った日の翌日以降の届出は来ない。買った日の届出のうち買った時刻より後のものは、純関数（sec-events.ts の
 * earningsFilingsBeforeAt）が時刻で捨てる（オーナー決定 2026-11-10: 寄り前に発表する会社の当日買い）。
 * URL に買った時刻を載せない（日付だけ）＝記録の情報を URL に増やさない。SEC へは今までどおり CIK だけを送る
 */
export function earningsEventsUrl(g: EarningsFetchGate): string | null {
  if (!g.show) return null
  if (!isClosed(g.record)) return null
  if (!isUsSymbol(g.record.symbol)) return null
  if (!Number.isFinite(g.record.entryAt)) return null
  return `/api/stocks/${encodeURIComponent(g.record.symbol.trim().toUpperCase())}/sec-events?before=${daysAfter(dayKey(g.record.entryAt), 1)}`
}

/** 取得口の 200 { status:'ok' } の中身（ページと開発用ページが計算に渡す形） */
export interface EarningsEventsBody {
  events: Sec8kEvent[]
  /** 届出の一覧がこの日（YYYY-MM-DD）以後は全部そろっている */
  coveredFrom: string
  /** SEC から取った時点（ISO 8601） */
  fetchedAt: string
}

/** 応答の中身 → 計算に渡す形。ok 以外（empty・失敗・形が違う）は null＝節を出さない（何も書かない） */
export function earningsBodyOf(body: unknown): EarningsEventsBody | null {
  if (typeof body !== 'object' || body === null) return null
  const b = body as { status?: unknown; events?: unknown; coveredFrom?: unknown; fetchedAt?: unknown }
  if (b.status !== 'ok' || !Array.isArray(b.events) || typeof b.coveredFrom !== 'string' || typeof b.fetchedAt !== 'string') return null
  return { events: b.events as Sec8kEvent[], coveredFrom: b.coveredFrom, fetchedAt: b.fetchedAt }
}

/** fetch の応答を読む。502・400 などは null（失敗は何も書かずに節を出さない＝1b-1・一次情報の節と同じ） */
export async function readEarningsEvents(res: Response): Promise<EarningsEventsBody | null> {
  if (!res.ok) return null
  return earningsBodyOf(await res.json())
}

/** 節を出すかどうかの条件（ページと開発用ページが同じ関数を使う） */
export interface EarningsScenesGate extends EarningsFetchGate {
  /** ページが既に取っている日足（figure.bars）。null＝まだ無い／取れなかった */
  bars: readonly HistoricalBar[] | null
  /** 取得口の答え。null＝まだ無い／取れなかった／米国株でない */
  sec: EarningsEventsBody | null
}

/**
 * 引き金の比較に使う買った時刻（ms）。読めなければ null。
 * 日付だけの過去の記録（source === 'past'。app/api/portfolio/past-trade/route.ts の toIsoNoon で 12:00Z に保存）は、
 * **その日の 09:30 ET（寄り付き）に買ったとみなす**（2026-11-10 点検 W1）。12:00Z は冬時間では 07:00 ET なので、そのままだと
 * 07:30 ET の寄り前の届出が「買った後」になり、季節で答えが変わる。日付だけの記録は正規の取引時間に買ったとみなせ、寄り前の届出はどれも買う前。
 * 09:30 ET は UTC でも同じ暦日（13:30Z か 14:30Z）なので、日足と数える届出の切り方（買った日より前）は変わらない。
 * source が past でない記録は実際の時刻のまま
 */
export function compareAtOf(record: ReviewRecord): number | null {
  if (!Number.isFinite(record.entryAt)) return null
  if (record.source !== 'past') return record.entryAt
  return easternOpenOf(dayKey(record.entryAt))
}

/**
 * スイッチ on・売り終えた米国株の記録・日足と届出の一覧があるときだけ数える。それ以外と、反応日から6営業日以上後の買い・
 * 回数が最小未満・一覧の遡りが足りないときは null（節ごと出さない）。
 * 予定の期間は similarScenesForRecord と同じ読み方（score.ts の plannedHoldOf(entryFields(...))）。読めなければ DEFAULT_HOLD_DAYS 営業日。
 * 買った時刻は compareAtOf（日付だけの過去の記録は 09:30 ET）。取得口の控えの取得時点がその時刻以前・読めないときも null（2026-11-10 点検 S1）
 */
export function earningsScenesForRecord(g: EarningsScenesGate): EarningsScenesData | null {
  if (!g.show) return null
  if (!isClosed(g.record)) return null
  if (!isUsSymbol(g.record.symbol)) return null
  if (!g.bars || !g.sec) return null
  const at = compareAtOf(g.record)
  if (at === null) return null
  // 控えが買った時刻（比べる時刻）以前に作られていたら、当日の引き金が控えに無い恐れがあるので出さない（2026-11-10 点検 S1）
  const fetched = secFetchedAtOf(g.sec)
  if (fetched === null || fetched <= at) return null
  const base = { bars: g.bars, entryAt: at, events: g.sec.events, eventsFrom: g.sec.coveredFrom }
  const f = entryFields(g.record.entryReason)
  const hold = f ? plannedHoldOf(f) : null
  return hold === null
    ? earningsScenesOf({ ...base, holdDays: DEFAULT_HOLD_DAYS, holdSource: 'default' })
    : earningsScenesOf({ ...base, holdDays: hold.days, holdSource: 'written', holdLabel: hold.label })
}

/** 取得時点の ISO 文字列 → ms。読めなければ null（時刻を作らない） */
export function secFetchedAtOf(sec: EarningsEventsBody | null): number | null {
  if (!sec) return null
  const ms = Date.parse(sec.fetchedAt)
  return Number.isFinite(ms) ? ms : null
}

/** idSuffix は同じ画面に2つ以上並べるとき（開発用ページ）だけ。見出しの id が重ならないように */
export function EarningsScenes({ scenes, barsFetchedAt, secFetchedAt, idSuffix }: {
  scenes: EarningsScenesData
  barsFetchedAt: number | null
  secFetchedAt: number | null
  idSuffix?: string
}) {
  const headingId = idSuffix ? `earnings-scenes-heading-${idSuffix}` : 'earnings-scenes-heading'
  const rule = earningsRuleText({
    from: scenes.window.from,
    to: scenes.window.to,
    barCount: scenes.window.bars,
    holdDays: scenes.holdDays,
    holdSource: scenes.holdSource,
  })
  return (
    <section aria-labelledby={headingId} className="space-y-3" data-earnings-scenes="">
      <h2 id={headingId} className="text-h2 text-ink text-balance">{EARNINGS_HEADING}</h2>
      <div className="bg-card rounded-card border border-border px-4 py-4 space-y-4">
        {/* 買った日の位置（k）と、何と何を比べたか */}
        <p className="text-body text-ink max-w-[42rem] break-words" data-earnings-lead="">{earningsLeadText(scenes.daysSinceEvent)}</p>
        <p className="text-small text-ink-2 max-w-[42rem] break-words" data-earnings-compare="">{earningsCompareText(scenes)}</p>
        <p className="text-small text-ink-2 max-w-[42rem] break-words" data-earnings-rule="">{rule}</p>
        <p className="text-body text-ink max-w-[42rem] break-words" data-earnings-result="">{earningsResultText(scenes)}</p>
        {/* 3つの数: 同じ大きさ・同じ色・固定の順。札も数も全部同じ class（1b-1 と同じ定数・同じ形） */}
        <dl className="grid grid-cols-3 gap-2 max-w-[24rem]" data-earnings-counts="">
          {SIMILAR_COUNT_ORDER.map(k => (
            <div key={k} className="rounded-card border border-border bg-surface px-3 py-2 min-w-0" data-earnings-count={k}>
              <dt className="text-small text-ink">{SIMILAR_COUNT_LABEL[k]}</dt>
              <dd className="text-body text-ink tabular-nums">{similarCountText(scenes[k])}</dd>
            </div>
          ))}
        </dl>
        {/* 常時の1文・出所と時点（日足と SEC の2つ。--muted・12px・畳まない） */}
        <p className="text-caption text-muted max-w-[42rem]" data-earnings-note="">{SIMILAR_NOTE}</p>
        {/* 1b-2 だけの常時の1文（legal-compliance 2026-11-10）。上の1文と同じ class・畳まない・上下の比で文を変えない */}
        <p className="text-caption text-muted max-w-[42rem]" data-earnings-note="bias">{EARNINGS_NOTE}</p>
        <p className="text-caption text-muted tabular-nums break-words" data-earnings-source="bars">{similarSourceText(barsFetchedAt)}</p>
        <p className="text-caption text-muted tabular-nums break-words" data-earnings-source="sec">{earningsSourceText(secFetchedAt)}</p>
      </div>
    </section>
  )
}
