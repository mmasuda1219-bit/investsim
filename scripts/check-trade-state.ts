// 「書く」（/trade）の記録ボタンまわりの判定（lib/trade/trade-state.ts）を、組み合わせの表で確かめる（2026-12-04）。
//   $env:PATH = "C:\Program Files\nodejs;$env:PATH"; npx tsx scripts/check-trade-state.ts
//
// 見るもの:
//  - 保有株数の判定は、保有の一覧が読めたとき（held !== null）だけ。ログインしていない人に「保有は0株です」を出さない
//  - 銘柄を選ぶ前・株価の取得中は、株数欄を赤くしない
//  - 押せない理由は1つだけ（銘柄 → 株数 → 必須の問い）。銘柄を選んだのに株価が無いときは出さない（理由は銘柄の面が出す）
//  - 売りの記録が成功した直後（成否が出ている間）は、赤も押せない理由も出さない
//  - 画面（app/trade/page.tsx）がこの関数を使っている
//  - 2026-12-10（出荷S1）: 売買単位（lot）。東証（lot 100）は100の倍数だけ記録できる。ただし売りで記録上の持ち株を
//    全部売るとき（shares === held）は端数でも通す。米国（lot 1）は今までどおり。文は LEGAL.md #10 と一字同じ
// 実ネットワーク不要。

import fs from 'fs'
import path from 'path'
import { BLOCK_BAD_LOT, BLOCK_NO_REASON, BLOCK_NO_SHARES, BLOCK_NO_SYMBOL, lotAllows, tradeState, type TradeState, type TradeStateInput } from '../lib/trade/trade-state'
import { lotOf } from '../lib/market/universe-core'

