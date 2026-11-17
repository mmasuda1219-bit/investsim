'use client'

import { use, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LoginLink } from '@/components/LoginLink'
import { PriceSincePanel, PRICE_SOURCE, fmtPrice } from '@/components/review/PriceSincePanel'
import { PremiseChain } from '@/components/review/PremiseChain'
import { PlanVsActualBars } from '@/components/review/PlanVsActualBars'
import { PrimarySources } from '@/components/review/PrimarySources'
import { SimilarScenes, similarScenesForRecord } from '@/components/review-report/SimilarScenes'
import { EarningsScenes, earningsEventsUrl, earningsScenesForRecord, readEarningsEvents, secFetchedAtOf, type EarningsEventsBody } from '@/components/review-report/EarningsScenes'
import { findRecord, openShares, type ReviewRecord } from '@/lib/review/record'
import { computeBaseRates, type BaseRate } from '@/lib/review/base-rates'
import { parsePlannedHold } from '@/lib/review/planned-hold'
import { isNoRule, parseExitLevel } from '@/lib/review/exit-rule'
import { parseReason } from '@/lib/trade/reason'
import { fetchPortfolio } from '@/lib/portfolio'
import { SHOW_AI_WATCH, SHOW_EARNINGS_SCENES, SHOW_SIMILAR_SCENES } from '@/lib/features'
import type { HistoricalBar } from '@/types'
import type { PrimarySourceResult } from '@/lib/review/primary-sources/types'

/**
 * 「1件のふりかえり」（S3a・2026-09-30・DECISIONS 2026-09-30 3本目）。
 * 一覧（/review）の1件を、買いの `Trade.id`（uuid）で開く。**AI を使わず、Supabase のマイグレーションも無し**（費用ゼロ）。
 *
 * 上から: ヘッダー（記録 #N・銘柄・買った日 → 売った日・保有日数・札「このサイトは、銘柄や売買の良し悪しを判定しません。…」）
 *   → あなたが書いたこと（見立て／注目／降りる条件・原文のまま）→ 売るときに書いたこと
 *   → ロジックの検証（PremiseChain）→ 言ったこと vs やったこと（PlanVsActualBars＋PriceSincePanel）
 *   → 起きたことの頻度（base-rates・各項目に対象期間／本数／出所／取得時点）
 *   → 過去の似た場面では（Phase 1b-1・SimilarScenes。売り終えた記録・SHOW_SIMILAR_SCENES・回数が最小以上のときだけ。日足は上の figure.bars をそのまま使い、新しい通信をしない）
 *   → 過去の決算発表の届出では（Phase 1b-2・EarningsScenes。売り終えた米国株の記録・SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES のときだけ
 *     /api/stocks/{symbol}/sec-events?before=買った日 を1本足す（スイッチ off なら呼ばない）。日足は上の figure.bars。取得に失敗・null なら何も書かずに出さない）
 *   → あなたが書いていないことの、出どころ（S3c・PrimarySources・一次情報の一覧。status が ok のときだけ節を出す）
 *   → 数字（最下部）→ フッター
 * §7 は S3a では節ごと出さない（S3b）。
 *
 * 守っていること:
 *  - 良し悪しを判定しない（バッジとフッターを常に出す）。点数・ランクを作らない。損益に色を付けない
 *  - 画面に出る株価の数字は図と同じ日足から（/api/stocks/{symbol}/history?period=5y・allowMock:false）。
 *    本人の記録の買値は「あなたの記録では $X」と出所を書いて表示だけにし、値動きの計算根拠にしない（DECISIONS (11)）
 *  - 未記入は「書かれていません」。原文は書き換えない。`--danger` を使わない
 *  - `lib/ai-trader/**`・`lib/investors/**` を import しない
 *  - 見出しの階層（DECISIONS 2026-10-05）: パンくず＝caption/--muted の <p>／h1＝text-h1 text-ink／節の見出し h2＝text-h2 text-ink（20/600）。
 *    法務が要求する注記（バッジ・DISTRIBUTION_NOTE・基準率の直下の行・図の出所・フッター）は大きさ・色・畳み方を変えない
 *
 * ルートの優先: `app/review/backfill/page.tsx`（固定の区切り）は、この動的な区切り `[recordId]` より優先される
 * （Next.js の規約: 固定の区切りが動的な区切りに勝つ）。したがって `/review/backfill` はこのページに来ない。
 * `recordId` が uuid の形でなければ `notFound()`（自分の記録に無い id も同じ）。
 * 検査: scripts/check-review-record.ts。
 */

