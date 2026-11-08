import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ReviewReport, recentRecordsOf, reportItemsOf } from '@/components/review-report/ReviewReport'
import { aggregateReport } from '@/lib/review/report/aggregate'

/**
 * 開発用の確認ページ（「振り返りのレポート」Phase 1・2026-11-07・docs/review-redesign/PLAN-phase1.md）。
 * 見本データ（scripts/fixtures/review-report-seed.ts・架空の24件）で <ReviewReport> を組み立てて、見た目と動きを確かめるためだけの画面。
 *
 * 本番に出さない仕組み（3重）:
 *  1. process.env.NODE_ENV === 'production' なら notFound()（next build ／ next start では常に 404）
 *  2. 見本は NODE_ENV !== 'production' の分岐の中の await import() でだけ読む。本番の束では NODE_ENV が文字列で置き換わり、
 *     この分岐ごと消えるので見本のファイルが束に入らない（scripts/check-review-report.ts (11) がビルド後の .next を
 *     見分け用の文字列で検索して確かめる）
 *  3. noindex・nofollow。app/sitemap.ts に載せない（検査 (10)）
 * ログイン不要（proxy.ts／middleware.ts はこのリポジトリに無い。開発専用なので守るものが無い）。
 * next.config.ts は凍結のまま（pageExtensions で外す方法は取らない）。
 */
export const metadata: Metadata = {
  title: '振り返りのレポート（開発用）',
  robots: { index: false, follow: false },
}

export default async function DevReviewReportPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <div className="pt-1 pb-4 md:pb-5 space-y-6">{await seedView()}</div>
}

/**
 * 見本で組み立てた画面。本番の束では NODE_ENV が 'production' に置き換わって分岐ごと消える。
 * （ページ本体の notFound() のあとに同じ比較を書くと、TypeScript が型を絞って「常に真」と判定するので関数を分けている）
 */
async function seedView(): Promise<React.ReactNode> {
  let view: React.ReactNode = null
  if (process.env.NODE_ENV !== 'production') {
    const seed = await import('@/scripts/fixtures/review-report-seed')
    const items = reportItemsOf(seed.SEED_RECORDS, seed.SEED_BARS, seed.SEED_NOW)
    // 最上部の断り。見分け用の文字列と取得元ラベル（SEED_SOURCE_LABEL）はこのファイルに注釈も含めて直書きせず見本の定数から読む
    // （直書きすると本番の束に残り、(11) の検索に掛かる。(11) はどちらの文字列も探す・2026-11-08 reviewer S5）
    view = (
      <>
        <p className="max-w-[42rem] rounded-card border border-border bg-surface px-4 py-3 text-small text-ink" data-dev-seed-banner="">
          {seed.SEED_SOURCE_LABEL}（{seed.SEED_FIXTURE_DO_NOT_SHIP}）。実在の銘柄・実データではありません。
        </p>
        <ReviewReport
          aggregate={aggregateReport(items, seed.SEED_NOW)}
          notes={[]}
          recent={recentRecordsOf(seed.SEED_RECORDS)}
          priceSource={{ kind: 'label', label: seed.SEED_SOURCE_LABEL }}
        />
      </>
    )
  }

  return view
}
