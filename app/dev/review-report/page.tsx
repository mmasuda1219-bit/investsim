import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ReviewReport, recentRecordsOf, reportItemsOf } from '@/components/review-report/ReviewReport'
import { SimilarScenes, similarScenesForRecord } from '@/components/review-report/SimilarScenes'
import { aggregateReport } from '@/lib/review/report/aggregate'
import type { ReviewRecord } from '@/lib/review/record'
import type { HistoricalBar } from '@/types'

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
 *
 * 2026-11-09 Phase 1b-1（PLAN-phase1b.md）: 下に「過去の似た場面では」（<SimilarScenes>）の確認の区画を足した（similarView）。
 *  - 日足は**実在の銘柄の実データ**を、このサーバーの中で lib/market の getHistory(symbol, '5y', { allowMock: false }) から取る
 *    （/review/[recordId] が読む /api/stocks/[symbol]/history と同じ関数・同じ期間・モックに落ちない）。架空の日足は画面に出さない（原則9）。
 *    取れなければ「取得できませんでした」と書くだけで、値で埋めない
 *  - 確かめるための記録（銘柄・買った日・売った日・予定の期間）は架空の売買。見本のファイル（seed）には足さない:
 *    seed は「実在の銘柄コードを持たない」ことを check-review-report.ts (7) が見ているため。記録はこのファイルの
 *    NODE_ENV の分岐の中で作る（本番の束には入らない）
 *  - 節を出すかどうかはページと同じ similarScenesForRecord で決める（show は true 固定＝本番の SHOW_SIMILAR_SCENES には触れない）。
 *    出ない記録（保有中・一部売り・回数が最小未満）は、出ない理由を開発用の1行で書く
 *  - 区画の外枠の data-dev-similar に見分け用の文字列を1つだけ直書きしている（2026-11-09 reviewer W1）。この分岐は本番の束から
 *    消えるので、ビルド後の .next に残っていれば分岐が消えていない＝区画が本番に入った印。scripts/check-review-report.ts (11) が
 *    .map 以外で 0 件を見る（このファイル自身のソースが .map の sourcesContent に入るため .map は除く＝review-report-seed と同じ扱い）
 */
export const metadata: Metadata = {
  title: '振り返りのレポート（開発用）',
  robots: { index: false, follow: false },
}

export default async function DevReviewReportPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return (
    <div className="pt-1 pb-4 md:pb-5 space-y-6">
      {await seedView()}
      {await similarView()}
    </div>
  )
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

/** 確かめるための架空の売買（銘柄は実在・日足は実データ）。day は UTC の 'YYYY-MM-DD' */
interface SimilarCase {
  symbol: string
  entry: string
  /** 買う前に書いた文（予定の期間は similarScenesForRecord の中で読む＝ページと同じ） */
  reason: string
  shares: number
  sells: { day: string; shares: number }[]
  /** 何を確かめる記録か（開発用の1行） */
  note: string
}

/**
 * 「過去の似た場面では」の確認の区画（Phase 1b-1）。本番の束では分岐ごと消える（seedView と同じ形）。
 * 記録は架空、日足は実データ。銘柄は直列に1本ずつ取る（同じ銘柄は1回だけ）。
 */
async function similarView(): Promise<React.ReactNode> {
  let view: React.ReactNode = null
  if (process.env.NODE_ENV !== 'production') {
    const { getHistory } = await import('@/lib/market')
    // 2026-11-09 に実データで回数を確かめて選んだ記録（数は日足の取り直しで変わりうる。範囲は買った日から固定なので、
    // 過去の日足が書き換わらない限り同じ）。AAPL 2026-03-02 は最小回数ちょうど前後、7203.T は予定の期間ありの例
    const cases: SimilarCase[] = [
      { symbol: 'AAPL', entry: '2026-03-02', reason: '【見立て】確かめるための架空の記録です。', shares: 10, sells: [{ day: '2026-04-01', shares: 10 }],
        note: '売り終えた記録・予定の期間なし（20営業日で数える）' },
      { symbol: '7203.T', entry: '2026-02-02', reason: '【見立て】確かめるための架空の記録です。1か月は持つ。', shares: 100, sells: [{ day: '2026-03-05', shares: 100 }],
        note: '売り終えた記録・予定の期間あり（1か月＝30日）' },
      { symbol: 'MSFT', entry: '2026-06-01', reason: '【見立て】確かめるための架空の記録です。', shares: 5, sells: [{ day: '2026-07-01', shares: 5 }],
        note: '売り終えた記録・回数が最小に届かない例（節を出さない）' },
      { symbol: '9983.T', entry: '2026-05-11', reason: '【見立て】確かめるための架空の記録です。', shares: 100, sells: [],
        note: '保有中（節を出さない）' },
      { symbol: '9983.T', entry: '2026-05-11', reason: '【見立て】確かめるための架空の記録です。', shares: 100, sells: [{ day: '2026-06-10', shares: 50 }],
        note: '一部売り（節を出さない）' },
    ]
    const fetched = new Map<string, { bars: HistoricalBar[] | null; at: number | null }>()
    for (const c of cases) {
      if (fetched.has(c.symbol)) continue
      try {
        const bars = await getHistory(c.symbol, '5y', { allowMock: false })
        fetched.set(c.symbol, { bars, at: Date.now() })
      } catch {
        fetched.set(c.symbol, { bars: null, at: null })
      }
    }
    const dayMs = (day: string, hour: number) => Date.parse(`${day}T00:00:00Z`) + hour * 3_600_000
    view = (
      <section className="max-w-[760px] mx-auto space-y-6" data-dev-similar="DEV-SIMILAR-DO-NOT-SHIP">
        <p className="max-w-[42rem] rounded-card border border-border bg-surface px-4 py-3 text-small text-ink">
          開発用の確認: 「過去の似た場面では」（/review/[recordId] の売り終えた記録・本番は lib/features.ts の SHOW_SIMILAR_SCENES が false で出ません）。
          下の記録（銘柄・買った日・売った日）は確かめるための架空の売買です。日足は実在の銘柄の実データ（lib/market の getHistory・5年・モックなし）です。
        </p>
        {cases.map((c, i) => {
          const record: ReviewRecord = {
            id: `dev-similar-${i + 1}`,
            symbol: c.symbol,
            name: '確かめるための架空の記録',
            source: 'practice',
            entryAt: dayMs(c.entry, 1),
            entryPrice: 1,
            shares: c.shares,
            entryReason: c.reason,
            sells: c.sells.map((s, k) => ({ id: `dev-similar-${i + 1}-s${k + 1}`, exitAt: dayMs(s.day, 2), exitPrice: 1, shares: s.shares, exitReason: null })),
            seq: i + 1,
          }
          const got = fetched.get(c.symbol) ?? { bars: null, at: null }
          const scenes = similarScenesForRecord({ show: true, record, bars: got.bars })
          return (
            <div key={record.id} className="space-y-2">
              <p className="text-small text-muted tabular-nums">
                {c.symbol}・買った日 {c.entry}・{c.sells.length === 0 ? 'まだ売っていない' : `売った日 ${c.sells.map(s => `${s.day}（${s.shares}株）`).join('、')}`}・{c.shares}株／{c.note}
              </p>
              {scenes ? (
                <SimilarScenes scenes={scenes} fetchedAt={got.at} idSuffix={String(i + 1)} />
              ) : (
                <p className="text-small text-ink-2">
                  {got.bars === null ? '日足を取得できなかったので、確かめられません。' : 'この記録では節を出しません（similarScenesForRecord が null）。'}
                </p>
              )}
            </div>
          )
        })}
      </section>
    )
  }

  return view
}
