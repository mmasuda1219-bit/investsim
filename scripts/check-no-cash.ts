// 出荷S1「練習の売買から残高をなくす」の検査（2026-12-10 オーナー決定・DECISIONS.md 同日）。ネットワーク不要。
//   export PATH="/c/Program Files/nodejs:$PATH"; npx tsx scripts/check-no-cash.ts
//
// 正は docs/design/no-cash-jp-2026-12-10/PLAN.md と LEGAL.md。見るもの:
//  (1) supabase/migrations/0011_trade_without_cash.sql: record_practice_trade を定義し、引数は 0006 の execute_trade と同じ7つ、
//      戻り値に cash が無く、関数の本文に cash が出てこない。execute_trade・reset_portfolio・record_past_trade を定義し直さず、
//      表・列を変えない（create or replace function と revoke・grant だけ＝何度貼っても同じ結果）。
//      実行の権限は public・anon・authenticated から外し、service_role にだけ付ける（2026-12-13 レビュー W4）。security definer にしない
//  (2) lib/portfolio/server.ts: record_practice_trade を呼び、execute_trade を呼ばない。cash を読まない・返さない。
//      100株単位は lotOf で先に見て bad_lot を返す。TradeErrorCode に 'insufficient_cash' を残してある（凍結中の route が比べる）
//  (3) lib/portfolio.ts: Portfolio に cash が無い・INITIAL_CASH・getPortfolioValue が無い
//  (4) lib/market/universe-core.ts: marketOfSymbol・lotOf・formatPrice・quoteSourceNote の出力
//  (5) 株価の取得元: types の StockQuote.source と、lib/market/index.ts の getQuote が実際に答えた経路の名前を入れること。
//      株価の時点（lastUpdated）に、取得した時刻（new Date()・Date.now()）を入れない（2026-12-13 レビュー W1）
//  (6) 画面: TradeModal の法務の2文が /trade と一字同じ・残高の行が無い・金額は formatPrice
//  (7) app・components・lib に「仮想資金」「仮想の資金」「残高」「$100,000」「INITIAL_CASH」が残っていない
//      （試算・AI の資金・凍結中の場所は ALLOW_DIR、それ以外で残してよい行は ALLOW_LINE に1行ずつ理由つきで挙げる）

import fs from 'fs'
import path from 'path'
import {
  formatPrice, lotOf, marketOfSymbol, quoteSourceNote, JP_DELAY_NOTE, QUOTE_TIME_UNKNOWN,
} from '../lib/market/universe-core'

