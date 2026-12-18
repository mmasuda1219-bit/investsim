// 取引可能ユニバースのスモークテスト。
//
// 実行: npx tsx scripts/check-universe.ts
//
// lib/market/universe.ts は `import 'server-only'` を持つため tsx から読めない。
// そのため規約は純ロジックの lib/market/universe-core.ts で検証し、
// 実データ（data/universe.json）はファイルとして直接読んで健全性を確かめる。
// ネットワークは一切叩かない（決定的・オフラインで走る）。
//
// 2026-12-10（出荷S2）: 東証の内国株式（data/universe-jp.json）を足した。
//  [3] 合成データで、検索の前ならし（全角・ひらがな・英語名・証券コード）と、米国と東証の合流の並びを見る
//  [4] 実データ（data/universe-jp.json）の健全性と、米国の一覧・時価総額の一覧に東証の銘柄が混ざらないこと
import fs from 'fs'
import path from 'path'
import {
  createUniverse, normalizeSymbol, normalizeForSearch, searchMarkets, needsListing, marketOfSymbol,
  type UniverseFile, type UniverseJpFile, type UniverseStock,
} from '../lib/market/universe-core'

let passed = 0
let failed = 0

function check(label: string, cond: boolean, detail = '') {
  if (cond) { passed++; console.log(`  PASS  ${label}`) }
  else { failed++; console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`) }
}

// ── 1. 純ロジック（合成データ・実データ非依存） ────────────────────────
console.log('\n[1] 規約（universe-core）')

const S = (symbol: string, name: string, marketCap?: number, extra: Partial<UniverseStock> = {}): UniverseStock =>
  ({ symbol, name, exchange: 'NYSE', currency: 'USD', marketCap, ...extra })

const sample = createUniverse([
  S('SMALL', 'Smallcap Industries', 1e8),
  S('BIG', 'Big Company Inc.', 9e11),
  S('MID', 'Middle Corp', 5e9, { sector: 'Technology' }),
  S('NOCAP', 'No Marketcap Co'),
  S('BAD', 'Deficient Holdings', 2e8, { deficient: true }),
  S('BIGGER', 'Bigger Company', 1e12),
])

check('normalizeSymbol が空白と小文字を吸収する', normalizeSymbol('  brk-b ') === 'BRK-B')
check('既定の並びが時価総額の降順', sample.stocks[0].symbol === 'BIGGER' && sample.stocks[1].symbol === 'BIG')
check('時価総額が欠損の銘柄は末尾に回る', sample.stocks[sample.stocks.length - 1].symbol === 'NOCAP')
check('欠損の時価総額を0で埋めない（原則9）', sample.find('NOCAP')?.marketCap === undefined)

check('find が小文字でも引ける', sample.find('big')?.symbol === 'BIG')
check('isTradeable は一覧内でtrue', sample.isTradeable('mid') === true)
check('isTradeable は一覧外でfalse', sample.isTradeable('ZZZZ') === false)

check('topByMarketCap(2) が上位2件', sample.topByMarketCap(2).map(s => s.symbol).join(',') === 'BIGGER,BIG')
check('topByMarketCap(0) が空配列', sample.topByMarketCap(0).length === 0)
check('topByMarketCap(負) でも落ちない', sample.topByMarketCap(-5).length === 0)

check('検索: ティッカー完全一致が最優先', sample.search('BIG')[0].symbol === 'BIG')
check('検索: 前方一致が社名一致より上', sample.search('BIG').slice(0, 2).map(s => s.symbol).join(',') === 'BIG,BIGGER')
check('検索: 社名の部分一致で拾える', sample.search('Middle')[0]?.symbol === 'MID')
check('検索: 大文字小文字を問わない', sample.search('middle')[0]?.symbol === 'MID')
check('検索: 空クエリは空配列', sample.search('   ').length === 0)
check('検索: limit が効く', sample.search('B', 1).length === 1)
check('検索: 該当なしは空配列', sample.search('QQQQQQ').length === 0)

check('絞込: minMarketCap', sample.filter({ minMarketCap: 1e10 }).map(s => s.symbol).join(',') === 'BIGGER,BIG')
check(
  '絞込: 時価総額が欠損の銘柄は下限指定で除外される（fail-closed）',
  !sample.filter({ minMarketCap: 1 }).some(s => s.symbol === 'NOCAP'),
)
check('絞込: excludeDeficient', !sample.filter({ excludeDeficient: true }).some(s => s.symbol === 'BAD'))
check('絞込: sector', sample.filter({ sector: 'Technology' }).map(s => s.symbol).join(',') === 'MID')
check('絞込: 条件なしは全件', sample.filter().length === 6)

// ── 2. 実データ（data/universe.json） ────────────────────────────────
console.log('\n[2] 実データ（data/universe.json）')

const dataPath = path.join(process.cwd(), 'data', 'universe.json')
if (!fs.existsSync(dataPath)) {
  failed++
  console.log('  FAIL  data/universe.json が無い — npx tsx scripts/build-universe.ts を実行してください')
} else {
  const file: UniverseFile = JSON.parse(fs.readFileSync(dataPath, 'utf8'))
  const u = createUniverse(file.stocks)

  check('出典が記録されている', typeof file.source === 'string' && file.source.includes('Nasdaq Trader'))
  check('生成時刻が ISO 文字列', !Number.isNaN(Date.parse(file.builtAt)))
  check('価格の検証元が記録されている', typeof file.priceVerifiedBy === 'string' && file.priceVerifiedBy.length > 0)
  check('count と実際の件数が一致', file.count === file.stocks.length, `count=${file.count} stocks=${file.stocks.length}`)

  check('旧ユニバース(105件)より大きい', u.size > 105, `size=${u.size}`)
  check('ティッカーが重複していない', new Set(file.stocks.map(s => s.symbol)).size === u.size)

  const badSymbol = file.stocks.find(s => !/^[A-Z]{1,5}(-[A-Z])?$/.test(s.symbol))
  check('ティッカーの形式がすべて妥当', !badSymbol, badSymbol?.symbol)

  const noName = file.stocks.find(s => !s.name || !s.name.trim())
  check('社名が空の行が無い', !noName, noName?.symbol)

  const badCap = file.stocks.find(s => s.marketCap != null && !(s.marketCap > 0))
  check('時価総額は「正の数」か「欠損」だけ（0や負を作らない）', !badCap, badCap?.symbol)

  const dollarSymbol = file.stocks.find(s => s.symbol.includes('$'))
  check('優先株($表記)が混ざっていない', !dollarSymbol, dollarSymbol?.symbol)

  const exchanges = new Set(file.stocks.map(s => s.exchange))
  check(
    '上場区分が想定内だけ',
    [...exchanges].every(e => ['NYSE', 'NYSE American', 'Nasdaq Global Select', 'Nasdaq Global', 'Nasdaq Capital Market'].includes(e)),
    [...exchanges].join('|'),
  )

  // 誰でも知っている銘柄が引けること。ここが落ちたら生成の絞り込みが効き過ぎている。
  for (const sym of ['AAPL', 'MSFT', 'NVDA', 'BRK-B', 'JPM', 'KO', 'F', 'T']) {
    check(`${sym} が一覧にある`, u.isTradeable(sym))
  }
  // ETF・優先株・テスト銘柄は落ちていること。
  for (const sym of ['SPY', 'QQQ', 'VOO']) {
    check(`${sym}（ETF）が除外されている`, !u.isTradeable(sym))
  }

  check('検索「apple」で AAPL が出る', u.search('apple').some(s => s.symbol === 'AAPL'))
  check('検索「BRK-B」で完全一致が先頭', u.search('BRK-B')[0]?.symbol === 'BRK-B')

  console.log(`\n  （参考）${u.size}件 / 時価総額$100億以上 ${u.filter({ minMarketCap: 1e10 }).length}件 / ` +
    `$20億以上 ${u.filter({ minMarketCap: 2e9 }).length}件 / 上場維持基準に抵触 ${file.stocks.filter(s => s.deficient).length}件`)
}

// ── 3. 日本株の規約（合成データ・2026-12-10 出荷S2） ─────────────────────
console.log('\n[3] 日本株の規約（合成データ）')
{
  const J = (symbol: string, name: string, nameEn: string | undefined, marketCap?: number): UniverseStock =>
    ({ symbol, name, ...(nameEn ? { nameEn } : {}), exchange: '東証プライム', industry: '輸送用機器', marketCap, currency: 'JPY' })

  // 円の時価総額は桁が大きい（トヨタは数十兆円）。ドルの時価総額と比べると、必ず日本株が上に来てしまう数にしてある
  const jp = createUniverse([
    J('7203.T', 'トヨタ自動車', 'Toyota Motor Corporation', 4e13),
    J('6201.T', '豊田自動織機', 'Toyota Industries Corporation', 5e12),
    J('7267.T', 'ホンダ', 'Honda Motor Co., Ltd.', 8e12),
    J('6758.T', 'ソニーグループ', 'Sony Group Corporation', 2e13),
    J('130A.T', 'Veritas In Silico', 'Veritas In Silico Inc.', 5e9),
    J('7202.T', 'いすゞ自動車', 'Isuzu Motors Limited', 1.5e12),
    J('2914.T', 'JT', 'Japan Tobacco Inc.', 9e12),
    J('9999.T', 'ﾄﾖﾀ半角テスト', undefined),
  ])
  const us = createUniverse([
    S('TM', 'Toyota Motor Corporation', 2.5e11),
    S('SONY', 'Sony Group Corporation', 1.5e11),
    S('AAPL', 'Apple Inc.', 3e12),
    S('T', 'AT&T Inc.', 1.5e11),
    S('SMALL', 'Small Toyota Dealer Inc', 1e8),
  ])
  const syms = (xs: UniverseStock[]) => xs.map(x => x.symbol).join(',')

  check('前ならし: 全角の英数字 → 半角・大文字', normalizeForSearch('７２０３') === '7203' && normalizeForSearch('ｓｏｎｙ') === 'SONY')
  check('前ならし: ひらがな → カタカナ', normalizeForSearch('とよた') === 'トヨタ' && normalizeForSearch('いすゞ') === 'イスヾ')
  check('前ならし: 半角カタカナ → 全角カタカナ', normalizeForSearch('ﾄﾖﾀ') === 'トヨタ')
  check('前ならし: 前後の空白（全角の空白も）を落とす', normalizeForSearch('　トヨタ ') === 'トヨタ')
  check('前ならし: 空・空白だけは空', normalizeForSearch('') === '' && normalizeForSearch(' 　 ') === '')

  check('検索「7203」: 証券コードの完全一致が先頭', jp.search('7203')[0]?.symbol === '7203.T' && jp.searchRanked('7203')[0]?.rank === 0)
  check('検索「７２０３」（全角）: 7203.T', jp.search('７２０３')[0]?.symbol === '7203.T')
  check('検索「7203.T」「7203.t」: 7203.T', jp.search('7203.T')[0]?.symbol === '7203.T' && jp.search('7203.t')[0]?.symbol === '7203.T')
  check('検索「720」: コードの前方一致（時価総額の大きい順）', syms(jp.search('720')) === '7203.T,7202.T', syms(jp.search('720')))
  check('検索「トヨタ」: 名前の前方一致', syms(jp.search('トヨタ')) === '7203.T,9999.T', syms(jp.search('トヨタ')))
  check('検索「とよた」（ひらがな）: 「トヨタ」と同じ結果', syms(jp.search('とよた')) === syms(jp.search('トヨタ')))
  check('検索「ﾄﾖﾀ」（半角カタカナ）: 「トヨタ」と同じ結果', syms(jp.search('ﾄﾖﾀ')) === syms(jp.search('トヨタ')))
  check('検索「自動」: 名前の部分一致（時価総額の大きい順）', syms(jp.search('自動')) === '7203.T,6201.T,7202.T', syms(jp.search('自動')))
  check('検索「toyota」「Toyota」: 英語名（nameEn）で引ける', syms(jp.search('toyota')) === '7203.T,6201.T' && syms(jp.search('Toyota')) === '7203.T,6201.T', syms(jp.search('toyota')))
  check('検索「motor」: 英語名の部分一致', syms(jp.search('motor')) === '7203.T,7267.T,7202.T', syms(jp.search('motor')))
  check('検索「130A」「130a」「130A.T」: 英字入りのコード', jp.search('130A')[0]?.symbol === '130A.T' && jp.search('130a')[0]?.symbol === '130A.T' && jp.search('130A.T')[0]?.symbol === '130A.T')
  check('検索「ｊｔ」（全角の英字）: 名前「JT」', jp.search('ｊｔ')[0]?.symbol === '2914.T')
  check('検索: 空・空白だけは何も返さない（何も打っていないときに候補を出さない＝不変条件6）',
    jp.search('').length === 0 && jp.search('  ').length === 0 && jp.search('　').length === 0 && searchMarkets([us, jp], '').length === 0 && searchMarkets([us, jp], ' 　').length === 0)
  check('find・isTradeable: 130A.T・小文字', jp.find('130a.t')?.symbol === '130A.T' && jp.isTradeable('7203.t') && !jp.isTradeable('1306.T') && !jp.isTradeable('7203'))
  check('nameEn が無い銘柄でも落ちない', jp.search('半角')[0]?.symbol === '9999.T')

  // 合流（米国 → 東証）。円とドルの時価総額を比べない
  check('合流「toyota」: 同じ強さの中は 米国（時価総額順）→ 東証（時価総額順）。円の時価総額が大きくても米国の後',
    syms(searchMarkets([us, jp], 'toyota')) === 'TM,7203.T,6201.T,SMALL', syms(searchMarkets([us, jp], 'toyota')))
  check('合流「sony」: 米国のティッカー完全一致（強い）→ 東証の英語名（弱い）', syms(searchMarkets([us, jp], 'sony')) === 'SONY,6758.T', syms(searchMarkets([us, jp], 'sony')))
  check('合流「7203」: 東証のコード完全一致が先頭', searchMarkets([us, jp], '7203')[0]?.symbol === '7203.T')
  check('合流「T」: AT&T（ティッカー完全一致）が先頭。「.T」で終わるだけの東証の銘柄はティッカーでは一致しない',
    searchMarkets([us, jp], 'T')[0]?.symbol === 'T' && !us.search('T').some(x => x.symbol.endsWith('.T')))
  check('合流「トヨタ」: 東証だけ', syms(searchMarkets([us, jp], 'トヨタ')) === '7203.T,9999.T')
  check('合流: 強い一致が弱い一致より先（東証の完全一致 → 米国の部分一致の順になる）', (() => {
    const us2 = createUniverse([S('AB', 'Company 7203 Holdings', 9e11)])
    return syms(searchMarkets([us2, jp], '7203')) === '7203.T,AB'
  })())
  check('合流: limit が効く・0 と負でも落ちない', searchMarkets([us, jp], 'toyota', 2).length === 2 && searchMarkets([us, jp], 'toyota', 0).length === 0 && searchMarkets([us, jp], 'toyota', -1).length === 0)
  check('合流: 同じ記号は1回だけ', (() => {
    const r = searchMarkets([jp, jp], 'トヨタ')
    return new Set(r.map(x => x.symbol)).size === r.length
  })())
  check('合流: limit より多く当たるとき、強い一致を落とさない（東証の完全一致が米国の弱い一致に押し出されない）', (() => {
    const many = createUniverse(Array.from({ length: 30 }, (_, i) => S(`Z${String.fromCharCode(65 + (i % 26))}${i > 25 ? 'X' : ''}`, `Maker 7203 No${i}`, 1e9 + i)))
    return searchMarkets([many, jp], '7203', 12)[0]?.symbol === '7203.T'
  })())

  // 一覧の門（東証の買いだけ）
  check('needsListing: 東証の買いだけ true（売り・米国株は false）',
    needsListing('7203.T', 'buy') === true && needsListing('1306.t', 'buy') === true && needsListing('7203.T', 'sell') === false
    && needsListing('AAPL', 'buy') === false && needsListing('AAPL', 'sell') === false && needsListing('T', 'buy') === false && needsListing('', 'buy') === false)
}

// ── 4. 日本株の実データ（data/universe-jp.json） ──────────────────────
console.log('\n[4] 日本株の実データ（data/universe-jp.json）')
{
  const jpPath = path.join(process.cwd(), 'data', 'universe-jp.json')
  if (!fs.existsSync(jpPath)) {
    failed++
    console.log('  FAIL  data/universe-jp.json が無い — npx tsx scripts/build-universe-jp.ts --file <JPX の data_j.xlsx> を実行してください')
  } else {
    const file: UniverseJpFile = JSON.parse(fs.readFileSync(jpPath, 'utf8'))
    const jp = createUniverse(file.stocks)
    const EXCHANGES = ['東証プライム', '東証スタンダード', '東証グロース']

    check('出典が記録されている（JPX 東証上場銘柄一覧）', typeof file.source === 'string' && file.source.includes('JPX') && file.source.includes('東証上場銘柄一覧'))
    check('一覧の日付が YYYY-MM-DD', /^\d{4}-\d{2}-\d{2}$/.test(file.listDate) && !Number.isNaN(Date.parse(file.listDate)), file.listDate)
    check('生成時刻が ISO 文字列', !Number.isNaN(Date.parse(file.builtAt)))
    check('価格の検証元が記録されている', typeof file.priceVerifiedBy === 'string' && file.priceVerifiedBy.length > 0)
    check('count と実際の件数が一致', file.count === file.stocks.length, `count=${file.count} stocks=${file.stocks.length}`)
    // 東証の内国株式は約3,700社。大きく外れたら、区分の絞り込みか Yahoo の検証が壊れている
    check('件数が帯の中（3,400〜3,800）', jp.size >= 3400 && jp.size <= 3800, `size=${jp.size}`)
    check('記号が重複していない', new Set(file.stocks.map(s => s.symbol)).size === file.stocks.length)

    const badSymbol = file.stocks.find(s => !/^[0-9][0-9A-Z]{3}\.T$/.test(s.symbol))
    check('記号がすべて「4桁のコード.T」（5桁の優先株・種類株式が無い）', !badSymbol, badSymbol?.symbol)
    const notJpy = file.stocks.find(s => s.currency !== 'JPY')
    check('通貨がすべて JPY', !notJpy, notJpy?.symbol)
    const badEx = file.stocks.find(s => !EXCHANGES.includes(s.exchange))
    check('上場区分は「東証プライム」「東証スタンダード」「東証グロース」のどれか', !badEx, `${badEx?.symbol} ${badEx?.exchange}`)
    check('3つの区分のどれにも銘柄がある', EXCHANGES.every(e => file.stocks.some(s => s.exchange === e)))
    const noName = file.stocks.find(s => !s.name || !s.name.trim())
    check('名前が空の行が無い', !noName, noName?.symbol)
    const wide = file.stocks.find(s => s.name !== s.name.normalize('NFKC'))
    check('名前は NFKC でそろえてある（全角の英数字・半角カタカナが残っていない）', !wide, `${wide?.symbol} ${wide?.name}`)
    const hasSector = file.stocks.find(s => 'sector' in s)
    check('sector を持たない（米国の区分と混ぜない。業種は industry＝33業種区分）', !hasSector, hasSector?.symbol)
    const noIndustry = file.stocks.find(s => !s.industry)
    check('業種（33業種区分）が空の行が無い', !noIndustry, noIndustry?.symbol)
    const badCap = file.stocks.find(s => s.marketCap != null && !(s.marketCap > 0))
    check('時価総額は「正の数」か「欠損」だけ（0や負を作らない）', !badCap, badCap?.symbol)
    const deficient = file.stocks.find(s => 'deficient' in s)
    check('deficient（米国の一覧だけの印）を持たない', !deficient, deficient?.symbol)
    const nonCommon = file.stocks.find(s => /優先株式|種類株式|投資法人|ETF|ETN|上場投信|上場投資信託/.test(s.name))
    check('名前に ETF・REIT・優先株・種類株式の語が無い', !nonCommon, `${nonCommon?.symbol} ${nonCommon?.name}`)

    // 誰でも知っている銘柄が引けること
    for (const [sym, name] of [['7203.T', 'トヨタ自動車'], ['6758.T', 'ソニーグループ'], ['9984.T', 'ソフトバンクグループ'], ['9983.T', 'ファーストリテイリング'], ['8306.T', '三菱UFJフィナンシャル・グループ']] as const) {
      check(`${sym}（${name}）が一覧にある`, jp.find(sym)?.name === name, jp.find(sym)?.name)
    }
    // ETF・REIT・外国株・優先株は入っていないこと（どれも東証に上場していて Yahoo は値を返す）
    for (const [sym, what] of [['1306.T', 'TOPIX 連動型の ETF'], ['1321.T', '日経225 連動型の ETF'], ['1570.T', 'レバレッジ型の ETF'], ['8951.T', 'REIT'], ['8952.T', 'REIT'], ['25935.T', '優先株'], ['94345.T', '社債型種類株式']] as const) {
      check(`${sym}（${what}）が入っていない`, !jp.isTradeable(sym))
    }

    check('検索「トヨタ」「とよた」「7203」「７２０３」で 7203.T が先頭',
      ['トヨタ', 'とよた', '7203', '７２０３'].every(q => jp.search(q)[0]?.symbol === '7203.T'))
    check('検索「toyota」で 7203.T が出る（英語名）', jp.search('toyota').some(s => s.symbol === '7203.T'))
    check('検索「ソニー」で 6758.T が先頭', jp.search('ソニー')[0]?.symbol === '6758.T', jp.search('ソニー')[0]?.symbol)

    // 米国の一覧と混ざらないこと
    const usPath = path.join(process.cwd(), 'data', 'universe.json')
    const usFile: UniverseFile = JSON.parse(fs.readFileSync(usPath, 'utf8'))
    const us = createUniverse(usFile.stocks)
    const usT = usFile.stocks.find(s => marketOfSymbol(s.symbol) === 'JP' || s.currency === 'JPY')
    check('米国の一覧（data/universe.json）に東証の銘柄（.T・JPY）が無い', !usT, usT?.symbol)
    const overlap = file.stocks.find(s => us.isTradeable(s.symbol))
    check('米国の一覧と東証の一覧に、同じ記号が無い', !overlap, overlap?.symbol)
    check('米国の上位N件（topByMarketCap 200）・絞り込み（filter）に .T が混ざらない',
      !us.topByMarketCap(200).some(s => s.symbol.endsWith('.T')) && !us.filter({ minMarketCap: 1 }).some(s => s.symbol.endsWith('.T')))
    check('合流「toyota」: 米国の TM が、円の時価総額が大きい 7203.T より先（円とドルを比べない）', (() => {
      const r = searchMarkets([us, jp], 'toyota').map(s => s.symbol)
      return r.includes('TM') && r.includes('7203.T') && r.indexOf('TM') < r.indexOf('7203.T')
    })(), searchMarkets([us, jp], 'toyota').map(s => s.symbol).join(','))
    check('合流「AAPL」「apple」: 米国株の結果は今までどおり（AAPL が先頭）', searchMarkets([us, jp], 'AAPL')[0]?.symbol === 'AAPL' && searchMarkets([us, jp], 'apple')[0]?.symbol === 'AAPL')
    check('米国の一覧だけの検索結果は、合流しても米国の中の順が変わらない（apple・micro・bank の3語）',
      ['apple', 'micro', 'bank'].every(q => {
        const alone = us.search(q, 12).map(s => s.symbol)
        const merged = searchMarkets([us, jp], q, 50).filter(s => !s.symbol.endsWith('.T')).map(s => s.symbol)
        return alone.every(sym => merged.includes(sym)) && alone.join(',') === merged.filter(sym => alone.includes(sym)).join(',')
      }))

    // lib/market/universe.ts は server-only なので読めない。どの一覧を使っているかは、書いてある式で確かめる
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
    const uni = strip(fs.readFileSync(path.join(process.cwd(), 'lib/market/universe.ts'), 'utf8'))
    check('lib/market/universe.ts: UNIVERSE・topByMarketCap・filterUniverse・UNIVERSE_META は米国の一覧だけ',
      uni.includes('export const UNIVERSE = universe.stocks') && uni.includes('export const topByMarketCap = universe.topByMarketCap')
      && uni.includes('export const filterUniverse = universe.filter') && /export const UNIVERSE_META = \{[^}]*count: universe\.size,[^}]*\}/.test(uni)
      && !/export const UNIVERSE_META = \{[^}]*Jp[^}]*\}/.test(uni))
    check('lib/market/universe.ts: findStock・isTradeable・searchUniverse は米国と東証の両方を見る',
      uni.includes('export const findStock = (symbol: string) => universe.find(symbol) ?? universeJp.find(symbol)')
      && uni.includes('export const isTradeable = (symbol: string) => universe.isTradeable(symbol) || universeJp.isTradeable(symbol)')
      && uni.includes('searchMarkets([universe, universeJp], query, limit)'))
    check('lib/market/universe.ts: UNIVERSE_JP_META がある（出典・一覧の日付・件数）', /export const UNIVERSE_JP_META = \{[^}]*listDate: fileJp\.listDate,[^}]*count: universeJp\.size,[^}]*\}/.test(uni))
    const apiUniverse = fs.readFileSync(path.join(process.cwd(), 'app/api/universe/route.ts'), 'utf8')
    check('/api/universe は UNIVERSE_META・topByMarketCap・filterUniverse（米国だけ）しか読まない',
      apiUniverse.includes("import { UNIVERSE_META, topByMarketCap, filterUniverse } from '@/lib/market/universe'") && !/searchUniverse|UNIVERSE_JP_META|universe-jp/.test(apiUniverse))
    check('JPX の Excel をリポジトリに置いていない（data_j.xls・data_j.xlsx）',
      !['data', 'scripts', '.'].some(d => fs.readdirSync(path.join(process.cwd(), d)).some(n => /^data_j\.xlsx?$/i.test(n))))

    const byEx = EXCHANGES.map(e => `${e} ${file.stocks.filter(s => s.exchange === e).length}`).join(' / ')
    console.log(`\n  （参考）${jp.size}件（一覧の日付 ${file.listDate}）/ ${byEx} / 時価総額あり ${file.stocks.filter(s => typeof s.marketCap === 'number').length}件`)
    for (const q of ['トヨタ', 'とよた', '7203', 'toyota', 'ソニー']) {
      console.log(`  （参考）検索「${q}」→ ${searchMarkets([us, jp], q, 6).map(s => `${s.symbol} ${s.name}`).join(' ／ ')}`)
    }
  }
}

console.log(`\n${failed === 0 ? '全PASS' : '失敗あり'}: ${passed} passed / ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
