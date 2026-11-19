'use client'

// /analyze — /lab（無料の数字プレビュー）と /report（AIレポート）を単一の
// 統合入口に束ねる背骨。
//
// S1: クイックモード（ニーズ軸プリセット）＋銘柄指定あり。
//   フロー: ニーズ軸プリセット選択 → /api/lab/backtest(needsモード) で無料プレビュー
//   → 「この条件でAIレポート生成」→ 同じプリセットの CompositeCondition をそのまま
//   /api/report/prepare → /api/report/generate へ渡し、既存の専門レポートを表示する。
//
// S2: プロモード（銘柄指定あり）。ProConditionPicker（分析タイプ軸: ファンダ/
//   テクニカル/ハイブリッド）で CompositeCondition を組み立て、lab-backtest は
//   使わずに「プレビュー」ボタン→/api/report/prepare（非AI・ゲート＋5年バックテスト）、
//   「AIレポート生成」ボタン→/api/report/generate、と2段を別ボタンに分割して呼ぶ。
//   結果表示（bundle要約・透明性カード・教訓使用状況・引用元）はクイックと共通再利用。
//
// S3: 投資家モデル（銘柄指定あり）。InvestorModelPicker（バフェット/グレアム/
//   リンチの3モデル・lib/backtest/investor-presets.ts）で CompositeCondition を
//   選択し、S2のプロモードと全く同じ2段ボタン（プレビュー→AIレポート生成）に流す。
//   投資家名は表示のみに使い、generate へのプロンプトには注入しない（AIが「本人が
//   買う」と断定できない構造を維持・COMPANY.md 原則9）。
//
// 銘柄指定なしは引き続きプレースホルダ（/lab の investor 無効化と同手法）。
// 新しいAPIルート・新しいデータ源はゼロ（既存 /lab・/report をそのまま再利用）。

import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { CompositeCondition, InvestorModelId, NeedsPresetId } from '@/lib/backtest/types'
import {
  NEEDS_PRESETS,
  NEEDS_PRESET_IDS,
  getNeedsPresetCondition,
  type LabNeedsResponse,
} from '@/lib/backtest/presets'
import {
  INVESTOR_PRESETS,
  INVESTOR_PRESET_IDS,
  getInvestorPresetCondition,
} from '@/lib/backtest/investor-presets'
import { SHOW_INVESTOR_MODELS } from '@/lib/features'
import { describeFundamentalFilter, formatMetricValue } from '@/lib/backtest/fundamental'
import type { PreparedBundle, PrepareResponse, ReaderProfile } from '@/lib/report/types'
import { describeCompositeCondition } from '@/lib/report/prompt'
import { buildTransparencyCard } from '@/lib/report/transparency'
import { buildExecutionPlan } from '@/lib/report/execution'
import {
  OUTLOOK_HEADING, REPORT_TRUNCATED_TEXT, isAllowedReportLink, isReportTruncated,
  maskForwardLooking, maskSourceLabel, stableStreamingText,
} from '@/lib/report/outlook'
import { US_UNIVERSE } from '@/lib/market/us-universe'
import type { ScreenResponse } from '@/lib/screen/types'
import ProConditionPicker from '@/components/analyze/ProConditionPicker'
import InvestorModelPicker from '@/components/analyze/InvestorModelPicker'
import ReaderProfilePanel from '@/components/analyze/ReaderProfilePanel'
import ConditionSummaryBar from '@/components/analyze/ConditionSummaryBar'
import AnalyzeBanner from '@/components/analyze/AnalyzeBanner'
import ModeScopeBar from '@/components/analyze/ModeScopeBar'
import MetricStrip from '@/components/analyze/MetricStrip'
import type { MetricStripGateItem, MetricStripItem } from '@/components/analyze/MetricStrip'
import DetailsSection from '@/components/analyze/DetailsSection'
import ExecutionPlanCard from '@/components/analyze/ExecutionPlanCard'

type AnalyzeMode = 'quick' | 'pro' | 'investor'
type AnalyzeScope = 'with-symbol' | 'no-symbol'

// S3で投資家モデルを有効化（バフェット/グレアム/リンチの3モデル）。
// S5aで銘柄指定なし（自動スクリーニング）を有効化。ただしスクリーニングは
// quick/investorのみ対応（プロ＝カスタム条件は/api/analyze/screen非対応。
// UI側は mode==='pro' の場合その旨のメッセージを表示する）。
const ALL_ANALYZE_MODE_TABS: { id: AnalyzeMode; label: string; disabled?: boolean }[] = [
  { id: 'quick',    label: 'クイック' },
  { id: 'pro',      label: 'プロ' },
  { id: 'investor', label: '投資家モデル' },
]
// 2026-09-25 S1b: 投資家モデルのタブは lib/features.ts の SHOW_INVESTOR_MODELS で出し分ける（DECISIONS 2026-09-24 決定(2)）。
// 配列を書き換えるのではなくフラグから導く（true に戻せば3タブが元の並びで戻る）。下の投資家モデルのパネル
// （mode === 'investor' の hidden 切替）と InvestorModelPicker は無改修で残している。
export const ANALYZE_MODE_TABS = SHOW_INVESTOR_MODELS
  ? ALL_ANALYZE_MODE_TABS
  : ALL_ANALYZE_MODE_TABS.filter(t => t.id !== 'investor')

export const ANALYZE_SCOPE_OPTIONS: { id: AnalyzeScope; label: string; disabled?: boolean }[] = [
  { id: 'with-symbol', label: '銘柄指定あり' },
  { id: 'no-symbol',   label: '銘柄指定なし（自動スクリーニング）' },
]

// ── 3c-1（2026-09-14）: 設定部分の見た目（DESIGN.md §6-1 / §6-6 / §6-18）。──────────
// 説明の付く選択肢は「帯の中の押せる行」（区切り線は文字の左端から・行全体が押せる）、
// 名前だけの選択肢は「選択チップ」。どちらも radio の name / checked / onChange は不変。
// 行の外側（li 相当）に SETTINGS_ROW_WRAP、押せる label に settingsRowClass を付け、
// 帯（BAND ＋ overflow-hidden）で包む。
//
// ── S-D4（2026-11-17）: 黒の地にそろえる（docs/design/home-2026-11-14/SPEC.md §2-E「共通」「S-D4 /learn」）。──
// 見た目だけ。欄・文言・字の段階・動作・データの取り方は変えていない。検査は scripts/check-theme.ts の「/learn の見た目」。
// 面（--card #0F0F0F）と地（#000）の差は 1.10 しかないので、面は必ず 1px の輪郭（--border）と対にする（DESIGN.md §6-6）。
//   BAND … 行や表を載せる帯（中の行が左右の余白 20px／24px を自分で持つ）
//   FACE … 文や入力欄をそのまま載せる面（余白 p-5 sm:p-6）
// 帯の中の行・表の左右の余白も FACE と同じ 20px／24px にそろえた（画面の中で文字の左端を1本に保つため）。
const BAND = 'bg-card border border-border rounded-card'
const FACE = `${BAND} p-5 sm:p-6`
// 入力欄は /trade と同じ形: 面は地の色（--bg）・輪郭は 3:1 以上の --border-input・ホバーとフォーカスで輪郭が --ink。
// 等幅書体（font-mono）は使わない（DESIGN.md §5-2。数字の欄は呼び出し側で tabular-nums を足す）。
const FIELD =
  'rounded-field bg-background border border-border-input px-3 py-2 text-body text-ink placeholder:text-muted hover:border-ink focus:border-ink focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'
// 選択チップ: 選択中は --brand の輪郭を内側にもう1本（ring）足し、それ以外は面を塗らずホバーで輪郭だけ --ink。
const CHIP_SELECTED = 'border-brand ring-1 ring-inset ring-brand bg-brand-tint text-brand'
const CHIP_IDLE = 'border-border-input bg-transparent text-ink hover:border-ink'
// 札（押せない・角丸 6px）。注意は --warning-tint の面、無彩色は面を塗らず --border の輪郭（押せるチップの輪郭は一段明るい --border-input）。
const TAG_WARNING = 'rounded-field bg-warning-tint px-2.5 font-semibold text-warning-ink'
const TAG_NEUTRAL = 'rounded-field border border-border bg-transparent px-2 py-0.5 text-caption text-ink-2'
const SETTINGS_ROW_WRAP = 'mx-5 sm:mx-6 border-t border-border first:border-t-0'
const settingsRowClass = (selected: boolean) =>
  `-mx-5 flex min-h-14 cursor-pointer items-start gap-3 px-5 py-3 sm:-mx-6 sm:px-6 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus has-[:focus-visible]:-outline-offset-2 ${
    selected ? 'bg-brand-tint' : 'hover:bg-surface'
  }`
const settingsChipClass = (selected: boolean) =>
  `relative inline-flex min-h-11 items-center rounded-field border px-3 py-2 text-small font-semibold cursor-pointer transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus has-[:focus-visible]:outline-offset-2 ${
    selected ? CHIP_SELECTED : CHIP_IDLE
  }`
// 主ボタンは「押す順番が来た1つ」だけ --brand の塗り（§6-1 主ボタンは1画面に1つ）。
// 押せないときは §6-1 の --surface の面＋--muted の文字に輪郭を付ける。
// S-D4: 3つともピル（rounded-full）。副ボタンは面を塗らず、ホバーで輪郭が --ink。
const BUTTON_BASE =
  'inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-full px-5 py-2 text-body font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'
