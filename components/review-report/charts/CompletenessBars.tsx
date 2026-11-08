'use client'

import type { Completeness } from '@/lib/review/report/types'
import { COMPLETENESS_CATALYST_NOTE, COMPLETENESS_LABEL, COMPLETENESS_TITLE, ofText } from '@/lib/review/report/text'
import { SHAPE_TRANSITION, useRevealOnce } from '../useRevealOnce'

/**
 * 記録に書けている項目（02①）。4項目の横棒。無彩色（塗り --ink・枠 --border）。
 * いちばん書けていない項目（tendencyHeading と同じ選び方: 分母0を飛ばし、割合が最も低い・同じなら固定順で先）は
 * 注意色の「文字」（--warning-ink・太字）で示す。赤い札・色の付いた棒は作らない。言葉は見出し（tendencyHeading）が担う。
 * 割合は必ず「N件のうちM件（P%）」の文字で出す（棒は aria-hidden の飾り。値は文字が正）。
 * 動きは棒の scaleX だけ。reduced-motion は最初から最終形。
 */
function weakestKey(items: readonly Completeness[]): Completeness['key'] | null {
  const known = items.filter(i => i.total > 0)
  if (known.length === 0) return null
  let w = known[0]
  for (const i of known) if (i.written / i.total < w.written / w.total) w = i
  return w.written === w.total ? null : w.key
}

export function CompletenessBars({ items }: { items: readonly Completeness[] }) {
  const { ref, revealed } = useRevealOnce<HTMLUListElement>()
  const weakest = weakestKey(items)

  return (
    <div className="space-y-2">
      <p className="text-small font-semibold text-ink">{COMPLETENESS_TITLE}</p>
      <ul ref={ref} className="max-w-[36rem]">
        {items.map(i => {
          const ratio = i.total > 0 ? i.written / i.total : 0
          const isWeak = i.key === weakest
          return (
            <li key={i.key} className="border-t border-border first:border-t-0 py-2 space-y-1" data-report-weakest={isWeak ? '' : undefined}>
              <div className="flex items-baseline justify-between gap-3">
                <span className={`text-small ${isWeak ? 'font-semibold text-warning-ink' : 'text-ink'}`}>{COMPLETENESS_LABEL[i.key]}</span>
                <span className={`shrink-0 text-small tabular-nums whitespace-nowrap ${isWeak ? 'font-semibold text-warning-ink' : 'text-ink'}`}>
                  {ofText(i.total, i.written)}
                </span>
              </div>
              <div className="h-2 w-full rounded-field border border-border" aria-hidden="true">
                <div
                  className={`h-full rounded-field bg-ink origin-left transition-transform ${SHAPE_TRANSITION} ${revealed ? 'scale-x-100' : 'scale-x-0'} motion-reduce:scale-x-100`}
                  style={{ width: `${ratio * 100}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>
      <p className="text-caption text-muted max-w-[42rem]">{COMPLETENESS_CATALYST_NOTE}</p>
    </div>
  )
}
