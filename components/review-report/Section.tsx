import type { ReactNode } from 'react'
import type { SectionId } from '@/lib/review/report/text'

/**
 * レポートの1節（<section id> ＋ h2）。目次（ReportToc）の href="#id" がここへ飛ぶ。
 * 見出しは §5-2 の階層どおり h2＝text-h2 text-ink。番号は節の順（01〜04・飛び番にしない）で caption/--muted の <p>。
 * scroll-mt はサイトの sticky なヘッダーの下に見出しが隠れないため。
 */
export function Section({ id, number, title, children }: { id: SectionId; number: string; title: string; children: ReactNode }) {
  const headingId = `report-${id}-heading`
  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-24 space-y-3">
      <p className="text-caption text-muted tabular-nums">{number}</p>
      <h2 id={headingId} className="text-h2 text-ink text-balance">{title}</h2>
      {children}
    </section>
  )
}