const BUTTON_PRIMARY = `${BUTTON_BASE} bg-brand text-on-brand hover:bg-brand-strong active:translate-y-px`
const BUTTON_SECONDARY = `${BUTTON_BASE} border border-border-input bg-transparent text-ink hover:border-ink hover:bg-surface`
const BUTTON_DISABLED = `${BUTTON_BASE} bg-surface text-muted border border-border cursor-not-allowed`

// ── 3c-2（2026-09-14）: 結果部分の見た目。──────────────────────────────────────────
// 読み込み中は中央揃えの大箱＋回転する輪をやめ、左揃えの文＋完成時と同じ形の薄い帯（§6-12）。
// 帯の行は /review の SkeletonBand と同じ形（左に名前・右に値）。
function ResultSkeleton({ rows, status }: { rows: number; status: string }) {
  return (
    <div className="space-y-2" aria-busy="true">
      <p role="status" className="text-small text-ink-2">{status}</p>
      <ul className={`${BAND} motion-safe:animate-pulse`} aria-hidden="true" data-skeleton="result">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="mx-5 sm:mx-6 flex min-h-12 items-center justify-between gap-3 border-t border-border py-3 first:border-t-0">
            <div className="h-4 w-32 rounded-field bg-surface" />
            <div className="h-4 w-20 rounded-field bg-surface" />
          </li>
        ))}
      </ul>
    </div>
  )
}
// 結果の誤り（§6-12・/watch と同じ形）: 枠線は付けず、薄い赤の面の帯に誤りの文字。
const RESULT_ERROR = 'bg-danger-tint rounded-card px-5 py-3 sm:px-6 text-small text-danger'
// 結果の中の小見出し（帯の外・灰の地の上。§6-6）
const RESULT_LABEL = 'text-small text-muted'

// ── S-B2: MetricStrip（Tier1「結論」）の「この数字の意味」注記。無料プレビュー・
// AIレポート実行結果の両方の5指標グリッドで共有する（同じ性質の数字のため文面も
// 共通）。将来 S-C/S-D/S-E で計5箇所に増える前提で InsightNote 側は汎用化済み —
// ここでは今回の1文面だけを定義する。
// 1要素＝1文（各要素が1つの<p>になるため、文の途中で要素を切らない）。
const METRIC_INSIGHT_LINES = [
  '過去5年の実データに、あなたが選んだ条件をあてはめて計算した結果です。',
  '手数料・税金・売買のタイミングのズレは考慮していない簡略計算のため、実際に同じ売買をした場合の成績とは必ず違いが出ます。',
  '将来同じ成績になることを示すものではありません。',
]

type PreviewPhase = 'idle' | 'loading' | 'done'
// 'prepared' はプロモード専用: prepare段階（無料プレビュー相当）が終わり、
// AIレポート生成ボタンの実行待ちになっている状態（S2）。
type ReportPhase = 'idle' | 'preparing' | 'prepared' | 'generating' | 'done'

function formatMoney(v: number, currency: string) {
  return v.toLocaleString(currency === 'JPY' ? 'ja-JP' : 'en-US', {
    style: 'currency', currency,
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  })
}

// ── Minimal Markdown renderer（旧 /report page.tsx（2026-09-25 削除済み）と同一パターンの複製 — 共有部品
// 化はS1計画外。headings / bullets / bold / links のみ・依存ゼロ）。
// リンク（2026-11-18）: AI の文の中の URL は、引用元一覧（アプリが用意した URL）と完全に一致するものだけ押せる形にする。
// それ以外の [文字](URL) は文字だけ、URL だけの所は押せない文字にする（AI が自分で書いた URL や、
// ニュースの見出しに仕込まれた URL へ飛ばさない）。
function renderInline(text: string, keyPrefix: string, allowedUrls: ReadonlySet<string>): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\)|https?:\/\/[^\s)]+)/g)
    .map((part, i) => {
      const key = `${keyPrefix}-${i}`
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={key} className="text-ink font-semibold">{part.slice(2, -2)}</strong>
      }
      const md = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/)
      if (md) {
        if (!isAllowedReportLink(md[2], allowedUrls)) return <span key={key}>{md[1]}</span>
        return <a key={key} href={md[2]} target="_blank" rel="noopener noreferrer" className="text-brand underline hover:text-brand-strong break-all">{md[1]}</a>
      }
      if (/^https?:\/\//.test(part)) {
        if (!isAllowedReportLink(part, allowedUrls)) return <span key={key} className="break-all">{part}</span>
        return <a key={key} href={part} target="_blank" rel="noopener noreferrer" className="text-brand underline hover:text-brand-strong break-all">{part}</a>
      }
      return <span key={key}>{part}</span>
    })
}

function MarkdownView({ text, allowedUrls }: { text: string; allowedUrls: ReadonlySet<string> }) {
  const lines = text.split('\n')
  return (
    <div className="space-y-1.5 text-base leading-relaxed text-ink-2 max-w-[42rem]">
      {lines.map((line, i) => {
        if (line.startsWith('## ')) {
          return (
            <h2 key={i} className="text-ink text-xl font-bold mt-6 mb-2 pb-1 border-b border-border">
              {line.slice(3)}
            </h2>
          )
        }
        if (line.startsWith('### ')) {
          return <h3 key={i} className="text-ink text-base font-semibold mt-4">{line.slice(4)}</h3>
        }
        if (/^\s*[-•*]\s+/.test(line)) {
          return (
            <div key={i} className="flex gap-2 pl-2">
              <span className="text-muted shrink-0">•</span>
              <span>{renderInline(line.replace(/^\s*[-•*]\s+/, ''), `l${i}`, allowedUrls)}</span>
            </div>
          )
        }
        if (line.trim() === '') return <div key={i} className="h-1" />
        return <p key={i}>{renderInline(line, `l${i}`, allowedUrls)}</p>
      })}
    </div>
  )
}

// ── Stage 1/2 の共有ヘルパ（S2: プロモードはボタンを2つに分割して使う） ──────
// クイックモードの runReport（1ボタンで prepare→generate を連続実行）と、
// プロモードの runProPreview/runProGenerate（別ボタンで分割実行）の両方から
// 同じ実装を呼ぶ。新しいAPIルート・新しいデータ源は増やさない（原則2/8/9）。

async function prepareBundle(input: {
  symbol: string
  condition: CompositeCondition
  initialCapital?: number
}): Promise<PreparedBundle> {
  const prepRes = await fetch('/api/report/prepare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!prepRes.ok) {
    const err = await prepRes.json().catch(() => ({}))
    throw new Error(err.error ?? `準備に失敗しました (HTTP ${prepRes.status})`)
  }
  const { bundle } = (await prepRes.json()) as PrepareResponse
  return bundle
}

async function streamGeneratedReport(
  bundle: PreparedBundle,
  onChunk: (chunk: string) => void,
  profile?: ReaderProfile,
): Promise<void> {
  const genRes = await fetch('/api/report/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // profile が undefined の場合 JSON.stringify がキー自体を落とすため、
    // 未回答時は今までどおり { bundle } だけが送られる（後方互換）。
    body: JSON.stringify({ bundle, profile }),
  })
  if (!genRes.ok || !genRes.body) {
    const err = await genRes.json().catch(() => ({}))
    throw new Error(err.error ?? `生成に失敗しました (HTTP ${genRes.status})`)
  }

  const reader = genRes.body.getReader()
  const decoder = new TextDecoder()
  let received = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = decoder.decode(value, { stream: true })
      if (chunk) {
        received += chunk.length
        onChunk(chunk)
      }
    }
    const tail = decoder.decode()
    if (tail) {
      received += tail.length
      onChunk(tail)
    }
  } catch {
    // サーバー側streamエラー or ネットワーク切断。部分表示は残したまま通知する。
    throw new Error(
      received > 0
        ? 'レポート生成が途中で中断されました（表示中の内容は部分的な結果です）。再試行してください。'
        : 'レポートの受信に失敗しました。ネットワークを確認して再試行してください。',
    )
  }
  if (received === 0) {
    throw new Error('AIからのレポートが空でした。少し待ってから再試行してください。')
  }
}

// fetch自体の失敗（ネットワーク断など）は英語の "Failed to fetch" になるため翻訳する
function toUserMessage(e: unknown): string {
  return e instanceof TypeError
    ? 'サーバーに接続できませんでした。ネットワークを確認して再試行してください。'
    : e instanceof Error ? e.message : 'エラーが発生しました'
}

