'use client'

// ブラウザ側の部品（2026-11-08）。材料の色（./palette）は components/chartTheme.ts（'use client'）の SERIES を読むので、
// サーバーで描くと SERIES が中身の無い参照になって落ちる（next build の /dev/review-report で実際に起きた）。
// サーバーから呼ぶ純関数（recentRecordsOf）は ReviewReport.tsx に置く。
import Link from 'next/link'
import { SCORE_KEYS, type MaterialBucket, type ReportAggregate } from '@/lib/review/report/types'
import { SCORE_WEIGHTS } from '@/lib/review/report/score'
import {
  KPI_LABEL,
  MATERIAL_BUCKET_LABEL,
  OUTCOME_LOADING_VALUE,
  RECENT_SIDE_LABEL,
  RECENT_TITLE,
  SCOPE_NOTE,
  SCORE_ITEM_LABEL,
  SCORE_ITEM_RULE,
  SCORE_PAST_NOTE,
  SCORE_SOURCE_NOTE,
  SCORE_TITLE,
  countText,
  monthDeltaText,
  recentDateText,
  scoreText,
  unscoredNote,
} from '@/lib/review/report/text'
import { MonthBars } from './charts/MonthBars'
import { ScoreLine } from './charts/ScoreLine'
import { materialSwatch } from './palette'

/**
 * 最近の記録の1行。page 側は事実（買った日・売り終えたか）だけを渡し、日付と状態の文はこの部品が text.ts から引く
 * （recentDateText・RECENT_SIDE_LABEL。2026-11-08 に dateText／sideText の受け渡しから変えた＝page で文を作らない）。
 */
export interface RecentRecord {
  /** 買いの Trade.id（/review/[recordId] へのリンク） */
  id: string
  /** 買った日（ms） */
  entryAt: number
  symbol: string
  /** 1株も残っていない（lib/review/report/outcome.ts の isClosed） */
  closed: boolean
  /** 見立てに使った材料（無ければ ['none']。見出しの無い記録は空配列＝札を出さない） */
  materials: readonly MaterialBucket[]
}

/**
 * 01 これまでの蓄積。件数3つは数字タイルの格子にせず、1つの <dl> の行で並べる。
 * 点（今月の判断プロセス点）の直下に SCOPE_NOTE を必ず組にする（12px 以上・--muted 以上・畳まない＝R7）。
 * 「今月」は aggregateReport に渡した now の月（months の末尾。今月に記録が無ければ点は null で「今月は、点のある記録がありません。」）。
 * 先月はその1つ前の月（2026-11-08 reviewer W4。以前は記録のある最後の月を「今月」と呼んでいた）。
 * outcomesLoading の間は「結果が出た記録」の数だけ取得中の文にする（日足を待つ。他の数は価格に関係ないので先に出す）。
 */
export function Accumulation({
  aggregate,
  recent,
  outcomesLoading = false,
}: {
  aggregate: ReportAggregate
  recent: readonly RecentRecord[]
  outcomesLoading?: boolean
}) {
  const { months } = aggregate
  const last = months.length > 0 ? months[months.length - 1] : null
  const prev = months.length > 1 ? months[months.length - 2] : null

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <dl className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-body text-ink">
          <div className="flex items-baseline gap-2">
            <dt className="text-small text-ink-2">{KPI_LABEL.written}</dt>
            <dd className="font-semibold tabular-nums">{countText(aggregate.total)}</dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt className="text-small text-ink-2">{KPI_LABEL.decided}</dt>
            {outcomesLoading ? (
              <dd className="text-small text-muted">{OUTCOME_LOADING_VALUE}</dd>
            ) : (
              <dd className="font-semibold tabular-nums">{countText(aggregate.decidedCount)}</dd>
            )}
          </div>
          {last && (
            <div className="flex flex-wrap items-baseline gap-x-2">
              <dt className="text-small text-ink-2">{KPI_LABEL.monthScore}</dt>
              <dd className="font-semibold tabular-nums">{scoreText(last.averageTotal)}</dd>
              <dd className="text-small text-ink-2 tabular-nums">{monthDeltaText(last.averageTotal, prev?.averageTotal ?? null)}</dd>
            </div>
          )}
        </dl>
        <p className="text-caption text-muted max-w-[42rem]" data-report-scope-note="">{SCOPE_NOTE}</p>
      </div>

      {recent.length > 0 && (
        <div className="space-y-2">
          <p className="text-small font-semibold text-ink">{RECENT_TITLE}</p>
          <ul className="max-w-[42rem]">
            {recent.map(r => (
              <li key={r.id} className="border-t border-border first:border-t-0 py-2">
                <Link href={`/review/${r.id}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-small text-ink hover:underline">
                  <span className="tabular-nums text-ink-2">{recentDateText(r.entryAt)}</span>
                  <span className="font-semibold">{r.symbol}</span>
                  <span className="text-ink-2">{r.closed ? RECENT_SIDE_LABEL.closed : RECENT_SIDE_LABEL.open}</span>
                  {r.materials.map(m => {
                    const sw = materialSwatch(m)
                    return (
                      <span key={m} className="inline-flex items-baseline gap-1 text-caption text-ink-2">
                        <svg viewBox="0 0 8 8" className="size-2 shrink-0" aria-hidden="true">
                          <rect x={0.5} y={0.5} width={7} height={7} fill={sw.fill} stroke={sw.stroke ?? 'none'} />
                        </svg>
                        {MATERIAL_BUCKET_LABEL[m]}
                      </span>
                    )
                  })}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <MonthBars months={months} />
        <div className="space-y-2">
          <ScoreLine months={months} />
          <p className="text-caption text-muted max-w-[42rem]" data-report-scope-note="">{SCOPE_NOTE}</p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-small font-semibold text-ink">{SCORE_TITLE}</p>
        <p className="text-small text-ink-2 max-w-[42rem]">{SCORE_SOURCE_NOTE}</p>
        <dl className="max-w-[42rem]">
          {SCORE_KEYS.map(k => (
            <div key={k} className="border-t border-border first:border-t-0 py-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5">
              <dt className="text-small text-ink">{SCORE_ITEM_LABEL[k]}</dt>
              <dd className="text-small text-ink tabular-nums whitespace-nowrap">{scoreText(SCORE_WEIGHTS[k])}</dd>
              <dd className="col-span-2 text-caption text-muted">{SCORE_ITEM_RULE[k]}</dd>
            </div>
          ))}
        </dl>
        <p className="text-caption text-muted max-w-[42rem]">{SCORE_PAST_NOTE}</p>
        {aggregate.unscoredCount > 0 && <p className="text-caption text-muted max-w-[42rem]">{unscoredNote(aggregate.unscoredCount)}</p>}
      </div>
    </div>
  )
}