let passed = 0
let failed = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) { passed++; console.log(`  PASS ${name}`) }
  else { failed++; console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`) }
}

/** 何も問題が無い状態（ログイン済み・銘柄あり・株価あり・米国株＝lot 1・買う・10株・理由あり）。各行はここからの差分で書く */
const BASE: TradeStateInput = { action: 'buy', hasSymbol: true, hasQuote: true, held: 0, shares: 10, lot: 1, reasonOk: true, resultShown: false }
/** 東証の銘柄の売買単位（lotOf から読む。ここに 100 を直書きしない） */
const JP = lotOf('7203.T')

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

  // ── 売買単位（2026-12-10）。JP＝東証（lot 100）──
  ['JP×買う10（100株単位でない）: 記録できない・理由は100株単位の文', { lot: JP, shares: 10 },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_BAD_LOT }],
  ['JP×買う100: 記録できる', { lot: JP, shares: 100 },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['JP×買う150: 記録できない', { lot: JP, shares: 150 },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_BAD_LOT }],
  ['JP×買う300: 記録できる', { lot: JP, shares: 300 },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['JP×保有150×売る150（記録上の持ち株を全部売る）: 端数でも記録できる', { lot: JP, action: 'sell', held: 150, shares: 150 },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['JP×保有150×売る100: 記録できる', { lot: JP, action: 'sell', held: 150, shares: 100 },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['JP×保有150×売る50（全部ではない端数）: 記録できない', { lot: JP, action: 'sell', held: 150, shares: 50 },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_BAD_LOT }],
  ['JP×保有150×買う150（全部売るときの例外は売りだけ）: 記録できない', { lot: JP, action: 'buy', held: 150, shares: 150 },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_BAD_LOT }],
  ['JP×保有150×売る200（100株単位だが保有を超える）: 株数欄の赤・押せない理由は出さない', { lot: JP, action: 'sell', held: 150, shares: 200 },
    { enoughShares: false, sharesShort: true, ready: false, blockReason: null }],
  ['JP×保有100×売る150（端数で保有も超える）: 赤ではなく100株単位の文', { lot: JP, action: 'sell', held: 100, shares: 150 },
    { enoughShares: false, sharesShort: false, ready: false, blockReason: BLOCK_BAD_LOT }],
  ['JP×未ログイン×売る150（保有が分からないので全部かどうか決められない）: 記録できない', { lot: JP, action: 'sell', held: null, shares: 150 },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_BAD_LOT }],
  ['JP×未ログイン×売る100: 記録できる（最終の判定はサーバー）', { lot: JP, action: 'sell', held: null, shares: 100 },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['JP×株数0: 100株単位の文ではなく株数の理由', { lot: JP, shares: 0 },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_NO_SHARES }],
  ['JP×買う10×必須が空: 先に当てはまる100株単位の文だけ', { lot: JP, shares: 10, reasonOk: false },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: BLOCK_BAD_LOT }],
  ['JP×買う10×成否が出ている: 押せない理由は出さない・記録もできない', { lot: JP, shares: 10, resultShown: true },
    { enoughShares: true, sharesShort: false, ready: false, blockReason: null }],
  ['US×買う1（今までどおり）', { lot: 1, shares: 1 },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['US×買う150（今までどおり）', { lot: 1, shares: 150 },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
  ['US×保有5×売る5（今までどおり）', { lot: 1, action: 'sell', held: 5, shares: 5 },
    { enoughShares: true, sharesShort: false, ready: true, blockReason: null }],
]

console.log('■ 組み合わせの表')
for (const [name, diff, want] of ROWS) {
  const got = tradeState({ ...BASE, ...diff })
  const bad = (Object.keys(want) as (keyof Want)[]).filter(k => got[k] !== want[k])
  check(name, bad.length === 0, bad.map(k => `${k}: 期待 ${String(want[k])} 実際 ${String(got[k])}`).join(' / '))
}

// 100株単位の規則そのもの（lotAllows）。画面（tradeState・TradeModal）とサーバー（lib/portfolio/server.ts）の3か所が呼ぶ（2026-12-13 レビュー S1・S2）
console.log('■ lotAllows（売買単位に合っているか。株数が正かどうかは見ない）')
{
  const LOT_ROWS: [string, [number, 'buy' | 'sell', number, number | null], boolean][] = [
    ['米国（lot 1）×買う1', [1, 'buy', 1, 0], true],
    ['米国×買う150', [1, 'buy', 150, null], true],
    ['米国×買う1.5（小数。今までどおり通す）', [1, 'buy', 1.5, 0], true],
    ['米国×売る0.5×保有が分からない', [1, 'sell', 0.5, null], true],
    ['東証（lot 100）×買う100', [JP, 'buy', 100, 0], true],
    ['東証×買う300', [JP, 'buy', 300, null], true],
    ['東証×買う10', [JP, 'buy', 10, 0], false],
    ['東証×買う150', [JP, 'buy', 150, 0], false],
    ['東証×買う100.5（小数）', [JP, 'buy', 100.5, 0], false],
    ['東証×買う150×保有150（全部売るときの例外は売りだけ）', [JP, 'buy', 150, 150], false],
    ['東証×売る100×保有150', [JP, 'sell', 100, 150], true],
    ['東証×売る150×保有150（記録上の持ち株を全部売る）', [JP, 'sell', 150, 150], true],
    ['東証×売る50×保有50（全部売る）', [JP, 'sell', 50, 50], true],
    ['東証×売る100.5×保有100.5（小数の端数を全部売る）', [JP, 'sell', 100.5, 100.5], true],
    ['東証×売る50×保有150（全部ではない端数）', [JP, 'sell', 50, 150], false],
    ['東証×売る150×保有150.5（少しでも違えば全部ではない）', [JP, 'sell', 150, 150.5], false],
    ['東証×売る150×保有が分からない（held === null。全部かどうか決められない）', [JP, 'sell', 150, null], false],
    ['東証×売る100×保有が分からない（100の倍数なので通る）', [JP, 'sell', 100, null], true],
    ['東証×売る150×保有0', [JP, 'sell', 150, 0], false],
    ['東証×株数 NaN', [JP, 'buy', NaN, 0], false],
    ['東証×売る NaN×保有が分からない', [JP, 'sell', NaN, null], false],
  ]
  for (const [name, args, want] of LOT_ROWS) check(`${name} → ${want}`, lotAllows(...args) === want, `実際 ${lotAllows(...args)}`)
  // tradeState は同じ関数を通す: validShares ＝ 株数が正 かつ lotAllows
  let diff = 0
  for (const action of ['buy', 'sell'] as const)
    for (const held of [null, 0, 50, 100, 150, 100.5])
      for (const shares of [NaN, -100, 0, 1, 50, 100, 100.5, 150, 200])
        for (const lot of [1, JP]) {
          const got = tradeState({ ...BASE, action, held, shares, lot }).validShares
          if (got !== (Number.isFinite(shares) && shares > 0 && lotAllows(lot, action, shares, held))) diff++
        }
  check('tradeState の validShares は「株数が正 かつ lotAllows」と一致する（216 通り）', diff === 0, `${diff} 通りが不一致`)
}

console.log('■ 全ての組み合わせで成り立つこと')
{
  const all: TradeStateInput[] = []
  for (const action of ['buy', 'sell'] as const)
    for (const hasSymbol of [false, true])
      for (const hasQuote of [false, true])
        for (const held of [null, 0, 5, 10, 100, 150])
          for (const shares of [NaN, -1, 0, 1, 5, 10, 11, 100, 150, 200])
            for (const lot of [1, JP])
              for (const reasonOk of [false, true])
                for (const resultShown of [false, true]) {
                  if (hasQuote && !hasSymbol) continue // 銘柄を選ばずに株価があることは無い
                  all.push({ action, hasSymbol, hasQuote, held, shares, lot, reasonOk, resultShown })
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
  report('押せない理由は、決めた4文のどれかか null', bad((_, s) => s.blockReason === null || [BLOCK_NO_SYMBOL, BLOCK_NO_SHARES, BLOCK_BAD_LOT, BLOCK_NO_REASON].includes(s.blockReason)))
  // 売買単位（2026-12-10）
  const sellsAll = (i: TradeStateInput) => i.action === 'sell' && i.held !== null && i.held > 0 && i.shares === i.held
  report('lot が 1（米国株）なら、100株単位の文は出ない・結果は lot を足す前と同じ（株数が正なら validShares）',
    bad((i, s) => i.lot !== 1 || (s.blockReason !== BLOCK_BAD_LOT && s.validShares === (Number.isFinite(i.shares) && i.shares > 0))))
  report('lot が 100 で株数が100の倍数でないなら、記録できるのは「記録上の持ち株を全部売る」ときだけ',
    bad((i, s) => !(i.lot === JP && Number.isFinite(i.shares) && i.shares > 0 && i.shares % JP !== 0) || s.ready === (sellsAll(i) && i.hasQuote && i.reasonOk)))
  report('100株単位の文が出るのは、銘柄と株価があり・株数が正で・単位に合わず・全部売るのでもなく・成否が出ていないときだけ',
    bad((i, s) => (s.blockReason === BLOCK_BAD_LOT) === (!i.resultShown && i.hasSymbol && i.hasQuote && Number.isFinite(i.shares) && i.shares > 0 && i.lot > 1 && i.shares % i.lot !== 0 && !sellsAll(i))))
  report('株数欄の赤（保有を超える売り）と100株単位の文は同時に出ない', bad((_, s) => !(s.sharesShort && s.blockReason === BLOCK_BAD_LOT)))
  report('結果は入力だけで決まる（同じ入力で2回呼んで同じ）', bad(i => JSON.stringify(tradeState(i)) === JSON.stringify(tradeState({ ...i }))))
}

console.log('■ 文言と、画面からの使われ方')
{
  check('押せない理由の3文は決めたとおり', BLOCK_NO_SYMBOL === '銘柄を選ぶと記録できます。' && BLOCK_NO_SHARES === '株数を1以上にすると記録できます。'
    && BLOCK_NO_REASON === '必須の問いを埋めると記録できます。理由のない取引は記録しません。')
  // 文の正は docs/design/no-cash-jp-2026-12-10/LEGAL.md #10（一字固定）
  check('100株単位の文は決めたとおり（「日本株は100株単位で記録します（100・200・300…）。」）', BLOCK_BAD_LOT === '日本株は100株単位で記録します（100・200・300…）。')
  check('売買単位は lotOf から（東証 100・米国 1）', JP === 100 && lotOf('AAPL') === 1)
  const page = fs.readFileSync(path.join(process.cwd(), 'app/trade/page.tsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
  check("app/trade/page.tsx は tradeState を lib/trade/trade-state から読み、判定の式を自分で持たない",
    page.includes("import { tradeState } from '@/lib/trade/trade-state'") && page.includes('= tradeState({')
    && !page.includes('held >= sharesNum') && !page.includes('銘柄を選ぶと記録できます') && !page.includes('株数を1以上にすると記録できます') && !page.includes('必須の問いを埋めると記録できます'))
  check('app/trade/page.tsx: 保有は、保有の一覧が読めていないとき null で渡す（0 にしない）',
    page.includes('held: portfolio === null ? null : held'))
  check('app/trade/page.tsx: 売買単位は lotOf(symbol) を tradeState に渡す・株数欄の min と step も同じ値・100株単位の文を自分で持たない',
    page.includes('const lot = lotOf(symbol)') && /shares: sharesNum,\s*lot,/.test(page) && page.includes('min={lot}') && page.includes('step={lot}') && !page.includes('100株単位で記録します'))
  const modal = fs.readFileSync(path.join(process.cwd(), 'components/TradeModal.tsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
  check('components/TradeModal.tsx: 100株単位の文は BLOCK_BAD_LOT を読む（写しを持たない）・単位は lotOf(symbol)・全部売るときの例外がある',
    modal.includes("import { BLOCK_BAD_LOT, lotAllows } from '@/lib/trade/trade-state'") && modal.includes('const lot = lotOf(symbol)') && !modal.includes('100株単位で記録します')
    && modal.includes('min={lot}') && modal.includes('step={lot}') && modal.includes('setError(BLOCK_BAD_LOT)'))
  // 2026-12-13 レビュー S1・S2: 規則は lotAllows の1か所。画面とサーバーが式を自分で持たない
  const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
  const state = strip(fs.readFileSync(path.join(process.cwd(), 'lib/trade/trade-state.ts'), 'utf8'))
  const server = strip(fs.readFileSync(path.join(process.cwd(), 'lib/portfolio/server.ts'), 'utf8'))
  check('100株単位の式（% lot・% i.lot）は lib/trade/trade-state.ts の lotAllows の中に1回だけ',
    (state.match(/%\s*(?:i\.)?lot\b/g) ?? []).length === 1 && state.includes('const lotOk = lotAllows(i.lot, i.action, i.shares, i.held)'))
  check('TradeModal は lotAllows を呼ぶ（保有が読めていないときは null で渡す）・式を自分で持たない',
    modal.includes("import { BLOCK_BAD_LOT, lotAllows } from '@/lib/trade/trade-state'") && modal.includes('if (!lotAllows(lot, action, shares, portfolio !== null ? heldShares : null)) {')
    && !/%\s*lot\b/.test(modal) && !modal.includes('shares === heldShares'))
  check('lib/portfolio/server.ts は lotAllows を呼ぶ（先に持ち株なしで見て、要るときだけ読む）・式を自分で持たない',
    server.includes("import { lotAllows } from '@/lib/trade/trade-state'") && server.includes('if (lotAllows(lot, input.action, input.shares, null)) return true')
    && server.includes('return lotAllows(lot, input.action, input.shares, held ?? null)') && !/%\s*lot\b/.test(server) && !server.includes('held === input.shares'))
  const lib = fs.readFileSync(path.join(process.cwd(), 'lib/trade/trade-state.ts'), 'utf8')
  check('lib/trade/trade-state.ts は純粋（react・fetch・Date・Math.random を使わない）', !/from 'react'|fetch\(|new Date|Date\.now|Math\.random|useState|useEffect/.test(lib))
}

console.log('')
console.log(`PASS ${passed} 件 / FAIL ${failed} 件`)
if (failed) process.exit(1)
console.log('すべてPASS')
