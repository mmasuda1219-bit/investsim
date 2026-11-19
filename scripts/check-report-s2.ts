// /report S2 スモーク: レポートの節「## この先に確かめたいこと」（旧「## 未来予想」）の指示文を検証する。
// 2026-11-18 に中身を差し替えた（正: docs/design/report-outlook-2026-11-18/SPEC.md §7 と LEGAL.md。
// 食い違うところは LEGAL が優先）。ファイル名は維持。
// buildReportPrompt の出力（純文字列）のみを対象にし、ネットワーク・実API不要（合成bundleは
// テスト用途限定・COMPANY.md原則9の範囲内）。
//
// 検証項目:
//  1. 見出し（行頭一致）: 「## この先に確かめたいこと」があり「## 未来予想」が無い・9見出しの順序
//  2. 5つの小見出しが OUTLOOK_SUBHEADINGS の順にある（「崩れたと読める変化」）
//  3. 確かめる点: (a)〜(d)・値を作らない・株価そのものを確かめる点にしない・株価への効き方を書かせない（W7）
//  4. リスク: 緩和材料とペア・強みとリスクの両方
//  5. 境目: 利用者が選んだ条件の閾値だけ・売りシグナルを株価の水準に置き換えない（W4）
//  6. 問い: /trade の買いの3欄の【label】・答えを付けない・買う売るを前提にしない
//  7. 将来を示さない: 前提の節と厳守事項
//  8. 書かない語: FORWARD_TERMS_LINE がちょうど1回・それ以外の指示文に伏せる語が無い
//  9. 確率: 架空の確率・具体的な騰落率を作らせない
// 10. 残っているもの: 意味づけ・根拠チェーン・一貫性チェック・教訓の正直表示・助言でない旨
// 11. LEGAL W1（合う／合わない）・W2（発火に近い・遠い）
//
// 実行: npx tsx scripts/check-report-s2.ts

import { buildReportPrompt } from '../lib/report/prompt'
import type { PreparedBundle } from '../lib/report/types'
import type { ReaderProfile } from '../lib/report/profile'
import type { FundamentalGateResult } from '../lib/backtest/fundamental'
import type { BacktestSummary } from '../lib/report/types'
import {
  OUTLOOK_HEADING, OUTLOOK_SUB, OUTLOOK_SUBHEADINGS, REPORT_FORWARD_TERMS, REPORT_TERMS_FROM_FORBIDDEN, FORWARD_TERMS_LINE,
  REPORT_TOTAL_CHARS, REPORT_SECTION_CHARS, REPORT_LAST_HEADING, REPORT_SOURCES_LINE, sectionBudgetNote,
} from '../lib/report/outlook'
import { fieldsFor } from '../lib/trade/reason'