export default function AnalyzePage() {
  const [mode, setMode] = useState<AnalyzeMode>('quick')
  const [scope, setScope] = useState<AnalyzeScope>('with-symbol')

  const [symbol, setSymbol] = useState('AAPL')
  const [capital, setCapital] = useState('100000')
  const [presetId, setPresetId] = useState<NeedsPresetId>('stable')

  const [previewPhase, setPreviewPhase] = useState<PreviewPhase>('idle')
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [previewRes, setPreviewRes] = useState<LabNeedsResponse | null>(null)

  const [reportPhase, setReportPhase] = useState<ReportPhase>('idle')
  const [reportError, setReportError] = useState<string | null>(null)
  const [bundle, setBundle] = useState<PreparedBundle | null>(null)
  const [report, setReport] = useState('')
  const runningReportRef = useRef(false)
  // 画面に出すレポートの文（2026-11-18）。AI の文のうち、この先の株価や値動きに触れる言い方を含む文を
  // 文ごと伏せる（lib/report/outlook.ts の純関数）。書き終わる（done）までは、書き終わった文までだけを出す
  // （書きかけの文が伏せる前に見えないように。失敗・途中で止まったときも、書きかけの最後の文は出さない）。伏せる前の文は state の report にあるだけで、
  // ブラウザの保存領域にも記録にも残さない（「レポートは保存されません」を嘘にしない）。
  // 途中で止まったか（2026-11-18）: 書ける量の上限で止まっても「完了」で返ってくるので、最後の見出し
  // 「## 引用元」が出ているかで見分ける。失敗・途中停止の状態でも同じ扱い。流れている途中は判定しない。
  const reportTruncated = report !== '' && reportPhase !== 'generating' && isReportTruncated(report)
  const shown = useMemo(
    // 全文を出すのは、書き終わり（done）かつ最後の見出しまで届いたときだけ。それ以外は書き終わった文まで
    () => maskForwardLooking(reportPhase === 'done' && !isReportTruncated(report) ? report : stableStreamingText(report)),
    [report, reportPhase],
  )
  // AI の文の中で押せる形にしてよい URL＝引用元一覧の URL だけ
  const reportLinkUrls = useMemo(
    () => new Set((bundle?.sources ?? []).flatMap(s => (s.url ? [s.url] : []))),
    [bundle],
  )

  // ── 読者プロファイル（/analyze S1）: 3問必須＋4問目(資金の性格)は任意。
  // すべて未回答（''）ならAIレポートはprofileを一切送らない＝既存挙動のまま。
  // profileはbundleを無効化しない（数値・判定は変わらない強調レンズのため）
  // ので、変更時に resetDownstream は呼ばない — prepare結果を再利用できる。
  const [profileHorizon, setProfileHorizon] = useState<ReaderProfile['horizon'] | ''>('')
  const [profileTolerance, setProfileTolerance] = useState<ReaderProfile['tolerance'] | ''>('')
  const [profileStyle, setProfileStyle] = useState<ReaderProfile['style'] | ''>('')
  const [profileCapacity, setProfileCapacity] = useState<NonNullable<ReaderProfile['capacity']> | ''>('')
  const readerProfile: ReaderProfile | undefined =
    profileHorizon && profileTolerance && profileStyle
      ? { horizon: profileHorizon, tolerance: profileTolerance, style: profileStyle, ...(profileCapacity ? { capacity: profileCapacity } : {}) }
      : undefined

  // ── S5a: 銘柄指定なし（自動スクリーニング）。quick/investorのみ対応（プロは
  // /api/analyze/screen非対応）。プリセット選択はここでは screenNeedsPresetId /
  // screenInvestorId として独立管理する（with-symbol側の presetId / investorCondition
  // とは別の状態 — 混ぜると「今表示している結果がどちらの入力由来か」が曖昧になる
  // ため。TOP行選択時は銘柄だけを with-symbol 側へ渡す最小導線に留める）。
  const [screenNeedsPresetId, setScreenNeedsPresetId] = useState<NeedsPresetId>('stable')
  const [screenInvestorId, setScreenInvestorId] = useState<InvestorModelId>(INVESTOR_PRESET_IDS[0])
  const [screenPhase, setScreenPhase] = useState<PreviewPhase>('idle')
  const [screenError, setScreenError] = useState<string | null>(null)
  const [screenRes, setScreenRes] = useState<ScreenResponse | null>(null)

  // リクエストID方式（レビュー指摘・原則9）: resetDownstream() の呼び出しの
  // たび（＝モード切替ハンドラ・銘柄/資金/プリセット変更・プロ条件変更のすべて）
  // にインクリメントする。runPreview/runReport/runProPreview/runProGenerate は
  // 開始時にこのIDを捕捉し、各 await の直後・setState の前に「現在のIDと一致するか」
  // を確認してから書き込む。不一致（＝待機中にモード切替や条件変更が起きた）なら
  // 結果を捨てて即 return する。これにより、fetch進行中に quick⇄pro を切り替えても
  // 古いリクエストの結果が別モード・別条件の共通表示ブロック（transparency/sources/
  // learningUsage 等）へ書き戻されることを防ぐ。
  const requestIdRef = useRef(0)

  // ── S-B1: 結果確定後に設定エリアを1行のサマリー帯へ自動圧縮する（見た目の
  // 開閉状態のみ・値は一切変えない）。「条件を編集」クリックで true にして
  // 再展開する。この state 自体の変更では resetDownstream は呼ばない（呼ぶと
  // 畳んだだけで結果が消えてしまうため）。値が変わって resetDownstream が
  // 走ったときだけ false に戻し、次の結果確定時にまた自動で畳まれるようにする。
  const [configForceOpen, setConfigForceOpen] = useState(false)

  // 条件（銘柄/資金/プリセット）を変えたら、古いプレビュー・古いレポートは
  // その条件の結果ではなくなるため必ず捨てる（原則9: 古い結果を新条件の結果と
  // 誤認させない）。
  const resetDownstream = () => {
    requestIdRef.current += 1
    setPreviewPhase('idle')
    setPreviewError(null)
    setPreviewRes(null)
    setReportPhase('idle')
    setReportError(null)
    setBundle(null)
    setReport('')
    setScreenPhase('idle')
    setScreenError(null)
    setScreenRes(null)
    setConfigForceOpen(false)
  }

  const runPreview = async () => {
    if (mode !== 'quick' || previewPhase === 'loading') return
    resetDownstream()
    const requestId = requestIdRef.current
    setPreviewPhase('loading')
    try {
      const res = await fetch('/api/lab/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'needs',
          symbol,
          presetId,
          initialCapital: Number(capital) || 100_000,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error ?? `HTTP ${res.status}`)
      }
      const data = (await res.json()) as LabNeedsResponse
      if (requestIdRef.current !== requestId) return // 待機中にモード切替/条件変更 → 結果を破棄
      setPreviewRes(data)
      setPreviewPhase('done')
    } catch (e) {
      if (requestIdRef.current !== requestId) return
      setPreviewError(e instanceof Error ? e.message : 'エラーが発生しました')
      setPreviewPhase('idle')
    }
  }

  // ── S5a: 銘柄指定なしのスクリーニング実行。/api/analyze/screen はキャッシュのみ
  // 読み（ライブ取得なし）・quick/investorのみ対応。空/薄いキャッシュでも200で
  // 「評価0件」を正直に返す実装のため、ここでは通常のエラーパス（HTTP以外)は
  // ネットワーク断など本当の障害のみを扱う。
  const runScreen = async () => {
    if (scope !== 'no-symbol' || (mode !== 'quick' && mode !== 'investor') || screenPhase === 'loading') return
    resetDownstream()
    const requestId = requestIdRef.current
    setScreenPhase('loading')
    try {
      const body =
        mode === 'quick'
          ? { mode: 'quick', presetId: screenNeedsPresetId }
          : { mode: 'investor', presetId: screenInvestorId }
      const res = await fetch('/api/analyze/screen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error ?? `HTTP ${res.status}`)
      }
      const data = (await res.json()) as ScreenResponse
      if (requestIdRef.current !== requestId) return // 待機中にモード切替/条件変更 → 結果を破棄
      setScreenRes(data)
      setScreenPhase('done')
    } catch (e) {
      if (requestIdRef.current !== requestId) return
      setScreenError(toUserMessage(e))
      setScreenPhase('idle')
    }
  }

  // TOP行クリック → その銘柄を「銘柄指定あり」の単一銘柄フローに渡す最小導線。
  // プリセット選択の同期・自動プレビュー実行はS5bのスコープ（ここでは銘柄のみ渡す）。
  const pickCandidateSymbol = (sym: string) => {
    setSymbol(sym)
    setScope('with-symbol')
    resetDownstream()
  }

  const runReport = async () => {
    if (mode !== 'quick' || !previewRes || runningReportRef.current) return
    runningReportRef.current = true
    const requestId = requestIdRef.current
    setReportError(null)
    setBundle(null)
    setReport('')
    setReportPhase('preparing')
    try {
      // 同じプリセットの CompositeCondition をそのまま流用する（新しい条件は発明しない）。
      const condition = getNeedsPresetCondition(presetId)

      // ── Stage 1: prepare（ゲート評価＋5年実データバックテスト）──────
      const prepared = await prepareBundle({ symbol, condition, initialCapital: Number(capital) || undefined })
      if (requestIdRef.current !== requestId) return // 待機中にモード切替/条件変更 → 結果を破棄
      setBundle(prepared)

      // ── Stage 2: generate（Opusストリーミング・ゲート不成立でも実行）──
      setReportPhase('generating')
      await streamGeneratedReport(prepared, chunk => {
        if (requestIdRef.current === requestId) setReport(prev => prev + chunk)
      }, readerProfile)
      if (requestIdRef.current !== requestId) return
      setReportPhase('done')
    } catch (e) {
      if (requestIdRef.current !== requestId) return
      setReportError(toUserMessage(e))
      setReportPhase('idle')
    } finally {
      runningReportRef.current = false
    }
  }

  // ── プロモード（S2）: プレビュー（prepare のみ・非AI）とAIレポート生成
  // （generate のみ）を別ボタンに分割する。lab-backtest は使わない（無改修）。
  const [proCondition, setProCondition] = useState<CompositeCondition | { error: string }>({
    error: '条件を読み込み中です',
  })

  // ── 投資家モデル（S3）: InvestorModelPicker は自由入力を持たない（ラジオ選択の
  // み）ため、常に有効な CompositeCondition を返す（エラー状態が無い）。プロモード
  // と全く同じ prepare→generate の2段ボタンに流すため、以下では mode に応じて
  // proCondition/investorCondition のどちらを「今アクティブな条件」として使うかを
  // activeCondition ひとつにまとめ、runProPreview/runProGenerate を両モード共用にする。
  // 選択されたモデルID自体は保持しない（投資家名をレポート生成へ一切渡さないため・
  // 表示は InvestorModelPicker 内部で完結する）。
  const [investorCondition, setInvestorCondition] = useState<CompositeCondition>(
    getInvestorPresetCondition(INVESTOR_PRESET_IDS[0]),
  )

  // ProConditionPicker の内部条件が変わるたびに呼ばれる。古い結果は新条件の
  // 結果ではなくなるため必ず捨てる（quick と同じ原則9の扱い・resetDownstream流用
  // ＝ここで requestIdRef もインクリメントされる）。
  const handleProConditionChange = (condition: CompositeCondition | { error: string }) => {
    setProCondition(condition)
    resetDownstream()
  }

  // InvestorModelPicker の選択が変わるたびに呼ばれる（同じ原則9の扱い）。
  const handleInvestorConditionChange = (condition: CompositeCondition) => {
    setInvestorCondition(condition)
    resetDownstream()
  }

  // 「今アクティブな条件」— プロモードなら proCondition、投資家モデルなら
  // investorCondition。それ以外（quick）では使われない（クイックは
  // getNeedsPresetCondition を直接使う既存経路のまま・無改修）。
  const activeCondition: CompositeCondition | { error: string } =
    mode === 'investor' ? investorCondition : proCondition

  const runProPreview = async () => {
    if ((mode !== 'pro' && mode !== 'investor') || runningReportRef.current) return
    if ('error' in activeCondition) {
      setReportError(activeCondition.error)
      return
    }
    runningReportRef.current = true
    const requestId = requestIdRef.current
    setReportError(null)
    setBundle(null)
    setReport('')
    setReportPhase('preparing')
    try {
      const prepared = await prepareBundle({
        symbol,
        condition: activeCondition,
        initialCapital: Number(capital) || undefined,
      })
      if (requestIdRef.current !== requestId) return // 待機中にモード切替/条件変更 → 結果を破棄
      setBundle(prepared)
      setReportPhase('prepared')
    } catch (e) {
      if (requestIdRef.current !== requestId) return
      setReportError(toUserMessage(e))
      setReportPhase('idle')
    } finally {
      runningReportRef.current = false
    }
  }

  const runProGenerate = async () => {
    if ((mode !== 'pro' && mode !== 'investor') || !bundle || reportPhase !== 'prepared' || runningReportRef.current) return
    runningReportRef.current = true
    const requestId = requestIdRef.current
    setReportError(null)
    setReport('')
    setReportPhase('generating')
    try {
      await streamGeneratedReport(bundle, chunk => {
        if (requestIdRef.current === requestId) setReport(prev => prev + chunk)
      }, readerProfile)
      if (requestIdRef.current !== requestId) return // 待機中にモード切替/条件変更 → 結果を破棄
      setReportPhase('done')
    } catch (e) {
      if (requestIdRef.current !== requestId) return
      setReportError(toUserMessage(e))
      // prepared済みのbundleは維持し、再生成だけやり直せるようにする（prepareのやり直しは不要）。
      setReportPhase('prepared')
    } finally {
      runningReportRef.current = false
    }
  }

  const busyPreview = previewPhase === 'loading'
  const busyReport = reportPhase === 'preparing' || reportPhase === 'generating'
  const quickActive = mode === 'quick'
  const preset = NEEDS_PRESETS[presetId]
  const m = previewRes?.result?.metrics
  const returnPositive = (m?.totalReturnPct ?? 0) >= 0
  const gate = bundle?.fundamentalGate
  const bm = bundle?.backtest?.metrics
  // 透明性カード（S4）: bundle 確定時に PreparedBundle の3要素だけから再計算する
  // 純関数（I/Oなし・新データ源なし）。bundle が無ければ表示しない。
  const transparency = bundle ? buildTransparencyCard(bundle) : null
  // 選んだルールの過去5年の成績カード（S-C・Tier2）: bundle だけを食う純関数
  // （I/Oなし・新データ源なし）。ReaderProfile はこのカードへ一切反映しない
  // （個別性が助言性を跳ね上げるため — 法務由来の設計制約）。
  const executionPlan = bundle ? buildExecutionPlan(bundle) : null

  // ── S-B2: MetricStrip（Tier1）用の変換 — 表示ロジック（フォーマット・色分け）は
  // ページ側に残し、MetricStrip自体は純粋な表示部品のまま保つ。値が無い項目は
  // 配列に入れない（捏造しない・原則9）。
  const previewMetricItems: MetricStripItem[] =
    m && previewRes?.result
      ? [
          {
            label: '総リターン（5年）',
            value: `${returnPositive ? '+' : ''}${m.totalReturnPct.toFixed(2)}%`,
            // 損益から色を外す（DECISIONS.md 2026-09-24「損益から色を外す」）。ゼロだけ --muted（§6-4）
            valueClassName: m.totalReturnPct === 0 ? 'text-muted' : 'text-ink',
            sub: formatMoney(previewRes.result.finalValue, previewRes.result.currency),
          },
          { label: '勝率', value: `${m.winRate.toFixed(0)}%` },
          // 2026-09-24「損益から色を外す」: 最大DD（最大の下落幅）も損益の一種なので --ink。符号（-）で向きは伝わる
          { label: '最大DD', value: `-${m.maxDrawdownPct.toFixed(2)}%`, valueClassName: 'text-ink' },
          { label: 'シャープレシオ', value: m.sharpeRatio.toFixed(2) },
          { label: '取引数', value: `${m.tradeCount}件` },
        ]
      : []
  const previewGateBreakdown: MetricStripGateItem[] =
    previewRes?.gate.evaluations.map(ev => ({
      label: describeFundamentalFilter(ev.filter),
      result: ev.result,
      // no_data時の文言はbundle側（下のbundleGateBreakdown）と統一する — 同じ
      // MetricStripに載るため表記ゆれ（「データなし」）を残さない（S3）。
      actualText:
        ev.result === 'no_data'
          ? '判定不能（実データ取得不可）'
          : ev.actual != null
            ? formatMetricValue(ev.filter.metric, ev.actual)
            : '—',
    })) ?? []

  const bundleMetricItems: MetricStripItem[] =
    bundle?.backtest && bm
      ? [
          {
            label: '総リターン（5年）',
            value: `${bm.totalReturnPct >= 0 ? '+' : ''}${bm.totalReturnPct.toFixed(2)}%`,
            // 損益から色を外す（DECISIONS.md 2026-09-24「損益から色を外す」）。ゼロだけ --muted（§6-4）
            valueClassName: bm.totalReturnPct === 0 ? 'text-muted' : 'text-ink',
          },
          {
            label: 'バイ&ホールド',
            value: `${bundle.backtest.buyHoldReturnPct >= 0 ? '+' : ''}${bundle.backtest.buyHoldReturnPct.toFixed(2)}%`,
            valueClassName: bundle.backtest.buyHoldReturnPct === 0 ? 'text-muted' : 'text-ink',
          },
          { label: '勝率', value: `${bm.winRate.toFixed(0)}%` },
          { label: '最大DD', value: `-${bm.maxDrawdownPct.toFixed(2)}%`, valueClassName: 'text-ink' },
          { label: '取引数', value: `${bm.tradeCount}件` },
        ]
      : []
  const bundleGateBreakdown: MetricStripGateItem[] =
    gate?.evaluations.map(ev => ({
      label: describeFundamentalFilter(ev.filter),
      result: ev.result,
      actualText:
        ev.result === 'no_data'
          ? '判定不能（実データ取得不可）'
          : ev.actual != null
            ? formatMetricValue(ev.filter.metric, ev.actual)
            : '—',
    })) ?? []
  // ニーズ軸プリセットは米国株（USD建て）想定（/lab と同じ静的ゲートの限界）。
  const nonUsWarning = quickActive && symbol.trim().toUpperCase().endsWith('.T')

  // ── S-B1: 結果確定後に設定エリアをサマリー帯へ畳む条件。「結果」は bundle
  // （プロ/投資家モデルのprepare結果・クイックのAIレポート結果）または
  // previewRes（クイックの無料プレビュー）のどちらか。銘柄指定なし（screenRes）
  // はこの対象外（サマリー帯の項目がそもそも銘柄指定ありの入力を前提にしているため）。
  // プレビューがゲート不成立（gatePassed === false）のときは畳まない（S6）—
  // ユーザーが次にやることは「条件を直す」なので、設定エリアを開いたままにして
  // 修正の導線を確保する。
  const hasConfirmedResult =
    scope === 'with-symbol' &&
    (bundle !== null || (previewPhase === 'done' && previewRes !== null && previewRes.gatePassed))
  const configCollapsed = hasConfirmedResult && !configForceOpen

  // サマリー帯に表示する断片（表示できない項目は省略し、捏造しない）。
  const modeLabel = ANALYZE_MODE_TABS.find(t => t.id === mode)?.label
  const scopeLabel = ANALYZE_SCOPE_OPTIONS.find(o => o.id === scope)?.label
  const conditionSummaryText =
    mode === 'quick'
      ? `プリセット「${preset.label}」`
      : bundle
        ? describeCompositeCondition(bundle.request.condition)
        : undefined
  const summaryCurrency = bundle?.backtest?.currency ?? previewRes?.result?.currency
  // W5: サマリー帯の初期資金は「実際に実行へ使われた値」を表示する。実行側は
  // /api/report/prepare・/api/lab/backtest ともに「正の数でなければ100,000・
  // 上限10,000,000」へ正規化するため、入力文字列をそのまま出すと（例:「0」入力時）
  // 帯は$0・計算は100,000という食い違いが起きる。優先順: bundle.request
  // （prepareが正規化後の値をエコー）→ プレビュー結果（result.initialCapital）→
  // 入力値にサーバーと同じ正規化を通した値。
  const capitalInput = Number(capital)
  const usedCapital =
    bundle?.request.initialCapital ??
    previewRes?.result?.initialCapital ??
    (Number.isFinite(capitalInput) && capitalInput > 0 ? Math.min(capitalInput, 10_000_000) : 100_000)
  const capitalDisplay =
    `初期資金（仮想）${summaryCurrency ? formatMoney(usedCapital, summaryCurrency) : usedCapital.toLocaleString('ja-JP')}`
  const summaryItems = [modeLabel, scopeLabel, symbol, conditionSummaryText, capitalDisplay]
    .filter((v): v is string => Boolean(v && v.trim() !== ''))

  return (
    // 3c-1（2026-09-14）: DESIGN.md §6-6 A アプリ型。内容は中央 760px の1列（大画面で1行が
    // 伸びすぎるのもこれで防ぐ）。
    // SV1b（2026-09-25）: ここにあった「--surface を 100vmax の影で画面の端まで塗る」仕掛けは撤去した。
    // 地は root の <body className="bg-background">（--bg・唯一の不透明な面）が塗る。--surface は半透明
    // なので暗い地の上に広げると一段明るい膜になり、verify-learn-3c1/3c2 の「左右端が地 #0A0C10」が落ちていた。
    <div className="max-w-[760px] mx-auto space-y-6 pt-1 pb-4 md:pb-5">
      {/* Header + 恒久ディスクレーマ（免責）— S-B2でAnalyzeBannerに集約（横並び）。
          免責は設定中・プレビュー中・ストリーミング中も常に表示（内容は無改変）。 */}
      <AnalyzeBanner />

      {/* Config summary bar（S-B1）: bundle/previewRes 確定後、設定カードを畳んで
          代わりにこの1行サマリーを表示する。設定カード自体は下で display:none
          （hidden）にするだけで実際にはマウントしたまま保つ — ProConditionPicker /
          InvestorModelPicker は自身の内部stateを持つため、ここをアンマウントする
          と「条件を編集」で再展開したときに入力内容が消えてしまう（詳細はビルダー
          報告参照）。 */}
      {configCollapsed && (
        <ConditionSummaryBar items={summaryItems} onEdit={() => setConfigForceOpen(true)} />
      )}

      {/* Config — 3c-1: 設定箱の枠をやめ、中の節を灰の地に直接並べる（入れ子の1段目を解く）。
          configCollapsed で hidden にして畳む仕掛けは不変。 */}
      <div className={configCollapsed ? 'hidden' : 'space-y-6'}>
        {/* Mode tabs + Scope toggle（S-B2: ModeScopeBarへ統合・デスクトップは1行）。
            resetDownstream（fetch競合ガード・requestIdインクリメント）はここで従来どおり
            トリガーする — ModeScopeBar自体は選択肢のdisabled/同値ガードのみ担当し、
            ロジックは持たない。 */}
        <ModeScopeBar
          modeTabs={ANALYZE_MODE_TABS}
          mode={mode}
          onModeChange={id => {
            setMode(id)
            // モードを切り替えたら古い結果（別モードの条件に基づく）は破棄する（原則9）。
            // resetDownstream() が requestIdRef もインクリメントするため、進行中の
            // fetch（runReport/runProPreview/runProGenerate等）は解決しても無視される。
            resetDownstream()
          }}
          scopeOptions={ANALYZE_SCOPE_OPTIONS}
          scope={scope}
          onScopeChange={id => {
            setScope(id)
            // 範囲を切り替えたら古い結果（別範囲の入力に基づく）は破棄する（原則9）。
            resetDownstream()
          }}
        />

        {/* 銘柄指定あり: 既存の銘柄シンボル/初期資金＋quick/pro/investorパネル
            （S1/S2/S3のまま無改修）。銘柄指定なし時はアンマウントせず hidden
            （display:none）で隠すだけにする（W2）— ProConditionPicker /
            InvestorModelPicker は条件入力を内部stateで保持しており、アンマウント
            すると「銘柄指定なし」へ切替→戻す で入力が全部消えてしまう。モード
            切替（下のpro/investorパネル）と同じ hidden 方式に統一し、「切替で
            入力を失わない」保証を範囲切替にも適用する。 */}
        <div className={scope === 'with-symbol' ? 'space-y-6' : 'hidden'}>
        {/* 銘柄シンボル/初期資金（クイック・プロ共通・対象範囲=銘柄指定ありのみ機能）
            3c-1: 入力2つを1つの面に載せる（入力欄そのものの輪郭は §6-18 どおり残す）。
            S-D4（2026-11-17）: 面は輪郭 1px つきの黒い面（FACE）。黒の地では線が無いと面の境目が読めない */}
        <div className={`${FACE} grid grid-cols-1 sm:grid-cols-2 gap-4`}>
          <div>
            <label className="block text-small text-ink-2 mb-2">銘柄シンボル</label>
            <input
              value={symbol}
              onChange={e => { setSymbol(e.target.value.toUpperCase()); resetDownstream() }}
              placeholder="AAPL / MSFT"
              list="us-universe"
              className={`w-full ${FIELD}`}
            />
            <datalist id="us-universe">
              {US_UNIVERSE.map(s => (
                <option key={s.symbol} value={s.symbol}>{`${s.name}（${s.sector}）`}</option>
              ))}
            </datalist>
            {/* 4段階を繋ぐ導線: まねる → やる。銘柄を引き継いで自分の判断に移れる */}
            {symbol.trim() && (
              <Link
                href={`/trade?symbol=${encodeURIComponent(symbol.trim())}`}
                className="inline-block mt-2 text-small font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
              >
                {symbol.trim()} で自分も判断してみる →
              </Link>
            )}
          </div>
          <div>
            <label className="block text-small text-ink-2 mb-2">初期資金（仮想）</label>
            <input
              type="number" min="1000" step="1000"
              value={capital}
              onChange={e => { setCapital(e.target.value); resetDownstream() }}
              className={`w-full tabular-nums ${FIELD}`}
            />
          </div>
        </div>

        {/* ── 読者プロファイル（/analyze S1・任意・銘柄指定あり全モード共通）:
            3問(投資期間/リスク耐性/スタイル志向)＋任意の4問目(資金の性格)。
            数値・判定・バックテストの中身は一切変えず、AIレポートの強調順序・
            語り口・意味づけだけを最適化するレンズ。未回答ならprofileを一切
            送らない（既存挙動のまま・後方互換）。resetDownstreamは呼ばない
            — bundleは無効化されないため、prepare結果を再利用したまま
            プロファイルだけ変えて再生成できる。 ── */}
        <ReaderProfilePanel
          horizon={profileHorizon}
          tolerance={profileTolerance}
          style={profileStyle}
          capacity={profileCapacity}
          onHorizonChange={setProfileHorizon}
          onToleranceChange={setProfileTolerance}
          onStyleChange={setProfileStyle}
          onCapacityChange={setProfileCapacity}
        />

        {/* ── Quick panel（銘柄指定あり・ニーズ軸プリセット）── S-B1: 他モードへの
            切替時はDOMごとアンマウントする（presetIdは親stateのため安全）。 ── */}
        {mode === 'quick' && (
        <section className="space-y-2">
          <div>
            {/* 3c-1: 3列の選択肢カード（同形の箱の格子・§2 の禁止形）→ 見出しは帯の外、
                説明の付く選択肢は帯の中の押せる行 */}
            <h2 id="needs-preset-heading" className="text-small text-muted mb-2">ニーズ軸で選ぶ（5年・銘柄の参加条件つき）</h2>
            <div role="radiogroup" aria-labelledby="needs-preset-heading" className={`${BAND} overflow-hidden`}>
              {NEEDS_PRESET_IDS.map(id => {
                const p = NEEDS_PRESETS[id]
                const selected = presetId === id
                return (
                  <div key={id} className={SETTINGS_ROW_WRAP}>
                  <label className={settingsRowClass(selected)}>
                      <input
                        type="radio"
                        name="needs-preset"
                        value={id}
                        checked={presetId === id}
                        onChange={() => { setPresetId(id); resetDownstream() }}
                        className="mt-1.5 shrink-0 accent-brand"
                      />
                      <span className="min-w-0">
                        <span className="block text-body font-semibold text-ink">{p.label}</span>
                        <span className="block text-small text-ink-2">「{p.description}」</span>
                      </span>
                  </label>
                  </div>
                )
              })}
            </div>
            {nonUsWarning && (
              <p className="mt-2 text-small text-warning-ink max-w-[42rem]">
                ニーズ軸プリセットは米国株（USD建て）想定です。日本株（.T）では時価総額閾値の目安が実態とずれる可能性があります（実行は可能）。
              </p>
            )}
          </div>

          {/* 主ボタンは押す順番が来た1つだけ（§6-1）: プレビュー結果が出たら、次に押すのは
              結果の下の「AIレポート生成」なので、こちらは副ボタンに下げる（disabled 条件は不変）。 */}
          <button
            onClick={runPreview}
            disabled={busyPreview}
            className={`mt-2 ${
              busyPreview ? BUTTON_DISABLED : previewRes && previewPhase === 'done' ? BUTTON_SECONDARY : BUTTON_PRIMARY
            }`}
          >
            {busyPreview ? '無料プレビュー実行中...' : '無料プレビューを実行（純計算・AIは使いません）'}
          </button>
        </section>
        )}

        {/* ── Pro panel（S2: 分析タイプ軸で条件ピッカーを出し分け・銘柄指定ありのみ）
            ── S-B1: ProConditionPicker は分析タイプ/期間/フィルタ行などを自身の
            内部stateで保持しており親にリフトアップされていない。ここをDOMごと
            アンマウントすると、他モードへ切替→戻ったときに入力内容が消える
            （劣化になる）ため、条件付きレンダリング（アンマウント）は見送り、
            非表示時は hidden（display:none）でスクロール高さだけを0にする
            （マウントは維持＝内部stateは保持される）。プレビュー/AIレポート生成
            ボタンは reviewer指摘により Config ラッパーの外（クイックと同じ位置）
            に移設した — 詳細は下の「Pro/Investor 2-stage buttons」ブロックを参照。 ── */}
        <div className={mode === 'pro' ? 'space-y-6' : 'hidden'}>
          <ProConditionPicker onConditionChange={handleProConditionChange} />

          {'error' in proCondition && (
            <p className="text-small text-danger max-w-[42rem]">
              {proCondition.error}
            </p>
          )}
        </div>

        {/* ── Investor panel（S3: 投資家モデル・銘柄指定ありのみ）
            ── S-B1: InvestorModelPicker も選択中モデルIDを内部stateで保持して
            おり（本ファイルの計画対象外・無改修）、ProConditionPickerと同じ理由
            でアンマウントは見送り、hidden（display:none）のみで高さを0にする。
            プレビュー/AIレポート生成ボタンは reviewer指摘により Config ラッパー
            の外（クイックと同じ位置）に移設した — 詳細は下の「Pro/Investor
            2-stage buttons」ブロックを参照。 ── */}
        {/* 2026-09-25 S1b の追い出し: 名人を隠している間は hidden でも DOM に残さない。
            本番の /learn のソースに「投資家モデル（1つ選択）」と投資家名が出ていたため
            （タブは消えているので画面には出ず押せもしないが、ソースには残る）。
            上の S-B1 の「内部stateを保つためアンマウントしない」は mode を investor に
            できる場合の話で、タブが無い間は切り替え自体が起きないので当たらない。
            true に戻せば従来どおり hidden 切替で mount される。 */}
        {SHOW_INVESTOR_MODELS && (
          <div className={mode === 'investor' ? 'space-y-6' : 'hidden'}>
            <InvestorModelPicker onConditionChange={handleInvestorConditionChange} />
          </div>
        )}
        </div>

        {/* ── S5a: 銘柄指定なし（自動スクリーニング）。キャッシュ済みユニバース
            （lib/screen/cache.ts）に quick/investor の条件を適用し、適合度TOPを
            表示する。ライブ取得は一切しない（原則9・60秒制約）。プロ（カスタム
            条件）は非対応 — 導出規約（先頭フィルタで第2キーを決める）と汎用
            カスタム条件は相性が悪いため対象外にし、その旨をメッセージで明示する。 */}
        {scope === 'no-symbol' && (
          <section className="space-y-2">
            {/* 3c-1: 外枠と注意の箱をやめる。プロ非対応の知らせは §6-12 の「空」と同じく面（S-D4 から輪郭つきの黒い面 FACE）に文字で、
                スクリーニングの見出しと説明は帯の外（§6-6）。 */}
            {mode === 'pro' ? (
              <p className={`${FACE} text-body text-ink-2`}>
                銘柄指定なし（自動スクリーニング）はプロ（カスタム条件）に対応していません。
                {/* S1b: 名人を隠している間は「投資家モデルのタブ」が存在しないので案内から外す（reviewer W1・2026-09-25） */}
                クイック{SHOW_INVESTOR_MODELS ? 'または投資家モデル' : ''}のタブに切り替えてご利用ください。
              </p>
            ) : (
              <>
                <div>
                  <h2 id="screen-preset-heading" className="text-small text-muted">
                    {mode === 'quick' ? 'ニーズ軸プリセットで適合銘柄を探す' : '投資家モデルで適合銘柄を探す'}
                  </h2>
                  <p className="text-small text-ink-2 max-w-[42rem]">
                    事前計算済みキャッシュ（現在値ファンダメンタル）にのみ条件を適用します。ライブ取得・バックテスト・決算派生の評価はここでは行いません。
                  </p>
                </div>

                {mode === 'quick' ? (
                  <div role="radiogroup" aria-labelledby="screen-preset-heading" className={`${BAND} overflow-hidden`}>
                    {NEEDS_PRESET_IDS.map(id => {
                      const p = NEEDS_PRESETS[id]
                      const selected = screenNeedsPresetId === id
                      return (
                        <div key={id} className={SETTINGS_ROW_WRAP}>
                        <label className={settingsRowClass(selected)}>
                            <input
                              type="radio"
                              name="screen-needs-preset"
                              checked={selected}
                              onChange={() => { setScreenNeedsPresetId(id); resetDownstream() }}
                              className="mt-1.5 shrink-0 accent-brand"
                            />
                            <span className="min-w-0">
                              <span className="block text-body font-semibold text-ink">{p.label}</span>
                              <span className="block text-small text-ink-2">「{p.description}」</span>
                            </span>
                        </label>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  // 名前だけの選択肢なので選択チップ（§6-18）。radio は sr-only で残す
                  <div role="radiogroup" aria-labelledby="screen-preset-heading" className="flex flex-wrap gap-2">
                    {INVESTOR_PRESET_IDS.map(id => {
                      const p = INVESTOR_PRESETS[id]
                      const selected = screenInvestorId === id
                      return (
                        <label key={id} className={settingsChipClass(selected)}>
                          <input
                            type="radio"
                            name="screen-investor-preset"
                            checked={selected}
                            onChange={() => { setScreenInvestorId(id); resetDownstream() }}
                            className="sr-only"
                          />
                          {p.label}
                        </label>
                      )
                    })}
                  </div>
                )}

                <button
                  onClick={runScreen}
                  disabled={screenPhase === 'loading'}
                  className={`mt-2 ${screenPhase === 'loading' ? BUTTON_DISABLED : BUTTON_PRIMARY}`}
                >
                  {screenPhase === 'loading' ? 'スクリーニング実行中...' : 'スクリーニング実行（キャッシュのみ・AIは使いません）'}
                </button>
              </>
            )}
          </section>
        )}
      </div>

      {/* Pro/Investor 2-stage buttons（S2/S3・reviewer指摘の修正）: プレビュー実行
          （runProPreview）完了で即 bundle が確定し、hasConfirmedResult が true になって
          Config が自動で畳まれる。この2つのボタンが Config ラッパーの内側にあると、
          畳まれた瞬間に次に押すべき「AIレポート生成」ボタンごと画面から消えてしまう
          （critical指摘）。クイックモードの「AIレポート生成」ボタン（下）と同じく
          Config ラッパーの外に置き、3モードの構造を揃える。銘柄指定あり（scope==
          'with-symbol'）のみ対象 — 銘柄指定なしはスクリーニング専用フロー（runScreen）。
          外側分岐（mode === 'pro' / 'investor'）で常に偽になる mode 条件は
          disabled/className から削除した（死んだ条件の掃除・挙動は不変）。 */}
      {mode === 'pro' && scope === 'with-symbol' && (
        <div className="space-y-2">
          {/* 3c-1: ボタンを包むだけの箱をやめる。紺青の塗りは押す順番が来た1つだけ
              （プレビュー前＝プレビュー実行、プレビュー後＝AIレポート生成）。disabled 条件は不変。 */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={runProPreview}
              disabled={busyReport}
              className={busyReport ? BUTTON_DISABLED : reportPhase === 'prepared' ? BUTTON_SECONDARY : BUTTON_PRIMARY}
            >
              {reportPhase === 'preparing' ? '準備中...' : 'プレビュー実行（実データ・AIは使いません）'}
            </button>
            <button
              onClick={runProGenerate}
              disabled={busyReport || reportPhase !== 'prepared'}
              className={busyReport || reportPhase !== 'prepared' ? BUTTON_DISABLED : BUTTON_PRIMARY}
            >
              {reportPhase === 'generating' ? 'レポート生成中...' : 'この条件でAIレポート生成'}
            </button>
          </div>
          {reportPhase === 'prepared' && (
            <p className="text-small text-ink-2 max-w-[42rem]">
              プレビュー完了。内容を確認のうえ「AIレポート生成」でOpusによる分析を実行できます。
            </p>
          )}
        </div>
      )}

      {mode === 'investor' && scope === 'with-symbol' && (
        <div className="space-y-2">
          {/* 3c-1: プロと同じ（箱をやめ、紺青の塗りは押す順番が来た1つだけ。disabled 条件は不変） */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={runProPreview}
              disabled={busyReport}
              className={busyReport ? BUTTON_DISABLED : reportPhase === 'prepared' ? BUTTON_SECONDARY : BUTTON_PRIMARY}
            >
              {reportPhase === 'preparing' ? '準備中...' : 'プレビュー実行（実データ・AIは使いません）'}
            </button>
            <button
              onClick={runProGenerate}
              disabled={busyReport || reportPhase !== 'prepared'}
              className={busyReport || reportPhase !== 'prepared' ? BUTTON_DISABLED : BUTTON_PRIMARY}
            >
              {reportPhase === 'generating' ? 'レポート生成中...' : 'この条件でAIレポート生成'}
            </button>
          </div>
          {reportPhase === 'prepared' && (
            <p className="text-small text-ink-2 max-w-[42rem]">
              プレビュー完了。内容を確認のうえ「AIレポート生成」でOpusによる分析を実行できます（投資家名はAIへは伝えません）。
            </p>
          )}
        </div>
      )}

      {/* Screening: error / loading（S5a・銘柄指定なし） */}
      {scope === 'no-symbol' && screenError && (
        <div role="alert" className={RESULT_ERROR}>
          {screenError}
        </div>
      )}
      {scope === 'no-symbol' && screenPhase === 'loading' && (
        <ResultSkeleton rows={5} status="キャッシュ済みユニバースを評価中..." />
      )}

      {/* Screening: ranking result（S5a） */}
      {scope === 'no-symbol' && screenRes && screenPhase === 'done' && (
        // 3c-2: 入れ子の箱をやめ、見出しと件数は地の上、候補は1つの帯の中の押せる行（§6-6）。
        // S-D4（2026-11-17）: 帯は輪郭 1px つきの黒い面（BAND）
        <div className="space-y-2">
          <h2 className="text-body font-semibold text-ink">
            「{screenRes.presetLabel}」の適合度ランキング（キャッシュ評価・現在値）
          </h2>
          <p className="text-sm text-muted leading-relaxed tabular-nums max-w-[42rem]">
            {screenRes.universeSize}銘柄中 {screenRes.meta.evaluatedCount}件を評価
            ・鮮度切れ{screenRes.meta.excludedStaleCount}件除外
            ・データ欠損{screenRes.meta.excludedNoDataCount}件除外
            ・未キャッシュ{screenRes.excludedMissingCount}件除外
            （鮮度閾値: {screenRes.staleDaysThreshold}日）
          </p>

          {/* 候補は1つの帯（BAND＝輪郭つきの黒い面）の中の押せる行（行全体が押せる・区切り線は文字の左端から）。
              成立件数は緑/琥珀の札で良し悪しを色分けしていたのをやめ、無彩色の文字にする（§5-1）。
              押すと銘柄が入る動作（pickCandidateSymbol）は不変。 */}
          {screenRes.candidates.length === 0 ? (
            <p className={`${FACE} text-body text-ink-2`}>
              条件に適合する銘柄が見つかりませんでした（評価対象が0件、または該当銘柄が無い可能性があります）。
            </p>
          ) : (
            <ul className={`${BAND} overflow-hidden`}>
              {screenRes.candidates.map((c, i) => (
                <li key={c.symbol} className={SETTINGS_ROW_WRAP}>
                  <button
                    type="button"
                    onClick={() => pickCandidateSymbol(c.symbol)}
                    className="-mx-5 block w-[calc(100%+2.5rem)] min-h-14 px-5 py-3 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus focus-visible:-outline-offset-2"
                  >
                    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="w-5 shrink-0 text-small text-muted tabular-nums">{i + 1}</span>
                      <span className="text-body font-semibold text-ink">{c.symbol}</span>
                      <span className="text-small text-ink-2 tabular-nums">
                        {c.passedCount}/{c.totalFilters}件成立
                      </span>
                      <span className="ml-auto shrink-0 text-caption text-muted tabular-nums">
                        取得: {new Date(c.fetchedAt).toLocaleDateString('ja-JP')}（{c.source}）
                      </span>
                    </span>
                    <span className="mt-1 block pl-8 text-small text-ink-2">{c.reason}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-2 pt-2">
            <p className={RESULT_LABEL}>このプリセットの実際の条件:</p>
            <ul className={`${BAND} px-5 py-4 sm:px-6 text-small text-ink-2 space-y-1 list-disc list-inside`}>
              {screenRes.conditionNotes.map((note, i) => <li key={i}>{note}</li>)}
            </ul>
          </div>

          <p className="text-sm text-muted leading-relaxed max-w-[42rem]">
            銘柄をクリックすると「銘柄指定あり」に切り替わり、その銘柄でプレビュー・AIレポート生成を実行できます。
          </p>
        </div>
      )}

      {/* Preview: error / loading */}
      {previewError && (
        <div role="alert" className={RESULT_ERROR}>
          {previewError}
        </div>
      )}
      {busyPreview && <ResultSkeleton rows={5} status="実データを取得して計算中..." />}

      {/* Preview: gate result + backtest summary（Tier1・S-B2: MetricStripへ統合） */}
      {previewRes && previewPhase === 'done' && (
        <MetricStrip
          passed={previewRes.gatePassed}
          heading={`プリセット「${previewRes.presetLabel}」の無料プレビュー（現在値判定・純計算）`}
          metrics={previewMetricItems}
          gateBreakdown={previewGateBreakdown}
          insightLines={previewMetricItems.length > 0 ? METRIC_INSIGHT_LINES : undefined}
        >
          {/* 3c-2: 不成立の強調は橙の面の箱（emphasizeFailure）をやめ、札（MetricStrip 側）と注意の文字色で示す */}
          {!previewRes.gatePassed && previewRes.gateFailReason && (
            <p className="text-small text-warning-ink max-w-[42rem]">
              {previewRes.gateFailReason}
              <br />
              <span>
                参加条件不成立のためプレビューのバックテストは実行していません（AIレポートは不成立の理由も分析します）。
              </span>
            </p>
          )}
        </MetricStrip>
      )}

      {/* Preview: このプリセットの実際の条件（Tier1のまま・MetricStripの外・DetailsSection対象外
          — previewRes段階ではbundleが無くDetailsSectionの4項目に該当しないため） */}
      {previewRes && previewPhase === 'done' && (
        <div className="space-y-2">
          <p className={RESULT_LABEL}>このプリセットの実際の条件:</p>
          <ul className={`${BAND} px-5 py-4 sm:px-6 text-small text-ink-2 space-y-1 list-disc list-inside`}>
            {previewRes.conditionNotes.map((note, i) => <li key={i}>{note}</li>)}
          </ul>
        </div>
      )}

      {/* AIレポート生成ボタン（無料プレビュー完了後のみ・同じプリセット条件を流用・クイックモード専用）
          3c-2: 入れ子の箱 → 1つの面。ボタンは設定部分と同じ主/押せないの形（disabled 条件は不変）。
          S-D4（2026-11-17）: 面は輪郭 1px つきの黒い面（FACE）・ボタンはピル */}
      {mode === 'quick' && previewRes && previewPhase === 'done' && (
        <div className={`${FACE} flex flex-col sm:flex-row sm:items-center gap-3 justify-between`}>
          <p className="text-body text-ink-2 max-w-[42rem]">
            この条件（プリセット「{preset.label}」・{symbol}）でAIがレポート（現状分析・決算書の推移・AIトレーダーの実績・{OUTLOOK_HEADING}）を執筆します。この先の株価や値動きの見通しは出しません（AIの文に混じったときは、その文を伏せます）。
          </p>
          <button
            onClick={runReport}
            disabled={busyReport}
            className={`shrink-0 ${busyReport ? BUTTON_DISABLED : BUTTON_PRIMARY}`}
          >
            {reportPhase === 'preparing' ? '実データを準備中...'
              : reportPhase === 'generating' ? 'レポート生成中...'
              : 'この条件でAIレポート生成'}
          </button>
        </div>
      )}

      {/* Report: error / progress */}
      {reportError && (
        <div role="alert" className={RESULT_ERROR}>
          {reportError}
        </div>
      )}
      {/* 3c-2: 回る輪つきの箱をやめる。準備中は完成時（実行結果の表）と同じ形の薄い帯＋左揃えの文、
          執筆中は本文が少しずつ下に出るので文だけ（§6-12・§6-16）。文言は不変。 */}
      {busyReport && reportPhase === 'preparing' && (
        <ResultSkeleton
          rows={5}
          status={
            mode === 'pro' || mode === 'investor'
              ? '条件を検証し、Yahoo Financeの過去5年実データでバックテスト中（プレビュー）...'
              : 'ステップ1/2: 条件を検証し、Yahoo Financeの過去5年実データでバックテスト中...'
          }
        />
      )}
      {busyReport && reportPhase !== 'preparing' && (
        <p role="status" className="text-small text-ink-2">
          {mode === 'pro' || mode === 'investor'
            ? 'Opusがレポートを執筆中（少しずつ表示されます）...'
            : 'ステップ2/2: Opusがレポートを執筆中（少しずつ表示されます）...'}
        </p>
      )}

      {/* Report: prepared bundle summary（Tier1・S-B2: MetricStripへ統合）。
          注意（W1）: ファンダフィルタ0件のとき gate.passed は仕様上 true になるが、
          MetricStrip側が gateBreakdown 0件を検出して緑バッジではなく中立表示
          （参加条件なし）に切り替える — 評価していない条件を「成立」と見せない。
          プレビュー側（上のMetricStrip）も同じ部品なので同じ扱いになる。 */}
      {bundle && (
        <MetricStrip
          passed={gate?.passed ?? true}
          heading="AIレポートの実行結果（実データ・過去5年日足）"
          metrics={bundleMetricItems}
          gateBreakdown={bundleGateBreakdown}
          insightLines={bundleMetricItems.length > 0 ? METRIC_INSIGHT_LINES : undefined}
        />
      )}

      {/* Tier2（S-C）: あなたが選んだルールの過去5年の成績 — bundle だけから計算した
          実測値カード（lib/report/execution.ts の純関数・新データ源ゼロ）。数値の出所は
          ユーザーが選んだ条件と過去の実データのみで、当社/AIが決めた数値は含まない
          （法務設計 — 旧称「執行計画カード」は金商法上実装不可のため主語をユーザーへ
          移した検証カードに変更）。将来の株価の図は作らない（2026-11-18・ホームの「やらないこと」）。 */}
      {bundle && executionPlan && <ExecutionPlanCard plan={executionPlan} />}

      {/* Tier3: 詳細情報群（S-B2でDetailsSectionへアコーディオン化・デフォルト閉）。
          AIレポート本文だけは絶対にDetailsSectionで包まない（生成直後は常に展開表示）。 */}
      {bundle && (
        <DetailsSection title="実行した条件・ゲート内訳の詳細版">
          {/* 3c-2: 帯の中の小箱（青・緑/琥珀の枠）をやめ、小見出し＋文字と1本の区切り線にする。
              判定は緑/琥珀の文字色をやめ、不成立だけ §6-5 の注意の札（文言は不変） */}
          <div className="space-y-1">
            <p className="text-small text-muted">実行した条件</p>
            <p className="text-body text-ink font-medium">
              {describeCompositeCondition(bundle.request.condition)}
            </p>
          </div>

          {gate && gate.evaluations.length > 0 && (
            <div className="space-y-1 border-t border-border pt-3">
              <p className="text-small font-medium text-ink">
                ファンダメンタル・ゲート判定（現在値）: {gate.passed ? '成立' : <span className={TAG_WARNING}>不成立</span>}
              </p>
              <ul className="space-y-0.5">
                {gate.evaluations.map((ev, i) => (
                  <li key={i} className="text-sm text-ink-2 tabular-nums leading-relaxed">
                    {ev.result === 'pass' ? '✓' : '✗'} {describeFundamentalFilter(ev.filter)}
                    {' → '}
                    {ev.result === 'no_data'
                      ? '判定不能（実データ取得不可・不成立扱い）'
                      : `実測 ${ev.actual != null ? formatMetricValue(ev.filter.metric, ev.actual) : '-'}（${ev.result === 'pass' ? '成立' : '不成立'}）`}
                  </li>
                ))}
              </ul>
              {!gate.passed && (
                <p className="text-small text-warning-ink max-w-[42rem]">
                  条件不成立のためバックテストはスキップされました。レポートは「不成立の理由と成立に必要な変化」を分析します。
                </p>
              )}
            </div>
          )}

          {bundle.aiEvidence.hasData && (
            <p className="text-sm text-ink-2 leading-relaxed tabular-nums max-w-[42rem]">
              AIトレーダー実績: この銘柄を{bundle.aiEvidence.tradeCount}回売買
              {bundle.aiEvidence.tradeCount > 0 &&
                `（勝率${bundle.aiEvidence.winRate.toFixed(0)}%・平均${bundle.aiEvidence.avgPnlPct >= 0 ? '+' : ''}${bundle.aiEvidence.avgPnlPct.toFixed(2)}%）`}
              — 詳細はレポート本文の「AIトレーダーの実績」参照
            </p>
          )}
        </DetailsSection>
      )}

      {/* Transparency card（S4）: なぜこの銘柄/戦略が選ばれたかを、bundleの3要素
          （テクニカルトリガー・ファンダゲート実測・バックテスト要約）だけから可視化。
          新しいデータ源は追加していない（原則9）。 */}
      {bundle && transparency && (
        <DetailsSection title="なぜこの銘柄・戦略が選ばれたか（透明性）">
          {transparency.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {transparency.tags.map((tag, i) => (
                // S-D4（2026-11-17）: 面を塗らない無彩色の札（TAG_NEUTRAL＝角丸 6px・--border の輪郭）。押せる選択チップとは、
                // 輪郭の明るさ（チップは一段明るい --border-input）と高さ（チップは 44px）で見分ける。3c-2 の「枠は付けない」は黒の地で面が消えるのでやめた
                <span key={i} className={TAG_NEUTRAL}>
                  {tag}
                </span>
              ))}
            </div>
          )}

          {transparency.reasons.length > 0 && (
            <ul className="space-y-1">
              {transparency.reasons.map((reason, i) => (
                <li key={i} className="flex gap-2 text-sm text-ink-2 leading-relaxed max-w-[42rem]">
                  <span className="text-muted shrink-0">✓</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          )}

          {transparency.caveats.length > 0 && (
            <ul className="space-y-1 border-t border-border pt-3">
              {transparency.caveats.map((caveat, i) => (
                <li key={i} className="flex gap-2 text-small text-warning-ink max-w-[42rem]">
                  <span className="shrink-0">※</span>
                  <span>{caveat}</span>
                </li>
              ))}
            </ul>
          )}
        </DetailsSection>
      )}

      {/* Learning-usage honest disclosure（原則9 — 使っていない教訓を使ったと見せない） */}
      {bundle && (
        <DetailsSection title="教訓の使用状況（AI学習メモリ）">
          {bundle.learningUsage?.hasData ? (
            <>
              <p className="text-sm text-muted">集計範囲: {bundle.learningUsage.scope}</p>
              <ul className="space-y-1">
                {bundle.learningUsage.usedLessons.map((lesson, i) => (
                  <li key={i} className="flex gap-2 text-sm text-ink-2 leading-relaxed max-w-[42rem]">
                    <span className="text-muted shrink-0">•</span>
                    <span>{lesson}</span>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-muted leading-relaxed max-w-[42rem]">{bundle.learningUsage.note}</p>
            </>
          ) : (
            <>
              <p className="text-base text-ink-2 leading-relaxed">蓄積された教訓はまだ無く、本レポートでは未使用です。</p>
              <p className="text-sm text-muted leading-relaxed max-w-[42rem]">
                {bundle.learningUsage?.note ?? '蓄積された教訓はまだありません。本レポートでは教訓を使用していません。'}
                {' '}AIセッションで仮想売買を重ねると教訓が蒸留され、以後のレポートに反映されます。
              </p>
            </>
          )}
        </DetailsSection>
      )}

      {/* Report body (streamed) — DetailsSectionで包まない。生成直後は常に展開表示のまま。 */}
      {report && (
        // 3c-2: 入れ子の箱 → 1つの面（本文は常に展開のまま・DetailsSection で包まない）。S-D4（2026-11-17）: 輪郭 1px つきの黒い面（FACE）
        <div className={FACE}>
          {/* 生の report は渡さない。伏せたあとの文（shown.text）だけを描く */}
          <MarkdownView text={shown.text} allowedUrls={reportLinkUrls} />
          {reportPhase === 'generating' && (
            <span className="inline-block w-2 h-4 bg-muted motion-safe:animate-pulse ml-1 align-text-bottom" />
          )}
          {/* 伏せたことは隠さない（法務の必須の表記・畳まない）。流れている途中は数が動くので出さず、
              それ以外のすべての状態（書き終わり・失敗・途中で止まった場合）で出す */}
          {/* 途中で止まったことを知らせる（畳まない）。書きかけの末尾は上で落としてある */}
          {reportTruncated && (
            <p className="mt-4 text-small text-ink-2 max-w-[42rem]">{REPORT_TRUNCATED_TEXT}</p>
          )}
          {reportPhase !== 'generating' && shown.masked > 0 && (
            <p className="mt-4 text-small text-ink-2 max-w-[42rem]">
              AIの文のうち{shown.masked}文は、このサイトで書かない言い方（この先の株価や値動きに触れる言い方）を含んでいたため、表示していません。このサイトは、この先の株価を出しません。
            </p>
          )}
        </div>
      )}

      {/* Sources */}
      {bundle && bundle.sources.length > 0 && (
        <DetailsSection title="引用元・参照リンク">
          <ol className="space-y-1">
            {/* ニュースの見出しにも本文と同じ伏せる判定を掛ける（"price target raised to $300" のような見出しを
                そのまま出さない）。伏せた項目は決まった文と出所だけ。リンクは残す */}
            {bundle.sources.map(s => {
              const label = maskSourceLabel(s.label).text
              return (
                <li key={s.id} className="text-sm text-ink-2 leading-relaxed">
                  <span className="text-muted tabular-nums">[{s.id}]</span>{' '}
                  {s.url
                    ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-brand hover:text-brand-strong underline break-all">{label}</a>
                    : <span>{label}</span>}
                  <span className="text-muted"> — {s.usedFor}</span>
                </li>
              )
            })}
          </ol>
        </DetailsSection>
      )}

      {/* Disclaimer */}
      {(report || bundle || previewRes || screenRes) && (
        <p className="text-sm text-ink-2 leading-relaxed max-w-[42rem]">
          ※ 数字プレビュー・AIレポートともに過去の実市場データに基づく参考情報です。
          ファンダメンタル条件は現在値の静的評価であり、過去5年のバックテスト期間には遡及しません。
          資金はすべて仮想であり、実際の投資成果を保証しません。投資判断はご自身の責任で行ってください。
          レポートは保存されません（画面を離れると消えます）。
        </p>
      )}
    </div>
  )
}
