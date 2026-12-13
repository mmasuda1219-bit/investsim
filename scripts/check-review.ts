// 振り返り（/review。4段の4段目。段の呼び名は 2026-10-19 に「03 読み返す」から変えたが、画面の中の動詞「読み返す」は残す）の検査（S2b「振り返りの作り直し」・2026-09-30・designer 2026-09-29 の設計 F）。
//   $env:PATH = "C:\Program Files\nodejs;$env:PATH"; npx tsx scripts/check-review.ts
//
// 見るもの（番号は指示書のまま）:
//  1. 合成スコアを作っていない: lib/review/**・app/review/** に識別子・文字列としての score／点数／評価／ランク／偏差 が無い
//     （注釈は落として見る。「時点」「点を」は数の「点」ではないので対象外＝「点数・採点・得点・N点」を見る）
//  2. 成績の比較が無い: app/review/** が lib/ai-trader/**・lib/investors/** を import しない。勝率／利回り／シャープ が無い
//  3. 損益に色が無い: app/review/page.tsx の text-success|text-danger|--success|--danger は取り消しボタンの1件だけ。
//     app/review/backfill/page.tsx は「記録の成否」の2件だけ（--success＝「記録した」の完了・DECISIONS 2026-09-24 の定義）
//  4. クセの文が閾値未満で出ない: findPattern() を実際に呼ぶ（合成データは検査の中だけ・製品コードに入れない）
//     (a) 4件以下は null (b) 5件で 3/5 は null (c) 5件で 4/5 は非 null (d) 同じ入力を100回で同一 (e) 入力をシャッフルしても同一
//     ＋ 固定順（1→2→3→4）・keys の形・損益（pnlPct/exitPrice）を読まない・Date/Math.random が無い
//  5. 降りる条件の線を誤って引かない: parseExitLevel() に「成長率が15%を割ったら」「売上が前年を下回ったら」「次の決算が悪かったら」→ null。
//     「株価が-20%になったら売る」「$150を割ったら」→ 値
//  6. 株価が無いとき図を描かない: PriceSincePanel を bars: null / [] / 1点で描き、出力に <path <polyline <circle が無い
//  7. 出所が常に付く: bars が2点以上なら出力に「時点」が1つ
//  8. 禁止語: 守れた／守れなかった／正しかった／判断ミス／的中／当たった／外れた／正解／見本／お手本 が app/review/**・components/review/** に無い
//  9. 画面の構成（取引履歴の節が無い・初期資本をファーストビューに出さない・図は3件まで・カウントダウンにしない 等）
//
// 実ネットワーク不要。lib/review/judgement.ts は読むだけ（1文字も変えない方針の担保）。

import fs from 'fs'
import path from 'path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Judgement } from '../lib/review/judgement'
import { findPattern, MIN_RECORDS, SHORT_HOLD_DAYS, keyOf } from '../lib/review/patterns'
import { parseExitLevel } from '../lib/review/exit-rule'
import { PriceSincePanel, layoutPriceSince, gapSentence, type PriceSincePanelProps } from '../components/review/PriceSincePanel'
import type { HistoricalBar } from '../types'

let passed = 0
let failed = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) {
    passed++
    console.log(`  PASS ${name}`)
  } else {
    failed++
    console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const ROOT = process.cwd()
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const exists = (rel: string) => fs.existsSync(path.join(ROOT, rel))
/** 注釈を落とす（注釈に書いた「点数を作らない」を誤検知しないため）。文字列の中の // は残す（check-entry.ts と同じ） */
function stripComments(src: string): string {
  let out = ''
  let i = 0
  while (i < src.length) {
    const c = src[i]
    const n = src[i + 1]
    if (c === '"' || c === "'" || c === '`') {
      out += c; i++
      while (i < src.length && src[i] !== c) {
        if (src[i] === '\\') { out += src[i]; i++ }
        out += src[i] ?? ''; i++
      }
      out += src[i] ?? ''; i++
      continue
    }
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (c === '/' && n === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue }
    out += c; i++
  }
  return out
}
function walk(rel: string): string[] {
  const abs = path.join(ROOT, rel)
  if (!fs.existsSync(abs)) return []
  const out: string[] = []
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const r = `${rel}/${e.name}`
    if (e.isDirectory()) out.push(...walk(r))
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(r)
  }
  return out
}
const count = (s: string, needle: string | RegExp) =>
  typeof needle === 'string' ? s.split(needle).length - 1 : (s.match(new RegExp(needle.source, needle.flags.includes('g') ? needle.flags : `${needle.flags}g`)) ?? []).length
const j = (v: unknown) => JSON.stringify(v)

const LIB_REVIEW = walk('lib/review')
const APP_REVIEW = walk('app/review')
const COMP_REVIEW = walk('components/review')
const codeOf = (files: string[]) => files.map(f => [f, stripComments(read(f))] as const)

console.log('■ 1. 合成スコアを作っていない（lib/review/**・app/review/**）')
check('lib/review に patterns.ts・exit-rule.ts・judgement.ts がある', exists('lib/review/patterns.ts') && exists('lib/review/exit-rule.ts') && exists('lib/review/judgement.ts'))
// lib/review/report/** だけは対象外（オーナー決定 2026-11-07・docs/review-redesign/PLAN-phase1.md）。
// 「振り返りのレポート」の判断プロセス点（SCORE_WEIGHTS・PROCESS_THRESHOLD）をこの1フォルダに置くと決めたため。
// 点の計算を lib/review の外へ逃がしてこの検査をすり抜けることは許さない（除外はこの1フォルダだけ）。中身の検査は scripts/check-review-report.ts。
check('lib/review/report/score.ts がある（点の置き場所はここだけ）', exists('lib/review/report/score.ts'))
const SCORE_FREE = [...LIB_REVIEW.filter(f => !f.startsWith('lib/review/report/')), ...APP_REVIEW]
for (const [f, src] of codeOf(SCORE_FREE)) {
  const hits = [/\bscore\b/i, /点数|採点|得点|\d点/, /評価/, /ランク/, /偏差/].map(re => re.exec(src)?.[0]).filter(Boolean)
  check(`${f}: score／点数／評価／ランク／偏差 が無い`, hits.length === 0, hits.join(' / '))
}
// 2026-11-08 reviewer W7: 点の配点と線（SCORE_WEIGHTS・PROCESS_THRESHOLD）を画面の側で作り直していない。
// /review・1件のふりかえり・レポートの部品・開発用ページに、定義も「>= 60」「< 60」の直書きも無い（線は score.ts の定数から引く）
{
  const SCREEN_SIDE = [...APP_REVIEW, ...walk('components/review-report'), ...walk('app/dev')]
  const bad = codeOf(SCREEN_SIDE).filter(([, src]) => /\b(?:SCORE_WEIGHTS|PROCESS_THRESHOLD)\s*[:=](?!=)/.test(src) || />=\s*60\b|<\s*60\b/.test(src)).map(([f]) => f)
  check(`SCORE_WEIGHTS・PROCESS_THRESHOLD の重複定義と 60 の直書きが app/review・components/review-report・app/dev に無い（実測: ${bad.join(', ') || 'なし'}）`, bad.length === 0)
}
{
  const p = stripComments(read('lib/review/patterns.ts'))
  check('patterns.ts: Pattern の数は total / hits だけ（score・rank・rate の項目が無い）', /total: number/.test(p) && /hits: number/.test(p) && !/score|rank|rate\b|ratio:/.test(p))
}