let failures = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) {
    console.log(`  PASS ${name}`)
  } else {
    failures++
    console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const bundle: PreparedBundle = {
  request: {
    symbol: 'AAPL',
    condition: {
      technical: { type: 'technical', indicator: 'ma_cross_dual', shortPeriod: 20, longPeriod: 50 },
      fundamentalFilters: [{ metric: 'dividendYield', operator: 'gte', value: 0.03 }],
    },
    initialCapital: 100_000,
  },
  conditionDescription: '',
  period: '5y',
  fundamentalGate: {
    passed: true,
    evaluations: [
      { filter: { metric: 'dividendYield', operator: 'gte', value: 0.03 }, actual: 0.04, result: 'pass' },
    ],
  } as FundamentalGateResult,
  statements: null,
  derived: null,
  derivedGate: { passed: true, evaluations: [] },
  backtest: {
    symbol: 'AAPL',
    currency: 'USD',
    period: '5y',
    startDate: 0,
    endDate: 1,
    barCount: 1250,
    initialCapital: 100_000,
    finalValue: 120_000,
    metrics: { totalReturnPct: 20, winRate: 55, maxDrawdownPct: 15, sharpeRatio: 0.9, tradeCount: 8 },
    trades: [],
    buyHoldReturnPct: 18,
  } as BacktestSummary,
  current: {
    quote: {
      symbol: 'AAPL', name: 'Apple Inc.', price: 200, change: 1, changePercent: 0.5,
      volume: 1000, currency: 'USD', market: 'US', isMarketOpen: true, lastUpdated: '',
    },
    technicals: '',
    fundamentals: {},
  },
  aiEvidence: { hasData: false, tradeCount: 0, winRate: 0, avgPnlPct: 0, recentTrades: [], relevantLessons: [], decisionsSummary: '' },
  learningContext: '',
  news: [],
  macro: null,
  sources: [],
  preparedAt: new Date().toISOString(),
}

// 読者プロファイルは全部の枝（27通り × 資金の性格3通り）で見る
const PROFILES: ReaderProfile[] = []
for (const horizon of ['short', 'mid', 'long'] as const)
  for (const tolerance of ['low', 'mid', 'high'] as const)
    for (const style of ['income', 'growth', 'value'] as const)
      for (const capacity of [undefined, 'core', 'tight'] as const)
        PROFILES.push({ horizon, tolerance, style, ...(capacity ? { capacity } : {}) })

const profile: ReaderProfile = { horizon: 'short', tolerance: 'low', style: 'income' }
const norm = (s: string) => s.replace(/\r\n/g, '\n')
const P0 = norm(buildReportPrompt(bundle))
const P1 = norm(buildReportPrompt(bundle, profile))
const ALL = [P0, ...PROFILES.map(p => norm(buildReportPrompt(bundle, p)))]
const BOTH: [string, string][] = [['profile無し', P0], ['profileあり', P1]]

const linesOf = (p: string) => p.split('\n')
/** 行頭一致で、その行が何行目にあるか（無ければ -1） */
const lineIndex = (p: string, line: string) => linesOf(p).indexOf(line)
/** 見出し a の行から、見出し b の行の手前まで */
function sectionBetween(p: string, a: string, b: string): string {
  const ls = linesOf(p)
  const i = ls.indexOf(a)
  const j = ls.indexOf(b)
  return i >= 0 && j > i ? ls.slice(i, j).join('\n') : ''
}

const H2 = `## ${OUTLOOK_HEADING}`
const HEADINGS = [
  '## 前提', '## 使用理論', '## バックテスト結果', '## 現状分析', '## 決算書分析（複数期推移）',
  '## AIトレーダーの実績', H2, '## 根拠チェーン', '## 引用元',
]

// ── 1. 見出し ────────────────────────────────────────────────────────────
console.log('見出し — 「## この先に確かめたいこと」（行頭一致）・「## 未来予想」が無い・9見出しの順序')
{
  check('OUTLOOK_HEADING は「この先に確かめたいこと」（オーナー決定 2026-11-18）', OUTLOOK_HEADING === 'この先に確かめたいこと')
  for (const [name, p] of BOTH) {
    check(`「## この先に確かめたいこと」が行頭一致でちょうど1行ある（${name}）`,
      /^## この先に確かめたいこと$/m.test(p) && linesOf(p).filter(l => l === '## この先に確かめたいこと').length === 1)
    check(`「## 未来予想」が無い（${name}）`, !p.includes('## 未来予想'))
    const idx = HEADINGS.map(h => lineIndex(p, h))
    check(`全9見出しが行頭一致で存在する（${name}）`, idx.every(i => i >= 0), JSON.stringify(idx))
    check(`見出しの順序が不変（${name}）`, idx.every((v, i, arr) => i === 0 || arr[i - 1] < v), JSON.stringify(idx))
    const h2count = linesOf(p).filter(l => l.startsWith('## ')).length
    check(`「## 」で始まる行はちょうど9つ（${name}）`, h2count === 9, `count=${h2count}`)
  }
}

const OUT = sectionBetween(P0, H2, '## 根拠チェーン')

// ── 2. 小見出し ──────────────────────────────────────────────────────────
console.log('小見出し — 5つが OUTLOOK_SUBHEADINGS の順にある')
{
  check('OUTLOOK_SUBHEADINGS は5つ・4つ目は「崩れたと読める変化」（「合図」は使わない＝LEGAL suggestion 1）',
    OUTLOOK_SUBHEADINGS.length === 5 && OUTLOOK_SUBHEADINGS[3] === '崩れたと読める変化' && OUTLOOK_SUB.broken === '崩れたと読める変化'
    && !OUTLOOK_SUBHEADINGS.some(s => s.includes('合図')))
  check('どの小見出しも「前提」で始まらない（「## 前提」の検査に誤って当たらない）', OUTLOOK_SUBHEADINGS.every(s => !s.startsWith('前提')))
  for (const [name, p] of BOTH) {
    const sec = sectionBetween(p, H2, '## 根拠チェーン')
    const h3 = linesOf(sec).filter(l => l.startsWith('### ')).map(l => l.slice(4))
    check(`節の中の「### 」は5つで、OUTLOOK_SUBHEADINGS と同じ文言・同じ順序（${name}）`,
      JSON.stringify(h3) === JSON.stringify(OUTLOOK_SUBHEADINGS), JSON.stringify(h3))
  }
  check('節の冒頭: この先の株価や値動きの向きを示す節ではない・「売買を記録するとしたら」（「買うとしたら」ではない＝LEGAL suggestion 2）',
    OUT.includes('この節は、この先の株価や値動きの向きを示す節ではない') && OUT.includes('この条件で売買を記録するとしたら') && !OUT.includes('この条件で買うとしたら'))
  check('前提の小見出しの説明は「売買を記録することが」（「買うことが」と前提にしない）',
    OUT.includes('で売買を記録することが、暗に何を前提にしているか') && !OUT.includes('で買うことが'))
  check('前提の例は株価の向きそのものにしない（「上向きの流れが続く局面で機能するルールであること」＋実測の売買回数・勝率[n]＝LEGAL W5）',
    OUT.includes('上向きの流れが続く局面で機能するルールであること（過去5年の実測の売買回数・勝率[n]で示す）') && !OUT.includes('上向きの流れが続くこと'))
}

// ── 3. 確かめる点 ────────────────────────────────────────────────────────
console.log('確かめる点 — (a)〜(d)・値を作らない・株価を確かめる点にしない')
{
  for (const w of [
    '(a) 何を見るか', '(b) いまの値', '(c) なぜこの条件にとって大事か', '(d) 前提を支える向きの変化と、崩す向きの変化の両方',
    '値を作らない', '既知の一般情報の範囲に限る', '株価そのもの・株価の水準・株価の騰落率を確かめる点にしない',
    '現在の株価に触れる文と、この先に確かめることを書く文は分ける', '将来の値は書かない',
  ]) check(`「${w}」がある`, OUT.includes(w))
  check('(d) の向きは前提についての向きとして書き、株価や値動きにどう効くかは書かせない（LEGAL W7）',
    OUT.includes('(d) の向きは前提についての向きとして書き、株価や値動きにどう効くかは書かない（「好材料／悪材料」「株価の支え／重し」の言い方をしない）'))
  check('金額を書く文に将来の語を入れさせない（伏せすぎを減らす1文・「次の決算で」と書かせる）',
    OUT.includes('金額（$・円）を書く文には「今後・この先・将来・来期・見込み・見通し・予想・可能性・期待」を入れず、確かめる点は「次の決算で」と書く。'))
  check('「カタリスト」の語を使わない（価格が動くきっかけの語）', !P0.includes('カタリスト') && !P1.includes('カタリスト'))
}

// ── 4. リスク ────────────────────────────────────────────────────────────
console.log('リスク — 緩和材料とペア・強みとリスクの両方')
{
  for (const w of ['緩和材料', 'リスクの列挙だけで終わらせない', '強みと、主要なリスクを両方', 'どちらか一方を省略しない',
    'いまの値段で持つことの良し悪しは別の問い', 'このレポートは後者を判定しない'])
    check(`「${w}」がある`, OUT.includes(w))
}

// ── 5. 境目 ──────────────────────────────────────────────────────────────
console.log('境目 — 利用者が選んだ条件の閾値と実測値だけ（AI が境目を決めない）')
{
  check('境目を数字で書いてよいのは「ユーザーが選んだ条件（プリセットから選んだ条件を含む）の閾値」と実測値だけ（LEGAL W4 a）',
    OUT.includes('境目を具体的な数字で書いてよいのは、ユーザーが選んだ条件（プリセットから選んだ条件を含む）の閾値') && OUT.includes('と、その実測値だけである'))
  check('「どこに境目を置くかは、記録を書く人が自分で決めるところ」がある', OUT.includes('記録を書く人が自分で決めるところ'))
  check('売りシグナルは定義の言葉のまま・株価の水準に置き換えない（LEGAL W4 b）',
    OUT.includes('テクニカルルールの売りシグナルは定義の言葉のまま書き、株価の水準（◯ドルを割ったら等）に置き換えない。'))
  check('崩れたことを「降りる・売る合図」としてではなく「この条件の前提が成り立たなくなる」こととして書く（LEGAL W4 c）',
    OUT.includes('崩れたことを「降りる・売る合図」としてではなく、「この条件の前提が成り立たなくなる」こととして書く。'))
  check('売る・買う・降りる・持ち続けるといった行動を勧めない', OUT.includes('売る・買う・降りる・持ち続けるといった行動を勧めない'))
}

// ── 6. 問い ──────────────────────────────────────────────────────────────
console.log('問い — /trade の買いの3欄に結びつける・答えを付けない')
{
  const labels = fieldsFor('buy').map(f => `【${f.label}】`)
  check(`fieldsFor('buy') は3欄（${labels.join('')}）`, labels.length === 3)
  for (const l of labels) check(`節に ${l} がある（lib/trade/reason.ts から読む）`, OUT.includes(l))
  check('3欄をつないだ並びがそのままある', OUT.includes(`${labels.join('')}の欄がある`))
  check('「問いに答えを付けない」がある', OUT.includes('問いに答えを付けない'))
  check('「問いは、買う・売るを前提にしない形にする」がある（LEGAL suggestion 2）', OUT.includes('問いは、買う・売るを前提にしない形にする'))
  check('読む人個人の状況を決めつけない', OUT.includes('読む人個人の状況を決めつけない'))
}

// ── 7. 将来を示さない ────────────────────────────────────────────────────
console.log('将来を示さない — 前提の節と厳守事項')
{
  const premise = sectionBetween(P0, '## 前提', '## 使用理論')
  check('「## 前提」〜「## 使用理論」の間に「この先の株価や値動きの向きを示さない」がある', premise.includes('この先の株価や値動きの向きを示さない'))
  const rules = P0.slice(P0.indexOf('厳守事項:'))
  check('厳守事項が見つかる', P0.includes('厳守事項:'))
  for (const w of ['**この先の株価・値動きを示さない**', '実績の伸び率を将来に延ばして計算しない', '割安か割高かも判定しない',
    '将来の時点について数字を書かない', `**確かめる点としての「${OUTLOOK_HEADING}」**`, '株価の向きの根拠にしない'])
    check(`厳守事項に「${w}」がある`, rules.includes(w))
  check('厳守事項: 売買の時期を示す言い方もしない（LEGAL W8）', rules.includes('押し目・買い場・好機など、売買の時期を示す言い方もしない'))
  check('厳守事項: 行動を勧めず、境目の数字を読む人の代わりに決めない', rules.includes('売る・買う・降りる・持ち続けるといった行動を勧めず、境目の数字を読む人の代わりに決めない'))
}

// ── 8. 書かない語 ────────────────────────────────────────────────────────
console.log('書かない語 — FORWARD_TERMS_LINE がちょうど1回・それ以外の指示文に伏せる語が無い')
{
  check('FORWARD_TERMS_LINE は、画面で伏せる語のすべて（REPORT_FORWARD_TERMS＋forbidden.ts から選んだ9語）を「」でつないだもの',
    FORWARD_TERMS_LINE === [...REPORT_FORWARD_TERMS, ...REPORT_TERMS_FROM_FORBIDDEN].map(t => `「${t}」`).join('')
    && REPORT_FORWARD_TERMS.length >= 40 && REPORT_TERMS_FROM_FORBIDDEN.length === 9)
  check('書かない語の行に、forbidden.ts から選んだ語（推奨・おすすめ・買い時 ほか）も載っている（AI に伏せる語を隠さない）',
    REPORT_TERMS_FROM_FORBIDDEN.every(t => linesOf(P0).some(l => l.startsWith('- **書かない語**: ') && l.includes(`「${t}」`))))
  // 「言い方をしない」と禁じるために、指示文の中で名指ししている語（LEGAL W7・W8 の文そのもの）。
  // これ以外の伏せる語は、書かない語の行の外に1つも置かない。
  const NAMED_AS_BANNED: [string, string][] = [
    ['好材料', '（「好材料／悪材料」「株価の支え／重し」の言い方をしない）'],
    ['悪材料', '（「好材料／悪材料」「株価の支え／重し」の言い方をしない）'],
    ['押し目', '押し目・買い場・好機など、売買の時期を示す言い方もしない'],
    ['買い場', '押し目・買い場・好機など、売買の時期を示す言い方もしない'],
    ['好機', '押し目・買い場・好機など、売買の時期を示す言い方もしない'],
    ['割高でない', '「高め／低め／割高でない／控えめ／妥当」などの評価の語を付けない'],
    ['倍率が高', '倍率が高い・低いとも書かない'],
    ['下値', '教訓は趣旨で書き、価格の水準や倍率の評価・「下値」「警戒水準」などの言い回しをそのまま引用しない'],
    ['安値寄り', '「安値寄り／高値寄り」のような位置の読みを付けない'],
    ['高値寄り', '「安値寄り／高値寄り」のような位置の読みを付けない'],
  ]
  const OLD = ['強気・中立・弱気', '目安となる価格/指標水準', '正当化されうるか', '市場のコンセンサス', '投資テーゼ', '上記の予想', '予言', 'シナリオ']
  // 英数字の語は単語として・大文字小文字を区別せずに探す（outlook.ts の判定と同じ考え方）
  const hasTerm = (text: string, t: string) =>
    /^[\x20-\x7e]+$/.test(t)
      ? new RegExp(`(?<![a-z])${t.trim().replace(/\s+/g, '\\s+')}(?![a-z])`, 'i').test(text)
      : text.includes(t)
  let lineOnce = true
  const leaked: string[] = []
  const oldLeft: string[] = []
  for (const p of ALL) {
    const hits = linesOf(p).filter(l => l.includes(FORWARD_TERMS_LINE))
    if (hits.length !== 1 || !hits[0].startsWith('- **書かない語**: ')) lineOnce = false
    let rest = linesOf(p).filter(l => !l.includes(FORWARD_TERMS_LINE)).join('\n')
    for (const [, sentence] of NAMED_AS_BANNED) rest = rest.split(sentence).join('')
    for (const t of REPORT_FORWARD_TERMS) if (hasTerm(rest, t) && !leaked.includes(t)) leaked.push(t)
    for (const t of OLD) if (rest.includes(t) && !oldLeft.includes(t)) oldLeft.push(t)
  }
  check(`書かない語の行（- **書かない語**: …）がちょうど1回（profile無し＋全${PROFILES.length}通りのプロファイル）`, lineOnce)
  check('書かない語の行は、否定の文・引用の中でも書かないことと、画面で表示しないことを伝えている',
    P0.includes('次の語は本文のどこにも書かない（否定の文・引用・ニュース見出しの言い換えの中でも書かない。画面ではこれらを含む文を表示しない）'))
  check('その行と、禁じるために名指しした2文を除いた残りに REPORT_FORWARD_TERMS のどの語も無い（全プロファイル）', leaked.length === 0, leaked.join(' / '))
  for (const [t, sentence] of NAMED_AS_BANNED) {
    const count = P0.split(t).length - 1
    check(`名指しの「${t}」は、書かない語の行と、禁じる文の中の2回だけ`, count === 2 && P0.includes(sentence), `count=${count}`)
  }
  check('旧い節の語（強気・中立・弱気／目安となる価格/指標水準／正当化されうるか／市場のコンセンサス／投資テーゼ／上記の予想／予言／シナリオ）が残っていない（全プロファイル）',
    oldLeft.length === 0, oldLeft.join(' / '))
  check('節の中で、市場の見込みや楽観・悲観を推し量らせない', OUT.includes('市場がいまの株価に何を見込んでいるか、市場が楽観・悲観に傾いているかを推し量って書かない'))
  check('値動きの筋書きにしない', OUT.includes('値動きの筋書き（上がる場合・下がる場合のような分け方）にしない'))
}

// ── 9. 確率 ──────────────────────────────────────────────────────────────
console.log('確率 — 架空の確率・具体的な騰落率を作らせない')
{
  const bogusExampleCount = (P0.match(/70%の確率で\+20%/g) || []).length
  check('具体例つきの禁止指示が2箇所以上（節の中・厳守事項）', bogusExampleCount >= 2 && OUT.includes('70%の確率で+20%'), `count=${bogusExampleCount}`)
  check('「架空の確率」という語で明示的に禁じている', P0.includes('架空の確率'))
  check('禁止用の反例を除けば「〜%の確率で」という記述は無い', !/\d+%の確率で/.test(P0.replace(/70%の確率で\+20%/g, '')))
  check('過去の実測勝率を将来に当てはめさせない', P0.includes('将来に当てはめない'))
}

// ── 10. 残っているもの ───────────────────────────────────────────────────
console.log('残っているもの — 意味づけ・根拠チェーン・一貫性チェック・教訓の正直表示・助言でない旨')
{
  check('profile無し: 【読者プロファイル】節を含まない', !P0.includes('【読者プロファイル'))
  check('profileあり: 【読者プロファイル】節を含む', P1.includes('【読者プロファイル'))
  for (const w of ['意味づけの徹底', '根拠チェーンの必須化', '一貫性チェック', '教訓の正直表示', '断定・助言表現の回避', '投資助言でない旨の明記',
    'いまの値段で持つことの良し悪しは別の問い', '「現状分析」から「この先に確かめたいこと」まで', '本レポートの分析と「この先に確かめたいこと」にどう反映したか'])
    check(`「${w}」がある`, P0.includes(w))
  check('maxTokens(4500)は本ファイルでは変更していない（generate route側の値・prompt.tsに数値なし）', !P0.includes('max_tokens'))
}

// ── 11. LEGAL W1・W2 ─────────────────────────────────────────────────────
console.log('LEGAL W1（合う／合わないの結論を書かせない）・W2（発火に近い・遠いを書かせない）')
{
  check('W1: 食い違う点は事実として並べ、「合う／合わない」「向いている／向いていない」という結論は書かない',
    P1.includes('この銘柄・条件の実測値と、読者プロファイルの項目が食い違う点（例: 配当・インカム重視で、配当利回りが0.00%[n]）は、事実として並べる。「合う／合わない」「向いている／向いていない」という結論は書かない。'))
  check('W1: 旧い文（不適合であることを正直に述べる）が無い', !P1.includes('不適合であることを正直に述べる'))
  const now = sectionBetween(P0, '## 現状分析', '## 決算書分析（複数期推移）')
  check('W2: 現状分析は、各閾値といまの実測値を並べる（「近い／遠い」「あと◯%」「間もなく」で書かない・発火の時期を見込まない）',
    now.includes('設定した条件の各閾値と、いまの実測値を並べて示す（差を「近い／遠い」「あと◯%」「間もなく」の言い方で書かない。発火の時期を見込まない）。'))
  {
    const theory = sectionBetween(P0, '## 使用理論', '## バックテスト結果')
    check('使用理論: 枠組みの名前は条件の中身から付け、条件に無い考え方（割安・割高など）を名乗らせない（qa の4回目:「割安成長フィルタは通過」と書いた）',
      theory.includes('枠組みの名前は、ユーザーが設定した条件の中身（テクニカルルール・フィルタの指標名）から付け、条件に無い考え方（割安・割高など）を名乗らない。'))
    check('使用理論: 例に「割安成長」が無い（例はトレンドフォロー・モメンタム）',
      !P0.includes('割安成長') && theory.includes('（例: トレンドフォロー、モメンタムなど、この条件が依拠する考え方）'))
  }
  check('W2: 旧い文（発火に近いか遠いか）が無い', !P0.includes('発火に近いか遠いか'))
}

// ── 12. 分量（2026-11-18・オーナー決定: 上限は上げず、各節を短く書かせる） ──────────────
console.log('分量 — 全体はおよそ4,000字以内・節ごとの目安の字数（合計4,000字）')
{
  // MC 案の数字をここに固定する（outlook.ts の数を変えたら、ここで落ちる）
  const BUDGET: [string, number][] = [
    ['前提', 120], ['使用理論', 250], ['バックテスト結果', 400], ['現状分析', 350], ['決算書分析（複数期推移）', 350],
    ['AIトレーダーの実績', 200], ['この先に確かめたいこと', 950], ['根拠チェーン', 250], ['引用元', 60],
  ]
  check('節ごとの目安の字数は MC 案どおり（9節・この順）', JSON.stringify(REPORT_SECTION_CHARS) === JSON.stringify(BUDGET), JSON.stringify(REPORT_SECTION_CHARS))
  const sum = REPORT_SECTION_CHARS.reduce((a, [, c]) => a + c, 0)
  check('全体の目安（REPORT_TOTAL_CHARS）はおよそ 3,000・節の目安の合計は 2,930 で、全体の目安を超えない（qa の3回目: 実際は目安の約1.35倍を書くので 3,400 から下げた）',
    REPORT_TOTAL_CHARS === 3000 && sum === 2930 && sum <= REPORT_TOTAL_CHARS, `sum=${sum}`)
  check('引用元の節の目安は、決まった1行の長さ以上（1行が収まる）', REPORT_SOURCES_LINE.length <= 60 && sectionBudgetNote('引用元') === '【分量の目安: 決まった1行だけ】')
  check('見出しの並びは9見出しと同じ・最後の見出しは「引用元」',
    JSON.stringify(REPORT_SECTION_CHARS.map(([h]) => `## ${h}`)) === JSON.stringify(HEADINGS) && REPORT_LAST_HEADING === '引用元')
  for (const [name, p] of BOTH) {
    const ls = linesOf(p)
    const bad = BUDGET.filter(([h, c]) => {
      const next = ls[ls.indexOf(`## ${h}`) + 1] ?? ''
      const want = h === '引用元' ? '【分量の目安: 決まった1行だけ】' : `【分量の目安: ${c.toLocaleString('en-US')}字以内】`
      return !next.startsWith(want) || sectionBudgetNote(h) !== want
    })
    check(`9つの見出しのすべてで、直下の行が【分量の目安: ◯字以内】（引用元は「決まった1行だけ」）で始まる（${name}）`, bad.length === 0, bad.map(([h]) => h).join(' / '))
    check(`【分量の目安: の行はちょうど9つ（${name}）`, ls.filter(l => l.startsWith('【分量の目安: ')).length === 9)
    check(`全体の分量の文がある（およそ3,000字以内・目安を超えない・超えそうなら説明を短くし点の数は減らさない・最後の1行まで書き切る・目安の行は出力に書かない）（${name}）`,
      p.includes('**分量**: レポート全体を、和文でおよそ3,000字以内に収める（書ける量には上限があり、超えると最後の「## 引用元」まで届かずに途中で止まる）。各見出しの下の【分量の目安】を超えないこと。超えそうなら各点の説明を短くし、点の数は減らさない。必ず最後の「## 引用元」の1行まで書き切ること。【分量の目安】の行そのものは出力に書かない。')
      && !p.includes('4,000字') && !p.includes('3,400字'))
  }
  check('この先に確かめたいこと: 950字以内（小見出し5つを合わせて。確かめる点は3点まで）',
    P0.includes('【分量の目安: 950字以内】（小見出し5つを合わせて。確かめる点は3点まで）') && OUT.includes('上の前提を確かめられるものを3点まで挙げる。') && !P0.includes('3〜5点'))
  check('根拠チェーン: 250字以内（「一貫性チェック」を含む）', P0.includes('【分量の目安: 250字以内】（「一貫性チェック」を含む）'))
  {
    // 引用元の節（最後の見出しから「厳守事項:」の手前まで）は、目安の行・指示の1行・決まった1行だけ
    const ls = linesOf(P0)
    const at = ls.indexOf('## 引用元')
    const sec = ls.slice(at + 1, ls.indexOf('厳守事項:')).filter(l => l.trim() !== '')
    check('引用元の節は、決まった1行（REPORT_SOURCES_LINE）だけを書かせる（一覧・ラベル・URLは書かせない）',
      REPORT_SOURCES_LINE === '番号[n]の出所は、このレポートの下の「引用元・参照リンク」に並べています（開くと番号ごとに見られます）。'
      && JSON.stringify(sec) === JSON.stringify([
        '【分量の目安: 決まった1行だけ】',
        '次の1行だけを、そのまま書く（引用元の一覧は、画面がこのレポートの下に出している。一覧・ラベル・URLは書かない）:',
        REPORT_SOURCES_LINE,
      ]), JSON.stringify(sec))
    check('旧い指示（「[n] ラベル — 用途」の形で列挙・本文で使った番号・書かない語を含む見出しは番号と出所だけ）が残っていない',
      !P0.includes('の形でそのまま列挙する') && !P0.includes('本文で使った番号') && !P0.includes('番号と出所だけ書く'))
  }
  check('厳守事項が分量と矛盾しない（「情報量を最大に」「密度は引き続き最大化」が無く、「目安の字数の中で、数値と根拠の密度を優先」になっている）',
    !P0.includes('情報量を最大に') && !P0.includes('最大化') && (P0.match(/目安の字数の中で、数値と根拠の密度を優先/g) ?? []).length === 2
    && P0.includes('これは各節の【分量の目安】の字数の中で行う（節ごとに主要な数値を選ぶ）。'))
  check('profileあり: 「厚く扱う」「より詳しく取り上げる」は目安の字数を超えない範囲で、と添えている（profile無しには無い）',
    P1.includes('上の強調指針の「厚く扱う」「より詳しく取り上げる」は、各節の【分量の目安】の字数を超えない範囲で行う（その分、ほかの項目を短くする）。')
    && !P0.includes('上の強調指針の'))
}

// ── 13. 株価の倍率に評価の語を付けさせない（qa の実測） ──────────────────────────
console.log('株価の倍率 — 実測値と定義だけ・評価の語を付けない')
{
  const now = sectionBetween(P0, '## 現状分析', '## 決算書分析（複数期推移）')
  const st = sectionBetween(P0, '## 決算書分析（複数期推移）', '## AIトレーダーの実績')
  check('現状分析: 倍率は実測値と定義だけ・「高め／低め／割高でない／控えめ／妥当」などの評価の語を付けない',
    now.includes('PER・PBR・PEG などの株価の倍率は、実測値と定義（何を何で割った値か）だけを書き、「高め／低め／割高でない／控えめ／妥当」などの評価の語を付けない。'))
  check('現状分析: 「倍率が高い・低い」とも書かせない（qa の3回目の漏れ「倍率の高さ」）',
    now.includes('などの評価の語を付けない。倍率が高い・低いとも書かない。'))
  {
    const ai = sectionBetween(P0, '## AIトレーダーの実績', H2)
    check('AIトレーダーの実績: 教訓は趣旨で書き、価格の水準や倍率の評価・「下値」「警戒水準」などの言い回しをそのまま引用させない（qa の3回目: 伏せられて、使った教訓の表示が消えた）',
      ai.includes('教訓は趣旨で書き、価格の水準や倍率の評価・「下値」「警戒水準」などの言い回しをそのまま引用しない。'))
    const honest = linesOf(P0).find(l => l.startsWith('- **教訓の正直表示**')) ?? ''
    check('AIトレーダーの実績: 教訓をかぎ括弧で引用させない（趣旨を自分の言葉で書かせる。qa の最終確認: かぎ括弧の引用が4つ並び、文ごと伏せられた）',
      ai.includes('教訓をかぎ括弧で引用しない（趣旨を自分の言葉で書く）。'))
    check('厳守事項「教訓の正直表示」にも、かぎ括弧で引用しない旨がある', honest.includes('教訓をかぎ括弧で引用せず、自分の言葉で書く。'))
    check('厳守事項「教訓の正直表示」にも、趣旨で書く旨がある', honest.includes('教訓は趣旨で書く（教訓の言い回しをそのまま引用しない）。'))
  }
  check('現状分析: 52週の高値・安値と並べるときは数値だけ・「安値寄り／高値寄り」のような位置の読みを付けない',
    now.includes('現在値を52週の高値・安値と並べるときは数値だけを書き、「安値寄り／高値寄り」のような位置の読みを付けない。'))
  check('決算書分析: 倍率の書き方は「現状分析」と同じ', st.includes('株価の倍率の書き方は「現状分析」と同じ（実測値と定義だけを書き、評価の語を付けない）。'))
}

// ── 結果 ─────────────────────────────────────────────────────────────────
console.log('')
if (failures > 0) {
  console.error(`NG: ${failures}件のチェックが失敗しました`)
  process.exit(1)
}
console.log('OK: 全チェック合格（/report S2 「この先に確かめたいこと」の指示文）')
