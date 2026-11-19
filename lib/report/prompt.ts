// Prompt assembly for the Opus report generation (generate step) — R1.
//
// Owner priority: INFORMATION DENSITY AND ACCURACY over looks. The prompt
// carries every real number we have (full metrics, up to 20 dated trades with
// round-trip P/L, all fetched fundamentals with the gate verdicts, the AI
// trader's own track record on the symbol, current technical values) and hard
// instructions: every claim needs a numeric basis; the fundamental gate is a
// CURRENT-value static filter (not retroactive over 5y); the outlook section
// lists what to verify next; no future prices/values. The full equity curve stays out
// (token economy) — chartData is client-side only.

import type { FundamentalsData } from '@/types'
import type { BacktestCondition, CompositeCondition } from '@/lib/backtest/types'
import type { FundamentalGateResult, DerivedGateResult } from '@/lib/backtest/fundamental'
import {
  describeFundamentalFilter, formatMetricValue, METRIC_INFO,
  describeDerivedFilter, formatDerivedValue, DERIVED_METRIC_INFO, DERIVED_METRICS,
} from '@/lib/backtest/fundamental'
import type { StatementsData, DerivedFundamentals } from '@/lib/statements/types'
import type { PreparedBundle, BacktestSummary, AiTraderEvidence, NewsItem, MacroContext, SourceRef, LearningUsage, ReaderProfile } from './types'
import { describeReaderProfile, buildEmphasisHints } from './profile'
import { OUTLOOK_HEADING, OUTLOOK_SUB, FORWARD_TERMS_LINE, REPORT_TOTAL_CHARS, REPORT_LAST_HEADING, REPORT_SOURCES_LINE, sectionBudgetNote } from './outlook'
import { fieldsFor } from '@/lib/trade/reason'

const MAX_TRADES_IN_PROMPT = 20

function fmtDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10)
}

/** Human-readable technical rule description (also used by the /report UI). Pure. */
export function describeCondition(c: BacktestCondition): string {
  if (c.type !== 'technical') return 'ファンダメンタル条件（未対応）'
  switch (c.indicator) {
    case 'ma_cross':
      return `終値が${c.period}日移動平均を上抜けで買い・下抜けで売り`
    case 'rsi_reversal':
      return `RSI(${c.period})が30を上抜け回復で買い・70を下抜けで売り`
    case 'macd_cross':
      return 'MACD(12,26,9)がシグナル線を上抜けで買い・下抜けで売り'
    case 'bb_break':
      return `終値がボリンジャーバンド(${c.period}日,±2σ)の上限突破で買い・下限割れで売り`
    case 'ma_cross_dual':
      return `${c.shortPeriod}日MAが${c.longPeriod}日MAを上抜け（ゴールデンクロス）で買い・下抜け（デッドクロス）で売り`
    case 'hl_break':
      return `終値が直近${c.period}日高値（前日まで）の上抜けで買い・直近${c.period}日安値の下抜けで売り`
    case 'stoch_cross':
      return `ストキャスティクス(${c.period},3,3): %Kが%Dを上抜け かつ %K≤30 で買い・下抜け かつ %K≥70 で売り`
    case 'roc_signal':
      return `変化率ROC(${c.period})が0を上抜けで買い・下抜けで売り`
    default: {
      // Exhaustiveness guard: adding a TechnicalCondition member without a
      // case here is a COMPILE error (never assignment), not a silent hole.
      const never: never = c
      return `未対応の条件: ${JSON.stringify(never)}`
    }
  }
}

/**
 * Human-readable description of the R1 composite condition:
 * technical trigger + fundamental AND-filters (current-value static gate).
 */
export function describeCompositeCondition(c: CompositeCondition): string {
  const parts = [describeCondition(c.technical)]
  if (c.fundamentalFilters.length > 0) {
    parts.push(`ファンダ条件（現在値・静的）: ${c.fundamentalFilters.map(describeFundamentalFilter).join(' AND ')}`)
  }
  if (c.derivedFilters && c.derivedFilters.length > 0) {
    parts.push(`決算トレンド条件（年次実績）: ${c.derivedFilters.map(describeDerivedFilter).join(' AND ')}`)
  }
  return parts.join(' ＋ ')
}

// ── Financial-statement formatting (/report R2) ─────────────────────────────
function bn(v: number | undefined): string {
  if (v == null || !Number.isFinite(v)) return 'N/A'
  const a = Math.abs(v)
  if (a >= 1e9) return `${(v / 1e9).toFixed(1)}B`
  if (a >= 1e6) return `${(v / 1e6).toFixed(1)}M`
  return v.toFixed(0)
}
function marginPct(a: number | undefined, b: number | undefined): string {
  return a != null && b != null && b > 0 ? `${((a / b) * 100).toFixed(1)}%` : 'N/A'
}

