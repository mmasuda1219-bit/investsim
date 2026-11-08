import type { ReportAggregate } from '@/lib/review/report/types'
import { MATERIAL_LEAD, tendencyHeading } from '@/lib/review/report/text'
import { CompletenessBars } from './charts/CompletenessBars'
import { Donut } from './charts/Donut'

/**
 * 02① 見えてきた傾向。いちばん書けていない項目を型どおりの1文（tendencyHeading）で先に置き、
 * 材料の内訳（Donut）と書けている項目（CompletenessBars）を並べる。
 */
export function Tendency({ aggregate }: { aggregate: ReportAggregate }) {
  return (
    <div className="space-y-6">
      <p className="text-h3 text-ink text-balance max-w-[42rem]" data-report-tendency-heading="">{tendencyHeading(aggregate.completeness)}</p>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-2">
          <Donut materials={aggregate.materials} />
          <p className="text-caption text-muted max-w-[42rem]">{MATERIAL_LEAD}</p>
        </div>
        <CompletenessBars items={aggregate.completeness} />
      </div>
    </div>
  )
}