let passed = 0
let failed = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) { passed++; console.log(`  PASS ${name}`) }
  else { failed++; console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`) }
}

const ROOT = process.cwd()
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
/** TS・CSS の注釈を落とす（注釈に書いた語を「使っている」と誤検知しないため）。ブロック注釈は改行だけ残す＝行の番号がずれない */
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).replace(/(^|\s)\/\/[^\n]*/g, '$1')
/** SQL の注釈を落とす（-- の行と、ブロック注釈） */
const stripSql = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[^\n]*/g, '')
const count = (s: string, sub: string) => s.split(sub).length - 1

/** create or replace function public.NAME( … ) の引数（名前と型）を順に取る */
function argsOf(sql: string, name: string): string[] | null {
  const m = new RegExp(`create or replace function public\\.${name}\\s*\\(([^)]*)\\)`, 'i').exec(sql)
  if (!m) return null
  return m[1].split(',').map(a => a.trim().replace(/\s+/g, ' ')).filter(Boolean)
}

console.log('(1) migration 0011')
{
  const F = 'supabase/migrations/0011_trade_without_cash.sql'
  const exists = fs.existsSync(path.join(ROOT, F))
  check(`${F} がある`, exists)
  const raw = exists ? read(F) : ''
  const sql = stripSql(raw)
  const sql6 = stripSql(read('supabase/migrations/0006_execute_trade.sql'))

  const a11 = argsOf(sql, 'record_practice_trade')
  const a6 = argsOf(sql6, 'execute_trade')
  check('record_practice_trade を create or replace function で定義している', a11 !== null)
  check('引数は 0006 の execute_trade と同じ7つ（名前・型・順）', a11 !== null && a6 !== null && a11.length === 7 && JSON.stringify(a11) === JSON.stringify(a6),
    `0011=${JSON.stringify(a11)} 0006=${JSON.stringify(a6)}`)
  const ret = /returns table \(([^)]*)\)/i.exec(sql)?.[1].replace(/\s+/g, ' ').trim() ?? ''
  check('戻り値は (ok boolean, error_code text, positions jsonb, trade_id uuid)＝cash を返さない', ret === 'ok boolean, error_code text, positions jsonb, trade_id uuid', ret)
  const body = /\$\$([\s\S]*?)\$\$/.exec(sql)?.[1] ?? ''
  check('関数の本文がある（$$ … $$）', body.length > 200)
  check('関数の本文に cash が出てこない（注釈を除く）', body.length > 0 && !/cash/i.test(body))
  check('注釈を除いたファイル全体にも cash が出てこない', !/cash/i.test(sql))
  check('行ロック（for update）・加重平均の取得単価・全部売ったら持ち株から消す、を残している',
    /for update/i.test(body) && body.includes("* (v_elem->>'shares')::numeric") && body.includes('+ p_price * p_shares) / v_shares') && body.includes('v_positions := v_positions - v_idx;'))
  check("返す誤りは 'bad_input' と 'insufficient_shares' だけ", (() => {
    const codes = [...new Set([...body.matchAll(/'([a-z_]+)'::text/g)].map(m => m[1]))].sort()
    return JSON.stringify(codes) === JSON.stringify(['bad_input', 'insufficient_shares'])
  })())
  check('誤った入力は、表に書く前に返す（bad_input の return が最初の insert より前）',
    body.indexOf("'bad_input'") > 0 && body.indexOf("'bad_input'") < body.search(/insert into/i))
  check('update は positions と updated_at だけ', /update public\.portfolios\s+set positions = v_positions, updated_at = now\(\)\s+where user_id = p_user_id;/.test(body))
  check('持ち株の行を作る insert … on conflict (user_id) do nothing を残している', /insert into public\.portfolios \(user_id\) values \(p_user_id\)\s+on conflict \(user_id\) do nothing;/.test(body))
  check('取引の記録は trades に1行（source は列を指定しない＝既定値の practice）', /insert into public\.trades \(user_id, symbol, name, action, shares, price, reason\)/.test(body))
  check('100株単位の判定を SQL に入れていない（.T・% 100・mod が本文に無い）', !/\.T\b|%\s*100|\bmod\s*\(/i.test(body))
  const defined = [...sql.matchAll(/create(?: or replace)? function\s+(?:public\.)?(\w+)/gi)].map(m => m[1])
  check('定義する関数は record_practice_trade の1つだけ（execute_trade・reset_portfolio・record_past_trade を定義し直さない）',
    JSON.stringify(defined) === JSON.stringify(['record_practice_trade']), defined.join(', '))
  check('表・列・データに触らない（alter・drop・create table・delete・truncate が無い）＝何度貼っても同じ結果',
    !/\balter\b|\bdrop\b|create table|\bdelete\b|\btruncate\b/i.test(sql))
  // 2026-12-13 レビュー W4: 呼べるのは管理用の鍵（service_role）だけ。引数の型は定義と同じ7つ
  {
    const types = (a11 ?? []).map(a => a.split(' ')[1]).join(', ')
    const SIG = `public.record_practice_trade(${types})`
    const tail = sql.slice(sql.lastIndexOf('$$'))
    check('権限: 関数の定義より後で、public・anon・authenticated から実行の権限を外している（引数の型は定義と同じ7つ）',
      types === 'uuid, text, text, text, numeric, numeric, text' && tail.includes(`revoke execute on function ${SIG} from public, anon, authenticated;`), SIG)
    check('権限: service_role にだけ実行の権限を付けている', tail.includes(`grant execute on function ${SIG} to service_role;`)
      && (sql.match(/\bgrant\b/gi) ?? []).length === 1 && (sql.match(/\brevoke\b/gi) ?? []).length === 1 && !/grant[^;]*\b(?:anon|authenticated|public)\b/i.test(sql.replace(/public\.record_practice_trade/g, '')))
    check('権限: security definer にしない（呼んだ人の権限で動く。RLS を素通りさせない）', !/security definer/i.test(sql))
    check('冒頭の注釈に、古い版に戻したときの断り（その間の売買は残高に反映されていない）がある', raw.includes('古い版に戻した場合') && raw.includes('反映されていない'))
  }
  check('冒頭の注釈に、2段で進める理由と貼る手順がある', raw.includes('なぜ2段') && raw.includes('貼る手順') && raw.includes('0006') && raw.includes('0007'))
  check('0006 の execute_trade・reset_portfolio はファイルに残っている（0011 で消していない）',
    argsOf(sql6, 'execute_trade') !== null && /create or replace function public\.reset_portfolio/.test(sql6))
}

console.log('(2) lib/portfolio/server.ts')
{
  const sv = strip(read('lib/portfolio/server.ts'))
  check("rpc('record_practice_trade', …) を呼ぶ", sv.includes("client.rpc('record_practice_trade', {"))
  check('execute_trade を呼ばない（名前が注釈の外に無い）', !sv.includes('execute_trade'))
  check('cash を読まない・返さない（cash・INITIAL_CASH が注釈の外に無い。型の insufficient_cash を除く）', !/cash/i.test(sv.split("'insufficient_cash'").join('')))
  check("portfolios は positions だけを読む（select('positions')）", sv.includes("select('positions')") && !sv.includes("select('cash"))
  check("TradeErrorCode に 'insufficient_cash' を残し（凍結中の route が比べる）、'bad_lot' を足した", (() => {
    const t = /export type TradeErrorCode =([\s\S]*?)export type ExecuteResult/.exec(sv)?.[1] ?? ''
    return ["'insufficient_cash'", "'insufficient_shares'", "'bad_input'", "'bad_lot'"].every(c => t.includes(c))
  })())
  check('100株単位は lotOf（lib/market/universe-core）で、rpc より前に見て bad_lot を返す',
    sv.includes("import { lotOf } from '@/lib/market/universe-core'") && sv.includes("return { ok: false, code: 'bad_lot' }")
    && sv.indexOf("code: 'bad_lot'") < sv.indexOf("client.rpc('record_practice_trade'"))
  check('100株単位の例外: 売りで記録上の持ち株を全部売るときは通す（規則は lib/trade/trade-state.ts の lotAllows。動きは scripts/check-trade-state.ts）',
    sv.includes("import { lotAllows } from '@/lib/trade/trade-state'") && sv.includes("if (input.action !== 'sell') return false") && sv.includes('return lotAllows(lot, input.action, input.shares, held ?? null)'))
  check('過去の取引の記録（recordPastTrade）には100株単位を課さない（関数の中で lotOk・lotOf を呼ばない）', (() => {
    const i = sv.indexOf('export async function recordPastTrade')
    const j = sv.indexOf('export async function removePastTrade')
    return i > 0 && j > i && !/lotOk|lotOf/.test(sv.slice(i, j))
  })())
  check('resetPortfolio は getPortfolio で読み直して返す（空の形を作らない）', /rpc\('reset_portfolio'[\s\S]*?return getPortfolio\(userId\)/.test(sv) && !sv.includes('positions: [], trades: []'))
  const route = read('app/api/portfolio/trade/route.ts')
  check("凍結中の app/api/portfolio/trade/route.ts は 'insufficient_cash' と比べている（だから型から消さない）", route.includes("result.code === 'insufficient_cash'"))
}

console.log('(3) lib/portfolio.ts')
{
  const pf = strip(read('lib/portfolio.ts'))
  const iface = /export interface Portfolio \{([\s\S]*?)\}/.exec(pf)?.[1] ?? ''
  check('Portfolio は positions と trades だけ（cash が無い）', iface.includes('positions: Position[]') && iface.includes('trades: Trade[]') && !/cash/.test(iface))
  check('INITIAL_CASH・getPortfolioValue・cash が注釈の外に無い', !pf.includes('INITIAL_CASH') && !pf.includes('getPortfolioValue') && !/cash/i.test(pf))
}

console.log('(4) 通貨・単元・株価の表示（lib/market/universe-core.ts）')
{
  const eq = (name: string, got: unknown, want: unknown) => check(`${name} → ${String(want)}`, got === want, `実際 ${String(got)}`)
  eq("marketOfSymbol('AAPL')", marketOfSymbol('AAPL'), 'US')
  eq("marketOfSymbol('7203.T')", marketOfSymbol('7203.T'), 'JP')
  eq("marketOfSymbol(' 7203.t ')（表記ゆれ）", marketOfSymbol(' 7203.t '), 'JP')
  eq("marketOfSymbol('BRK-B')", marketOfSymbol('BRK-B'), 'US')
  eq("marketOfSymbol('T')（AT&T。.T で終わらない）", marketOfSymbol('T'), 'US')
  eq("marketOfSymbol('')（銘柄を選ぶ前）", marketOfSymbol(''), 'US')
  eq("lotOf('AAPL')", lotOf('AAPL'), 1)
  eq("lotOf('7203.T')", lotOf('7203.T'), 100)
  eq("lotOf('')", lotOf(''), 1)
  eq("formatPrice('AAPL', 189.5)", formatPrice('AAPL', 189.5), '$189.50')
  eq("formatPrice('AAPL', 1234567.891)", formatPrice('AAPL', 1234567.891), '$1,234,567.89')
  eq("formatPrice('7203.T', 3373)", formatPrice('7203.T', 3373), '¥3,373')
  eq("formatPrice('7203.T', 3373.5)（0.1円刻みを丸めない）", formatPrice('7203.T', 3373.5), '¥3,373.5')
  eq("formatPrice('7203.T', 337300)", formatPrice('7203.T', 337300), '¥337,300')
  eq("formatPrice('AAPL', -12.3)（負は U+2212 を記号の前に）", formatPrice('AAPL', -12.3), '−$12.30')
  eq("formatPrice('AAPL', 0)", formatPrice('AAPL', 0), '$0.00')

  // 出どころと時点（R8）。2026-12-10 14:32 JST ＝ 05:32 UTC
  const AT = '2026-12-10T05:32:00.000Z'
  eq('quoteSourceNote（米国・Yahoo）', quoteSourceNote({ symbol: 'AAPL', source: 'Yahoo Finance', lastUpdated: AT }), 'Yahoo Finance・12/10 14:32 時点（日本時間）')
  eq('quoteSourceNote（東証は遅れの断りを足す）', quoteSourceNote({ symbol: '7203.T', source: 'Yahoo Finance', lastUpdated: AT }), 'Yahoo Finance・12/10 14:32 時点（日本時間）・東証の値は約20分遅れです')
  eq('quoteSourceNote（取得元が分からなければ名前を出さない）', quoteSourceNote({ symbol: 'AAPL', lastUpdated: AT }), '12/10 14:32 時点（日本時間）')
  eq('quoteSourceNote（取得元が空白だけ）', quoteSourceNote({ symbol: 'AAPL', source: '  ', lastUpdated: AT }), '12/10 14:32 時点（日本時間）')
  eq('quoteSourceNote（時刻が読めない）', quoteSourceNote({ symbol: 'AAPL', source: 'Yahoo Finance', lastUpdated: 'x' }), 'Yahoo Finance・時点が分かりません')
  eq('quoteSourceNote（時刻が無い・東証）', quoteSourceNote({ symbol: '7203.T', source: 'Yahoo Finance' }), 'Yahoo Finance・時点が分かりません・東証の値は約20分遅れです')
  eq('quoteSourceNote（日付をまたぐ: 15:02 UTC ＝ 翌日 00:02 JST）', quoteSourceNote({ symbol: 'AAPL', source: 'Yahoo Finance', lastUpdated: '2026-12-10T15:02:00.000Z' }), 'Yahoo Finance・12/11 00:02 時点（日本時間）')
  check('文の定数（「東証の値は約20分遅れです」「時点が分かりません」）', JP_DELAY_NOTE === '東証の値は約20分遅れです' && QUOTE_TIME_UNKNOWN === '時点が分かりません')
  const core = strip(read('lib/market/universe-core.ts'))
  check('universe-core.ts は今の時刻を作らない（Date.now・引数なしの new Date() が無い）', !/Date\.now|new Date\(\)/.test(core))
}

console.log('(5) 株価の取得元（StockQuote.source）')
{
  const types = strip(read('types/index.ts'))
  const q = /export interface StockQuote \{([\s\S]*?)\n\}/.exec(types)?.[1] ?? ''
  check('types/index.ts: StockQuote に source?: string', /\bsource\?: string\b/.test(q))
  const mk = strip(read('lib/market/index.ts'))
  const gq = mk.slice(mk.indexOf('export async function getQuote'), mk.indexOf('export async function getHistory'))
  check("getQuote: yahoo2・yahoodirect は 'Yahoo Finance'、Twelve Data は 'Twelve Data' を入れる（実際に答えた経路の名前）",
    mk.includes("const SOURCE_YAHOO = 'Yahoo Finance'") && mk.includes("const SOURCE_TWELVE_DATA = 'Twelve Data'")
    && gq.includes('return { ...(await yf2GetQuote(symbol)), source: SOURCE_YAHOO }') && gq.includes('return { ...(await yfDirectGetQuote(symbol)), source: SOURCE_YAHOO }')
    && gq.includes('return { ...(await twelveDataGetQuote(symbol)), source: SOURCE_TWELVE_DATA }'))
  check('getQuote: 開発用の仮の値（mock）には取得元の名前を付けない', gq.includes('return mockGetQuote(symbol)') && count(gq, 'source:') === 3)
  // 2026-12-13 レビュー W1: 株価の時点に、取得した時刻を入れない（読めないときは ''。画面は「時点が分かりません」と書く）。
  // mock は開発用の仮の値で、/api/stocks（allowMock:false）からは返らないので見ない
  for (const f of ['lib/market/providers/yahoo2.ts', 'lib/market/providers/yahoodirect.ts', 'lib/market/providers/twelvedata.ts', 'lib/market/providers/jquants.ts']) {
    const src = strip(read(f))
    const lines = src.split('\n').filter(l => /\blastUpdated\s*:/.test(l))
    const bad = lines.filter(l => /new Date\(\)|Date\.now\(\)/.test(l))
    check(`${f}: lastUpdated に new Date()・Date.now() を入れない（${lines.length} か所）`, lines.length > 0 && bad.length === 0, bad.map(l => l.trim()).join(' / '))
  }
  {
    const y2 = strip(read('lib/market/providers/yahoo2.ts'))
    const fn = /function quoteTimeIso\(t: unknown\): string \{([\s\S]*?)\n\}/.exec(y2)?.[1] ?? ''
    check("yahoo2: 株価の時点は quoteTimeIso（読めないときは ''。いまの時刻で埋めない）で、古い toIso は残っていない",
      fn.includes("if (!t) return ''") && fn.includes("? '' : d.toISOString()") && !/new Date\(\)|Date\.now/.test(fn) && !/\btoIso\(/.test(y2)
      && (y2.match(/lastUpdated: quoteTimeIso\(/g) ?? []).length === 2)
    check("twelvedata: 株価の時点は ''（応答の時点の欄を実物で確かめていないので読まない）", /lastUpdated:\s*'',/.test(strip(read('lib/market/providers/twelvedata.ts'))))
    check("時点が '' のとき、画面の1行は「時点が分かりません」", quoteSourceNote({ symbol: 'AAPL', source: 'Twelve Data', lastUpdated: '' }) === 'Twelve Data・時点が分かりません')
    const rv = strip(read('app/review/page.tsx'))
    const quotes = rv.slice(rv.indexOf('fetch(`/api/stocks/${symbol}`)'), rv.indexOf('setLoadingPrices(false)'))
    check('/review: 持ち株の株価の時点は lastUpdated だけ（読めなければ null＝取得した時刻で埋めない）', quotes.includes('Number.isNaN(at) ? null : at') && !/Date\.now\(\)|new Date\(\)/.test(quotes))
    check('/review: 東証の銘柄の株価が出ているときは、時点の行に遅れの断り（JP_DELAY_NOTE）を添える',
      rv.includes("marketOfSymbol(pos.symbol) === 'JP' && prices[pos.symbol] !== undefined") && rv.includes('hasJpPrice ? JP_DELAY_NOTE : null') && rv.includes('{!loadingPrices && quoteNote && ('))
  }
  const api = read('app/api/stocks/[symbol]/route.ts')
  check('app/api/stocks/[symbol]/route.ts は ...quote を広げて返す（source がそのまま画面に届く。route は変えていない）', api.includes('...quote,') && api.includes('allowMock: false'))
}

console.log('(6) 画面')
{
  const LEGAL_1 = '実際のお金が動かない練習の記録で、実際の証券口座・決済とは一切連携しません。'
  const LEGAL_2 = 'このページは特定の銘柄の売買を推奨するものではありません。'
  const trade = strip(read('app/trade/page.tsx'))
  const modal = strip(read('components/TradeModal.tsx'))
  check('/trade と TradeModal の法務の2文が一字同じで、それぞれ1回ずつ', [trade, modal].every(s => count(s, LEGAL_1) === 1 && count(s, LEGAL_2) === 1))
  {
    const i = modal.indexOf(LEGAL_1)
    const pOpen = modal.lastIndexOf('<p className="', i)
    const cls = /^<p className="([^"]*)">/.exec(modal.slice(pOpen))?.[1] ?? ''
    check('TradeModal: 法務の2文は 12px（text-caption）・--ink-2・窓のいちばん下（記録ボタンより後）・畳まない',
      cls.split(' ').includes('text-caption') && cls.split(' ').includes('text-ink-2') && i > modal.lastIndexOf('売りを記録する') && !/<details|opacity-|aria-hidden/.test(modal), cls)
  }
  check('TradeModal: 残高・手数料の行が無い（cash・残高・手数料・無料・formatCurrency）', !/cash|残高|手数料|無料|formatCurrency/.test(modal))
  check('TradeModal: 見出しは「{symbol} の買い／売りを記録」・「株価×株数」・「記録上の持ち株」・完了の文・「振り返り」',
    modal.includes("{symbol} の{action === 'buy' ? '買い' : '売り'}を記録") && modal.includes('>株価×株数</span>') && modal.includes('>記録上の持ち株</span>')
    && modal.includes('記録しました。書いた理由も一緒に残っています。') && modal.includes('あとで「振り返り」で、') && !/購入|売却|取引完了|「読み返す」|>合計<|>保有株数</.test(modal))
  check('TradeModal: 金額は formatPrice(symbol, …)（$ を直書きしない）', modal.includes('formatPrice(symbol, price)') && modal.includes('formatPrice(symbol, total)') && !modal.includes("currency: 'USD'"))
  const btn = strip(read('components/TradeButton.tsx'))
  check('TradeButton: 「▲ 買いを記録／▼ 売りを記録」', btn.includes("{a === 'buy' ? '▲ 買いを記録' : '▼ 売りを記録'}"))
  const stock = strip(read('app/stocks/[symbol]/page.tsx'))
  check('/stocks/[symbol]: 「このページからの記録もできません。」（「売買もできません」でない）', stock.includes('このページからの記録もできません。') && !stock.includes('このページからの売買もできません。'))
  const bf = strip(read('app/review/backfill/page.tsx')).replace(/\s+/g, '')
  check('/review/backfill: 「「書く」の記録上の持ち株を動かしません」「実際にやった取引の記録としてだけ残ります。」・値段は formatPrice(t.symbol, …)・100株単位を課さない',
    bf.includes('ここで入れた記録は<strongclassName="text-ink-2">「書く」の記録上の持ち株を動かしません</strong>。実際にやった取引の記録としてだけ残ります。')
    && bf.includes('formatPrice(t.symbol,t.price)') && !/lotOf|BLOCK_BAD_LOT|100株単位/.test(bf))
  const sim = strip(read('app/simulate/page.tsx'))
  check('/simulate: 「初期資金（試算用の仮の金額・USD）」「…で試算」（試算の条件であって残高ではないと分かる言い方）',
    sim.includes('初期資金（試算用の仮の金額・USD）') && sim.includes('} で試算') && !sim.includes('初期資本（USD）') && !sim.includes('からスタート'))
  const replay = strip(read('components/watch/replay/ProcessReplay.tsx'))
  check('ProcessReplay: 免責の写しを持たず DISCLAIMER_TEXT を import する', replay.includes("import { DISCLAIMER_TEXT } from '@/components/ui/Disclaimer'") && !replay.includes('InvestSimは'))
  const layout = strip(read('app/layout.tsx'))
  check('app/layout.tsx: SITE_DESC は新しい文', layout.includes("'買う理由を書いて残し、あとで実際の株価と読み返す練習場。売買は記録するだけで、実際のお金は1円も動きません。'"))
  const privacy = read('app/privacy/page.tsx')
  check('/privacy 118行は S3 まで変えない（「仮想の資金の残高と持ち株」のまま）', privacy.includes('<strong>仮想の資金の残高と持ち株</strong>（実際のお金ではありません）'))
}

console.log('(7) 残高の言葉が残っていない')
{
  // まるごと見ない場所と、その理由（試算・AI の資金・凍結中・別の会話が作業中。DECISIONS 2026-12-10・PLAN「触らないもの」）
  const ALLOW_DIR: [RegExp, string][] = [
    [/^app\/study\//, '別の会話が作業中（見せていない「学ぶ」）'],
    [/^components\/lab\//, '同上'],
    [/^lib\/lab\//, '同上'],
    [/^app\/api\//, '凍結中（check-lab-9983 (f)）。試算の初期資金と、持ち越しの注釈'],
    [/^app\/learn\//, '「くらべる」の試算の初期資金（利用者の残高ではない・オーナー決定7）'],
    [/^app\/simulate\//, 'バックテストの試算の初期資金（同上）'],
    [/^app\/watch\//, 'AI の資金（同上）'],
    [/^components\/watch\//, 'AI の資金（同上）'],
    [/^components\/analyze\//, '「くらべる」の試算'],
    [/^components\/report\//, '「くらべる」の AIレポート（試算）'],
    [/^lib\/report\//, '「くらべる」の AIレポート（試算）'],
    [/^lib\/backtest\//, '試算の初期資金'],
    [/^lib\/ai-trader\//, 'AI の資金'],
    [/^lib\/simulation\//, '試算の初期資金'],
    [/^lib\/investors\//, '試算（投資家モデル）'],
  ]
  // それ以外で残してよい行。**1行ずつ**、その行に含まれる文と理由で指定する（ファイルごと許さない＝同じファイルの別の行に
  // 残高の言葉が増えたら落ちる）。指定した文がファイルに無くなったら、それも落とす（古い許しを残さない）。2026-12-13 レビュー S3
  const ALLOW_LINE: [string, string, string][] = [
    ['app/review/page.tsx', '12月18日から、仮想の資金の残高は出さなくなりました。持ち株と記録はそのまま残っています。', '残高が消えたことの知らせ（LEGAL #8 の任意の1行）'],
    ['app/terms/page.tsx', '本サービスの AI が仮想資金で出した判断の記録は、AI が作った文章です。', '第10条1項（AI の資金の話。LEGAL #2「変えない」）'],
    ['components/entry/fragments.tsx', 'これは、このサイトのAIが仮想資金で出した判断の記録です。', 'NOTE_AI（AI の資金の話。LEGAL「変えないもの」）'],
    ['app/privacy/page.tsx', '<strong>仮想の資金の残高と持ち株</strong>（実際のお金ではありません）', '118行は S3 で直す（LEGAL #11）'],
  ]
  const WORDS = ['仮想資金', '仮想の資金', '残高', '$100,000', 'INITIAL_CASH']
  const files: string[] = []
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`
      if (e.isDirectory()) { if (e.name !== 'node_modules') walk(rel) }
      else if (/\.(?:ts|tsx|css)$/.test(e.name)) files.push(rel)
    }
  }
  for (const d of ['app', 'components', 'lib']) walk(d)
  const scanned = files.filter(f => !ALLOW_DIR.some(([re]) => re.test(f)))
  const hits: string[] = []
  const used = new Set<number>()
  for (const f of scanned) {
    strip(read(f)).split('\n').forEach((line, n) => {
      const found = WORDS.filter(w => line.includes(w))
      if (found.length === 0) return
      const k = ALLOW_LINE.findIndex(([af, text]) => af === f && line.includes(text))
      if (k >= 0) { used.add(k); return }
      hits.push(`${f}:${n + 1}「${found.join('」「')}」`)
    })
  }
  check(`app・components・lib の ${scanned.length} ファイル（まるごと見ない場所を除く）に「仮想資金」「仮想の資金」「残高」「$100,000」「INITIAL_CASH」が無い（注釈と、行で許した ${ALLOW_LINE.length} 行を除く）`,
    hits.length === 0, hits.join(' / '))
  const stale = ALLOW_LINE.filter((_, k) => !used.has(k)).map(([f, text]) => `${f}「${text.slice(0, 20)}…」`)
  check('行で許した文は、どれも今そのファイルにある（無くなった許しを残していない）', stale.length === 0, stale.join(' / '))
  check('行で許した文は、それぞれのファイルに1回だけ', ALLOW_LINE.every(([f, text]) => count(strip(read(f)), text) === 1))
  check('行で許したファイルは、まるごと見ない場所に入っていない（行の単位で見ている）', ALLOW_LINE.every(([f]) => scanned.includes(f)))
  check('見る範囲に /trade・/review・TradeModal・lib/portfolio・ホームの文言・免責・規約・プライバシーポリシーが入っている',
    ['app/trade/page.tsx', 'app/review/page.tsx', 'app/review/backfill/page.tsx', 'components/TradeModal.tsx', 'lib/portfolio.ts', 'lib/portfolio/server.ts',
      'lib/trade/trade-state.ts', 'lib/entry/home-text.ts', 'app/(night)/page.tsx', 'app/layout.tsx', 'components/ui/Disclaimer.tsx', 'app/terms/page.tsx', 'app/privacy/page.tsx'].every(f => scanned.includes(f)))
  // 残高を読む式（portfolio.cash・.cash を持ち株の画面で読む）が残っていない
  const cashReaders = ['app/trade/page.tsx', 'app/review/page.tsx', 'app/review/backfill/page.tsx', 'components/TradeModal.tsx', 'components/TradeButton.tsx']
    .filter(f => /\bcash\b|getPortfolioValue/.test(strip(read(f))))
  check('/trade・/review・backfill・TradeModal・TradeButton が cash・getPortfolioValue を読まない', cashReaders.length === 0, cashReaders.join(', '))
  console.log(`  情報: まるごと見ない場所 ${ALLOW_DIR.length} 件・行で許した文 ${ALLOW_LINE.length} 件（理由は ALLOW_DIR・ALLOW_LINE）。見たファイル ${scanned.length} 件`)
}

console.log('')
console.log(`PASS ${passed} 件 / FAIL ${failed} 件`)
if (failed) process.exit(1)
console.log('すべてPASS')