const DAY_MS = 86_400_000
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NOT_WRITTEN = '書かれていません'
// 札の文言（2026-11-07 PLAN-phase1.md D6・オーナー承認）。/review の上部に「振り返りのレポート」の判断プロセス点を出すことにしたので、
// 「良し悪しを判定しない」の範囲を「銘柄や売買」に限り、点が何に付くか（書いた材料と過程）を同じ札で言う。旧「このサイトは良し悪しを判定しません」
const BADGE = 'このサイトは、銘柄や売買の良し悪しを判定しません。点を付けるのは、書いた材料と過程だけです。'
// フッターの1文目も札と同じ D6 の文言にそろえる（2026-11-08 reviewer W2・MC 決定・オーナー承認済みの D6）。旧「このサイトは、あなたの判断の良し悪しを判定しません。」
// （「判断の良し悪しを判定しない」と言いながら /review で判断プロセス点を出すのは食い違うため）。2文目はそのまま
const FOOTER = 'このサイトは、銘柄や売買の良し悪しを判定しません。点を付けるのは、書いた材料と過程だけです。出しているのは、あなたが書いたことと、実際に起きたことの記録だけです。'
const NO_PLANNED = '予定していた期間は、書かれた文からは読み取れません。'
const DISTRIBUTION_NOTE = '過去の分布であり、将来を予測するものではありません'
// 決算発表の届出の節（Phase 1b-2）の門。1b-1 の門（弁護士確認 E21）を飛び越えて出ないよう、2つのスイッチの両方が on のときだけ
const SHOW_EARNINGS = SHOW_SIMILAR_SCENES && SHOW_EARNINGS_SCENES