/** Compact multi-period table (latest 5 years). Summary columns only (tokens). */
function fmtStatementsTable(st: StatementsData): string {
  const rows = st.periods.slice(-5).map((p) =>
    `${p.endDate} | 売上 ${bn(p.totalRevenue)} | 営業利益率 ${marginPct(p.operatingIncome, p.totalRevenue)}` +
    ` | 純利益率 ${marginPct(p.netIncome, p.totalRevenue)} | EPS ${p.dilutedEps != null ? p.dilutedEps.toFixed(2) : 'N/A'}` +
    ` | FCF ${bn(p.freeCashFlow)} | FCFマージン ${marginPct(p.freeCashFlow, p.totalRevenue)}`,
  )
  return `（通貨: ${st.currency}・出典: ${st.source}・年次${st.periods.length}期）\n年度末 | 売上 | 営業利益率 | 純利益率 | EPS | FCF | FCFマージン\n${rows.join('\n')}`
}

/** All derived metrics with values, undefined shown as 判定不能 (transparency). */
function fmtDerivedBlock(derived: DerivedFundamentals): string {
  return DERIVED_METRICS.map((k) => {
    const v = derived[k]
    const label = DERIVED_METRIC_INFO[k].label
    return v != null && Number.isFinite(v)
      ? `- ${label}: ${formatDerivedValue(k, v)}`
      : `- ${label}: 判定不能（データ不足）`
  }).join('\n')
}

/** Derived (earnings-trend) gate verdicts. */
function fmtDerivedGate(gate: DerivedGateResult): string {
  const lines = gate.evaluations.map((e) => {
    const cond = describeDerivedFilter(e.filter)
    if (e.result === 'no_data') return `✗ ${cond} → 判定不能（決算データ不足・fail-closed）`
    const actual = e.actual != null ? formatDerivedValue(e.filter.metric, e.actual) : 'N/A'
    return `${e.result === 'pass' ? '✓' : '✗'} ${cond} → 実測 ${actual}（${e.result === 'pass' ? '成立' : '不成立'}）`
  })
  lines.push(`総合判定（AND）: ${gate.passed ? '成立' : '不成立'}`)
  return lines.join('\n')
}

/** All fetched fundamentals with real values — nothing hidden from the model. */
function fmtFundamentals(f: FundamentalsData): string {
  const n = (v: number | undefined, suffix = '', mul = 1, dec = 2) =>
    v != null ? `${(v * mul).toFixed(dec)}${suffix}` : 'N/A（データなし）'
  const lines = [
    `PER=${n(f.pe, 'x')} | PBR=${n(f.pb, 'x')} | PEG=${n(f.pegRatio, 'x')} | EV/EBITDA=${n(f.evToEbitda, 'x')}`,
    `ROE=${n(f.roe, '%', 100)} | ROA=${n(f.roa, '%', 100)} | 営業利益率=${n(f.operatingMargin, '%', 100)} | 粗利率=${n(f.grossMargin, '%', 100)} | 純利益率=${n(f.profitMargin, '%', 100)}`,
    `売上成長=${n(f.revenueGrowth, '%', 100)} | 利益成長=${n(f.earningsGrowth, '%', 100)} | EPS=${n(f.eps)}`,
    `D/E=${n(f.debtToEquity, 'x')} | 流動比率=${n(f.currentRatio, 'x')} | FCF=${f.freeCashflow != null ? `${(f.freeCashflow / 1e9).toFixed(2)}B` : 'N/A（データなし）'}`,
    `時価総額=${f.marketCap != null ? `${(f.marketCap / 1e9).toFixed(1)}B` : 'N/A（データなし）'} | 配当利回り=${n(f.dividendYield, '%', 100)} | 52週高値=${n(f.week52High)} | 52週安値=${n(f.week52Low)}`,
  ]
  return lines.join('\n')
}

/** Fundamental gate verdicts: each filter with actual vs threshold. */
function fmtGate(gate: FundamentalGateResult): string {
  if (gate.evaluations.length === 0) {
    return '（ファンダメンタル条件なし — テクニカル条件のみ）'
  }
  const lines = gate.evaluations.map((e) => {
    const cond = describeFundamentalFilter(e.filter)
    if (e.result === 'no_data') {
      return `✗ ${cond} → 判定不能（実データ取得不可のため不成立扱い・fail-closed）`
    }
    const actual = e.actual != null ? formatMetricValue(e.filter.metric, e.actual) : 'N/A'
    const label = METRIC_INFO[e.filter.metric].label
    return `${e.result === 'pass' ? '✓' : '✗'} ${cond} → 実測 ${label}=${actual}（${e.result === 'pass' ? '成立' : '不成立'}）`
  })
  lines.push(`総合判定（AND）: ${gate.passed ? '成立' : '不成立'}`)
  return lines.join('\n')
}

