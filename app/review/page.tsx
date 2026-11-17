'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { LoginLink } from '@/components/LoginLink'
import { PriceSincePanel } from '@/components/review/PriceSincePanel'
import { HabitSummary } from '@/components/habits/HabitSummary'
import { ReviewReport, recentRecordsOf, reportItemsOf } from '@/components/review-report/ReviewReport'
import { aggregateReport } from '@/lib/review/report/aggregate'
import { isClosed, plannedDeadline } from '@/lib/review/report/outcome'
import { notFetchedText } from '@/lib/review/report/text'
import { buildJudgements, type Judgement } from '@/lib/review/judgement'
import { buildRecords, matchRecordId } from '@/lib/review/record'
import { findPattern, keyOf, MIN_RECORDS, type Pattern } from '@/lib/review/patterns'
import { isNoRule, parseExitLevel } from '@/lib/review/exit-rule'
import { parseReason } from '@/lib/trade/reason'
import { MIN_ELAPSED_BUSINESS_DAYS } from '@/lib/entry/answer-examples'
import { SHOW_AI_WATCH } from '@/lib/features'
import type { PriceSource } from '@/lib/review/report/types'
import type { HistoricalBar } from '@/types'
import type { Period } from '@/lib/market'
import {
  fetchPortfolio,
  requestReset,
  getPortfolioValue,
  INITIAL_CASH,
  type Portfolio,
} from '@/lib/portfolio'

/**
 * 振り返り（S2b「振り返りの作り直し」・2026-09-30。S1「3段の道」の旧 5節 → 3節）。
 *
 * この画面はサイト全体の見返り（払い戻し）。オーナー原文（2026-09-29）「実際の振り返りでももっとわかりやすい文章それから
 * 視覚的にわかりやすいように工夫してほしい」。designer 2026-09-29 の設計 A〜F をそのまま実装する:
 *  - h1 の直下に **最初の1行**（記録の件数で変わる。0／1／2〜4／5件以上・偏りあり／5件以上・偏りなし）
 *  - その直下に **この画面の主ボタン1つ「過去の取引を入れる」**（→ /review/backfill・56px・色付きの影なし）と、理由の1文
 *    （DECISIONS 2026-10-05「『読み返す』の主役を、練習場の記録から過去の実取引を入れることに入れ替える」。
 *    練習場の記録は結果が出るまで数週間かかるが、過去の取引は今日から読み返せる。記録の件数で出し分けない＝常に出す）
 *  - 節1「あなたが書いたことと、そのあとの株価」: 判断記録カード（C ノート型）。並びは
 *      ①日付レール ②買う前に、あなたが書いたこと（主役・--ink） ③売るときに書いたこと ④そのあと、株価はこう動きました（図＋ずれの1文）
 *      ⑤数字はいちばん下。**図は最新3件まで**（Yahoo の 429 を避ける。4件目以降は図なし）
 *  - 節2「いまの仮想資金（実際のお金は1円も動きません）」: 資産と保有銘柄（最下部。金額をファーストビューに置かない）
 *  - 節3「記録をやり直す」: 「記録をすべて消す」だけ（取り消しボタンは画面で唯一の --danger）。/review/backfill への導線は
 *    上の主ボタンに移した（2026-10-05）
 *
 * 見出しの階層（DECISIONS 2026-10-05「見出しは --text-h2 に統一し、注記は1か所も弱めない」・DESIGN.md §5-2）:
 *  段ラベル「振り返り」＝ caption/--muted の <p>（見出し要素にしない）／h1＝text-h1 text-ink／最初の1行＝h3 の大きさを 400・行間 1.9 で
 *  （文なので太らせない）／節の見出し h2＝text-h2 text-ink（20/600）。注記（説明の但し書き）は small〜caption の --muted に下げてよいが、
 *  法務が要求する注記（図の出所・免責）は触らない。<details> で畳まない・opacity を重ねない。
 *
 * 守っていること:
 *  - 合成スコア・点数・ランクを作らない（lib/review/judgement.ts は1文字も変えない）。クセは lib/review/patterns.ts の純関数が
 *    5件以上・4/5 以上のときだけ1つ返す。「あと◯件」のカウントダウンにしない（R12）
 *  - 成績の比較（あなた／AI）を出さない。損益に色を付けない（DECISIONS 2026-09-24）
 *  - 図の線は実データだけ。取れなければ「取得できませんでした」と書く（原則9）。架空のカードを1枚も描かない
 *  - 「取引履歴（最新10件）」の節は削除（同じ売買を2回出しており理由が無い。2026-09-29 オーナー承認）
 *  - 使わない語: 守れた／守れなかった／正しかった／判断ミス／的中／当たった／外れた／正解／見本／お手本
 * 検査: scripts/check-review.ts
 */

const DAY_MS = 86_400_000