function formatDate(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function formatClock(ms: number): string {
  const d = new Date(ms)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
function formatDateTime(ms: number): string {
  const d = new Date(ms)
  return `${formatDate(ms)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
function monthDay(ms: number): string {
  const d = new Date(ms)
  return `${d.getMonth() + 1}/${d.getDate()}`
}
// 損益の書き方（DESIGN.md §6-4）: 符号は必ず付け、マイナスは U+2212。色は付けない（DECISIONS 2026-09-24）
function signOf(v: number): string {
  return v > 0 ? '+' : v < 0 ? '−' : '±'
}
function signedMoney(symbol: string, v: number): string {
  return `${signOf(v)}${fmtPrice(symbol, Math.abs(v))}`
}
function signedPct(v: number): string {
  return `${signOf(v)}${Math.abs(v).toFixed(1)}%`
}

/** 見出し付きの理由から、見出しの本文を取る。見出しが無い（旧形式）なら null */
function sectionOf(text: string | null, label: string): string | null {
  if (!text) return null
  const s = parseReason(text).find(x => x.label === label)
  return s ? s.value : null
}
function isLegacy(text: string | null): boolean {
  if (!text) return false
  const s = parseReason(text)
  return s.length === 1 && s[0].label === null
}

/** 中央 760px に絞る（一覧と同じ幅） */
function Ground({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-1 pb-4 md:pb-5">
      <div className="max-w-[760px] mx-auto space-y-8">{children}</div>
    </div>
  )
}

/** パンくず（段ラベルと同じ caption/--muted・見出し要素にしない） */
function Crumb() {
  return (
    <p className="text-caption text-muted">
      <Link href="/review" className="text-brand hover:underline">振り返り</Link>
      <span aria-hidden> ／ </span>1件のふりかえり
    </p>
  )
}

/** 読み込み中は完成時と同じ形の薄い枠（§6-12）。動かない（R4） */
function LoadingFrame({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="bg-card rounded-card border border-border min-h-24 flex items-center justify-center px-4">
      <span className="text-small text-muted">{label}</span>
    </div>
  )
}

type Figure = { bars: HistoricalBar[] | null; at: number | null }
/** /api/review/[recordId]/primary-sources の読み方: ok の結果か、'unresolved'（まだ解決していない）か、null（出さない） */
type SourcesRead = PrimarySourceResult | 'unresolved' | null
async function readSources(res: Response): Promise<SourcesRead> {
  if (!res.ok) return null
  const body = (await res.json()) as { status?: unknown }
  if (body?.status === 'unresolved') return 'unresolved'
  return body?.status === 'ok' ? (body as PrimarySourceResult) : null
}

/** 書いたことの1枚（見立て／注目／降りる条件）。原文のまま。未記入は「書かれていません」 */
function WrittenCard({ heading, hint, text, writtenAt, source, note }: {
  heading: string
  hint: string
  text: string | null
  writtenAt: number
  source: 'practice' | 'past'
  note?: string
}) {
  return (
    <div className="bg-card rounded-card border border-border px-4 py-3 space-y-1 min-w-0">
      <p className="text-small font-semibold text-ink">{heading}</p>
      <p className="text-caption text-muted">{hint}</p>
      {text ? (
        <p className="text-body text-ink whitespace-pre-line break-words">{text}</p>
      ) : (
        <p className="text-body text-warning-ink">{NOT_WRITTEN}</p>
      )}
      {note && <p className="text-caption text-muted">{note}</p>}
      <p className="text-caption text-muted tabular-nums">
        {source === 'past'
          ? `記録した買った日 ${formatDate(writtenAt)}（あとから入れた記録なので、書いた日時は残っていません）`
          : `記入日時 ${formatDateTime(writtenAt)}`}
      </p>
    </div>
  )
}

/** 売るときに書いたこと（【売る理由】【変化】）。見出しの無い旧形式は全文 */
function SellReadout({ text }: { text: string | null }) {
  if (!text) return <p className="text-body text-warning-ink">{NOT_WRITTEN}</p>
  const sections = parseReason(text)
  if (sections.length === 1 && sections[0].label === null) {
    return <p className="text-body text-ink-2 whitespace-pre-line max-w-[42rem]">{sections[0].value}</p>
  }
  return (
    <dl className="space-y-1">
      {sections.map((s, i) => (
        <div key={`${s.label ?? 'free'}-${i}`} className="flex flex-col sm:flex-row sm:gap-3">
          <dt className="shrink-0 text-small text-muted sm:w-20">{s.label ?? '—'}</dt>
          <dd className="min-w-0 max-w-[42rem] text-body text-ink-2 whitespace-pre-line">{s.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function BaseRateList({ items, at }: { items: BaseRate[]; at: number | null }) {
  const fetched = at !== null && Number.isFinite(at) ? `取得 ${formatClock(at)} 時点` : '取得時点が分かりません'
  return (
    <ul className="space-y-4">
      {items.map(r => (
        <li key={r.key} className="space-y-0.5">
          <p className="text-small text-muted max-w-[42rem]">{r.label}</p>
          <p className="text-body text-ink tabular-nums max-w-[42rem]">{r.value}</p>
          {/* 各項目の直下に、対象期間／本数／出所／取得時点（畳まない） */}
          <p className="text-caption text-muted tabular-nums">
            対象期間 {r.window.from}〜{r.window.to}／日足 {r.window.bars.toLocaleString()}本／{PRICE_SOURCE}／{fetched}
          </p>
        </li>
      ))}
    </ul>
  )
}

export default function ReviewRecordPage({ params }: { params: Promise<{ recordId: string }> }) {
  const { recordId } = use(params)
  // uuid の形でなければ 404（`/review/backfill` は固定の区切りが先に取るので、ここには来ない）
  if (!UUID_RE.test(recordId)) notFound()

  // null = まだ判定中。false = 未ログイン
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  // undefined = 読み込み中。null = 自分の記録に無い
  const [record, setRecord] = useState<ReviewRecord | null | undefined>(undefined)
  const [figure, setFigure] = useState<Figure | 'loading'>('loading')
  const [now] = useState(() => Date.now())
  // 一次情報の一覧（S3c）。null = まだ無い／出さない。GET → 'unresolved' なら POST を 1 回だけ（二重押しを防ぐ）
  const [sources, setSources] = useState<PrimarySourceResult | null>(null)
  const posted = useRef<{ id: string; promise: Promise<SourcesRead> } | null>(null)
  // 決算発表の届出（Phase 1b-2）。取った URL と一緒に持つ（別の記録の答えを使わない）
  const [sec, setSec] = useState<{ url: string; body: EarningsEventsBody } | null>(null)

  useEffect(() => {
    let alive = true
    fetchPortfolio().then(r => {
      if (!alive) return
      setSignedIn(r.status === 'ok')
      if (r.status !== 'ok') return
      const rec = findRecord(r.portfolio.trades, recordId)
      setRecord(rec)
      if (!rec) return
      // 日足は常に 5y（基準率は取れた全期間で数える）。取得時点は応答の Date ヘッダ。読めなければ null（時刻を作らない）
      fetch(`/api/stocks/${rec.symbol}/history?period=5y`)
        .then(async res => {
          if (!res.ok) return { bars: null, at: null } as Figure
          const body = (await res.json()) as unknown
          const bars = Array.isArray(body) ? (body as HistoricalBar[]) : null
          const at = Date.parse(res.headers.get('date') ?? '')
          return { bars, at: Number.isNaN(at) ? null : at } as Figure
        })
        .catch(() => ({ bars: null, at: null }) as Figure)
        .then(f => { if (alive) setFigure(f) })
    })
    return () => { alive = false }
  }, [recordId])

  // 一次情報の一覧（S3c）。記録が描けたら GET → 'unresolved' なら POST を 1 回だけ（promise を ref に持ち、二重押し・二重発火でも 1 本）。
  // ok 以外（該当なし・取得失敗・表や鍵が無い）は何も出さない。他の節は影響を受けない
  const recordKey = record ? record.id : null
  useEffect(() => {
    if (!recordKey) return
    let alive = true
    const url = `/api/review/${recordId}/primary-sources`
    fetch(url, { cache: 'no-store' })
      .then(readSources)
      .then(async r => {
        if (!alive) return
        if (r !== 'unresolved') { if (r) setSources(r); return }
        if (!posted.current || posted.current.id !== recordId) {
          posted.current = { id: recordId, promise: fetch(url, { method: 'POST', cache: 'no-store' }).then(readSources).catch(() => null) }
        }
        const p = await posted.current.promise
        if (alive && p && p !== 'unresolved') setSources(p)
      })
      .catch(() => { /* 出さない */ })
    return () => { alive = false }
  }, [recordKey, recordId])

  // 決算発表の届出（Phase 1b-2）。スイッチ off・保有中・一部売り・米国株でない記録では URL が null で、SEC の取得口を呼ばない。
  // 失敗（502 など）・空（SEC の表に無い）は何も書かずに節を出さない。他の節は影響を受けない
  const secUrl = record ? earningsEventsUrl({ show: SHOW_EARNINGS, record }) : null
  useEffect(() => {
    if (!secUrl) return
    let alive = true
    fetch(secUrl)
      .then(readEarningsEvents)
      .then(body => { if (alive && body) setSec({ url: secUrl, body }) })
      .catch(() => { /* 出さない */ })
    return () => { alive = false }
  }, [secUrl])

  if (signedIn === false) {
    return (
      <Ground>
        <Crumb />
        <div className="bg-card border border-border rounded-card p-5 sm:p-6 space-y-3">
          <p className="text-body text-ink">
            ここには、<strong className="font-semibold">あなたが</strong>買う前に書いた理由と、そのあとの株価が並びます。
          </p>
          <p className="text-small text-ink-2">
            記録はアカウントに保存されるので、ログインが必要です。{SHOW_AI_WATCH ? '「AIの判断を読む」「くらべる」' : '「くらべる」'}はログインなしで使えます。
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <LoginLink className="inline-flex h-12 items-center justify-center rounded-full bg-brand px-5 text-body font-semibold text-on-brand transition-colors hover:bg-brand-strong active:translate-y-px focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2">
              ログインして記録を読み返す
            </LoginLink>
            {/* /watch は SHOW_AI_WATCH（lib/features.ts）で出し分ける。公開か全面非表示かの二択。ログイン状態で分けない */}
            {SHOW_AI_WATCH && (
              <Link href="/watch" className="text-small text-brand hover:underline">
                ログインせずに「AIの判断」を読む
              </Link>
            )}
          </div>
        </div>
      </Ground>
    )
  }

  if (record === undefined) {
    return (
      <Ground>
        <Crumb />
        <LoadingFrame label="記録を読み込んでいます" />
      </Ground>
    )
  }

  // ログイン済みだが、自分の記録にこの id が無い
  if (record === null) notFound()

  // ── 素材 ─────────────────────────────────────────────
  const sells = record.sells
  const closed = sells.length > 0 && openShares(record) <= 0
  const lastSell = sells.length > 0 ? sells[sells.length - 1] : null
  const exitAt = closed && lastSell ? lastSell.exitAt : null
  const exitPrice = closed && lastSell ? lastSell.exitPrice : null
  const heldDays = Math.max(0, Math.round(((exitAt ?? now) - record.entryAt) / DAY_MS))
  const yen = /\.T$/i.test(record.symbol)

  const legacy = isLegacy(record.entryReason)
  const thesis = legacy ? record.entryReason : sectionOf(record.entryReason, '見立て')
  const catalyst = legacy ? null : sectionOf(record.entryReason, '注目')
  const rawExitRule = legacy ? null : sectionOf(record.entryReason, '降りる条件')
  const exitRuleText = isNoRule(rawExitRule) ? null : rawExitRule
  const exitLevel = exitRuleText ? parseExitLevel(exitRuleText, record.entryPrice, { yen }) : null
  const plannedHold = parsePlannedHold(record.entryReason)
  const changeText = closed && lastSell ? sectionOf(lastSell.exitReason, '変化') : null

  const bars = figure === 'loading' ? null : figure.bars
  const quotedAt = figure === 'loading' ? null : figure.at
  // 過去の似た場面（Phase 1b-1）: 既に取った figure.bars を渡すだけ。売り終えた記録・スイッチ on・回数が足りるときだけ（それ以外は null＝節ごと出さない）
  // 予定の期間は similarScenesForRecord の中でレポートと同じ読み方（plannedHoldOf(entryFields(...))）で読む。上の plannedHold（PlanVsActualBars 用）は渡さない
  const similar = similarScenesForRecord({ show: SHOW_SIMILAR_SCENES, record, bars })
  // 決算発表の届出（Phase 1b-2）: 同じ figure.bars と、上で取った届出の一覧。null なら節ごと出さない
  const secBody = sec && sec.url === secUrl ? sec.body : null
  const earnings = earningsScenesForRecord({ show: SHOW_EARNINGS, record, bars, sec: secBody })
  const baseRates = bars ? computeBaseRates({ symbol: record.symbol, bars, entryAt: record.entryAt, exitAt, exitLevel, entryPrice: record.entryPrice }) : []

  const soldLine =
    sells.length === 0
      ? 'まだ売っていません'
      : !closed
        ? `${sells.length}回売っています（最後は ${monthDay(sells[sells.length - 1].exitAt)}・残り ${openShares(record).toLocaleString()}株は保有中）`
        : sells.length === 1
          ? `売った日 ${formatDate(sells[0].exitAt)}`
          : `${sells.length}回に分けて売っています（最後は ${monthDay(sells[sells.length - 1].exitAt)}）`

  return (
    <Ground>
      {/* ── パンくず＋ヘッダー（1つに束ねる。節の間 32px は Ground） ── */}
      <div className="space-y-2">
        <Crumb />
        <header className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <h1 className="text-h1 text-ink">
                記録 #{record.seq}<span className="ml-3">{record.symbol}</span>
              </h1>
              <p className="text-small text-muted">{record.name}</p>
            </div>
            {/* 判定バッジ（常時）。「まだ」を書かない＝いつか判定する約束にしない */}
            <span className="max-w-full sm:max-w-[22rem] rounded-field border border-border px-3 py-1 text-caption text-ink">{BADGE}</span>
          </div>
          <p className="text-small text-ink-2 tabular-nums">
            買った日 {formatDate(record.entryAt)} → {soldLine}
            <span className="text-muted">
              {closed ? `（保有 ${heldDays}日＝暦日）` : `（保有中・${heldDays}日目＝暦日）`}
            </span>
          </p>
          <p className="flex flex-wrap gap-2">
            <span className="rounded-field border border-border px-2 text-caption text-ink">{record.source === 'past' ? '実際の取引の記録' : '練習場の売買'}</span>
            <span className="rounded-field border border-border px-2 text-caption text-ink tabular-nums">{record.shares.toLocaleString()}株</span>
          </p>
        </header>
      </div>

      {/* ── あなたが書いたこと ── */}
      <section className="space-y-3">
        <h2 className="text-h2 text-ink">あなたが書いたこと</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <WrittenCard
            heading="見立て"
            hint="なぜ買うのか"
            text={thesis}
            writtenAt={record.entryAt}
            source={record.source}
            note={legacy ? '見出しの無い記録なので、全文をここに出しています。' : undefined}
          />
          <WrittenCard heading="注目" hint="これから何を見るか" text={catalyst} writtenAt={record.entryAt} source={record.source} />
          <WrittenCard
            heading="降りる条件"
            hint="＝間違いだと分かったら降りる条件"
            text={rawExitRule}
            writtenAt={record.entryAt}
            source={record.source}
            note={rawExitRule && !exitRuleText ? '条件としては書かれていません（あなたの記録のまま出しています）。' : undefined}
          />
        </div>
      </section>

      {/* ── 売るときに、あなたが書いたこと（売っていれば） ── */}
      {sells.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-h2 text-ink">売るときに、あなたが書いたこと</h2>
          <div className="bg-card rounded-card border border-border px-4 py-3 space-y-3">
            {sells.map((s, i) => (
              <div key={s.id + i} className="space-y-1">
                <p className="text-caption text-muted tabular-nums">
                  {sells.length > 1 ? `${i + 1}回目・` : ''}{formatDate(s.exitAt)}・{s.shares.toLocaleString()}株
                </p>
                <SellReadout text={s.exitReason} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── ロジックの検証 ── */}
      <section className="space-y-3">
        <h2 className="text-h2 text-ink">ロジックの検証</h2>
        {/* 説明の注記（法務の注記ではない）: small/--muted */}
        <p className="text-small text-muted max-w-[42rem]">
          書いたことを「前提 → だから → 結論 → 期間 → 注目 → 降りる条件」の順に並べ直したものです。付けるのは「書かれていません」だけで、良し悪しは付けません。
        </p>
        <PremiseChain
          symbol={record.symbol}
          shares={record.shares}
          thesis={thesis}
          catalyst={catalyst}
          exitRule={exitRuleText}
          exitRuleRaw={rawExitRule}
          plannedHold={plannedHold}
        />
      </section>

      {/* ── 言ったこと vs やったこと ── */}
      <section className="space-y-3">
        <h2 className="text-h2 text-ink">言ったこと vs やったこと</h2>
        <div className="bg-card rounded-card border border-border px-4 py-4 space-y-4">
          <div className="space-y-2">
            <p className="text-small text-muted">予定していた期間と、実際に持っていた期間</p>
            {plannedHold ? (
              <PlanVsActualBars planned={plannedHold} entryAt={record.entryAt} exitAt={exitAt} today={now} />
            ) : (
              <p className="text-small text-ink-2 max-w-[42rem]">{NO_PLANNED}</p>
            )}
          </div>
          <PriceSincePanel
            symbol={record.symbol}
            entryAt={record.entryAt}
            entryPrice={record.entryPrice}
            exitAt={exitAt}
            exitPrice={exitPrice}
            exitRuleText={exitRuleText}
            exitLevel={exitLevel}
            bars={figure === 'loading' ? 'loading' : figure.bars}
            quotedAt={quotedAt}
            changeText={changeText}
          />
        </div>
      </section>

      {/* ── 起きたことの頻度 ── */}
      <section className="space-y-3">
        <h2 className="text-h2 text-ink">起きたことの頻度</h2>
        <div className="bg-card rounded-card border border-border px-4 py-4 space-y-4">
          {figure === 'loading' ? (
            <LoadingFrame label="株価を取得しています" />
          ) : bars === null ? (
            <p className="text-small text-warning-ink">株価を取得できなかったので、この節の数字は出していません。</p>
          ) : baseRates.length === 0 ? (
            <p className="text-small text-ink-2 max-w-[42rem]">この記録では、日足から数えられる項目がありませんでした（買った日の日足がまだ無い、または5年より前の買いのため）。</p>
          ) : (
            <BaseRateList items={baseRates} at={quotedAt} />
          )}
          {/* 固定文言（--muted・12px・畳まない） */}
          <p className="text-caption text-muted">{DISTRIBUTION_NOTE}</p>
        </div>
      </section>

      {/* ── 過去の似た場面では（Phase 1b-1・同じ日足から数える。null なら節ごと出さない＝「あと◯回」と書かない） ── */}
      {similar && <SimilarScenes scenes={similar} fetchedAt={quotedAt} />}

      {/* ── 過去の決算発表の届出では（Phase 1b-2・SEC 8-K の区分 2.02。null なら節ごと出さない） ── */}
      {earnings && <EarningsScenes scenes={earnings} barsFetchedAt={quotedAt} secFetchedAt={secFetchedAtOf(secBody)} />}

      {/* ── あなたが書いていないことの、出どころ（S3c・status が ok のときだけ節が出る） ── */}
      <PrimarySources result={sources} />

      {/* ── 数字はいちばん下（small・符号付き・色なし・P10）。「あなたの記録では」と出所を書く ── */}
      <section className="space-y-1">
        <h2 className="text-h2 text-ink">あなたの記録の数字</h2>
        <p className="text-small text-ink-2 tabular-nums">
          あなたの記録では 買 {fmtPrice(record.symbol, record.entryPrice)}<span className="text-muted">（{formatDate(record.entryAt)}）</span>
          {sells.length === 0 && <span className="text-muted">・まだ売っていません（読み返すのはこれからです）</span>}
        </p>
        {sells.map((s, i) => {
          const pnl = (s.exitPrice - record.entryPrice) * s.shares
          const pct = record.entryPrice > 0 ? ((s.exitPrice - record.entryPrice) / record.entryPrice) * 100 : null
          return (
            <p key={s.id + i} className="text-small text-ink-2 tabular-nums">
              {'→ '}売 {fmtPrice(record.symbol, s.exitPrice)}<span className="text-muted">（{formatDate(s.exitAt)}・{s.shares.toLocaleString()}株）</span>
              {pct !== null && <span className={`ml-2 ${pnl === 0 ? 'text-muted' : 'text-ink'}`}>{signedMoney(record.symbol, pnl)}（{signedPct(pct)}）</span>}
            </p>
          )
        })}
        {sells.length > 0 && openShares(record) > 0 && (
          <p className="text-small text-muted tabular-nums">残り {openShares(record).toLocaleString()}株は、まだ売っていません。</p>
        )}
      </section>

      {/* ── フッター ── */}
      <footer className="space-y-2 border-t border-border pt-4">
        <p className="text-small text-ink-2 max-w-[42rem]">{FOOTER}</p>
        <p className="text-small text-ink-2 max-w-[42rem]">
          {plannedHold
            ? `あなたが書いた期間は${plannedHold.label}です。${plannedHold.label}後にこの記録をもう一度開くと、そのときまでの株価が並びます。`
            : NO_PLANNED}
        </p>
        <p className="text-small">
          <Link href="/review" className="text-brand hover:underline">← 一覧に戻る</Link>
        </p>
      </footer>
    </Ground>
  )
}
