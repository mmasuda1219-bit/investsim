import type { HistoricalBar } from '@/types'
import type { ReviewRecord } from '@/lib/review/record'
import type { MaterialBucket, PriceSource, ReportAggregate, ReportItem } from '@/lib/review/report/types'
import { entryFields, materialsOfThesis } from '@/lib/review/report/score'
import { MIN_RECORDS_FOR_TENDENCY } from '@/lib/review/report/aggregate'
import { isClosed, outcomeOf, reportOutcomeOf } from '@/lib/review/report/outcome'
import { REPORT_HEADING, SECTION_IDS, SECTION_TITLE, TENDENCY_MIN_NOTE, type SectionId } from '@/lib/review/report/text'
import { Accumulation, type RecentRecord } from './Accumulation'
import { Analysis } from './Analysis'
import { LuckQuadrant } from './LuckQuadrant'
import { ReportToc, type TocItem } from './ReportToc'
import { Section } from './Section'
import { Tendency } from './Tendency'

export type { RecentRecord } from './Accumulation'

/** 最近の記録として出す件数 */
export const RECENT_LIMIT = 4

/**
 * 記録の配列 → 最近の記録（新しい順・RECENT_LIMIT 件）。/review と開発用の確認ページが同じ規則で作るための純関数。
 * 材料は【見立て】から materialsOfThesis。見立てが無い／どれにも当たらない＝['none']、見出しの無い記録＝[]（札を出さない）。
 * 価格・損益は読まない（RecentRecord に入れない）。サーバーからも呼ぶので、'use client' の Accumulation.tsx には置かない。
 */
export function recentRecordsOf(records: readonly ReviewRecord[]): RecentRecord[] {
  return [...records]
    .sort((a, b) => b.entryAt - a.entryAt || b.seq - a.seq)
    .slice(0, RECENT_LIMIT)
    .map(r => {
      const f = entryFields(r.entryReason)
      const kinds = f ? materialsOfThesis(f.thesis) : null
      const materials: MaterialBucket[] = kinds === null ? [] : kinds.length > 0 ? kinds : ['none']
      return { id: r.id, entryAt: r.entryAt, symbol: r.symbol, closed: isClosed(r), materials }
    })
}

/**
 * 記録の配列 → 集計の入力（/review と開発用の確認ページが同じ規則で作るための純関数・2026-11-08）。
 * 点の側へ渡すのは id・seq・source・entryAt・entryReason だけ（ScoreInput の Pick と同じ。買値・売値・株数を載せない）。
 * 結果は outcomeOf だけが価格と日足を読み、集計へは札・騰落率・理由の札だけを渡す（reportOutcomeOf で basis を落とす）。
 * bars にキーが無い銘柄＝画面側の上限で取りに行っていない（'notFetched'）、キーがあって null＝取りに行ったが取れなかった。
 * この2つを分けて、同じ記録を「まだ取りに行っていません」と「取れず、出せなかった」の両方に数えない（2026-11-08 reviewer W1）。値で埋めない。
 * @param now いまの時刻（ms）。画面が1回だけ取った値を渡す
 */
export function reportItemsOf(
  records: readonly ReviewRecord[],
  bars: Readonly<Record<string, readonly HistoricalBar[] | null>>,
  now: number,
): ReportItem[] {
  return records.map(r => ({
    id: r.id,
    seq: r.seq,
    source: r.source,
    entryAt: r.entryAt,
    entryReason: r.entryReason,
    outcome: reportOutcomeOf(outcomeOf(r, Object.hasOwn(bars, r.symbol) ? (bars[r.symbol] ?? null) : 'notFetched', now)),
  }))
}

/**
 * 「振り返りのレポート」の入れ物（/review の上部・Phase 1・2026-11-07）。
 * md 以上は 目次（180px）＋本文 の2列、スマホは目次の札を上に1列。節の区切りは border-t と余白（カードの格子にしない）。
 *
 * 点のある記録が MIN_RECORDS_FOR_TENDENCY（10）件に満たないときは、01 と断り（TENDENCY_MIN_NOTE）だけを出し、
 * 02①・02②（4マス・材料別）・05（レーダー）は出さない。「あと◯件」とは書かない（R12）。
 * notes: 件数の注記（「株価をまだ取りに行っていません N件」など）。page 側が text.ts の関数で作って渡す。
 * recent: 最近の記録（新しい順・最大4件を表示）。page 側は買った日・売り終えたか・材料だけを渡し、日付と状態の文は Accumulation が text.ts から引く。
 * priceSource: 材料ごとの棒の直下に出す出所と時点（R8）。
 * outcomesLoading: 日足を取得中。価格に関係ない部分（01 の件数と点・02①・05）は先に出し、結果の数と 02②（4マス・材料別）は取得中の文にする
 * （取得中の記録を「出せなかった」と見せない。2026-11-08 reviewer W8）。
 */
export function ReviewReport({
  aggregate,
  notes,
  recent = [],
  priceSource,
  outcomesLoading = false,
}: {
  aggregate: ReportAggregate
  notes: readonly string[]
  recent?: readonly RecentRecord[]
  priceSource: PriceSource
  outcomesLoading?: boolean
}) {
  const enough = aggregate.scoredCount >= MIN_RECORDS_FOR_TENDENCY
  const shown: readonly SectionId[] = enough
    ? SECTION_IDS.filter(id => id !== 'analysis' || aggregate.radar.current !== null)
    : ['accumulation']
  const toc: TocItem[] = shown.map((id, i) => ({ id, number: String(i + 1).padStart(2, '0'), title: SECTION_TITLE[id] }))
  const numberOf = (id: SectionId) => toc.find(t => t.id === id)?.number ?? ''

  const body = (id: SectionId) => {
    switch (id) {
      case 'accumulation':
        return <Accumulation aggregate={aggregate} recent={recent.slice(0, RECENT_LIMIT)} outcomesLoading={outcomesLoading} />
      case 'tendency':
        return <Tendency aggregate={aggregate} />
      case 'luck':
        return <LuckQuadrant aggregate={aggregate} priceSource={priceSource} outcomesLoading={outcomesLoading} />
      case 'analysis':
        return <Analysis aggregate={aggregate} />
    }
  }

  return (
    <section aria-labelledby="review-report-heading" className="space-y-4" data-review-report="">
      <h2 id="review-report-heading" className="text-h2 text-ink">{REPORT_HEADING}</h2>
      {notes.length > 0 && (
        <ul className="space-y-1 max-w-[42rem]">
          {notes.map(n => (
            <li key={n} className="text-small text-ink-2">{n}</li>
          ))}
        </ul>
      )}

      <div className={enough ? 'space-y-6 md:grid md:grid-cols-[180px_1fr] md:gap-8 md:space-y-0' : ''}>
        {enough && <ReportToc items={toc} />}
        <div className="min-w-0 space-y-10">
          {shown.map((id, i) => (
            <div key={id} className={i === 0 ? '' : 'border-t border-border pt-8'}>
              <Section id={id} number={numberOf(id)} title={SECTION_TITLE[id]}>
                {body(id)}
              </Section>
            </div>
          ))}
          {!enough && <p className="text-small text-ink-2 max-w-[42rem]" data-report-min-note="">{TENDENCY_MIN_NOTE}</p>}
        </div>
      </div>
    </section>
  )
}
