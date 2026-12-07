// 「書く」（/trade）の記録ボタンまわりの判定（lib/trade/trade-state.ts）を、組み合わせの表で確かめる（2026-12-04）。
//   $env:PATH = "C:\Program Files\nodejs;$env:PATH"; npx tsx scripts/check-trade-state.ts
//
// 見るもの:
//  - 保有株数の判定は、保有の一覧が読めたとき（held !== null）だけ。ログインしていない人に「保有は0株です」を出さない
//  - 銘柄を選ぶ前・株価の取得中は、株数欄を赤くしない
//  - 押せない理由は1つだけ（銘柄 → 株数 → 必須の問い）。銘柄を選んだのに株価が無いときは出さない（理由は銘柄の面が出す）
//  - 売りの記録が成功した直後（成否が出ている間）は、赤も押せない理由も出さない
//  - 画面（app/trade/page.tsx）がこの関数を使っている
// 実ネットワーク不要。

import fs from 'fs'
import path from 'path'
import { BLOCK_NO_REASON, BLOCK_NO_SHARES, BLOCK_NO_SYMBOL, tradeState, type TradeState, type TradeStateInput } from '../lib/trade/trade-state'

let passed = 0
let failed = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) { passed++; console.log(`  PASS ${name}`) }
  else { failed++; console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`) }
}

/** 何も問題が無い状態（ログイン済み・銘柄あり・株価あり・買う・10株・理由あり）。各行はここからの差分で書く */
const BASE: TradeStateInput = { action: 'buy', hasSymbol: true, hasQuote: true, held: 0, shares: 10, reasonOk: true, resultShown: false }

type Want = Pick<TradeState, 'enoughShares' | 'sharesShort' | 'ready' | 'blockReason'>
const ROWS: [string, Partial<TradeStateInput>, Want][] = [
  ['ログイン×銘柄あり×買う10（問題なし）', {},
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['未ログイン×買う', { held: null },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['未ログイン×売る（保有が分からないので足りている扱い・赤を出さない）', { held: null, action: 'sell' },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['未ログイン×銘柄なし×売る', { held: null, action: 'sell', hasSymbol: false, hasQuote: false },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_SYMBOL }],
  ['ログイン×銘柄なし×売る（銘柄を選ぶ前に赤くしない）', { action: 'sell', hasSymbol: false, hasQuote: false, held: 0 },
    { enoughShares: false, sharesShort: false, ready: false, blockReason: BLOCK_NO_SYMBOL }],
  ['ログイン×銘柄なし×買う', { hasSymbol: false, hasQuote: false },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_SYMBOL }],
  ['ログイン×保有5×売る10（赤を出す・押せない理由は出さない）', { action: 'sell', held: 5 },
    { enoughShares: false, sharesShort: true, ready: false, blockReason: null }],
  ['ログイン×保有0×売る10', { action: 'sell', held: 0 },
    { enoughShares: false, sharesShort: true, ready: false, blockReason: null }],
  ['ログイン×保有10×売る10（ちょうど）', { action: 'sell', held: 10 },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['ログイン×保有10×売る11', { action: 'sell', held: 10, shares: 11 },
    { enoughShares: false, sharesShort: true, ready: false, blockReason: null }],
  ['取得中×買う（銘柄は選んだ・株価はまだ。押せない理由は出さない）', { hasQuote: false },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: null }],
  ['取得中×売る×保有5×売る10（取得中は赤くしない）', { hasQuote: false, action: 'sell', held: 5 },
    { enoughShares: false, sharesShort: false, ready: false, blockReason: null }],
  ['株数0', { shares: 0 },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_SHARES }],
  ['株数が空（NaN）', { shares: NaN },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_SHARES }],
  ['株数がマイナス', { shares: -3 },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_SHARES }],
  ['株数0×売る×保有5（赤ではなく株数の理由）', { shares: 0, action: 'sell', held: 5 },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_SHARES }],
  ['必須が空', { reasonOk: false },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_REASON }],
  ['株数0×必須が空（先に当てはまる株数の理由だけ）', { shares: 0, reasonOk: false },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_SHARES }],
  ['銘柄なし×株数0×必須が空（先に当てはまる銘柄の理由だけ）', { hasSymbol: false, hasQuote: false, shares: 0, reasonOk: false },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_SYMBOL }],
  ['保有5×売る10×必須が空（株数欄の赤と、必須の理由の両方）', { action: 'sell', held: 5, reasonOk: false },
    { enoughShares: false, sharesShort: true, ready: false, blockReason: BLOCK_NO_REASON }],
  ['売りの記録が成功した直後（保有0・売る10・必須は空に戻る・成否が出ている）: 赤も押せない理由も出さない',
    { action: 'sell', held: 0, reasonOk: false, resultShown: true },
    { enoughShares: false, sharesShort: false, ready: false, blockReason: null }],
  ['その成否を消したあと: 赤と理由が戻る', { action: 'sell', held: 0, reasonOk: false, resultShown: false },
    { enoughShares: false, sharesShort: true, ready: false, blockReason: BLOCK_NO_REASON }],
  ['記録が断られた直後（成否が出ている・入力は残る）: ボタンは押せるまま', { resultShown: true },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
]

console.log('■ 組み合わせの表')
for (const [name, diff, want] of ROWS) {
  const got = tradeState({ ...BASE, ...diff })
  const bad = (Object.keys(want) as (keyof Want)[]).filter(k => got[k] !== want[k])
  check(name, bad.length === 0, bad.map(k => `${k}: 期待 ${String(want[k])} 実際 ${String(got[k])}`).join(' / '))
}

console.log('■ 全ての組み合わせで成り立つこと')
{
  const all: TradeStateInput[] = []
  for (const action of ['buy', 'sell'] as const)
    for (const hasSymbol of [false, true])
      for (const hasQuote of [false, true])
        for (const held of [null, 0, 5, 10])
          for (const shares of [NaN, -1, 0, 1, 5, 10, 11])
            for (const reasonOk of [false, true])
              for (const resultShown of [false, true]) {
                if (hasQuote && !hasSymbol) continue // 銘柄を選ばずに株価があることは無い
                all.push({ action, hasSymbol, hasQuote, held, shares, reasonOk, resultShown })
              }
  const show = (i: TradeStateInput) => JSON.stringify(i)
  const bad = (pred: (i: TradeStateInput, s: TradeState) => boolean) => all.filter(i => !pred(i, tradeState(i)))
  const report = (name: string, b: TradeStateInput[]) => check(`${name}（${all.length} 通り）`, b.length === 0, b.slice(0, 3).map(show).join(' / '))

  report('保有が読めていない（held === null）なら、株数欄を赤くしない・足りている扱い', bad((i, s) => i.held !== null || (!s.sharesShort && s.enoughShares)))
  report('買うときは、株数欄を赤くしない', bad((i, s) => i.action !== 'buy' || !s.sharesShort))
  report('株価が無い（銘柄を選ぶ前・取得中・失敗）なら、株数欄を赤くしない・記録できない', bad((i, s) => i.hasQuote || (!s.sharesShort && !s.ready)))
  report('銘柄を選んだのに株価が無いときは、押せない理由を出さない（「銘柄を選ぶと…」と言わない）', bad((i, s) => !(i.hasSymbol && !i.hasQuote) || s.blockReason === null))
  report('成否が出ている間は、赤も押せない理由も出さない', bad((i, s) => !i.resultShown || (!s.sharesShort && s.blockReason === null)))
  report('記録できる状態なら、赤も押せない理由も無い', bad((_, s) => !s.ready || (!s.sharesShort && s.blockReason === null)))
  report('記録できず成否も出ていないなら、理由がどこかに出ている（押せない理由・株数欄の赤・銘柄の面のどれか）',
    bad((i, s) => s.ready || i.resultShown || s.blockReason !== null || s.sharesShort || (i.hasSymbol && !i.hasQuote)))
  report('押せない理由は、決めた3文のどれかか null', bad((_, s) => s.blockReason === null || [BLOCK_NO_SYMBOL, BLOCK_NO_SHARES, BLOCK_NO_REASON].includes(s.blockReason)))
  report('結果は入力だけで決まる（同じ入力で2回呼んで同じ）', bad(i => JSON.stringify(tradeState(i)) === JSON.stringify(tradeState({ ...i }))))
}

console.log('■ 文言と、画面からの使われ方')
{
  check('押せない理由の3文は決めたとおり', BLOCK_NO_SYMBOL === '銘柄を選ぶと記録できます。' && BLOCK_NO_SHARES === '株数を1以上にすると記録できます。'
    && BLOCK_NO_REASON === '必須の問いを埋めると記録できます。理由のない取引は記録しません。')
  const page = fs.readFileSync(path.join(process.cwd(), 'app/trade/page.tsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
  check("app/trade/page.tsx は tradeState を lib/trade/trade-state から読み、判定の式を自分で持たない",
    page.includes("import { tradeState } from '@/lib/trade/trade-state'") && page.includes('= tradeState({')
    && !page.includes('held >= sharesNum') && !page.includes('銘柄を選ぶと記録できます') && !page.includes('株数を1以上にすると記録できます') && !page.includes('必須の問いを埋めると記録できます'))
  check('app/trade/page.tsx: 保有は、保有の一覧が読めていないとき null で渡す（0 にしない）',
    page.includes('held: portfolio === null ? null : held'))
  const lib = fs.readFileSync(path.join(process.cwd(), 'lib/trade/trade-state.ts'), 'utf8')
  check('lib/trade/trade-state.ts は純粋（react・fetch・Date・Math.random を使わない）', !/from 'react'|fetch\(|new Date|Date\.now|Math\.random|useState|useEffect/.test(lib))
}

console.log('')
console.log(`PASS ${passed} 件 / FAIL ${failed} 件`)
if (failed) process.exit(1)
console.log('すべてPASS')