function formatUSD(value: number): string {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// 損益の書き方（DESIGN.md §6-4・§5-2）: 符号は必ず付け、マイナスは U+2212、ゼロは ±。割合は小数1桁。
function signOf(v: number): string {
  return v > 0 ? '+' : v < 0 ? '−' : '±'
}
function formatSignedUSD(v: number): string {
  return `${signOf(v)}${formatUSD(Math.abs(v))}`
}
function formatSignedPct(v: number): string {
  return `${signOf(v)}${Math.abs(v).toFixed(1)}%`
}
// 損益から色を外す（DECISIONS.md 2026-09-24「損益から色を外す」）。ゼロだけ text-muted。
function pnlClass(v: number): string {
  return v === 0 ? 'text-muted' : 'text-ink'
}

function formatDate(timestamp: number): string {
  const d = new Date(timestamp)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

/** 「9/11 15:00 時点」の短い書き方（§6-2）。 */
function formatClock(timestamp: number): string {
  const d = new Date(timestamp)
  const hh = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${min}`
}

/** 「10月28日」 */
function formatMonthDay(timestamp: number): string {
  const d = new Date(timestamp)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

/** 土日を除いて n 日進める（祝日は数えない近似。「ごろ」と添えて出す） */
function addBusinessDays(ms: number, n: number): number {
  const d = new Date(ms)
  let left = n
  while (left > 0) {
    d.setDate(d.getDate() + 1)
    const w = d.getDay()
    if (w !== 0 && w !== 6) left--
  }
  return d.getTime()
}

/**
 * 図に使う日足の期間。買った日の少し前（5営業日）から今日までを覆う最小の期間を選ぶ。
 * '2y' は週足なので使わない。5年より前の買いは '5y' でも覆えず、図は「取得できませんでした」になる。
 */
function periodFor(entryAt: number, now: number): Period {
  const days = (now - entryAt) / DAY_MS + 14
  if (days <= 33) return '1mo'
  if (days <= 95) return '3mo'
  if (days <= 190) return '6mo'
  if (days <= 370) return '1y'
  return '5y'
}

/** 図を付ける件数の上限（新しい順）。Yahoo の 429 を避ける（designer 2026-09-29 の推測値・未実測） */
const MAX_FIGURES = 3

/**
 * 「振り返りのレポート」のために日足を取りに行く銘柄の上限（2026-11-07 PLAN-phase1.md）。保有中で予定の期間が過ぎた記録の銘柄だけ、
 * 重複を除いて新しい買いの順に、1銘柄ずつ直列で取る（Yahoo の 429 を避ける）。7銘柄目以降の記録は取りに行かず、件数を注記する。
 */
const MAX_REPORT_SYMBOLS = 6

/** レポートの日足1銘柄あたりの待ち時間（ms）。超えたら取れなかった（null＝unpriced）として次へ（2026-11-08 reviewer W8） */
const REPORT_FETCH_TIMEOUT_MS = 10_000

/**
 * レポートの日足。bars にキーが無い銘柄＝取りに行っていない（上限）、null＝取りに行ったが取れなかった（reportItemsOf が分ける）。
 * source は材料ごとの棒の直下に出す出所と時点（応答の Date ヘッダ・R8）。
 */
type ReportPrices = { bars: Record<string, HistoricalBar[] | null>; source: PriceSource }

/** 中央 760px に絞る。地は root の <body className="bg-background">（--bg・唯一の不透明な面）が塗る。節の間は 32px（見出しの上 ＞ 下）。 */
function Ground({ children }: { children: React.ReactNode }) {
  return (
    <div className="pt-1 pb-4 md:pb-5">
      <div className="max-w-[760px] mx-auto space-y-8">{children}</div>
    </div>
  )
}

/** 段ラベル（caption/--muted・見出し要素にしない）・h1・最初の1行（children）を1つの <header> に束ねる */
function PageTitle({ children }: { children?: React.ReactNode }) {
  return (
    <header className="space-y-2">
      <p className="text-caption text-muted">振り返り</p>
      <h1 className="text-h1 text-ink">書いたことを、株価と並べて読み返す</h1>
      {children}
    </header>
  )
}

/**
 * この画面の主ボタン（§6-1・1画面に1つ）: 過去の実取引を入れる。56px のピル（rounded-full・S-D5 2026-11-17）・bg-brand・色付きの影は付けない（R1 の影はトップの主ボタンだけ）。
 * 理由の1文は事実だけ（「おすすめ」「べき」を書かない）。記録の件数で出し分けない（DECISIONS 2026-10-05: オーナーが「常に」を選択）。
 */
function BackfillLead() {
  return (
    <div className="space-y-3">
      <p className="text-body text-ink max-w-[42rem]">
        実際にやった売買を入れると、今日から読み返せます。練習場の記録は、結果が出るまで数週間かかります。
      </p>
      <Link
        href="/review/backfill"
        className="inline-flex h-14 w-full sm:w-auto items-center justify-center rounded-full bg-brand px-8 text-body font-semibold text-on-brand transition-colors hover:bg-brand-strong active:translate-y-px focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
      >
        過去の取引を入れる
      </Link>
    </div>
  )
}

/** 読み込み中は「完成時と同じ形の薄い枠」（§6-12）。画面全体をぐるぐるで覆わない。 */
function SkeletonBand({ rows, label }: { rows: number; label: string }) {
  return (
    <ul className="bg-card border border-border rounded-card motion-safe:animate-pulse" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="mx-5 sm:mx-6 border-t border-border first:border-t-0 min-h-14 flex items-center justify-between gap-3 py-3">
          <div className="h-4 w-32 rounded-field bg-surface" />
          <div className="h-4 w-20 rounded-field bg-surface" />
        </li>
      ))}
    </ul>
  )
}

const NO_REASON = 'この回は、理由を書いていません'
const NO_EXIT_RULE = '降りる条件は決めていませんでした'

/** 見出し付きの理由から、見出しの本文を取る。見出しが無い（旧形式）なら null */
function sectionOf(text: string | null, label: string): string | null {
  if (!text) return null
  const s = parseReason(text).find(x => x.label === label)
  return s ? s.value : null
}
/** 見出し付きで書かれているか */
function isStructuredText(text: string | null): boolean {
  return !!text && parseReason(text).some(s => s.label !== null)
}

/**
 * 買う前に書いたこと（主役）。【見立て】と【降りる条件】を --ink、【注目】を --ink-2 で。
 * 見出しの無い古い記録はそのまま1つの文として出す（旧データを欠けたように見せない）。
 * 【降りる条件】が無いときは「決めていませんでした」（責めない言い方・DESIGN.md §6-15）。
 */
function EntryReadout({ text }: { text: string | null }) {
  if (!text) return <p className="text-small text-muted">{NO_REASON}</p>
  const sections = parseReason(text)
  if (sections.length === 1 && sections[0].label === null) {
    return <p className="text-body text-ink whitespace-pre-line max-w-[42rem]">{sections[0].value}</p>
  }
  const rows = [...sections]
  if (!sections.some(s => s.label === '降りる条件')) rows.push({ label: '降りる条件', value: NO_EXIT_RULE })
  return (
    <dl className="space-y-1">
      {rows.map((s, i) => (
        <div key={`${s.label ?? 'free'}-${i}`} className="flex flex-col sm:flex-row sm:gap-3">
          <dt className="shrink-0 text-small text-muted sm:w-20">{s.label ?? '—'}</dt>
          <dd className={`min-w-0 max-w-[42rem] text-body whitespace-pre-line ${s.label === '注目' ? 'text-ink-2' : 'text-ink'}`}>{s.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** 売るときに書いたこと（脇役・--ink-2） */
function ExitReadout({ text }: { text: string | null }) {
  if (!text) return <p className="text-small text-muted">{NO_REASON}</p>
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

type Figure = { bars: HistoricalBar[] | null; at: number | null }

/**
 * 判断記録カード（DESIGN.md §6-15）を C ノート型で描く。
 * 並びは ①日付レール → ②買う前に書いたこと（主役）→ ③売るときに書いたこと → ④そのあとの株価（図＋ずれの1文）→ ⑤数字。
 * 損益を先頭にしない（P10）。
 */
function JudgementNote({
  j,
  last,
  figure,
  flagged,
  recordId,
}: {
  j: Judgement
  last: boolean
  /** 図の材料。'none'＝この回には図を付けない（4件目以降）。'loading'＝取得中。null＝取れなかった */
  figure: Figure | 'loading' | 'none'
  /** 「あなたのクセ」に該当した回 */
  flagged: boolean
  /** 「1件のふりかえり」（/review/[recordId]・S3a）へ飛ぶための買いの Trade.id。対応づけられなければ null */
  recordId: string | null
}) {
  const closed = j.exitAt !== null && j.exitPrice !== null && j.pnlPct !== null
  const entry = new Date(j.entryAt)
  const pnlUSD = closed ? (j.exitPrice! - j.entryPrice) * j.shares : 0
  // 「決めていなかった」と書いた記録は、条件が空のときと同じに扱う（S2b レビュー W2・lib/review/exit-rule.ts の isNoRule）。
  // 過去の売買を入れる画面の記入例が「例: 決めていなかった / -10%で切るつもりだった」なので、実際にこう書く人がいる。
  const rawExitRule = sectionOf(j.entryReason, '降りる条件')
  const exitRuleText = isNoRule(rawExitRule) ? null : rawExitRule
  const exitLevel = exitRuleText ? parseExitLevel(exitRuleText, j.entryPrice, { yen: /\.T$/i.test(j.symbol) }) : null
  const changeText = closed ? sectionOf(j.exitReason, '変化') : null

  return (
    <li className="grid grid-cols-[48px_1fr]">
      {/* ① 左: 日付（年は caption、月日は small/600） */}
      <div className="pt-0.5">
        <span className="block text-caption text-muted tabular-nums">{entry.getFullYear()}</span>
        <span className="block text-small font-semibold text-ink tabular-nums">
          {entry.getMonth() + 1}/{entry.getDate()}
        </span>
      </div>

      {/* 右: 縦の線に沿って記録を置く。最後の記録は線を透明に */}
      <div className={`relative border-l pl-5 ${last ? 'border-transparent' : 'border-border pb-6'}`}>
        <span aria-hidden className="absolute -left-1.5 top-1.5 h-3 w-3 rounded-full border-2 border-brand bg-card" />

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-body font-semibold text-ink">{j.symbol}</span>
            <span className="text-small text-muted">{j.name}</span>
            <span className="text-small text-muted tabular-nums">{j.shares.toLocaleString()}株</span>
            {/* 練習場の売買と «実際にやった取引の記録» を必ず見分けられるようにする */}
            {j.source === 'past' && (
              <span className="rounded-field border border-border px-2 text-caption text-ink">実際の取引の記録</span>
            )}
            {flagged && <span className="rounded-field border border-border px-2 text-caption text-ink">この回</span>}
          </div>

          {/* ② 買う前に、あなたが書いたこと（主役） */}
          <div>
            <p className="text-small text-muted">買う前に、あなたが書いたこと</p>
            <EntryReadout text={j.entryReason} />
          </div>

          {/* ③ 売るときに書いたこと */}
          {closed && (
            <div>
              <p className="text-small text-muted">売るときに書いたこと</p>
              <ExitReadout text={j.exitReason} />
            </div>
          )}

          {/* ④ そのあと、株価はこう動きました（図＋ずれの1文）。4件目以降は付けない */}
          {figure !== 'none' && (
            <PriceSincePanel
              symbol={j.symbol}
              entryAt={j.entryAt}
              entryPrice={j.entryPrice}
              exitAt={j.exitAt}
              exitPrice={j.exitPrice}
              exitRuleText={exitRuleText}
              exitLevel={exitLevel}
              bars={figure === 'loading' ? 'loading' : figure.bars}
              quotedAt={figure === 'loading' ? null : figure.at}
              changeText={changeText}
            />
          )}

          {/* ⑤ 数字はいちばん下（small・符号付き・色なし） */}
          {closed ? (
            <p className="text-small tabular-nums text-ink-2">
              買 {formatUSD(j.entryPrice)}<span className="text-muted">（{formatDate(j.entryAt)}）</span>
              {' → '}売 {formatUSD(j.exitPrice!)}<span className="text-muted">（{formatDate(j.exitAt!)}）</span>
              <span className={`ml-2 ${pnlClass(j.pnlPct!)}`}>{formatSignedUSD(pnlUSD)}（{formatSignedPct(j.pnlPct!)}）</span>
              <span className="text-muted">・{j.heldDays}日保有</span>
            </p>
          ) : (
            <p className="text-small tabular-nums text-ink-2">
              買 {formatUSD(j.entryPrice)}<span className="text-muted">（{formatDate(j.entryAt)}）</span>
              <span className="text-muted">・まだ売っていません（読み返すのはこれからです）</span>
            </p>
          )}

          {/* 1件のふりかえり（S3a・2026-09-30）への文字リンク1本。表示のロジックは変えない */}
          {recordId && (
            <p className="text-small">
              <Link href={`/review/${recordId}`} className="text-brand hover:underline">この1件をくわしく読み返す →</Link>
            </p>
          )}
        </div>
      </div>
    </li>
  )
}

/**
 * h1 の直下の最初の1行（designer 2026-09-29 の設計 A）。記録の件数で変える。
 * 「あと◯件」のカウントダウンにしない（R12）。5件以上のクセは patterns.ts が返したときだけ。
 * 1行目はページのリード（h3 の大きさを 400・行間 1.9 で）。見出しではないので h2 の 20/600 と並べない（DECISIONS 2026-10-05）。
 */
function Opening({ entryCount, first, pattern, now }: { entryCount: number; first: Judgement | null; pattern: Pattern | null; now: number }) {
  if (entryCount === 0) {
    return (
      <div className="space-y-1">
        <p className="text-h3 font-normal leading-[1.9] text-ink max-w-[42rem]">読み返す材料は、まだありません。</p>
        <p className="text-small text-ink-2 max-w-[42rem]">
          株を買う前に理由を書くと、ここに残ります。{MIN_ELAPSED_BUSINESS_DAYS}営業日ほど（約1か月）あとに、その理由と実際の株価を並べて読み返せます。
        </p>
      </div>
    )
  }
  if (entryCount === 1 && first) {
    const thesis = sectionOf(first.entryReason, '見立て') ?? (first.entryReason && !isStructuredText(first.entryReason) ? first.entryReason : null)
    const noExitRule = isStructuredText(first.entryReason) && isNoRule(sectionOf(first.entryReason, '降りる条件'))
    const readableAt = addBusinessDays(first.entryAt, MIN_ELAPSED_BUSINESS_DAYS)
    return (
      <div className="space-y-2">
        <p className="text-h3 font-normal leading-[1.9] text-ink max-w-[42rem]">{first.symbol} を買ったときに書いたことが、1件残っています。</p>
        {thesis ? (
          <p className="text-body text-ink whitespace-pre-line max-w-[42rem]">{thesis}</p>
        ) : (
          <p className="text-small text-muted">{NO_REASON}</p>
        )}
        {noExitRule && (
          <p className="text-body text-ink-2 max-w-[42rem]">{NO_EXIT_RULE}。それに気づけたことが、この記録のいちばんの中身です。</p>
        )}
        {readableAt > now && (
          <p className="text-small text-ink-2">{formatMonthDay(readableAt)}ごろ、この記録を実際の株価と並べて読み返せます。</p>
        )}
      </div>
    )
  }
  if (entryCount < MIN_RECORDS) {
    return (
      <div className="space-y-1">
        <p className="text-h3 font-normal leading-[1.9] text-ink max-w-[42rem]">{entryCount}件の記録が残っています。</p>
        <p className="text-small text-ink-2 max-w-[42rem]">同じことを{MIN_RECORDS}回書くと、共通するところを1つだけ出します。いまは1件ずつ読み返せます。</p>
      </div>
    )
  }
  if (pattern) {
    return (
      <div className="space-y-1">
        <p className="text-h3 font-normal leading-[1.9] text-ink max-w-[42rem]">あなたのクセが、1つ見えてきた。</p>
        <p className="text-body text-ink max-w-[42rem]">{pattern.text}</p>
      </div>
    )
  }
  return (
    <p className="text-h3 font-normal leading-[1.9] text-ink max-w-[42rem]">{entryCount}件を読み返しましたが、同じ向きに寄っているものは見つかりませんでした。</p>
  )
}

export default function ReviewPage() {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [prices, setPrices] = useState<Record<string, number>>({})
  // 各株価の時点（ms）。API の lastUpdated を使い、読めなければ取得した時刻。
  const [quotedAt, setQuotedAt] = useState<Record<string, number>>({})
  const [loadingPrices, setLoadingPrices] = useState(false)
  // 図の日足（銘柄ごと）。取れなかった銘柄は bars: null（仮の値で埋めない・原則9）
  const [figures, setFigures] = useState<Record<string, Figure>>({})
  const [loadingFigures, setLoadingFigures] = useState(false)
  // null = まだ判定中。false = 未ログイン（この面は «記録を見る» 面なのでログインが要る）。
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  const [now] = useState(() => Date.now())
  // 振り返りのレポートの日足（予定の期間が過ぎた保有中の銘柄だけ）。null＝取得中。取れなかった銘柄は bars: null（値で埋めない）
  const [reportPrices, setReportPrices] = useState<ReportPrices | null>(null)
  // 記録をやり直したあとに、前の取得の結果が後から届いて上書きしないための番号
  const reportRun = useRef(0)

  const applyPortfolio = (p: Portfolio) => {
    setPortfolio(p)

    // 保有銘柄の今の株価（仮想資金の合計に使う）
    const symbols = Array.from(new Set(p.positions.map(pos => pos.symbol)))
    if (symbols.length > 0) {
      setLoadingPrices(true)
      Promise.all(
        symbols.map(symbol =>
          fetch(`/api/stocks/${symbol}`)
            .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
            .then((q: { price: number; lastUpdated?: string }) => {
              const at = q.lastUpdated ? Date.parse(q.lastUpdated) : NaN
              return [symbol, q.price, Number.isNaN(at) ? Date.now() : at] as [string, number, number]
            })
            // 取れなかった銘柄は値を作らず、欠けたまま返す（原則9）。表示側が「取得できませんでした」と出す。
            .catch(() => null)
        )
      ).then(entries => {
        const got = entries.filter((e): e is [string, number, number] => e !== null)
        setPrices(Object.fromEntries(got.map(([s, pr]) => [s, pr])))
        setQuotedAt(Object.fromEntries(got.map(([s, , at]) => [s, at])))
        setLoadingPrices(false)
      })
    } else {
      setPrices({})
      setQuotedAt({})
      setLoadingPrices(false)
    }

    // 振り返りのレポートの日足: 保有中で予定の期間が過ぎた記録の銘柄だけ。重複除去・新しい買いの順・最大 MAX_REPORT_SYMBOLS 銘柄を直列で
    {
      const run = ++reportRun.current
      const due = buildRecords(p.trades)
        .filter(r => {
          if (isClosed(r)) return false
          const deadline = plannedDeadline(r)
          return deadline !== null && deadline <= now
        })
        .sort((a, b) => b.entryAt - a.entryAt)
      const oldestDue = new Map<string, number>()
      for (const r of due) oldestDue.set(r.symbol, Math.min(oldestDue.get(r.symbol) ?? Infinity, r.entryAt))
      const fetchSymbols = Array.from(oldestDue.keys()).slice(0, MAX_REPORT_SYMBOLS)
      // 取りに行かなかった銘柄は bars にキーを作らない（reportItemsOf が notFetched にし、件数は aggregate の notFetchedCount から出す＝二重に数えない）
      setReportPrices(fetchSymbols.length === 0 ? { bars: {}, source: { kind: 'none' } } : null)
      if (fetchSymbols.length > 0) {
        void (async () => {
          const bars: Record<string, HistoricalBar[] | null> = {}
          const ats: number[] = []
          let gotAny = false
          for (const symbol of fetchSymbols) {
            // 1銘柄ごとに時間切れを付ける。超えたら abort して null（値で埋めない＝原則9）。ページ全体は落とさない
            const ac = new AbortController()
            const timer = setTimeout(() => ac.abort(), REPORT_FETCH_TIMEOUT_MS)
            try {
              const r = await fetch(`/api/stocks/${encodeURIComponent(symbol)}/history?period=${periodFor(oldestDue.get(symbol)!, now)}`, { signal: ac.signal })
              const body = r.ok ? ((await r.json()) as unknown) : null
              bars[symbol] = Array.isArray(body) ? (body as HistoricalBar[]) : null
              if (bars[symbol] !== null) {
                gotAny = true
                // 取得時点は応答の Date ヘッダ（図の取得と同じやり方）。読めなければ時点を作らない
                const at = Date.parse(r.headers.get('date') ?? '')
                if (!Number.isNaN(at)) ats.push(at)
              }
            } catch {
              bars[symbol] = null
            } finally {
              clearTimeout(timer)
            }
          }
          // 時点は取れた銘柄のうちいちばん古い応答（いちばん古い数字の時点を名乗る）
          const source: PriceSource = gotAny ? { kind: 'yahoo', at: ats.length > 0 ? Math.min(...ats) : null } : { kind: 'failed' }
          if (run === reportRun.current) setReportPrices({ bars, source })
        })()
      }
    }

    // 図の日足: 新しい順に MAX_FIGURES 件まで。同じ銘柄は1回で、いちばん古い買いを覆う期間を取る
    const top = buildJudgements(p.trades).judgements.slice(0, MAX_FIGURES)
    const oldest = new Map<string, number>()
    for (const j of top) oldest.set(j.symbol, Math.min(oldest.get(j.symbol) ?? Infinity, j.entryAt))
    if (oldest.size > 0) {
      setLoadingFigures(true)
      Promise.all(
        Array.from(oldest.entries()).map(([symbol, entryAt]) =>
          fetch(`/api/stocks/${symbol}/history?period=${periodFor(entryAt, Date.now())}`)
            .then(async r => {
              if (!r.ok) return [symbol, { bars: null, at: null }] as [string, Figure]
              const body = (await r.json()) as unknown
              const bars = Array.isArray(body) ? (body as HistoricalBar[]) : null
              // 取得時点は応答の Date ヘッダ（サーバーが返した時刻）。読めなければ null＝「取得時点が分かりません」（時刻を作らない）
              const at = Date.parse(r.headers.get('date') ?? '')
              return [symbol, { bars, at: Number.isNaN(at) ? null : at }] as [string, Figure]
            })
            .catch(() => [symbol, { bars: null, at: null }] as [string, Figure])
        )
      ).then(entries => {
        setFigures(Object.fromEntries(entries))
        setLoadingFigures(false)
      })
    } else {
      setFigures({})
      setLoadingFigures(false)
    }
  }

  useEffect(() => {
    let alive = true
    fetchPortfolio().then(r => {
      if (!alive) return
      setSignedIn(r.status === 'ok')
      if (r.status === 'ok') applyPortfolio(r.portfolio)
    })
    return () => { alive = false }
  }, [])

  const handleReset = async () => {
    if (!confirm('記録をすべて消しますか？書いた理由も、前に売買したことの記録も、元に戻せません。')) return
    const r = await requestReset()
    if (r.status === 'ok') applyPortfolio(r.portfolio)
    else if (r.status === 'unauthenticated') setSignedIn(false)
  }

  if (signedIn === false) {
    return (
      <Ground>
        <PageTitle />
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

  if (!portfolio) {
    return (
      <Ground>
        <PageTitle />
        <SkeletonBand rows={3} label="記録を読み込んでいます" />
      </Ground>
    )
  }

  // 株価が1つでも取れていない間は合計を出さない（avgCost で埋めた合計を実勢のように見せない）。
  const priceMissing = portfolio.positions.some(pos => prices[pos.symbol] === undefined)
  const totalsReady = !loadingPrices && !priceMissing
  const totalValue = getPortfolioValue(portfolio.positions, prices)
  const totalAssets = totalValue + portfolio.cash
  const totalPnL = totalAssets - INITIAL_CASH
  const totalPnLPct = (totalPnL / INITIAL_CASH) * 100
  const quotedAtLatest = portfolio.positions.reduce((m, pos) => Math.max(m, quotedAt[pos.symbol] ?? 0), 0)

  const { judgements, closedCount, openCount, withEntryReason, entryCount } = buildJudgements(portfolio.trades)
  const shown = judgements.slice(0, 12)
  // クセは5件以上のときだけ探す（純関数。時刻・ユーザーを入力にしない）
  const pattern = entryCount >= MIN_RECORDS ? findPattern(judgements) : null
  const flaggedKeys = new Set(pattern?.keys ?? [])
  // 1件のふりかえりへの導線に使う id 付きの対応づけ（judgement.ts と同じ規則・scripts/check-review-record.ts が一致を見る）
  const records = buildRecords(portfolio.trades)

  return (
    <Ground>
      <PageTitle>
        <Opening entryCount={entryCount} first={judgements[judgements.length - 1] ?? null} pattern={pattern} now={now} />
      </PageTitle>

      {/* 主役: 過去の取引を入れる（この画面で唯一の主ボタン・常に出す） */}
      <BackfillLead />

      {/* 振り返りのレポート（Phase 1・2026-11-07・PLAN-phase1.md・DESIGN.md §6-21）。主ボタンの直下。
          この部分だけ横幅を広げる（目次 180px＋本文。他の節は 760px のまま）。md 未満は他の節と同じ幅。
          日足を取り終えるまでは、価格に関係ない 01（件数・点）・02①・05 を先に出し、結果の数と 02② は取得中の文にする
          （取得中の記録を「出せなかった」と見せない。2026-11-08 reviewer W8） */}
      <div className="md:relative md:left-1/2 md:w-[min(1104px,calc(100vw-3rem))] md:-translate-x-1/2">
        {(() => {
          const aggregate = aggregateReport(reportItemsOf(records, reportPrices?.bars ?? {}, now), now)
          const notFetched = aggregate.quadrants.notFetchedCount
          return (
            <ReviewReport
              aggregate={aggregate}
              notes={reportPrices !== null && notFetched > 0 ? [notFetchedText(notFetched)] : []}
              recent={recentRecordsOf(records)}
              priceSource={reportPrices?.source ?? { kind: 'none' }}
              outcomesLoading={reportPrices === null}
            />
          )
        })()}
      </div>

      {/* 書いたことと、したことのまとめ（S-H1・2026-10-25・DESIGN.md §6-20）。2026-11-07 に振り返りのレポートの下へ移した（PLAN D4）。売り終えた記録だけを、書いた欄と売買の日で数える。
          渡っているのは ReviewRecord そのもの（損益・株価の欄も含む）。ただし検出器の型（HabitRecordInput）に損益・株価の欄が無いので、まとめはそれを読めない。上の「あなたのクセが、1つ見えてきた。」の行と findPattern はそのまま */}
      <HabitSummary records={records} />

      {/* 節1: あなたが書いたことと、そのあとの株価 — 記録の一覧。金額より先に出す（P10） */}
      <section className="space-y-3">
        <h2 className="text-h2 text-ink text-balance">あなたが書いたことと、そのあとの株価</h2>

        {entryCount === 0 ? (
          // 空: 何が無いか＋ここに並ぶものの見取り図（文字だけ）＋次の一手（§6-12）。架空のカードで埋めない。
          // /trade へのボタンは副（枠線）: 主ボタンは上の「過去の取引を入れる」1つ（§6-1）。
          <div className="bg-card border border-border rounded-card p-5 sm:p-6 space-y-3">
            <p className="text-body text-ink">ここに並ぶもの</p>
            <ol className="space-y-1 text-body text-ink-2 max-w-[42rem]">
              <li>① あなたが書いた理由（見立て・注目・降りる条件）</li>
              <li>② そのあとの株価（買った日に印を付けた折れ線）</li>
              <li>③ 書いた条件と株価のずれを、1文で</li>
            </ol>
            <div className="pt-1">
              <Link
                href="/trade"
                className="inline-flex h-12 items-center justify-center rounded-full border border-border-input bg-transparent px-5 text-body font-semibold text-ink transition-colors hover:border-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
              >
                「書く」で最初の記録を書く
              </Link>
            </div>
            {SHOW_AI_WATCH && (
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-small">
                <Link href="/watch" className="text-brand hover:underline">AIの判断を読む（ログイン不要）</Link>
              </p>
            )}
          </div>
        ) : (
          <>
            {/* 数えられる事実だけを1文で。判断の質を点数にはしない */}
            <p className="text-small text-muted max-w-[42rem]">
              買った記録は<span className="text-ink tabular-nums font-semibold">{entryCount}</span>件
              （理由が残っているもの <span className="text-ink tabular-nums">{withEntryReason}</span>件・
              売って終わったもの <span className="text-ink tabular-nums">{closedCount}</span>件・
              まだ売っていないもの <span className="text-ink tabular-nums">{openCount}</span>件）です。
            </p>

            {/* C ノート型: 左に日付・縦の線・丸印。記録同士は余白で分ける */}
            <ol className="bg-card border border-border rounded-card p-5 sm:p-6">
              {shown.map((j, i) => {
                const figure: Figure | 'loading' | 'none' =
                  i >= MAX_FIGURES ? 'none'
                  : loadingFigures ? 'loading'
                  : figures[j.symbol] ?? { bars: null, at: null }
                return (
                  <JudgementNote
                    key={`${keyOf(j)}-${i}`}
                    j={j}
                    last={i === shown.length - 1}
                    figure={figure}
                    flagged={flaggedKeys.has(keyOf(j))}
                    recordId={matchRecordId(records, j)}
                  />
                )
              })}
            </ol>

            {/* 運用上の但し書き（法務の注記ではない）。caption/--muted まで下げる（12px・--muted が下限） */}
            <p className="text-caption text-muted max-w-[42rem]">
              1つの銘柄を何回かに分けて売ったときは、古い買いから順に対応させています。
              練習場の売買と「実際の取引の記録」は別々に対応させます。
              {shown.length > MAX_FIGURES && `図は新しい${MAX_FIGURES}件に付けています。`}
              {judgements.length > shown.length && `新しい${shown.length}件を出しています。`}
            </p>
          </>
        )}
      </section>

      {/* 節2: いまの仮想資金（最下部寄り）。1行の数字＋保有銘柄の表。取れていない値は —。数字の近くに時点（§6-2） */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-4 flex-wrap">
          <h2 className="text-h2 text-ink text-balance">いまの仮想資金（実際のお金は1円も動きません）</h2>
          {totalsReady && quotedAtLatest > 0 && (
            <span className="text-caption text-muted tabular-nums">{formatClock(quotedAtLatest)} 時点</span>
          )}
        </div>
        <dl className="bg-card border border-border rounded-card px-5 py-3 sm:px-6 min-h-14 flex flex-wrap items-center gap-x-6 gap-y-1">
          <div className="flex items-baseline gap-2">
            <dt className="text-small text-muted">総資産</dt>
            <dd className="text-body font-semibold text-ink tabular-nums">{totalsReady ? formatUSD(totalAssets) : '—'}</dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt className="text-small text-muted">開始時からの増減</dt>
            <dd className={`text-body font-semibold tabular-nums ${totalsReady ? pnlClass(totalPnL) : 'text-muted'}`}>
              {totalsReady ? `${formatSignedUSD(totalPnL)}（${formatSignedPct(totalPnLPct)}）` : '—'}
            </dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt className="text-small text-muted">現金</dt>
            <dd className="text-body font-semibold text-ink tabular-nums">{formatUSD(portfolio.cash)}</dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt className="text-small text-muted">開始時</dt>
            <dd className="text-small text-ink-2 tabular-nums">{formatUSD(INITIAL_CASH)}</dd>
          </div>
        </dl>
        {!loadingPrices && priceMissing && (
          <p className="text-small text-warning-ink">一部の株価を取得できませんでした。総資産と増減は出していません。</p>
        )}

        {loadingPrices ? (
          <SkeletonBand rows={Math.max(1, portfolio.positions.length)} label="株価を取得しています" />
        ) : portfolio.positions.length === 0 ? (
          <p className="text-small text-muted">いま持っている銘柄はありません。</p>
        ) : (
          // 表（§6-18）: 見出し行は small/--muted を --surface の上に、数字は右揃え、行の区切りは --border。
          <div className="bg-card border border-border rounded-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-small">
                <thead>
                  <tr className="bg-surface text-muted">
                    <th className="text-left pl-5 pr-4 py-2 sm:pl-6 font-normal whitespace-nowrap">持っている銘柄</th>
                    <th className="text-right px-4 py-2 font-normal whitespace-nowrap">株数</th>
                    <th className="text-right px-4 py-2 font-normal whitespace-nowrap">平均の買値</th>
                    <th className="text-right px-4 py-2 font-normal whitespace-nowrap">今の株価</th>
                    <th className="text-right px-4 py-2 font-normal whitespace-nowrap">時価</th>
                    <th className="text-right pl-4 pr-5 py-2 sm:pr-6 font-normal whitespace-nowrap">増減</th>
                  </tr>
                </thead>
                <tbody>
                  {portfolio.positions.map(pos => {
                    const currentPrice = prices[pos.symbol]
                    const has = currentPrice !== undefined
                    const marketValue = has ? pos.shares * currentPrice : null
                    const pnl = has ? (currentPrice - pos.avgCost) * pos.shares : null
                    const pnlPct = has ? ((currentPrice - pos.avgCost) / pos.avgCost) * 100 : null
                    return (
                      <tr key={pos.symbol} className="border-t border-border">
                        <td className="pl-5 pr-4 py-3 sm:pl-6 min-w-[10rem]">
                          <Link href={`/stocks/${pos.symbol}`} className="block text-body font-semibold text-brand hover:underline">
                            {pos.symbol}
                          </Link>
                          <span className="block text-small text-muted max-w-[180px] truncate">{pos.name}</span>
                        </td>
                        <td className="px-4 py-3 text-right text-ink tabular-nums whitespace-nowrap">{pos.shares.toLocaleString()}株</td>
                        <td className="px-4 py-3 text-right text-ink-2 tabular-nums">{formatUSD(pos.avgCost)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {has ? (
                            <span className="text-ink">{formatUSD(currentPrice)}</span>
                          ) : (
                            <span className="text-warning-ink whitespace-nowrap">取得できませんでした</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-ink tabular-nums">{marketValue !== null ? formatUSD(marketValue) : '—'}</td>
                        <td className="pl-4 pr-5 py-3 sm:pr-6 text-right tabular-nums">
                          {pnl !== null && pnlPct !== null ? (
                            <span className={pnlClass(pnl)}>
                              {formatSignedUSD(pnl)}<br />
                              <span className="text-caption">（{formatSignedPct(pnlPct)}）</span>
                            </span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 節3: 記録をやり直す（最下部）。取り消しボタン（§6-1）は副の形で文字だけ --danger＝この画面で唯一。
          /review/backfill への導線は上の主ボタンに移した（2026-10-05） */}
      <section className="space-y-3">
        <h2 className="text-h2 text-ink">記録をやり直す</h2>
        <div className="bg-card border border-border rounded-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-small text-ink-2 max-w-[42rem]">
            書いた理由も、売買の記録も、すべて消して最初からにします。元に戻せません。
          </p>
          <button
            onClick={handleReset}
            className="shrink-0 whitespace-nowrap h-11 rounded-full border border-border-input bg-transparent px-4 text-small font-semibold text-danger transition-colors hover:border-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
          >
            記録をすべて消す
          </button>
        </div>
      </section>
    </Ground>
  )
}
