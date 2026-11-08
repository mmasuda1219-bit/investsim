import type { ReportAggregate } from '@/lib/review/report/types'
import {
  ANALYSIS_GOOD,
  ANALYSIS_HEAD,
  ANALYSIS_ISSUE,
  ANALYSIS_NEXT,
  ANALYSIS_NONE,
  NO_CONTRA_FIELD_NOTE,
  RADAR_LEAD,
  RADAR_NO_PREVIOUS,
  SCOPE_NOTE,
} from '@/lib/review/report/text'
import { Radar } from './charts/Radar'

/**
 * 05 前回からの変化。レーダー（今回＝新しい順に10件／前回＝その前の10件）と、
 * 良かった／課題／次に活かす の3行（aggregate.analysis＝pickAnalysis の結果 → text.ts の軸ごとの固定文）。
 * 3行の行き先は /trade の欄名だけ（銘柄・売買の向きに触れない）。前回が無いときは RADAR_NO_PREVIOUS。
 */
export function Analysis({ aggregate }: { aggregate: ReportAggregate }) {
  const { radar, analysis } = aggregate
  if (!radar.current) return null

  const rows =
    analysis && analysis.good && analysis.issue
      ? [
          { head: ANALYSIS_HEAD.good, body: ANALYSIS_GOOD[analysis.good] },
          { head: ANALYSIS_HEAD.issue, body: ANALYSIS_ISSUE[analysis.issue] },
          { head: ANALYSIS_HEAD.next, body: ANALYSIS_NEXT[analysis.issue] },
        ]
      : null

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-small text-ink-2 max-w-[42rem]">{RADAR_LEAD}</p>
        {!radar.previous && <p className="text-small text-ink-2 max-w-[42rem]">{RADAR_NO_PREVIOUS}</p>}
      </div>

      <Radar radar={radar} />
      <p className="text-caption text-muted max-w-[42rem]" data-report-scope-note="">{SCOPE_NOTE}</p>

      {rows ? (
        <dl className="max-w-[42rem]">
          {rows.map(r => (
            <div key={r.head} className="border-t border-border first:border-t-0 py-3 grid gap-1 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
              <dt className="text-small font-semibold text-ink">{r.head}</dt>
              <dd className="text-small text-ink">{r.body}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-small text-ink max-w-[42rem]">{ANALYSIS_NONE}</p>
      )}

      <p className="text-small text-ink-2 max-w-[42rem]">{NO_CONTRA_FIELD_NOTE}</p>
    </div>
  )
}
