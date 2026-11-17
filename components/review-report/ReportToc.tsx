import { REPORT_HEADING, type SectionId } from '@/lib/review/report/text'

export interface TocItem {
  id: SectionId
  number: string
  title: string
}

/**
 * レポートの目次。
 *  - PC（md 以上）: 左の列に sticky。top はサイトの sticky なヘッダー（SiteNav）の下に隠れない高さ（top-20）
 *  - スマホ: 本文の上に横スクロールの札。横スクロールはこの箱の中だけ（ページ全体を横に揺らさない）
 *  - ホバーは面を塗らず、札の線を --ink に明るくする（地の上の札＝DESIGN.md §5-1。S-D5 2026-11-17）。PC は線を透明で持っておき、
 *    ホバーのときだけ見せる（md: の指定は hover: より後に出るので、md:hover:border-ink を別に書く）
 * 状態を持たない（いまどの節かを追いかけない＝スクロールに連動して動かさない §5-6）ので 'use client' は付けない。
 */
export function ReportToc({ items }: { items: readonly TocItem[] }) {
  return (
    <nav aria-label={REPORT_HEADING} className="md:sticky md:top-20 md:self-start">
      <ol className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:block md:space-y-1 md:overflow-visible md:px-0 md:pb-0">
        {items.map(it => (
          <li key={it.id} className="shrink-0">
            <a
              href={`#${it.id}`}
              className="flex items-baseline gap-2 whitespace-nowrap rounded-field border border-border px-3 py-1.5 text-small text-ink hover:border-ink md:border-transparent md:px-2 md:whitespace-normal md:hover:border-ink"
            >
              <span className="text-caption text-muted tabular-nums">{it.number}</span>
              <span>{it.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