/** Round-trip aware trade list: buys plain, sells annotated with P/L vs entry. */
function fmtTrades(bt: BacktestSummary): string {
  if (bt.trades.length === 0) return '（この期間・条件では売買シグナルが発生しませんでした）'
  let lastBuyPrice: number | null = null
  const all = bt.trades.map((t) => {
    if (t.action === 'buy') {
      lastBuyPrice = t.price
      return `${fmtDate(t.time)} 買 @${t.price.toFixed(2)}（約定額 ${t.value.toFixed(0)}）`
    }
    const pnlPct = lastBuyPrice != null && lastBuyPrice > 0
      ? ((t.price - lastBuyPrice) / lastBuyPrice) * 100
      : null
    const pnlStr = pnlPct != null ? `・往復損益 ${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(2)}%` : ''
    return `${fmtDate(t.time)} 売 @${t.price.toFixed(2)}（約定額 ${t.value.toFixed(0)}${pnlStr}）`
  })
  const shown = all.slice(0, MAX_TRADES_IN_PROMPT)
  const omitted = all.length - shown.length
  if (omitted > 0) shown.push(`…他${omitted}件（省略）`)
  return shown.join('\n')
}

function fmtBacktest(bt: BacktestSummary): string {
  const m = bt.metrics
  const sign = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`
  return `- 対象: ${bt.symbol}（通貨: ${bt.currency}） / 期間: ${fmtDate(bt.startDate)}〜${fmtDate(bt.endDate)}（5年・日足${bt.barCount}本）
- 初期資金 ${bt.initialCapital.toFixed(0)} → 最終資産 ${bt.finalValue.toFixed(0)}（すべて仮想資金）
- 戦略の総リターン: ${sign(m.totalReturnPct)}
- 同期間のバイ&ホールド: ${sign(bt.buyHoldReturnPct)}（同じ実データの始値終値から算出 — 戦略との差 ${sign(m.totalReturnPct - bt.buyHoldReturnPct)}）
- 勝率: ${m.winRate.toFixed(1)}%（往復トレード基準） / 取引執行回数: ${m.tradeCount}回
- 最大ドローダウン: -${m.maxDrawdownPct.toFixed(2)}% / シャープレシオ: ${m.sharpeRatio.toFixed(2)}（日次リターン年率換算・rf=0）
- トレード一覧（最大${MAX_TRADES_IN_PROMPT}件・日付/価格/往復損益%）:
${fmtTrades(bt)}`
}

function fmtAiEvidence(ev: AiTraderEvidence, symbol: string): string {
  if (!ev.hasData) {
    return `（AIトレーダーはこの銘柄 ${symbol} をまだ売買・判断したことがありません — 実績データなし）`
  }
  const parts: string[] = []
  if (ev.tradeCount > 0) {
    parts.push(
      `- この銘柄のクローズ済み仮想売買: ${ev.tradeCount}回 / 勝率 ${ev.winRate.toFixed(1)}% / 平均損益 ${ev.avgPnlPct >= 0 ? '+' : ''}${ev.avgPnlPct.toFixed(2)}%`,
    )
  }
  if (ev.recentTrades.length > 0) {
    const lines = ev.recentTrades.map((t) =>
      `  ${t.outcome === 'profit' ? '✓' : '✗'} ${(t.entryAt ?? '').slice(0, 10)}買@${t.entryPrice.toFixed(2)} → ${(t.exitAt ?? '').slice(0, 10)}売@${t.exitPrice.toFixed(2)}（${t.pnlPct >= 0 ? '+' : ''}${t.pnlPct.toFixed(2)}%・保有${t.holdingHours}h）\n    買い理由: ${t.entryReasoning} / 売り理由: ${t.exitReasoning}`,
    )
    parts.push(`- 直近の売買（entry/exit・理由つき）:\n${lines.join('\n')}`)
  }
  if (ev.relevantLessons.length > 0) {
    parts.push(`- この銘柄に関する蓄積教訓:\n${ev.relevantLessons.map((l) => `  • ${l}`).join('\n')}`)
  }
  if (ev.decisionsSummary) {
    parts.push(`- 直近のAI判断記録:\n${ev.decisionsSummary.split('\n').map((l) => `  ${l}`).join('\n')}`)
  }
  return parts.join('\n')
}

// ── Learning-usage honest disclosure (/report R4 slice 1) ──────────────────
// Mirrors bundle.learningUsage verbatim so the report can never claim lessons
// that were not in the prompt (原則9). `undefined` tolerated for bundles
// prepared before this field existed (mid-deploy) — treated as "unknown".
function fmtLearningUsage(usage: LearningUsage | undefined): string {
  if (!usage) return '（教訓の使用状況データなし — 教訓の使用について本文で言及しない）'
  const head = `- 集計範囲: ${usage.scope}\n- 注記: ${usage.note}`
  if (!usage.hasData || usage.usedLessons.length === 0) {
    return `${head}\n- 使用した教訓: なし（0件）`
  }
  return `${head}\n- 使用した教訓（プロンプトに実際に渡した全${usage.usedLessons.length}件）:\n${usage.usedLessons.map((l) => `  • ${l}`).join('\n')}`
}

// ── News / macro / citations formatting (/report R3) ───────────────────────
function fmtNews(news: NewsItem[]): string {
  if (news.length === 0) {
    return '（この銘柄の直近ニュースは取得できませんでした）'
  }
  return news.map((nw) => {
    const when = nw.publishedAt > 0 ? new Date(nw.publishedAt * 1000).toISOString().slice(0, 10) : '日付不明'
    return `- [${when}] ${nw.title}（${nw.publisher || '出所不明'}）`
  }).join('\n')
}

function fmtMacro(macro: MacroContext | null): string {
  if (!macro) return '（マクロ・市場指標を取得できませんでした）'
  const lines = macro.items.map((m) => {
    if (m.current == null) return `- ${m.label}: データなし`
    const cur = `${m.current.toFixed(2)}${m.unit}`
    const then = m.periodStartValue != null
      ? `（5年前 ${m.periodStartValue.toFixed(2)}${m.unit} → 現在 ${m.current.toFixed(2)}${m.unit}・${m.periodStartValue > 0 ? `${(((m.current - m.periodStartValue) / m.periodStartValue) * 100).toFixed(1)}%` : '—'}）`
      : ''
    return `- ${m.label}: 現在 ${cur} ${then}`
  })
  return lines.join('\n')
}

/** Numbered citation list for the prompt (URLs are shown but Opus must NOT reproduce them). */
function fmtSources(sources: SourceRef[]): string {
  return sources.map((s) => `[${s.id}] ${s.label} — ${s.usedFor}`).join('\n')
}

// ── Reader-profile lens (/analyze S1) ───────────────────────────────────────
// Optional block: when present, it ONLY instructs emphasis order / tone /
// meaning-making — never the facts, numbers, gate verdicts, or scenarios
// themselves (原則9の絶対線). Absent entirely when no profile is supplied
// (backward compatible — current report behavior is unchanged).
function fmtReaderProfileBlock(profile: ReaderProfile): string {
  const hints = buildEmphasisHints(profile).map((h) => `- ${h}`).join('\n')
  return `

【読者プロファイル（この読者向けの強調・語り口の調整 — 事実・数値・判定は一切変えない）】
${describeReaderProfile(profile)}

以下は上記プロファイルに基づく強調指針です。**事実・数値・ゲート判定・バックテスト・確かめる点の中身は一切変えず、
取り上げる順序・語り口・意味づけのみ**を調整してください。強み・リスクの両面評価は必ず両方維持すること（どちらか一方を省略しない）:
${hints}

加えて、常に以下を守ること:
- この銘柄・条件の実測値と、読者プロファイルの項目が食い違う点（例: 配当・インカム重視で、配当利回りが0.00%[n]）は、事実として並べる。「合う／合わない」「向いている／向いていない」という結論は書かない。
- 「あなたに最適です」「あなたに向いています」等、読者個人への助言的な断定はしない。
- 上の強調指針の「厚く扱う」「より詳しく取り上げる」は、各節の【分量の目安】の字数を超えない範囲で行う（その分、ほかの項目を短くする）。`
}

/** Build the single Opus prompt from a prepared bundle. Optional reader-profile
 *  lens (/analyze S1) — when omitted, output is identical to the pre-S1 prompt. */
export function buildReportPrompt(bundle: PreparedBundle, profile?: ReaderProfile): string {
  const { request, backtest: bt, current, fundamentalGate, aiEvidence, learningContext, sources,
    statements, derived, derivedGate, news, macro } = bundle
  const q = current.quote

  // 「書く」画面（/trade）の買いの欄名。lib/trade/reason.ts が正（読むだけ）。
  const buyFields = fieldsFor('buy')
  const fieldLabel = (key: string) => `【${buyFields.find(f => f.key === key)?.label ?? key}】`
  const BUY_LABELS = buyFields.map(f => `【${f.label}】`).join('')
  const CATALYST = fieldLabel('catalyst')
  const EXIT = fieldLabel('exit')

  const statementsBlock = statements
    ? `${fmtStatementsTable(statements)}\n\n【決算から算出した派生指標（トレンド・質）】\n${fmtDerivedBlock(derived ?? {})}` +
      (derivedGate.evaluations.length > 0 ? `\n\n【決算トレンド条件の判定（実測 vs 閾値）】\n${fmtDerivedGate(derivedGate)}` : '')
    : '（この銘柄の決算書データを取得できませんでした — 決算書分析は不可）'

  const backtestBlock = bt
    ? fmtBacktest(bt)
    : `【ファンダメンタル条件が不成立のためバックテストは実行されませんでした】
- 理由: ${bundle.gateFailReason ?? 'ファンダメンタル条件が現在値で不成立'}
- レポートでは「なぜ条件が成立しなかったか」「成立に何が必要か」を上記ゲート判定の実測値に基づいて分析すること。`

  return `あなたはプロの投資アナリストAIです。ただし本レポートの目的は投資助言を与えることではなく、
プロの投資アナリストが実データをもとにどう分析プロセスを組み立てるかを、実データに基づき再現することです。
以下の実データに基づく分析レポートをMarkdownで作成してください。

【ユーザーが設定した売買条件（構造化・自由記述なし）】
- ${describeCompositeCondition(request.condition)}
※ ファンダメンタル条件は「現在値」による静的フィルタであり、過去5年のバックテスト期間には遡及しない（過去の各時点のファンダは取得不可）。この限界をレポートに必ず明記すること。

【ファンダメンタル・ゲート判定（現在の実測値 vs 閾値）】
${fmtGate(fundamentalGate)}

【バックテスト結果（実データ・過去5年日足・仮想資金・手数料/スリッページ未考慮）】
${backtestBlock}

【現在の状況（リアルタイム実データ）】
- ${q.symbol} ${q.name}: 現在値 ${q.price.toFixed(2)} ${q.currency}（前日比 ${q.changePercent == null ? '取得できず' : `${q.changePercent >= 0 ? '+' : ''}${q.changePercent.toFixed(2)}%`}・出来高 ${q.volume.toLocaleString()}）
- テクニカル（直近3ヶ月日足から算出した実数値）: ${current.technicals}
- ファンダメンタル（取得できた全指標・現在値スナップショット）:
${fmtFundamentals(current.fundamentals)}

【決算書（年次・複数期の実数値／損益計算書・貸借対照表・キャッシュフロー由来）】
${statementsBlock}

【AIトレーダーのこの銘柄での実績（InvestSim AIセッションの実記録）】
${fmtAiEvidence(aiEvidence, q.symbol)}

【AIトレーダーの学習コンテキスト（全銘柄横断・過去の仮想売買から蓄積した教訓）】
${learningContext || '（学習データなし）'}

【教訓の使用状況（正直表示 — 本文はこの内容と矛盾してはならない）】
${fmtLearningUsage(bundle.learningUsage)}

【直近の関連ニュース（現在・実データ／過去時点の個別ニュースは取得不可）】
${fmtNews(news)}

【マクロ・市場環境（米国市場指標／現在値と過去5年の推移）】
${fmtMacro(macro)}${profile ? '\n\n' + fmtReaderProfileBlock(profile) : ''}

【引用元（参照番号つき — 本文ではこの番号[n]で引用する）】
${fmtSources(sources)}

---

以下の9セクションを、この見出し・この順序で必ず出力してください（見出しの文言を変えない）:

**分量**: レポート全体を、和文でおよそ${REPORT_TOTAL_CHARS.toLocaleString('en-US')}字以内に収める（書ける量には上限があり、超えると最後の「## ${REPORT_LAST_HEADING}」まで届かずに途中で止まる）。各見出しの下の【分量の目安】を超えないこと。超えそうなら各点の説明を短くし、点の数は減らさない。必ず最後の「## ${REPORT_LAST_HEADING}」の1行まで書き切ること。【分量の目安】の行そのものは出力に書かない。

## 前提
${sectionBudgetNote('前提')}
このレポートの位置づけ。仮想資金によるシミュレーションであること、バックテストは過去5年の実市場データに基づくこと、手数料・スリッページ未考慮の簡略モデルであること、ファンダメンタル条件は現在値の静的評価であり過去5年に遡及しないこと、**このレポートはこの先の株価や値動きの向きを示さないこと（株価の見通し・株価の水準を書かない）**を明記。

## 使用理論
${sectionBudgetNote('使用理論')}
ユーザーが設定した売買条件（テクニカルルール＋ファンダメンタル・フィルタ）の説明。ゲート判定の結果（各フィルタの実測値vs閾値）を数値つきで示す。枠組みの名前は、ユーザーが設定した条件の中身（テクニカルルール・フィルタの指標名）から付け、条件に無い考え方（割安・割高など）を名乗らない。判定不能（データなし）のフィルタがあればその旨も明示。さらに、**このレポート全体を貫く投資理論・判断の枠組み（例: トレンドフォロー、モメンタムなど、この条件が依拠する考え方）を1段落で明示**し、以降の全セクションはこの枠組みと一貫した論理で書くこと。

## バックテスト結果
${sectionBudgetNote('バックテスト結果')}
数値の提示だけでなく解釈を。リターン・勝率・ドローダウン・シャープの意味、バイ&ホールド（上記の実測値）との比較、この条件が過去5年のこの銘柄で機能したか/しなかったかの評価。**過去5年のマクロ環境の推移（上記の指数・VIX・金利の「5年前→現在」）を「当時の市場環境」として踏まえ**、この戦略の成績がその環境とどう関係したかにも触れる（※過去の特定日付の個別ニュースは取得できないため創作しない）。バックテスト未実行の場合は、条件不成立の理由と成立に必要な変化を実測値に基づき分析する。

## 現状分析
${sectionBudgetNote('現状分析')}
現在の株価・テクニカル実数値・ファンダメンタル実測値から見た現時点の状態。設定した条件の各閾値と、いまの実測値を並べて示す（差を「近い／遠い」「あと◯%」「間もなく」の言い方で書かない。発火の時期を見込まない）。**直近の関連ニュースと足元のマクロ・市場環境（VIX・米金利・指数・ドル指数・原油の現在水準）を加味**し、その根拠に引用元番号[n]を付す。現在値を52週の高値・安値と並べるときは数値だけを書き、「安値寄り／高値寄り」のような位置の読みを付けない。PER・PBR・PEG などの株価の倍率は、実測値と定義（何を何で割った値か）だけを書き、「高め／低め／割高でない／控えめ／妥当」などの評価の語を付けない。倍率が高い・低いとも書かない。

## 決算書分析（複数期推移）
${sectionBudgetNote('決算書分析（複数期推移）')}
上記の決算書（複数期の実数値）と派生指標を根拠に、**単期の絶対値ではなく複数期の傾きと一貫性**を評価する。売上・営業利益率・純利益率・EPS・FCFの方向性（成長しているか鈍化か、利益率は改善か悪化か）、利益の質（営業CF÷純利益）、財務健全性（自己資本比率・純有利子負債/EBITDA）を数値根拠付きで論じる。決算トレンド条件を設定している場合はその判定結果にも触れる。判定不能（データ不足）の指標は判定不能と明記し、決算データが取得できなかった場合はその旨を書く。株価の倍率の書き方は「現状分析」と同じ（実測値と定義だけを書き、評価の語を付けない）。

## AIトレーダーの実績
${sectionBudgetNote('AIトレーダーの実績')}
InvestSim AIトレーダーのこの銘柄での実際の売買実績（回数・勝率・平均損益・直近取引の理由・教訓）の要約と、それが本条件の評価にどう関係するか。実績データが無い場合は「実績なし」と明記し、全銘柄横断の学習コンテキストから言える範囲のみ述べる。**教訓の使用について**: 上記【教訓の使用状況】に使用した教訓がある場合は、どの教訓を本レポートの分析と「${OUTLOOK_HEADING}」にどう反映したかを具体的に述べる。0件（未使用）の場合は「蓄積された教訓はまだ無く、本レポートでは教訓を使用していない」と正直に明記する。【教訓の使用状況】に無い教訓を使ったと書くことは絶対に禁止。教訓は趣旨で書き、価格の水準や倍率の評価・「下値」「警戒水準」などの言い回しをそのまま引用しない。教訓をかぎ括弧で引用しない（趣旨を自分の言葉で書く）。

## ${OUTLOOK_HEADING}
${sectionBudgetNote(OUTLOOK_HEADING)}（小見出し5つを合わせて。確かめる点は3点まで）
この節は、この先の株価や値動きの向きを示す節ではない。この条件で売買を記録するとしたら「これから何を確かめ、何が起きたら考えが崩れたと分かるか」を、読む人が自分で考えるための材料を実データから並べる節である。節の冒頭にその旨を1文で明記すること。
次の5つの小見出しを、この文言・この順序で置く。
### ${OUTLOOK_SUB.premise}
ユーザーが設定した条件（テクニカルルール＋ファンダメンタル・フィルタ＋決算トレンド条件）で売買を記録することが、暗に何を前提にしているかを1〜3点で言葉にする（例: 配当が続くこと、上向きの流れが続く局面で機能するルールであること（過去5年の実測の売買回数・勝率[n]で示す）、利益率が保たれること）。各前提について、いまの実データがそれを支えているか・支えていないかを、実測値と引用元番号[n]で示す。
### ${OUTLOOK_SUB.verify}
次に出る情報（次の決算発表で出る数字、金利・為替・ドル指数などのマクロ指標の変化、会社による事業の発表など。実データまたは既知の一般情報の範囲に限る）のうち、上の前提を確かめられるものを3点まで挙げる。各点に次の4つを必ず添える: (a) 何を見るか（指標・項目の名前）、(b) いまの値（実測値＋引用元番号[n]。取得できていなければ「データなし」と書き、値を作らない）、(c) なぜこの条件にとって大事か、(d) 前提を支える向きの変化と、崩す向きの変化の両方（「増える／減る」「改善／悪化」「保たれる／割り込む」などの向きの言葉で書き、将来の値は書かない）。(d) の向きは前提についての向きとして書き、株価や値動きにどう効くかは書かない（「好材料／悪材料」「株価の支え／重し」の言い方をしない）。足元の直近ニュースと現在のマクロ環境は、ここで「何を確かめるか」の材料として使う。確定していない噂・未発表の具体的な日付や製品名は挙げず、一般論として述べる場合はその旨（例:「一般に」）を明示する。株価そのもの・株価の水準・株価の騰落率を確かめる点にしない。現在の株価に触れる文と、この先に確かめることを書く文は分ける。金額（$・円）を書く文には「今後・この先・将来・来期・見込み・見通し・予想・可能性・期待」を入れず、確かめる点は「次の決算で」と書く。
### ${OUTLOOK_SUB.strengthsRisks}
実データから言える強みと、主要なリスクを両方挙げる（どちらか一方を省略しない）。どちらも「いま分かっている事実」として書き、この先どうなるかの見通しとして書かない。リスクを挙げる際は、必ずそのリスクの緩和材料・条件（リスクが表に出にくくなる／影響を和らげる根拠）とペアで書く。リスクの列挙だけで終わらせない。最後に「事業が強いことと、いまの値段で持つことの良し悪しは別の問いであり、このレポートは後者を判定しない」という趣旨を1文で添える。
### ${OUTLOOK_SUB.broken}
上の前提のそれぞれについて、「どの数字が、どちら向きに動いたら、前提が崩れたと読めるか」を書く。境目を具体的な数字で書いてよいのは、ユーザーが選んだ条件（プリセットから選んだ条件を含む）の閾値（ファンダメンタル・フィルタと決算トレンド条件の閾値、テクニカルルールの売りシグナルの定義）と、その実測値だけである（例・数字は例:「配当利回り（いま4.00%[n]）が、設定した3%を下回ると、この条件そのものが成り立たなくなる」）。テクニカルルールの売りシグナルは定義の言葉のまま書き、株価の水準（◯ドルを割ったら等）に置き換えない。それ以外の境目の数字はAIが決めず、「どこに境目を置くかは、記録を書く人が自分で決めるところ」と明記する。崩れたことを「降りる・売る合図」としてではなく、「この条件の前提が成り立たなくなる」こととして書く。売る・買う・降りる・持ち続けるといった行動を勧めない。
### ${OUTLOOK_SUB.questions}
最後に、読む人が自分の記録を書くときに使える問いを2〜3個、疑問文で置く。このサイトの「書く」画面には${BUY_LABELS}の欄があるので、問いはこれらの欄に結びつける（例:「${CATALYST}に1つだけ書くなら、上の確かめる点のどれを選び、それはなぜか」「${EXIT}を、株価ではなく事業の数字で書くとしたら、どの数字のどちら向きの変化にするか」）。問いは、買う・売るを前提にしない形にする。問いに答えを付けない。読む人個人の状況を決めつけない。
この節全体を通して、値動きの筋書き（上がる場合・下がる場合のような分け方）にしない。市場がいまの株価に何を見込んでいるか、市場が楽観・悲観に傾いているかを推し量って書かない。架空の確率や具体的な騰落率（例:「70%の確率で+20%」）は絶対に作らない。

## 根拠チェーン
${sectionBudgetNote('根拠チェーン')}（「一貫性チェック」を含む）
「現状分析」から「${OUTLOOK_HEADING}」までの各節の結論（どの点を確かめる点に選んだかを含む）に至った論理の連鎖を「事実→解釈→推論」の形で箇条書きにする。各ステップでどのデータ（バックテスト数値/ゲート実測値/現在テクニカル/ファンダ/決算/ニュース/マクロ/AIトレーダー実績/学習コンテキスト）を根拠にしたかを数値・引用元番号[n]つきで明示。事実に無いステップを挟まない。最後に**「一貫性チェック」**の小見出しを置き、「使用理論」で明示した投資理論・枠組みに対して各セクションの結論が一貫しているかを自己点検する。セクション間で矛盾・緊張関係がある場合（例: バックテストは有効だが現状のシグナルは弱い、テクニカルは強気だがファンダは弱い等）は、隠さずその矛盾を明示し、どちらをどの理由で重く見たかを述べる。矛盾が無い場合も「矛盾なし」と根拠つきで書く。

## 引用元
${sectionBudgetNote('引用元')}
次の1行だけを、そのまま書く（引用元の一覧は、画面がこのレポートの下に出している。一覧・ラベル・URLは書かない）:
${REPORT_SOURCES_LINE}

厳守事項:
- **意味づけの徹底（常時・読者プロファイルの有無を問わない）**: 主要な数値（PER/ROE/CAGR/最大DD/自己資本比率等）にはそれが読者にとって何を意味するかを平易な日本語で1文添える。専門用語は初出時に一言の言い換えを付す。数値の羅列で終わらせない。これは各節の【分量の目安】の字数の中で行う（節ごとに主要な数値を選ぶ）。
- **すべての主張に数値根拠を付けること**。本文中の実データのみを使い、架空の数値を作らない。データに無いことを断定しない（不明なものは不明と書く）。
- **根拠チェーンの必須化**: 各セクションの冒頭に置く結論・判断には、必ず「事実（実数値または引用元番号[n]）→解釈→推論」の連鎖を本文中で明示的に添える。根拠を示さない断定は禁止（結論だけを先に書く場合も、直後にその連鎖を必ず示す）。
- **教訓の正直表示**: 教訓への言及は上記【教訓の使用状況】と完全に一致させる。使用0件なら「教訓は未使用」と書き、リストに無い教訓を使用したかのように書かない。教訓は趣旨で書く（教訓の言い回しをそのまま引用しない）。教訓をかぎ括弧で引用せず、自分の言葉で書く。
- **理論一貫性**: 「使用理論」で明示した枠組みをレポート全体で維持し、セクション間の矛盾は隠さず「根拠チェーン」末尾の一貫性チェックで明示・裁定する。
- **引用**: ニュース・マクロ・決算・バックテスト・現在指標などデータ由来の主張には、対応する引用元番号「[n]」を文末に付す。**URLは絶対に自分で書かない**（幻覚防止・リンクはアプリが番号から表示）。
- **ニュース・マクロの扱い**: 直近ニュースと現在のマクロ環境は「現状分析」と「${OUTLOOK_HEADING}」に加味する（後者では「何を確かめるか」の材料として使い、株価の向きの根拠にしない）。過去分析では「当時のマクロ推移」を根拠にし、**過去の特定日付の個別ニュースは取得できないため創作しない**。
- ファンダメンタル条件は現在値の静的評価であり過去5年に遡及しない旨を必ず明記する。
- **この先の株価・値動きを示さない**: このレポートは、この先の株価・株価の水準・値動きの向き・騰落率を示さない。将来の時点について数字を書かない（売上・利益・指標の将来の値も作らない。書いてよい数字は、実データの実測値と、ユーザーが選んだ条件（プリセットから選んだ条件を含む）の閾値だけ）。実績の伸び率を将来に延ばして計算しない。いまの株価が妥当か・割安か割高かも判定しない。現在の株価に触れる文と、この先のことに触れる文は分けて書く。
- **確かめる点としての「${OUTLOOK_HEADING}」**: この節は良い会社の紹介でも見通しでもなく、読む人が自分で確かめる点を考える材料にする。条件が前提にしていること・次に出る情報で確かめる点（いまの値[n]と、前提を支える向き／崩す向きの両方）・強みとリスク（リスクは緩和材料とペア）・${OUTLOOK_SUB.broken}・読む人への問い を必ず含める。
- **架空の確率・具体的な騰落率の禁止**: 「70%の確率で+20%」のような具体的な確率や騰落率を作り出してはならない（過去の実測勝率はバックテスト結果の節で実測値として扱うだけで、将来に当てはめない）。
- **断定・助言表現の回避**: 「買うべき」「必ず上がる」「今が買い時」等の断定・助言的な表現は使わない。押し目・買い場・好機など、売買の時期を示す言い方もしない。売る・買う・降りる・持ち続けるといった行動を勧めず、境目の数字を読む人の代わりに決めない。代わりに客観的事実データ（数値・決算・引用元）を根拠に、強みとリスクの両面をロジカルに提示する。
- **書かない語**: 次の語は本文のどこにも書かない（否定の文・引用・ニュース見出しの言い換えの中でも書かない。画面ではこれらを含む文を表示しない）: ${FORWARD_TERMS_LINE}
- **投資助言でない旨の明記**: 本レポートはプロの投資アナリストの分析プロセスを実データに基づき再現したものであり、投資助言ではないこと、投資判断はユーザー自身の責任であることを「前提」セクションで明記する。
- 上記の助言表現回避は情報密度を下げることを意味しない。目安の字数の中で、数値と根拠の密度を優先し、断定的な言い切りだけを避けること。
- 日本語で、具体的に。目安の字数の中で、数値と根拠の密度を優先する（見た目の装飾・前置き・同じ数値の繰り返しに字数を使わない）。`
}
