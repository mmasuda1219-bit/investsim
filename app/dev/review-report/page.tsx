import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ReviewReport, recentRecordsOf, reportItemsOf } from '@/components/review-report/ReviewReport'
import { SimilarScenes, similarScenesForRecord } from '@/components/review-report/SimilarScenes'
import { EarningsScenes, earningsBodyOf, earningsScenesForRecord, secFetchedAtOf } from '@/components/review-report/EarningsScenes'
import { aggregateReport } from '@/lib/review/report/aggregate'
import { daysAfter } from '@/lib/review/report/similar'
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
 *
 * 2026-11-10 Phase 1b-2: さらに下に「過去の業績の発表の届出では」（<EarningsScenes>）の確認の区画を足した（earningsView）。
 *  - 8-K は**実物の SEC EDGAR**を、このサーバーの中で lib/review/scenes/sec-events-fetch.ts の getSecEarningsEvents から取る
 *    （取得口 /api/stocks/[symbol]/sec-events と同じ関数・同じ控え primary_source_cache）。日足は similarView と同じ getHistory（5y・モックなし）。
 *    架空の 8-K・日足は使わない（原則9）。SEC_CONTACT_EMAIL が無い・取れないときは「取得できませんでした」と書いて止まる
 *  - 出すかどうかはページと同じ earningsScenesForRecord（show は true 固定＝本番のスイッチには触れない）
 *  - 区画の外枠の data-dev-earnings に見分け用の文字列を1つだけ直書き（similarView とは別の文字列。scripts/check-review-report.ts (11) が
 *    両方を1回ずつ・本番の束に .map 以外で 0 件を見る）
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
      {await earningsView()}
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

/** 決算の場面を確かめる架空の売買（銘柄は実在・8-K と日足は実データ）。day は UTC の 'YYYY-MM-DD' */
interface EarningsCase {
  symbol: string
  entry: string
  sell: string
  shares: number
  note: string
}

/**
 * 「過去の業績の発表の届出では」の確認の区画（Phase 1b-2）。本番の束では分岐ごと消える（similarView と同じ形）。
 * AAPL の業績の発表（2026-04-30 の引け後に受付 → 反応日 2026-05-01）の前後で k を変えて確かめる。日本株は SEC に無いので取りに行かない。
 * 2026-11-10: 寄り前に発表する会社の当日買い（KO は 2026-10-27 の 06:58 ET ごろに 2.02 を受付＝実測。その日の 15:00Z に買った記録）を足した。
 * 引き金は日付でなく時刻で比べる（オーナー決定 2026-11-10）ので k=0 になる。受付時刻はこのファイルに書かず、SEC の実データから読む
 */
async function earningsView(): Promise<React.ReactNode> {
  let view: React.ReactNode = null
  if (process.env.NODE_ENV !== 'production') {
    const { getHistory } = await import('@/lib/market')
    const { getSecEarningsEvents } = await import('@/lib/review/scenes/sec-events-fetch')
    const contactEmail = process.env.SEC_CONTACT_EMAIL || undefined
    const cases: EarningsCase[] = [
      { symbol: 'AAPL', entry: '2026-05-01', sell: '2026-06-01', shares: 10, note: '反応日に買った（k=0・節が出る）' },
      { symbol: 'AAPL', entry: '2026-05-08', sell: '2026-06-08', shares: 10, note: '反応日から5営業日後（k=5・節が出る）' },
      { symbol: 'AAPL', entry: '2026-05-11', sell: '2026-06-11', shares: 10, note: '反応日から6営業日後（k=6・節を出さない）' },
      { symbol: 'KO', entry: '2026-10-27', sell: '2026-11-09', shares: 10, note: '寄り前に発表する会社の当日買い（受付は 06:58 ET ごろ・15:00Z に買った＝k=0）' },
      { symbol: '7203.T', entry: '2026-05-11', sell: '2026-06-11', shares: 100, note: '日本株（SEC に無いので取りに行かない・節を出さない）' },
    ]
    const bars = new Map<string, Awaited<ReturnType<typeof getHistory>> | null>()
    const barsAt = new Map<string, number | null>()
    for (const c of cases) {
      if (bars.has(c.symbol)) continue
      try {
        bars.set(c.symbol, await getHistory(c.symbol, '5y', { allowMock: false }))
        barsAt.set(c.symbol, Date.now())
      } catch {
        bars.set(c.symbol, null)
        barsAt.set(c.symbol, null)
      }
    }
    const dayMs = (day: string, hour: number) => Date.parse(`${day}T00:00:00Z`) + hour * 3_600_000
    const rows: React.ReactNode[] = []
    for (const [i, c] of cases.entries()) {
      const record: ReviewRecord = {
        id: `dev-earnings-${i + 1}`,
        symbol: c.symbol,
        name: '確かめるための架空の記録',
        source: 'practice',
        entryAt: dayMs(c.entry, 15),
        entryPrice: 1,
        shares: c.shares,
        entryReason: '【見立て】確かめるための架空の記録です。',
        sells: [{ id: `dev-earnings-${i + 1}-s1`, exitAt: dayMs(c.sell, 15), exitPrice: 1, shares: c.shares, exitReason: null }],
        seq: i + 1,
      }
      // 取得口と同じ関数・画面（earningsEventsUrl）と同じ before＝買った日の翌日（買った時刻より後の届出は純関数が時刻で捨てる）。
      // 直列に1本ずつ（同じ会社の一覧は控えから読む）
      const got = await getSecEarningsEvents(c.symbol, daysAfter(c.entry, 1), { contactEmail })
      const sec = got.status === 'ok' ? earningsBodyOf(got) : null
      const b = bars.get(c.symbol) ?? null
      const scenes = earningsScenesForRecord({ show: true, record, bars: b, sec })
      const why =
        got.status === 'failed'
          ? `8-K を取得できませんでした（${contactEmail ? '通信または応答の形' : 'SEC_CONTACT_EMAIL が未設定'}）。`
          : got.status === 'empty'
            ? '米国株でない・SEC の表に無いので、取りに行きません（節を出しません）。'
            : b === null
              ? '日足を取得できなかったので、確かめられません。'
              : 'この記録では節を出しません（earningsScenesForRecord が null）。'
      rows.push(
        <div key={record.id} className="space-y-2">
          <p className="text-small text-muted tabular-nums">
            {c.symbol}・買った日 {c.entry}・売った日 {c.sell}（{c.shares}株）／{c.note}
          </p>
          {scenes ? (
            <EarningsScenes scenes={scenes} barsFetchedAt={barsAt.get(c.symbol) ?? null} secFetchedAt={secFetchedAtOf(sec)} idSuffix={String(i + 1)} />
          ) : (
            <p className="text-small text-ink-2">{why}</p>
          )}
        </div>,
      )
    }
    view = (
      <section className="max-w-[760px] mx-auto space-y-6" data-dev-earnings="DEV-EARNINGS-DO-NOT-SHIP">
        <p className="max-w-[42rem] rounded-card border border-border bg-surface px-4 py-3 text-small text-ink">
          開発用の確認: 「過去の業績の発表の届出では」（/review/[recordId] の売り終えた米国株の記録・本番は lib/features.ts の SHOW_SIMILAR_SCENES と SHOW_EARNINGS_SCENES が false で出ません）。
          下の記録（銘柄・買った日・売った日）は確かめるための架空の売買です。8-K は SEC EDGAR の実データ（取得口と同じ関数・同じ控え）、日足は実在の銘柄の実データ（5年・モックなし）です。
        </p>
        {rows}
      </section>
    )
  }

  return view
}
