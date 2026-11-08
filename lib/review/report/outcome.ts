import type { HistoricalBar } from '@/types'
import { entryFields, plannedHoldOf } from './score'
import type { Outcome, OutcomeInput, OutcomeKind, ReportOutcome } from './types'

/**
 * 1件の記録の「結果」を決める純関数（PLAN-phase1.md D2・2026-11-07）。**価格を読むのはこのファイルだけ**（点は読まない）。
 *
 * 結果が出たとみなすのは2つだけ:
 *  (1) 売り終えた記録（1株も残っていない）: 売った株数で重み付けした売値の平均 vs 本人の記録の買値
 *  (2) 予定の期間が過ぎた保有中（一部だけ売った記録を含む）: 買った日以前の最後の日足終値（その日を含む＝休みの日に買ったなら直前の営業日）
 *      vs 「買った日＋予定の期間」以降の最初の日足終値
 *      （同じ取得元の日足どうし。予定の期間は【降りる条件】→【見立て】から parsePlannedHold で読む）
 * 予定の期間が書かれていない保有中は「結果待ち」。**既定の期間（20営業日など）を当てはめない**（本人が書いていない期間を作らない＝原則9）。
 * 日足が取れない・買った日を覆っていない・期間が過ぎた日の足がまだ無い・終値が 0 以下の記録は「出せなかった」。値で埋めない。
 * 画面側の上限で日足を取りに行っていない記録は、取れなかった記録と分けて reason を notFetched にする（二重に数えない。2026-11-08 reviewer W1）。
 * 買った日の足は「買った日以前の最後の足（その日を含む）」に統一した（2026-11-08 reviewer W5。以前は列の始まりによって
 * 翌営業日の足を拾ったり noEntryBar になったりしていた）。
 * 騰落率が ±0 は flat（4マスに入れず件数だけ）。
 *
 * 入力に持たないもの: 現在時刻（引数 now で受ける）・乱数・利用者。同じ入力には常に同じ答え。
 * 日足の time は秒（types/index.ts の HistoricalBar）。暦日は UTC の YYYY-MM-DD で比べる（components/review/PriceSincePanel.tsx の dayKey と同じ）。
 * 検査: scripts/check-review-report.ts (4)。
 */

const DAY_MS = 86_400_000

/** ms → UTC の暦日（YYYY-MM-DD） */
export function dayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}
const barDay = (b: HistoricalBar) => dayKey(b.time * 1000)

function kindOf(pct: number): OutcomeKind {
  return pct > 0 ? 'win' : pct < 0 ? 'loss' : 'flat'
}

/** 売り終えた（1株も残っていない） */
export function isClosed(input: Pick<OutcomeInput, 'shares' | 'sells'>): boolean {
  return input.sells.length > 0 && input.sells.reduce((s, x) => s + x.shares, 0) >= input.shares
}

/**
 * 予定の期間が過ぎる時刻（entryAt ＋ 予定の日数）。予定が読めなければ null。
 * 保有中の記録のうち、どれの日足を取りに行くかを画面側が決めるのに使う（期間が過ぎたものだけ取る）。
 */
export function plannedDeadline(input: Pick<OutcomeInput, 'entryAt' | 'entryReason'>): number | null {
  const f = entryFields(input.entryReason)
  const plan = f ? plannedHoldOf(f) : null
  return plan ? input.entryAt + plan.days * DAY_MS : null
}

/**
 * @param input 記録（買った日・買値・株数・書いたこと・売り）
 * @param bars  その銘柄の日足（取れていなければ null。画面側の上限で取りに行っていなければ 'notFetched'）。売り終えた記録では読まない
 * @param now   いまの時刻（ms）。予定の期間が過ぎたかどうかの判定だけに使う
 */
export function outcomeOf(input: OutcomeInput, bars: readonly HistoricalBar[] | null | 'notFetched', now: number): Outcome {
  // (1) 売り終えた記録
  if (isClosed(input)) {
    const soldShares = input.sells.reduce((s, x) => s + x.shares, 0)
    const notional = input.sells.reduce((s, x) => s + x.exitPrice * x.shares, 0)
    const averageExitPrice = notional / soldShares
    if (!(input.entryPrice > 0) || !Number.isFinite(averageExitPrice)) {
      return { kind: 'unpriced', returnPct: null, basis: { kind: 'none', reason: 'noPrice' } }
    }
    const pct = ((averageExitPrice - input.entryPrice) / input.entryPrice) * 100
    return { kind: kindOf(pct), returnPct: pct, basis: { kind: 'sold', soldShares, averageExitPrice, entryPrice: input.entryPrice } }
  }

  // (2) 保有中（一部だけ売った記録を含む）
  const f = entryFields(input.entryReason)
  const plan = f ? plannedHoldOf(f) : null
  if (!plan) return { kind: 'pending', returnPct: null, basis: { kind: 'none', reason: 'noPlan' } }
  const deadline = input.entryAt + plan.days * DAY_MS
  if (now < deadline) return { kind: 'pending', returnPct: null, basis: { kind: 'none', reason: 'planNotYet' } }

  if (bars === 'notFetched') return { kind: 'unpriced', returnPct: null, basis: { kind: 'none', reason: 'notFetched' } }
  if (!bars || bars.length === 0) return { kind: 'unpriced', returnPct: null, basis: { kind: 'none', reason: 'noBars' } }
  const sorted = bars.filter(b => Number.isFinite(b.time) && Number.isFinite(b.close)).sort((a, b) => a.time - b.time)
  const entryDay = dayKey(input.entryAt)
  // 買った日以前の最後の足（その日を含む）。休みの日に買ったなら直前の営業日の足になる
  let e = -1
  for (let i = 0; i < sorted.length && barDay(sorted[i]) <= entryDay; i++) e = i
  // 列が買った日より後から始まる（買った日を覆っていない）→ 買った日の終値が無い
  if (e < 0) return { kind: 'unpriced', returnPct: null, basis: { kind: 'none', reason: 'noEntryBar' } }
  const deadlineDay = dayKey(deadline)
  const a = sorted.findIndex(b => barDay(b) >= deadlineDay)
  if (a < 0) return { kind: 'unpriced', returnPct: null, basis: { kind: 'none', reason: 'noAfterBar' } }

  const from = sorted[e]
  const to = sorted[a]
  // 終値が 0 以下の足は比べられない（買値が無い noPrice とは別の理由。2026-11-08 reviewer S3）
  if (!(from.close > 0) || !(to.close > 0)) return { kind: 'unpriced', returnPct: null, basis: { kind: 'none', reason: 'badBar' } }
  const pct = ((to.close - from.close) / from.close) * 100
  return {
    kind: kindOf(pct),
    returnPct: pct,
    basis: { kind: 'held', plannedDays: plan.days, from: { day: barDay(from), close: from.close }, to: { day: barDay(to), close: to.close } },
  }
}

/**
 * 結果 → 集計に渡す形（札・騰落率・理由の札だけ）。買値・売値・終値を持つ basis を落とす（2026-11-08 reviewer S1）。
 */
export function reportOutcomeOf(o: Outcome): ReportOutcome {
  return { kind: o.kind, returnPct: o.returnPct, reason: o.basis.kind === 'none' ? o.basis.reason : null }
}