console.log('■ 2. 成績の比較が無い（app/review/**）')
for (const [f, src] of codeOf(APP_REVIEW)) {
  check(`${f}: lib/ai-trader・lib/investors を import しない`, !/from ['"]@\/lib\/(?:ai-trader|investors)/.test(src) && !/from ['"]\.\.?\/.*(?:ai-trader|investors)/.test(src))
  const w = /勝率|利回り|シャープ/.exec(src)?.[0]
  check(`${f}: 勝率／利回り／シャープ が無い`, !w, w)
}

console.log('■ 3. 損益に色が無い')
{
  const page = stripComments(read('app/review/page.tsx'))
  const RE = /text-success|text-danger|--success|--danger/g
  const n = count(page, RE)
  check(`app/review/page.tsx: text-success|text-danger|--success|--danger は取り消しボタンの1件だけ（実測 ${n}）`, n === 1)
  check('app/review/page.tsx: その1件は「記録をすべて消す」のボタン', /text-danger[^>]*>\s*記録をすべて消す/.test(page.replace(/\n/g, ' ')))
  check('app/review/page.tsx: 損益の色は pnlClass（ゼロ text-muted・それ以外 text-ink）', page.includes("return v === 0 ? 'text-muted' : 'text-ink'"))
  // backfill は損益を出さない面。--danger／--success の4件は「入力の誤り」「記録の成否」「消す（取り消せない操作）」で、DESIGN.md §6-1・§6-9 の定義どおり
  const bf = stripComments(read('app/review/backfill/page.tsx'))
  const m = count(bf, RE)
  check(`app/review/backfill/page.tsx: 同じ語は 入力の誤り1件＋記録の成否2件＋消すボタン1件 の4件だけで、損益には無い（実測 ${m}）`,
    m === 4 && bf.includes("result.ok ? 'text-success' : 'text-danger'") && bf.includes('text-danger">売った日は買った日より後にしてください') && bf.includes('hover:text-danger') && !/pnl|損益/.test(bf))
  const panel = stripComments(read('components/review/PriceSincePanel.tsx'))
  check('PriceSincePanel.tsx: --success／--danger／text-success／text-danger を使わない（触れた／触れていないを色で区別しない）', count(panel, RE) === 0)
}

console.log('■ 4. クセの文が閾値未満で出ない（findPattern を実際に呼ぶ・合成データは検査の中だけ）')
const DAY = 86_400_000
const T0 = Date.UTC(2026, 6, 1, 14, 30, 0)
type Over = Partial<Judgement> & { exitRule?: string | null; catalyst?: string | null }
/** 合成の判断記録。exitRule / catalyst が null なら見出しごと落とす（＝空） */
function J(i: number, over: Over = {}): Judgement {
  const { exitRule = '株価が-10%になったら売る', catalyst = '次の決算', ...rest } = over
  const lines = ['【見立て】決算が良かった']
  if (catalyst) lines.push(`【注目】${catalyst}`)
  if (exitRule) lines.push(`【降りる条件】${exitRule}`)
  const held = rest.heldDays ?? 30
  const entryAt = T0 + i * 7 * DAY
  return {
    symbol: `S${i}`, name: `S${i} Inc`, entryAt, exitAt: entryAt + held * DAY, shares: 10, entryPrice: 100, exitPrice: 103,
    pnlPct: 3, entryReason: lines.join('\n'), exitReason: '【売る理由】想定どおり', heldDays: held, source: 'practice', ...rest,
  }
}
check('MIN_RECORDS === 5・SHORT_HOLD_DAYS === 7', MIN_RECORDS === 5 && SHORT_HOLD_DAYS === 7)
check('(a) 0件 → null', findPattern([]) === null)
check('(a) 4件（全部 降りる条件なし）→ null', findPattern([0, 1, 2, 3].map(i => J(i, { exitRule: null }))) === null)
check('(b) 5件で 3/5 が 降りる条件なし → null', findPattern([J(0, { exitRule: null }), J(1, { exitRule: null }), J(2, { exitRule: null }), J(3), J(4)]) === null)
{
  const js = [J(0, { exitRule: null }), J(1, { exitRule: null }), J(2, { exitRule: null }), J(3, { exitRule: null }), J(4)]
  const r = findPattern(js)
  check('(c) 5件で 4/5 が 降りる条件なし → 非 null・axis exitRule・「5件のうち4件は、降りる条件を決めないまま買っていました。」',
    r !== null && r.axis === 'exitRule' && r.total === 5 && r.hits === 4 && r.text === '5件のうち4件は、降りる条件を決めないまま買っていました。', j(r))
  check('(c) keys は該当した記録の `${symbol}-${entryAt}`（4件）', r !== null && r.keys.length === 4 && r.keys.every(k => /^S\d+-\d+$/.test(k)) && !r.keys.includes(keyOf(js[4])))
  const first = j(r)
  let same = true
  for (let k = 0; k < 100; k++) if (j(findPattern(js)) !== first) same = false
  check('(d) 同じ入力を100回呼んで同一', same)
  // (e) シャッフル: 5件の順列 120 通りすべて同じ
  const perms: Judgement[][] = []
  const permute = (arr: Judgement[], k: number) => {
    if (k === arr.length) { perms.push([...arr]); return }
    for (let i = k; i < arr.length; i++) { [arr[k], arr[i]] = [arr[i], arr[k]]; permute(arr, k + 1); [arr[k], arr[i]] = [arr[i], arr[k]] }
  }
  permute([...js], 0)
  check(`(e) 入力をシャッフルしても同一（${perms.length} 通り）`, perms.length === 120 && perms.every(p => j(findPattern(p)) === first))
  check('入力の配列を書き換えない', js[0].symbol === 'S0' && js[4].symbol === 'S4')
}
{
  // S2b レビュー W4: buildJudgements は1回の買いを、売った回数ぶんの行に分ける。間引かないと
  // 「1回の買いを4回に分けて売った＋別の買い1件」で「5件のうち4件は…」と、実際は2回しか
  // 買っていないのに数が膨らむ。1買い1行に間引いたので null になるはず。
  const split = [0, 1, 2, 3].map(i => ({ ...J(0, { exitRule: null }), exitAt: T0 + (10 + i) * DAY, shares: 2 }))
  const other = J(1)
  const r = findPattern([...split, other])
  check('分割して売った1回の買い（4行）＋別の買い1件 → null（1買い1行に間引く）', r === null, j(r))
  const split2 = [0, 1, 2, 3].map(i => ({ ...J(0, { exitRule: null }), exitAt: T0 + (10 + i) * DAY, shares: 2 }))
  const five = [split2[0], ...[1, 2, 3, 4].map(i => J(i, { exitRule: null }))]
  const r2 = findPattern([...split2, ...five.slice(1)])
  check('分割売りを間引いたうえで5件そろえば出る（5件のうち5件）', r2 !== null && r2.total === 5 && r2.hits === 5, j(r2))
}
check('5件で 5/5 が 降りる条件なし → 「5件のうち5件は…」', findPattern([0, 1, 2, 3, 4].map(i => J(i, { exitRule: null })))?.text === '5件のうち5件は、降りる条件を決めないまま買っていました。')
check('5件すべて条件あり・保有30日・注目あり・別銘柄 → null（偏りなし）', findPattern([0, 1, 2, 3, 4].map(i => J(i))) === null)
{
  const r = findPattern([0, 1, 2, 3, 4].map(i => J(i, { heldDays: i < 4 ? 3 : 30 })))
  check('軸2: 売って終わった5件のうち4件が1週間以内 → holdLength「売って終わった5件のうち4件は、買ってから1週間以内に売っています。」',
    r?.axis === 'holdLength' && r.text === '売って終わった5件のうち4件は、買ってから1週間以内に売っています。' && r.hits === 4, j(r))
  const open = findPattern([0, 1, 2, 3, 4].map(i => J(i, { heldDays: 3 })).map(x => ({ ...x, exitAt: null, exitPrice: null, pnlPct: null, heldDays: null })))
  check('軸2: 保有中（exitAt null）は数えない → null', open === null)
  const six = findPattern([0, 1, 2, 3, 4].map(i => J(i, { heldDays: 7 })))
  check('軸2: ちょうど7日は「1週間以内」に数えない → null', six === null)
}
{
  const r = findPattern([0, 1, 2, 3, 4].map(i => J(i, { catalyst: i < 4 ? null : '次の決算' })))
  check('軸3: 5件のうち4件が【注目】なし → catalyst「5件のうち4件は、これから何を見るかを書かずに買っています。」',
    r?.axis === 'catalyst' && r.text === '5件のうち4件は、これから何を見るかを書かずに買っています。', j(r))
}
{
  const r = findPattern([0, 1, 2, 3, 4].map(i => J(i, { symbol: i < 4 ? 'AAPL' : 'MSFT' })))
  check('軸4: 5件のうち4件が同じ銘柄 → sameSymbol「5件のうち4件が AAPL です。同じ銘柄に戻ってきています。」',
    r?.axis === 'sameSymbol' && r.text === '5件のうち4件が AAPL です。同じ銘柄に戻ってきています。', j(r))
  const r2 = findPattern([0, 1, 2, 3, 4].map(i => J(i, { symbol: i < 3 ? 'AAPL' : 'MSFT' })))
  check('軸4: 3/5 は null', r2 === null)
}
{
  // 固定順: 軸1と軸2の両方に該当しても 1（exitRule）を返す。1つだけ
  const r = findPattern([0, 1, 2, 3, 4].map(i => J(i, { exitRule: null, heldDays: 2, catalyst: null, symbol: 'AAPL' })))
  check('複数該当は固定順 1→2→3→4 で1つだけ（exitRule）', r?.axis === 'exitRule', j(r))
}
{
  // 損益で結果が変わらない: pnlPct / exitPrice を極端にしても同じ
  const base = [0, 1, 2, 3, 4].map(i => J(i, { exitRule: null }))
  const rich = base.map(x => ({ ...x, pnlPct: 500, exitPrice: 600 }))
  const poor = base.map(x => ({ ...x, pnlPct: -90, exitPrice: 10 }))
  check('損益（pnlPct・exitPrice）を変えても結果が同じ（相関を見ない）', j(findPattern(rich)) === j(findPattern(poor)) && j(findPattern(rich)) === j(findPattern(base)))
  // 旧形式（見出し無し）と理由なしは軸1・3の対象に数えない
  const free = [0, 1, 2, 3, 4].map(i => J(i, { entryReason: 'なんとなく上がりそうだったので' }))
  check('見出しの無い旧形式の理由は「降りる条件なし」に数えない → null', findPattern(free) === null)
  const none = [0, 1, 2, 3, 4].map(i => J(i, { entryReason: null }))
  check('理由が残っていない記録は「降りる条件なし」に数えない → null', findPattern(none) === null)
}
{
  const p = stripComments(read('lib/review/patterns.ts'))
  for (const w of ['Date', 'Math.random', 'fetch', 'localStorage', 'process.env', "'react'", 'navigator', 'pnlPct', 'exitPrice', 'entryPrice']) {
    check(`patterns.ts に「${w}」が無い（時計・乱数・ユーザー・損益を入力にしない）`, !p.includes(w))
  }
  check('patterns.ts: entryAt 昇順に並べ替えてから見る（入力順に依らない）', p.includes('a.entryAt - b.entryAt') && p.includes('[...js].sort('))
  check('patterns.ts: 軸は4つだけ（exitRule / holdLength / catalyst / sameSymbol）', p.includes("'exitRule' | 'holdLength' | 'catalyst' | 'sameSymbol'") && count(p, "axis: '") === 4)
  check('lib/review/judgement.ts: 合成指標を作らない方針の注釈と enoughForStats が残っている（1文字も変えない方針）',
    read('lib/review/judgement.ts').includes('「判断の質スコア」のような合成指標を作らない') && read('lib/review/judgement.ts').includes('enoughForStats: closed.length >= 3'))
}

console.log('■ 5. 降りる条件の線を誤って引かない（parseExitLevel を実際に呼ぶ）')
for (const t of ['成長率が15%を割ったら', '売上が前年を下回ったら', '次の決算が悪かったら', '成長率が15%を割ったら / 株価が-20%になったら売る',
  '-10% か $150', '20%下がったら', '150を割ったら', '買値の90%以下になったら', '時価総額が1000億ドルを割ったら', 'RSIが30を割ったら',
  '株価が-20%上がったら', '', '決めていなかった', '配当が減ったら', 'PERが40倍を超えたら']) {
  check(`「${t}」→ null`, parseExitLevel(t, 178.2) === null, j(parseExitLevel(t, 178.2)))
}
// S2b レビュー C1: 単位・助数詞の付いた数字を株価として拾っていた（「株価が2倍」→ $2.00 の線）。
// 買値の 1/10〜10倍のガードは値が偶然その範囲に入ると通るので、**安い買値**で確かめる。
for (const [t, entry] of [['株価が2倍になったら', 15], ['株価が3割下がったら', 20], ['株価が下がったら100株売る', 150],
  ['株価が3日連続で下がったら', 20], ['買値より下がったら、3か月で見直す', 20], ['決算で価格が2割落ちたら', 15],
  ['株価が2週間下げ続けたら', 15], ['買値を5回割ったら', 20]] as const) {
  check(`「${t}」（買値 $${entry}）→ null（単位の付いた数字を株価にしない）`, parseExitLevel(t, entry) === null, j(parseExitLevel(t, entry)))
}
{
  const r = parseExitLevel('株価が-20%になったら売る', 178.2)
  check('「株価が-20%になったら売る」→ 178.2 × 0.8 = 142.56', r !== null && Math.abs(r.price - 142.56) < 1e-9 && r.label === '$142.56（買値から−20%）', j(r))
  const r2 = parseExitLevel('$150を割ったら', 178.2)
  check('「$150を割ったら」→ 150', r2 !== null && r2.price === 150 && r2.label === '$150.00', j(r2))
  const r3 = parseExitLevel('−20%になったら', 100)
  check('「−20%になったら」（U+2212）→ 80', r3 !== null && r3.price === 80, j(r3))
  const r4 = parseExitLevel('-10%で切るつもりだった', 100)
  check('「-10%で切るつもりだった」→ 90', r4 !== null && r4.price === 90, j(r4))
  const r5 = parseExitLevel('買値から10%下がったら', 100)
  check('「買値から10%下がったら」→ 90', r5 !== null && r5.price === 90, j(r5))
  const r6 = parseExitLevel('株価が+20%になったら売る', 100)
  check('「株価が+20%になったら売る」→ 120（上）', r6 !== null && r6.price === 120 && r6.label.includes('+20%'), j(r6))
  const r7 = parseExitLevel('1,200円を割ったら', 1500, { yen: true })
  check('「1,200円を割ったら」→ 1200・¥表記', r7 !== null && r7.price === 1200 && r7.label === '¥1,200', j(r7))
  const r8 = parseExitLevel('株価が150を割ったら', 178.2)
  check('「株価が150を割ったら」（価格の語あり・単位なし）→ 150', r8 !== null && r8.price === 150, j(r8))
  check('買値の10倍超（$5,000 on 178.2）→ null', parseExitLevel('$5000を超えたら', 178.2) === null)
  check('買値が 0 → null', parseExitLevel('$150を割ったら', 0) === null)
  // 同じ入力には同じ答え
  const a = j(parseExitLevel('株価が-20%になったら売る', 178.2))
  check('同じ入力を100回で同一', Array.from({ length: 100 }, () => j(parseExitLevel('株価が-20%になったら売る', 178.2))).every(x => x === a))
}

console.log('■ 6. 株価が無いとき図を描かない（PriceSincePanel を実際に描く）')
const ENTRY = Date.UTC(2026, 7, 10, 14, 30) // 2026-08-10
function mkBars(n: number, startDay = Date.UTC(2026, 7, 3), step = (i: number) => 100 + i): HistoricalBar[] {
  return Array.from({ length: n }, (_, i) => {
    const t = Math.floor((startDay + i * DAY) / 1000)
    const c = step(i)
    return { time: t, open: c, high: c + 1, low: c - 1, close: c, volume: 1000 }
  })
}
const baseProps: PriceSincePanelProps = {
  symbol: 'AAPL', entryAt: ENTRY, entryPrice: 107, exitAt: null, exitPrice: null,
  exitRuleText: '株価が-20%になったら売る', exitLevel: parseExitLevel('株価が-20%になったら売る', 107), bars: null, quotedAt: null,
}
const render = (p: PriceSincePanelProps) => renderToStaticMarkup(React.createElement(PriceSincePanel, p))
for (const [label, bars] of [['null', null], ['[]', []], ['1点', mkBars(1)]] as const) {
  const html = render({ ...baseProps, bars: bars as PriceSincePanelProps['bars'] })
  check(`bars: ${label} → <path <polyline <circle が無い`, !/<path|<polyline|<circle/.test(html))
  check(`bars: ${label} → 描けない理由を --warning-ink の1文で出す（通信の失敗／買った日がまだ足に無い／5年より前のどれか）`,
    html.includes('text-warning-ink') && (html.includes('株価を取得できませんでした。書いた理由は残っています。') || html.includes('まだ日足に載っていません') || html.includes('5年より前の買いは')))
  check(`bars: ${label} → <svg が無い（ダミー線を描かない）`, !html.includes('<svg'))
}
{
  const html = render({ ...baseProps, bars: 'loading' })
  check("bars: 'loading' → 薄い枠（aria-busy）＋「株価を取得しています」・<svg 無し", html.includes('aria-busy="true"') && html.includes('株価を取得しています') && !html.includes('<svg'))
}
{
  // 買った日を覆っていない足の列（買った日より後から始まる）→ 描かない
  const html = render({ ...baseProps, bars: mkBars(10, Date.UTC(2026, 7, 20)) })
  check('買った日より後から始まる足の列 → 描かない＋「5年より前の買いは、この図にできません」（不具合ではないと分かる文）',
    !html.includes('<svg') && html.includes('5年より前の買いは、この図にできません'))
}

console.log('■ 7. 出所が常に付く／図の中身')
{
  const bars = mkBars(30)
  const html = render({ ...baseProps, bars, quotedAt: Date.UTC(2026, 8, 30, 5, 5) })
  check('bars 2点以上 → 「時点」が1つ', count(html, '時点') === 1, String(count(html, '時点')))
  check('出所は「Yahoo Finance・M/D HH:mm 時点」', /Yahoo Finance・\d{1,2}\/\d{1,2} \d{2}:\d{2} 時点/.test(html))
  check('図は <svg 1つ・<path 2つ（薄い面＋終値の線）・1系列（SERIES.you #5681DC）', count(html, '<svg') === 1 && count(html, '<path') === 2 && html.includes('#5681DC'))
  check('凡例を出さない（legend／凡例 の語が無い）', !/legend|凡例/i.test(html))
  check('買った日の縦線＋「▲ 買 $107.00」', html.includes('▲ 買 $107.00') && count(html, '<line') >= 1)
  check('保有中: 右端の点（fill #5681DC の circle）＋「今 $」', /<circle[^>]*fill="#5681DC"/.test(html) && html.includes('今 $'))
  check('降りる条件の水平線（破線 --muted）＋「降りる条件 $85.60（買値から−20%）」', html.includes('strokeDasharray') || html.includes('stroke-dasharray'), '')
  check('水平線のラベル', html.includes('降りる条件 $85.60（買値から−20%）'))
  check('role="img"＋aria-label に同じ内容の文', /<figure role="img" aria-label="[^"]*まだ触れていません[^"]*"/.test(html))
  // S2b レビュー W1: 「終値では」を必ず付ける（その日の安値が条件を割っていても、この図は終値の線なので見ていない）
  check('ずれの1文: 「…には、終値ではまだ触れていません。N日が過ぎました。」', /書いた条件（\$85\.60（買値から−20%））には、終値ではまだ触れていません。\d+日が過ぎました。/.test(html))
  // 足は 8/3 から 30 本（終値 100→129）。買った日 8/10 の5本前＝8/5（終値 102）から描くので、最安値は 102・左端は 8/5
  check('軸: 期間内の最高値・最安値の2つ（$129.00・$102.00）と左端・右端の日付（8/5・9/1）', html.includes('$129.00') && html.includes('$102.00') && !html.includes('$100.00') && html.includes('>8/5<') && html.includes('>9/1<'))
  check('目盛り線が無い（<line は縦線1本＋水平線1本の2本だけ）', count(html, '<line') === 2, String(count(html, '<line')))
  check('禁止語（守れた／守れなかった／正しかった／判断ミス／的中／当たった／外れた／正解）が出力に無い', !/守れ|正しかった|判断ミス|的中|当たっ|外れ|正解/.test(html))
  check('--success／--danger を出力に使わない', !/--success|--danger|text-success|text-danger/.test(html))
  const noAt = render({ ...baseProps, bars, quotedAt: null })
  check('quotedAt が null → 「取得時点が分かりません」（時刻を作らない）・「時点」は1つ', noAt.includes('Yahoo Finance・取得時点が分かりません') && count(noAt, '時点') === 1)
}
{
  // 触れた: 値が下がって条件に届く（買値 107 → 条件 85.6。終値 100→…→70）
  const bars = mkBars(30, Date.UTC(2026, 7, 3), i => 100 - i)
  const html = render({ ...baseProps, bars, quotedAt: null })
  check('触れた: 中空の丸（fill="none"・stroke var(--muted)・strokeWidth 1.5・r 3.5）', /<circle[^>]*fill="none"[^>]*stroke="var\(--muted\)"[^>]*stroke-width="1.5"/.test(html) && html.includes('r="3.5"'))
  check('触れた: 「書いた条件（…）に、M/D の終値で触れています。その後も持ち続けています。」', /書いた条件（\$85\.60（買値から−20%））に、\d{1,2}\/\d{1,2} の終値で触れています。その後も持ち続けています。/.test(html))
  const closedHtml = render({ ...baseProps, bars, quotedAt: null, exitAt: Date.UTC(2026, 7, 28, 14, 30), exitPrice: 80, changeText: '事業は悪くなっていなかったのに、値動きだけを見て売っていた。' })
  check('往復: 「▼ 売 $80.00」＋「そのあと売ったのは 8/28 です。」＋「売るときには『…』と書いています。」', closedHtml.includes('▼ 売 $80.00') && closedHtml.includes('そのあと売ったのは 8/28 です。') && closedHtml.includes('売るときには『事業は悪くなっていなかったのに、値動きだけを見て売っていた。』と書いています。'))
  check('往復: 「今」の点を出さない', !closedHtml.includes('今 $'))
  const layout = layoutPriceSince(bars, ENTRY, null, baseProps.exitLevel, 107)
  check('layoutPriceSince: 買った日の5本前から始まる・買った日の位置は 5', layout !== null && layout.entryIdx === 5 && layout.win.length === 30 - 2, j(layout && { entryIdx: layout.entryIdx, len: layout.win.length }))
  check('gapSentence は純関数（同じ入力で同じ文）', layout !== null && gapSentence({ exitRuleText: baseProps.exitRuleText, exitLevel: baseProps.exitLevel, layout }) === gapSentence({ exitRuleText: baseProps.exitRuleText, exitLevel: baseProps.exitLevel, layout }))
}
{
  // 条件が数字でない／空
  const bars = mkBars(30)
  const noNum = render({ ...baseProps, bars, quotedAt: null, exitRuleText: '成長率が15%を割ったら', exitLevel: null })
  // 「線が引けない」と「判定していない」は1文にまとめる（同じことを2回読ませない・2026-09-30 オーナー要望）
  check('数字でない条件: 水平線を引かない（<line は縦線1本だけ）＋理由は1文だけ（条件の全文つき）',
    count(noNum, '<line') === 1
    && noNum.includes('書いた条件『成長率が15%を割ったら』は株価の値ではないので、この図には線を引かず、触れたかどうかも見ていません。')
    // 目に見える文は1つ。図の aria-label（読み上げ用）に同じ文が入るので、数えるのではなく
    // 「別立ての注記が無い」ことで見る（2026-09-30）。
    && !noNum.includes('この図には線を引けません'),
    `line=${count(noNum, '<line')} 別立ての注記=${noNum.includes('この図には線を引けません')}`)
  const empty = render({ ...baseProps, bars, quotedAt: null, exitRuleText: null, exitLevel: null })
  check('条件が空: 「降りる条件は決めていませんでした。N日が過ぎました。」・「線を引けません」は出さない', /降りる条件は決めていませんでした。\d+日が過ぎました。/.test(empty) && !empty.includes('線を引けません') && count(empty, '<line') === 1)
}
{
  const panel = stripComments(read('components/review/PriceSincePanel.tsx'))
  check("PriceSincePanel.tsx: 'use client'・lightweight-charts を使わない・fetch を持たない", /^'use client'/.test(read('components/review/PriceSincePanel.tsx')) && !panel.includes('lightweight-charts') && !panel.includes('fetch('))
  check('PriceSincePanel.tsx: 高さ 96px（const H = 96）・SERIES.you・fade の薄い面', panel.includes('const H = 96') && panel.includes('SERIES.you') && panel.includes('fade(SERIES.you.color'))
  check('PriceSincePanel.tsx: 触れたかどうかは終値で見る（low/high を読まない）', !/\.low\b|\.high\b/.test(panel))
  check('PriceSincePanel.tsx: Date.now／Math.random を使わない', !/Date\.now|Math\.random/.test(panel))
}

console.log('■ 8. 禁止語（app/review/**・components/review/**）')
for (const [f, src] of codeOf([...APP_REVIEW, ...COMP_REVIEW])) {
  const w = /守れた|守れなかった|正しかった|判断ミス|的中|当たった|外れた|正解|見本|お手本/.exec(src)?.[0]
  check(`${f}: 禁止語が無い`, !w, w)
}

console.log('■ 9. 画面の構成（app/review/page.tsx）')
{
  const page = stripComments(read('app/review/page.tsx'))
  // h1 の動詞「読み返す」は**残す**（変えたのは段の呼び名だけ。オーナー決定 2026-10-19）
  // 段ラベルは**その形まで**見る（レビュー S2。`振り返り` の部分一致だと、本文の「振り返り」でも通ってしまう）
  check('h1「書いたことを、株価と並べて読み返す」（動詞は残す）・段ラベル「振り返り」は caption/--muted の <p>', page.includes('<h1 className="text-h1 text-ink">書いたことを、株価と並べて読み返す</h1>') && page.includes('<p className="text-caption text-muted">振り返り</p>'))
  // 2026-10-05: 最初の1行はページのリード（h3 の大きさを 400・行間 1.9）。節の見出し h2（20/600）と並べない（DECISIONS 2026-10-05）
  const LEAD = '<p className="text-h3 font-normal leading-[1.9] text-ink max-w-[42rem]">'
  check('最初の1行（0件）「読み返す材料は、まだありません。」（リード＝text-h3 font-normal leading-[1.9]・h2 にしない）', page.includes(`${LEAD}読み返す材料は、まだありません。</p>`) && !page.includes('<p className="text-h2 text-ink">'))
  check('最初の1行は5分岐すべて同じリードの形（text-h3 font-normal …）', count(page, LEAD) === 5, String(count(page, LEAD)))
  check('最初の1行（1件）「{SYMBOL} を買ったときに書いたことが、1件残っています。」', page.includes('を買ったときに書いたことが、1件残っています。'))
  check('最初の1行（2〜4件）「{N}件の記録が残っています。」＋「同じことを5回書くと、共通するところを1つだけ出します。いまは1件ずつ読み返せます。」', page.includes('件の記録が残っています。') && page.includes('回書くと、共通するところを1つだけ出します。いまは1件ずつ読み返せます。'))
  check('最初の1行（5件以上・偏りあり）「あなたのクセが、1つ見えてきた。」＋ pattern.text', page.includes('あなたのクセが、1つ見えてきた。') && page.includes('{pattern.text}'))
  check('最初の1行（5件以上・偏りなし）「…同じ向きに寄っているものは見つかりませんでした。」', page.includes('件を読み返しましたが、同じ向きに寄っているものは見つかりませんでした。'))
  check('「あと◯件」のカウントダウンにしない', !/あと\$\{|あと\d+件|残り\$\{/.test(page))
  check('クセは findPattern（lib/review/patterns.ts）から。画面で軸を作り直していない', page.includes("from '@/lib/review/patterns'") && page.includes('findPattern(judgements)') && !/降りる条件を決めないまま/.test(page))
  check('h2「あなたが書いたことと、そのあとの株価」（text-h2 text-ink）', page.includes('<h2 className="text-h2 text-ink text-balance">あなたが書いたことと、そのあとの株価</h2>'))
  // 2026-12-10（出荷S1・docs/design/no-cash-jp-2026-12-10/LEGAL.md #8）: 残高をなくし、節2は「記録上の持ち株」の表だけにした
  check('h2「記録上の持ち株」（text-h2 text-ink）', page.includes('<h2 className="text-h2 text-ink text-balance">記録上の持ち株</h2>'))
  check('節2: h2 の直下の1行（text-small text-ink-2）が一字違わずにある（株数の出どころ・口座とつながっていない・合計を出さない理由）',
    page.includes('<p className="text-small text-ink-2">「書く」で記録した買いと売りから数えた株数です。実際の証券口座とはつながっておらず、お金も動きません。ドルと円は足し合わせないので、合計は出しません。</p>'))
  check('節2: 空のとき「記録上の持ち株はありません。」・表の見出しは「銘柄」・一部取れないときの文（「—」にしています）',
    page.includes('記録上の持ち株はありません。') && page.includes('whitespace-nowrap">銘柄</th>')
    && page.includes('一部の株価を取得できませんでした。取れなかった銘柄の今の株価・時価・増減は「—」にしています。')
    && !page.includes('いま持っている銘柄はありません。') && !page.includes('持っている銘柄</th>') && !page.includes('総資産と増減は出していません'))
  check('節2: 金額は1行ずつその銘柄の通貨で（formatPrice(pos.symbol, …)）・合計の行を持たない（<tfoot>・reduce が節2に無い）', (() => {
    const s2 = page.slice(page.indexOf('記録上の持ち株</h2>'), page.lastIndexOf('<h2'))
    return s2.includes('formatPrice(pos.symbol, pos.avgCost)') && s2.includes('formatPrice(pos.symbol, currentPrice)') && s2.includes('formatPrice(pos.symbol, marketValue)')
      && s2.includes('formatSignedPrice(pos.symbol, pnl)') && !s2.includes('<tfoot') && !/合計[^は]/.test(s2.replace('合計は出しません', '')) && !/\.reduce\(/.test(s2)
  })())
  // 2026-12-13 レビュー W1・S4・S5
  check('節2: 株価の時点は取得元の lastUpdated だけ（読めなければ入れない＝取得した時刻で埋めない）・東証の株価が出ているときは遅れの断りを添える', (() => {
    const q = page.slice(page.indexOf('fetch(`/api/stocks/${symbol}`)'), page.indexOf('setLoadingPrices(false)'))
    return q.includes('Number.isNaN(at) ? null : at') && !/Date\.now\(\)/.test(q) && page.includes('hasJpPrice ? JP_DELAY_NOTE : null') && page.includes('<span className="text-caption text-muted tabular-nums">{quoteNote}</span>')
  })())
  check('損益の変数の名に通貨を書かない（pnlUSD が無い。円の銘柄もある）', !page.includes('pnlUSD') && page.includes('formatSignedPrice(j.symbol, pnlAmount)'))
  check("金額の書き方は lib/market/universe-core の formatPrice だけ（formatUSD・currency: 'USD' を画面で持たない）・記録のカードも formatPrice(j.symbol, …)",
    page.includes("import { formatPrice, marketOfSymbol, JP_DELAY_NOTE } from '@/lib/market/universe-core'") && !page.includes('formatUSD') && !page.includes("currency: 'USD'")
    && page.includes('formatPrice(j.symbol, j.entryPrice)') && page.includes('formatPrice(j.symbol, j.exitPrice!)'))
  // 2026-10-05: 位置は文字長ではなく「最後の <h2 の直後に見出し文が来る」で見る（class を変えても壊れない）
  check('h2「記録をやり直す」が最後の節（「記録を足す・やり直す」は無い）', page.slice(page.lastIndexOf('<h2')).startsWith('<h2 className="text-h2 text-ink">記録をやり直す</h2>') && !page.includes('記録を足す・やり直す'))
  check('h2 は3つだけ・すべて text-h2 text-ink（small/--muted の見出しが無い）', count(page, '<h2') === 3 && count(page, '<h2 className="text-h2 text-ink') === 3)
  check('段ラベル「振り返り」（番号なし）は caption/--muted の <p>（見出し要素にしない）・h1 の直前', page.includes('<p className="text-caption text-muted">振り返り</p>') && page.indexOf('<p className="text-caption text-muted">振り返り</p>') < page.indexOf('<h1 '))
  check('段ラベル・h1・最初の1行は1つの <header className="space-y-2">（PageTitle が Opening を children で受ける）', page.includes('<header className="space-y-2">') && page.includes('<PageTitle>') && /<PageTitle>\s*<Opening /.test(page))
  check('節の間は Ground の space-y-8・節の中は space-y-3（space-y-2 の節が無い）', page.includes('mx-auto space-y-8') && !page.includes('<section className="space-y-2">') && count(page, '<section className="space-y-3">') === 3)
  check('節末の但し書き「1つの銘柄を何回かに分けて…」は caption/--muted（法務の注記ではない）', /<p className="text-caption text-muted max-w-\[42rem\]">\s*1つの銘柄を何回かに分けて売ったときは/.test(page))

  // 2026-10-05: 「読み返す」の主役は過去の実取引を入れること（DECISIONS 2026-10-05 2本目）
  console.log('■ 9b. 主役は「過去の取引を入れる」（主ボタン → /review/backfill・常に出す）')
  {
    const i = page.indexOf('function BackfillLead')
    const lead = i >= 0 ? page.slice(i, page.indexOf('\n}\n', i)) : ''
    const btn = /<Link\s+href="\/review\/backfill"\s+className="([^"]*)"\s*>\s*過去の取引を入れる\s*<\/Link>/.exec(lead)
    check('主ボタン「過去の取引を入れる」の行き先は /review/backfill', btn !== null)
    const cls = btn?.[1] ?? ''
    // S-D5（2026-11-17）: 主ボタンの形は角丸 20px（rounded-card）からピル（rounded-full）へ。SPEC §2-E「S-D5 /review」
    check('主ボタンは 56px（h-14）・bg-brand・text-on-brand・ピル（rounded-full。rounded-card でない）', cls.split(' ').includes('h-14') && cls.split(' ').includes('bg-brand') && cls.split(' ').includes('text-on-brand') && cls.split(' ').includes('rounded-full') && !cls.includes('rounded-card'), cls)
    check('主ボタンに色付きの影が無い（R1: 影はトップの主ボタンだけ）・focus は outline', !/shadow/.test(cls) && cls.includes('focus-visible:outline-2'))
    check('理由の1文は事実だけ: 「今日から読み返せます」＋「結果が出るまで数週間かかります」・「おすすめ」「べき」を書かない',
      lead.includes('実際にやった売買を入れると、今日から読み返せます。') && lead.includes('練習場の記録は、結果が出るまで数週間かかります。') && !/おすすめ|べき/.test(lead))
    check('主ボタンはヘッダー（PageTitle）の直後・節1の h2 より前', page.indexOf('<BackfillLead />') > page.indexOf('</PageTitle>') && page.indexOf('<BackfillLead />') < page.indexOf('あなたが書いたことと、そのあとの株価'))
    check('主ボタンは記録の件数で出し分けない（BackfillLead が条件式の中に無い）', !/\{[^}]*&&\s*<BackfillLead/.test(page) && !/entryCount[^\n]*BackfillLead/.test(page))
    check('最下部の節は「記録をすべて消す」だけ（backfill への文字リンクが無い・説明は1文）', (() => {
      const s = page.slice(page.lastIndexOf('<h2 className="text-h2 text-ink">記録をやり直す</h2>'))
      return !s.includes('/review/backfill') && s.includes('記録をすべて消す') && s.includes('元に戻せません。')
    })())
    check('/review/backfill への導線は主ボタンの1本だけ（空の状態の文字リンクも無い）', count(page, 'href="/review/backfill"') === 1)
  }
  // 2026-11-08: 主ボタンの直下に「振り返りのレポート」（PLAN-phase1.md・オーナー承認 2026-11-07）、その下に HabitSummary（D4）。
  // h2 の数（3つ）はこの page.tsx の中の数で、レポートの h2 は components/review-report/ReviewReport.tsx の中にあるので変わらない。
  // 中身・動き・色の検査は scripts/check-review-report.ts (10)
  check('主ボタン → 振り返りのレポート（<ReviewReport）→ <HabitSummary → 節1「あなたが書いたことと、そのあとの株価」の順', (() => {
    const a = page.indexOf('<BackfillLead />'), b = page.indexOf('<ReviewReport'), c = page.indexOf('<HabitSummary '), d = page.indexOf('あなたが書いたことと、そのあとの株価</h2>')
    return a > 0 && a < b && b < c && c < d
  })())
  check('振り返りのレポートは components/review-report/ から・見本（fixtures）を読まない', page.includes("from '@/components/review-report/ReviewReport'") && !page.includes('fixtures'))
  check('「取引履歴（最新10件）」の節が無い', !page.includes('取引履歴'))
  // 2026-12-10（出荷S1）: 残高の4つの数字（総資産・開始時からの増減・現金・開始時）は消した
  check('残高の数字が無い（初期資本・INITIAL_CASH・getPortfolioValue・総資産・開始時からの増減・portfolio.cash）',
    !page.includes('初期資本') && !page.includes('INITIAL_CASH') && !page.includes('getPortfolioValue') && !page.includes('総資産') && !page.includes('開始時からの増減') && !page.includes('formatUSD(portfolio.cash)') && !page.includes('portfolio.cash'))
  check('図は最新3件まで（MAX_FIGURES = 3・i >= MAX_FIGURES は図なし）', page.includes('const MAX_FIGURES = 3') && page.includes("i >= MAX_FIGURES ? 'none'"))
  check('日足は /api/stocks/{symbol}/history（実データ。getHistory allowMock:false の route）', page.includes('/history?period=') && !page.includes('mock'))
  check('取得時点は応答の Date ヘッダ。読めなければ null（時刻を作らない）', page.includes("r.headers.get('date')") && page.includes('Number.isNaN(at) ? null : at'))
  check('カードの並び: 買う前に書いたこと → 売るときに書いたこと → PriceSincePanel → 数字', (() => {
    const a = page.indexOf('買う前に、あなたが書いたこと'), b = page.indexOf('売るときに書いたこと'), c = page.indexOf('<PriceSincePanel'), d = page.indexOf('まだ売っていません（読み返すのはこれからです）')
    return a > 0 && a < b && b < c && c < d
  })())
  check('言い換え: 「この回は、理由を書いていません」「降りる条件は決めていませんでした」「まだ売っていません（読み返すのはこれからです）」「1つの銘柄を何回かに分けて売ったときは、古い買いから順に対応させています」',
    page.includes('この回は、理由を書いていません') && page.includes('降りる条件は決めていませんでした') && page.includes('まだ売っていません（読み返すのはこれからです）') && page.includes('1つの銘柄を何回かに分けて売ったときは、古い買いから順に対応させています'))
  check('旧文言が無い（見るべきは儲けた額／その後の値動き／保有中（結果はまだ出ていません）／理由が残っていません／決めていなかった／資産（仮想資金）／リセット／仮想資金／総資産／開始時からの増減／$100,000）',
    !/見るべきは儲けた額|その後の値動き|保有中（結果はまだ出ていません）|理由が残っていません|決めていなかった|資産（仮想資金）|リセット|仮想資金|総資産|開始時からの増減|\$100,000/.test(page))
  check('確認文「記録をすべて消しますか？書いた理由も、前に売買したことの記録も、元に戻せません。」', page.includes("confirm('記録をすべて消しますか？書いた理由も、前に売買したことの記録も、元に戻せません。')"))
  // 2026-10-05: 主ボタンは「過去の取引を入れる」1つ。空の状態の /trade は副ボタン（枠線）に下げた（1画面に主ボタン1つ・§6-1）。S-D5（2026-11-17）で副ボタンの面は bg-card から bg-transparent（ピル・ホバーで線が --ink）へ
  check('主ボタン（bg-brand）は 未ログイン画面のログイン＋「過去の取引を入れる」の2回だけ（同時には出ない）', count(page, 'bg-brand ') === 2, String(count(page, 'bg-brand ')))
  // 2026-10-09: /watch のリンクは lib/features.ts の SHOW_AI_WATCH で出し分ける（公開か全面非表示かの二択。規則は scripts/check-watch-reachable.ts）
  check('空の状態: /trade は副ボタン（rounded-full border border-border-input bg-transparent・bg-brand でも bg-card でもない）・文字リンク /watch は {SHOW_AI_WATCH && ( の内側・架空のカードを描かない（見取り図は文字）',
    /href="\/trade"\s+className="[^"]*rounded-full border border-border-input bg-transparent[^"]*"/.test(page) && !/href="\/trade"\s+className="[^"]*bg-(?:brand|card)/.test(page) && page.includes('href="/watch"') && page.includes('{SHOW_AI_WATCH && (') && page.includes('ここに並ぶもの') && page.includes('① あなたが書いた理由'))
  check('1件のとき: 【見立て】の再掲＋「それに気づけたことが、この記録のいちばんの中身です。」＋「ごろ、この記録を実際の株価と並べて読み返せます。」', page.includes("sectionOf(first.entryReason, '見立て')") && page.includes('それに気づけたことが、この記録のいちばんの中身です。') && page.includes('ごろ、この記録を実際の株価と並べて読み返せます。'))
  check('読み込み中の骨組み（aria-busy・animate-pulse）は残す（check-theme の許可リスト）', page.includes('aria-busy="true"') && page.includes('motion-safe:animate-pulse'))
  const bf = stripComments(read('app/review/backfill/page.tsx'))
  check('backfill: 「『振り返り』で、書いたことと株価を並べられます。」・リンク「振り返り →」（段の呼び名。動詞の「振り返る」は使わない）', bf.includes('「振り返り」で、書いたことと株価を並べられます。') && bf.includes('>振り返り →</Link>') && !bf.includes('振り返る →'))
  // S3a「1件のふりかえり」（2026-09-30）: 各カードから /review/[recordId] へ文字リンク1本。中身の検査は scripts/check-review-record.ts
  check('各カードに「この1件をくわしく読み返す →」（/review/[recordId] への文字リンク1本・S3a。詳細は check-review-record.ts）',
    page.includes('この1件をくわしく読み返す →') && page.includes('href={`/review/${recordId}`}') && page.includes("from '@/lib/review/record'") && exists('scripts/check-review-record.ts') && exists('app/review/[recordId]/page.tsx'))
}

console.log('■ ホーム（app/(night)/page.tsx）と DESIGN.md')
{
  // S-D2a（2026-11-16）: ホームの文言は lib/entry/home-text.ts に移り、「5回」は lib/review/patterns.ts の MIN_RECORDS（＝5）から組む。実物が /review にあることは同じ
  const home = stripComments(read('app/(night)/page.tsx'))
  const homeText = stripComments(read('lib/entry/home-text.ts'))
  check('ホームの振り返りの本文（lib/entry/home-text.ts の HOW_BODY.review）に「同じことを${MIN_RECORDS}回書くと、共通するところを1つだけ出します。」（MIN_RECORDS は lib/review/patterns.ts＝5。実物が /review にある）',
    homeText.includes('同じことを${MIN_RECORDS}回書くと、共通するところを1つだけ出します。') && homeText.includes("import { MIN_RECORDS } from '@/lib/review/patterns'") && home.includes('{HOW_BODY.review}') && read('lib/review/patterns.ts').includes('export const MIN_RECORDS = 5'))
  const design = read('DESIGN.md')
  check('DESIGN.md §6-15: 並びが「①書いた理由 → ②そのあとの株価（図）→ ③ずれの1文 → ④損益」・「④ずれのメモは未実装」が無い', design.includes('①書いた理由 → ②そのあとの株価（図）→ ③ずれの1文 → ④損益') && !design.includes('④ 未実装（別スライス）'))
  check('DESIGN.md §6-15: 図の仕様（96px・1系列・凡例なし・縦線は必ず・水平線は条件付き・出所必須）', design.includes('高さ 96px') && design.includes('1系列＝終値だけ') && design.includes('凡例なし') && design.includes('縦線は必ず引く') && design.includes('水平線は条件付き') && design.includes('出所は必須'))
}

console.log('')
console.log(`PASS ${passed} 件 / FAIL ${failed} 件`)
if (failed) process.exit(1)
console.log('すべてPASS')
