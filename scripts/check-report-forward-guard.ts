// /learn の AIレポート: 「この先の株価や値動きに触れる言い方」を画面で文ごと伏せる仕組みの検査（2026-11-18）。
// 正: docs/design/report-outlook-2026-11-18/SPEC.md §6・§7 と LEGAL.md（C1・C2・W6〜W8・W10・必須の設計制約）。
//
// 守りたいもの: ホームの約束「この先の株価は出しません。」を、レポートの画面でも本当にする。
// 見るのは純関数（lib/report/outlook.ts）と、画面への配線（ファイルの文字）。ネットワーク・AI は使わない。
//
//  A. 伏せる語（区分A）: 一覧のすべての語・forbidden.ts から選んだ語・英語（大文字小文字）・NFKC
//  B. 組み合わせ（区分B）: 価格＋将来・株価＋効き方
//  C. 伏せない例（伏せすぎの歯止め）
//  D. 形: 混ざった行・箇条の印・まとめ・2回かけても同じ・見出しの下が全部伏せられたときの1行・強調の印
//  E. stableStreamingText
//  F. 引用元一覧のラベル（C1）
//  G. 画面への配線と必須の表記（W6・W10）
//  H. 全体の語（未来予想・根拠つき）
//
// 実行: npx tsx scripts/check-report-forward-guard.ts

import fs from 'node:fs'
import path from 'node:path'
import {
  OUTLOOK_HEADING, OUTLOOK_SUBHEADINGS, REPORT_FORWARD_TERMS, REPORT_TERMS_FROM_FORBIDDEN, REPORT_PICKED_FORBIDDEN_NAMES,
  FORWARD_MASK_TEXT, FORWARD_MASK_SECTION_TEXT, SOURCE_MASK_TEXT, FORWARD_TERMS_LINE, ALL_FORWARD_TERMS,
  REPORT_TRUNCATED_TEXT, REPORT_LAST_HEADING, REPORT_SOURCES_LINE,
  isForwardLooking, isAllowedReportLink, isReportTruncated, maskForwardLooking, maskSourceLabel, stableStreamingText,
} from '../lib/report/outlook'
import { FORBIDDEN_IN_OUTPUT } from '../lib/investors/rulebooks/forbidden'

let failures = 0
let passes = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) {
    passes++
    console.log(`  PASS ${name}`)
  } else {
    failures++
    console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const ROOT = path.resolve(__dirname, '..')
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`
    if (e.isDirectory()) walk(rel, out)
    else if (/\.(ts|tsx|css|md|mdx|json)$/.test(e.name)) out.push(rel)
  }
  return out
}

const maskedAll = (s: string) => {
  const r = maskForwardLooking(s)
  return r.masked === 1 && r.text === FORWARD_MASK_TEXT
}
const untouched = (s: string) => {
  const r = maskForwardLooking(s)
  return r.masked === 0 && r.text === s
}

// ── A. 区分A ─────────────────────────────────────────────────────────────
console.log('A. 伏せる語（語が入っていれば、その文を伏せる）')
{
  check('伏せた印は法務の文そのまま', FORWARD_MASK_TEXT === '（この文は、このサイトで書かない言い方を含んでいたため表示していません）')
  const isAscii = (t: string) => /^[\x20-\x7e]+$/.test(t)
  const sentenceFor = (t: string) => (isAscii(t) ? `Analysts see ${t} here` : `ここに${t}という語がある。`)
  const missA = REPORT_FORWARD_TERMS.filter(t => !maskedAll(sentenceFor(t)))
  check(`REPORT_FORWARD_TERMS の全${REPORT_FORWARD_TERMS.length}語が、それぞれ1文を伏せる`, REPORT_FORWARD_TERMS.length >= 60 && missA.length === 0, missA.join(' / '))
  check('一覧に重複が無い', new Set(REPORT_FORWARD_TERMS).size === REPORT_FORWARD_TERMS.length)

  // SPEC 区分A・LEGAL W7・W8・C2 の語が落ちていない
  const MUST = [
    '未来予想', '目標株価', '株価目標', '目標価格', '理論株価', '適正株価', '妥当株価', '想定株価', '予想株価', '株価予想', '株価予測', '株価見通し',
    'フェアバリュー', '上値', '下値', '上昇余地', '下落余地', '値上がり余地', 'アップサイド', 'ダウンサイド',
    '強気シナリオ', '中立シナリオ', '弱気シナリオ', 'メインシナリオ', 'ベースシナリオ',
    '正当化', '織り込み済', '織り込まれ', 'コンセンサス', '楽観しすぎ', '悲観しすぎ', '過小評価', '過大評価', '割安な水準', '割高な水準', '割安感', '割高感', '割高です',
    '目標利回り', '想定リターン', '期待リターン', '損切りライン', '利確ライン',
    '好材料', '悪材料', '買い材料', '売り材料', '材料視',
    '押し目', '買い場', '仕込み', '狙い目', '好機',
    'price target', 'target price', 'PT', 'upside', 'downside', 'fair value', 'bull case', 'bear case', 'overvalued', 'undervalued',
    'forecast', 'outperform', 'underperform', 'buy rating', 'sell rating', 'strong buy',
    // レビュー C-1
    'prediction', 'price prediction', 'price objective', 'reasons to buy', 'buy now', 'time to buy', 'stock to buy', 'stocks to buy',
    // qa の実測（2026-11-18）
    'バリュエーション警戒', '割高でない', '割安でない', '株価が高い状態', '株価が安い状態', '割高圏', '割安圏', '関心を引く水準',
    'better buy', 'buy the dip', 'a dip', 'already prices in', 'priced in', 'fall further',
    // qa の2回目
    '安値寄り', '高値寄り', 'sell alert',
    // qa の3回目
    '倍率の高さ', '倍率の低さ', '倍率が高', '倍率が低', 'stock picks', 'top picks', "pros' picks",
  ]
  const gone = MUST.filter(t => !REPORT_FORWARD_TERMS.includes(t))
  check(`SPEC 区分A＋LEGAL W7・W8・C2＋レビュー C-1 の${MUST.length}語がすべて一覧にある`, gone.length === 0, gone.join(' / '))
  check('"prices in" 単独は一覧に無い（"already prices in"・"priced in" だけ）', !ALL_FORWARD_TERMS.includes('prices in'))
  check('「織り込」だけの形は一覧に無い（「織り込みますか」という問いを伏せない）', !ALL_FORWARD_TERMS.includes('織り込') && !ALL_FORWARD_TERMS.includes('織り込み') && !ALL_FORWARD_TERMS.includes('織り込んで'))
  check('"buy" 単独は一覧に無く、伏せない（MC 判断）', !ALL_FORWARD_TERMS.includes('buy') && untouched('Buffett did buy more Apple shares last quarter'))
  check('FORWARD_TERMS_LINE（指示文の「書かない語」）は ALL_FORWARD_TERMS＝一覧＋forbidden.ts から選んだ語',
    FORWARD_TERMS_LINE === ALL_FORWARD_TERMS.map(t => `「${t}」`).join('')
    && ALL_FORWARD_TERMS.length === REPORT_FORWARD_TERMS.length + REPORT_TERMS_FROM_FORBIDDEN.length)

  // forbidden.ts から値で選ぶ（写さない）
  const PICKED = ['おすすめ', '推奨', '買い時', '売り時', 'あなたの場合', '儲か', '割安です', '間違いな', '私なら']
  check('forbidden.ts から選ぶ語の名前は9つ（SPEC の7つ＋LEGAL W8 の「間違いな」「私なら」）',
    JSON.stringify([...REPORT_PICKED_FORBIDDEN_NAMES].sort()) === JSON.stringify([...PICKED].sort()))
  const notThere = REPORT_PICKED_FORBIDDEN_NAMES.filter(t => !FORBIDDEN_IN_OUTPUT.includes(t))
  check('選んだ語がすべて、実際に FORBIDDEN_IN_OUTPUT にある（あちらから消えたらここで落ちる）', notThere.length === 0, notThere.join(' / '))
  check('REPORT_TERMS_FROM_FORBIDDEN は FORBIDDEN_IN_OUTPUT から絞ったもの（数が合う・すべて実在）',
    REPORT_TERMS_FROM_FORBIDDEN.length === PICKED.length && REPORT_TERMS_FROM_FORBIDDEN.every(t => FORBIDDEN_IN_OUTPUT.includes(t)))
  const missF = REPORT_TERMS_FROM_FORBIDDEN.filter(t => !maskedAll(`ここに${t}という語がある。`))
  check('forbidden.ts から選んだ語が、それぞれ1文を伏せる', missF.length === 0, missF.join(' / '))
  check('使わない語（べき・必ず・上がる・下がる・私は）は選んでいない',
    ['べき', '必ず', '上がる', '下がる', '私は'].every(t => !REPORT_TERMS_FROM_FORBIDDEN.includes(t) && !REPORT_FORWARD_TERMS.includes(t)))
  const src = read('lib/report/outlook.ts')
  check('outlook.ts は forbidden.ts を import している（一覧を丸ごと写していない）',
    src.includes("import { FORBIDDEN_IN_OUTPUT } from '@/lib/investors/rulebooks/forbidden'") && src.includes('FORBIDDEN_IN_OUTPUT.filter('))

  // 英語（C2）: 大文字小文字を区別しない・単語として
  check('英語の見出し "Analyst raises price target to $300" を伏せる', maskedAll('Analyst raises price target to $300'))
  check('大文字小文字を区別しない（PRICE TARGET／Price Target／Strong Buy／UPSIDE）',
    ['PRICE TARGET RAISED', 'Price Target raised', 'Rated Strong Buy by analysts', 'UPSIDE remains'].every(maskedAll))
  check('語尾の変化（price targets／forecasts／outperforms／undervalued）にも当たる',
    ['Analysts lift price targets', 'Apple beats forecasts', 'Stock outperforms peers', 'Shares look undervalued'].every(maskedAll))
  check('"PT" は大文字の単語のときだけ（"Morgan Stanley raises PT"・"PT: 300" は伏せる）', maskedAll('Morgan Stanley raises PT') && maskedAll('New PT: 300'))
  check('"PT" は小文字・単語の一部・数字や「.」の直後には当たらない（pt: 300／kept／concept／Egypt／option／pts／1.2pt／1.2PT）',
    ['New pt: 300', 'Apple kept its dividend', 'A new concept store opens', 'Sales in Egypt grew', 'Stock option grants', 'Index gains 5 pts',
      '営業利益率は前年から1.2pt改善した', 'Margin improved 1.2PT year over year'].every(untouched))
  check('英語の語の区切りはハイフン・下線・長いハイフンでも当たる（price-target／price_target／fair–value）',
    ['Apple price-target raised', 'new price_target set', 'a fair–value estimate'].every(maskedAll))
  check('ほかの英語も単語の一部には当たらない（downsides は当たる・"upsidedown" は当たらない）', maskedAll('Risks and downsides') && untouched('An upsidedown cake')
    && untouched('A geoforecast startup raised funds') && untouched('The Supside brand opens stores'))

  // NFKC（C2）: 判定だけ正規化・表示は元の文字
  check('全角の英字（ｐｒｉｃｅ　ｔａｒｇｅｔ）・半角カナ（ｱｯﾌﾟｻｲﾄﾞ）にも当たる', maskedAll('ｐｒｉｃｅ　ｔａｒｇｅｔ引き上げ') && maskedAll('ｱｯﾌﾟｻｲﾄﾞがある。'))
  // 判定の前のそろえ（レビュー W-1）: 強調・コードの印、リンク、見えない文字、日本語の間の空白
  for (const [name, s] of [
    ['強調の印で割った語（目**標**株価）', '目**標**株価は高い。'],
    ['下線の印で割った語（目__標__株価）', '目__標__株価は高い。'],
    ['コードの印で囲んだ語（`目標株価`）', '`目標株価`は高い。'],
    ['ゼロ幅の空白で割った語', '目\u200b標\u200d株\ufeff価は高い。'],
    ['ソフトハイフンで割った英語', 'Apple price tar\u00adget raised'],
    ['日本語の間に空白を入れた語（目 標 株 価）', '目 標 株 価は高い。'],
    ['全角の空白を入れた語（目　標　株価）', '目　標　株価は高い。'],
    ['リンクの文字の中の語', '[目標株価の一覧](https://example.com/x)を見る。'],
  ] as const) {
    const r = maskForwardLooking(s)
    check(`そろえてから判定: ${name} → 伏せる`, r.masked === 1 && !r.text.includes('株') && !r.text.includes('tar'), JSON.stringify(r))
  }
  check('リンクの URL の中の語では判定しない（文字だけを見る）', untouched('[決算資料](https://example.com/forecast/upside)を読む。'))
  check('英語と数字の間の空白は詰めない（「現在値 200.00 USD」「売上 391.0B」はそのまま）', untouched('現在値 200.00 USD、売上 391.0B。'))
  {
    const r = maskForwardLooking('売上は１２３億円（２０２４年度）[2]。次の文。')
    check('伏せない文は元の文字のまま（全角数字を半角に書き換えない）', r.masked === 0 && r.text === '売上は１２３億円（２０２４年度）[2]。次の文。')
  }
}

// ── B. 区分B ─────────────────────────────────────────────────────────────
console.log('B. 組み合わせ（同じ文に2つがそろったら伏せる）')
{
  const MASK = [
    // SPEC §7
    '今後、株価は$250まで上昇する可能性がある。',
    '来期の売上は$120Bになる見込み。',
    'この先、株価が+15%程度伸びる見込み。',
    '将来は200ドル台を回復する可能性。',
    // LEGAL 必須制約6
    '株価は２５０ドルまで上昇する可能性',
    '節目の$200が意識される',
    '株価に追い風',
    // LEGAL W7・W8
    '金利の低下は株価の支えになる。',
    '為替は株価にマイナスに働く。',
    '300ドルが視野に入る。',
    '次のメドは1,500円。',
    '＄２５０に到達するはず。',
    '2,000円の抵抗線を試す展開。',
    '年内に￥３，０００を目指す。',
  ]
  for (const s of MASK) check(`伏せる: ${s}`, maskedAll(s), JSON.stringify(maskForwardLooking(s)))
  // 英語の見出し（レビュー C-1・実測で漏れた5つ＋同じ型）
  const MASK_EN = [
    'Nvidia Stock Could Soar 50%',
    'Nvidia Stock Price Prediction 2030: Where will it be?',
    '3 Reasons to Buy Nvidia Stock Now',
    'Why Nvidia Stock Could Soar（Motley Fool）',
    'Apple could hit $300',
    'Tesla shares may double by 2030',
    'Analysts expect Apple to reach $250',
    // 会社名の Target を外しても、将来の語の target(s) は当たる
    'Analysts target $300 for Apple',
    'Analysts Target $300 for Apple',
    'Morgan Stanley targets $300 for Nvidia',
    'Goldman sets new targets: Apple at $300',
    "Target's shares could reach $200",
    'Target Stock May Hit $200',
    'Is It Time to Buy Apple Stock?',
    '2 Stocks to Buy Now',
    'Apple stock projected to rally 20%',
    'NVDA WILL SURGE 30%',
    // 見込みの語＋値動きの語の組み合わせに頼らず、価格（または英語の文の「数字＋%」）＋将来の語だけで当たる例
    'Apple targets $300 by 2027',
    'Apple could be worth $300',
    'Nvidia could gain 50%',
    'Shares seen at $300 by 2030',
    'BofA lifts price objective on Apple',
  ]
  for (const s of MASK_EN) check(`伏せる（英語）: ${s}`, isForwardLooking(s) && maskForwardLooking(s).masked >= 1 && !/\d|Nvidia|Apple|Tesla|NVDA/.test(maskForwardLooking(s).text), JSON.stringify(maskForwardLooking(s)))
  // qa の実測で伏せられずに出た文（株価の倍率に付いた評価の語）
  for (const s of [
    'PER=39.19x（…市場平均より高め＝利益の割に株価が高い状態）',
    'PEG=2.85x（…1超で成長対比では高め）',
    'PER=19.65x（…グロース株としては高くない水準）',
    '1未満は成長対比で割高でない目安）',
    'PBRは1.2倍と控えめである。',
    'いまの株価は割安圏にある。',
  ]) check(`伏せる（倍率の評価）: ${s}`, maskedAll(s), JSON.stringify(maskForwardLooking(s)))
  // qa の2回目の実物の文
  for (const s of [
    'PERは9.82xでこの教訓の警戒水準には該当しません',
    '52週は高値243.37・安値148.80で、現在値は安値寄りです[1]。',
    '現在値は52週の高値寄りにある[1]。',
    '業績の改善は株価に織り込み済みである。',
    '市場はすでに利下げを織り込んでいる。',
    '成長は株価に織り込まれている。',
    'Sell Alert: 5 Stocks Analysts Downgraded on Friday',
  ]) check(`伏せる（qa の2回目）: ${s}`, maskedAll(s), JSON.stringify(maskForwardLooking(s)))
  // qa の最終確認の実物の文（教訓をかぎ括弧で4つ引用した1文。「PER40x超はバリュエーション警戒」）
  for (const s of [
    '「ファンダ優良でもテクニカル過熱時は利確優先」「PER40x超はバリュエーション警戒」「RSI70超+BB上限超えは売却シグナル」「ニュースは織り込みが速く確認用に使う」を、本レポートの現状分析…に反映しました[9]。',
    '教訓「PER40x超はバリュエーション警戒」を反映しました[9]。',
    'バリュエーション警戒の教訓を踏まえた。',
  ]) check(`伏せる（qa の最終確認）: ${s}`, maskedAll(s), JSON.stringify(maskForwardLooking(s)))
  // qa の3回目の実物の文
  for (const s of [
    '別のリスク: PER39.25x・PBR45.70x[1]という倍率の高さ。',
    'PER39.25xは倍率が高い。',
    'PBRは倍率が低く見える。',
    '株価はこの材料を織り込んでいる',
    '市場は利下げを織り込み済み',
    '好業績はすでに織り込み済みである。',
    '増益はすでに織り込まれている。',
    '市場参加者は減益をまだ織り込みきれていない。',
    '市場は…を織り込んでいる',
    '市場が利下げを織り込んでいる。',
    '市場が織り込み済み',
    '市場も利下げを織り込んでいる。',
    '市場では利下げを織り込む動きがある。',
    'Dan Ives’ Top 5 AI Revolution Stock Picks',
    'Want to Play Defense With Your Stock Portfolio? Here Are Pros’ Picks.',
    "Here Are Pros' Picks",
    'Wall Street Top Picks for 2027',
  ]) check(`伏せる（qa の3回目）: ${s}`, maskedAll(s), JSON.stringify(maskForwardLooking(s)))
  // qa の実測で漏れた英語の見出し
  for (const s of [
    'Which Tech Stock Is the Better Buy for 2027?',
    'Investor Tries to Move Money Before Stocks Fall Further This Year',
    'Is Marvell a dip or a trap?',
    "Tesla's $1.6 Trillion Already Prices In Moderate Cybercab Success.",
    'Is the bad news priced in for Apple?',
    'Should You Buy the Dip in Nvidia?',
  ]) check(`伏せる（英語・qa 実測）: ${s}`, maskedAll(s), JSON.stringify(maskForwardLooking(s)))
  // 過去の事実でも「コンセンサス」は市場の読みの語なので伏せたまま（MC・法務の線）
  check('伏せる: EPSは市場コンセンサスを上回った（過去の事実の文でも、区分A の語は伏せる）', maskedAll('EPSは市場コンセンサスを上回った'))
  check('伏せる: 「（いま…）」の外に金額と将来の語がある文（括弧を取り除いても当たる）', maskedAll('EPS（いま$6.08[2]）は今後$7.00に増える見込み。'))
  check('伏せる: 「まで上昇する」（過去形でない）', maskedAll('株価は$250まで上昇する。') && maskedAll('1,500円まで下がりそうだ。'))
  check('伏せる: 株価に「プラス」「マイナス」（直後が数字でない）', maskedAll('利下げは株価にプラスに働く。') && maskedAll('株価にはマイナスの影響。'))
  check('どれも判定の関数 isForwardLooking でも true', MASK.every(isForwardLooking))
}

// ── C. 伏せない例 ────────────────────────────────────────────────────────
console.log('C. 伏せない例（伏せすぎの歯止め）')
{
  const KEEP = [
    // SPEC §7
    '現在値 200.00 USD（前日比 +0.50%）[1]。',
    '2023-01-05 買 @150.00',
    'MACD強気・RSI58中立',
    '次の決算で営業利益率（いま30.1%[2]）が保たれるか。',
    '売上 391.0B（2024年度）[2]。',
    '## この先に確かめたいこと',
    '### 崩れたと読める変化',
    '注目すべき点は配当の継続性である。',
    '必ずしも一致しない。',
    '金利が上がると借入コストが増える。',
    '割安重視の読者にとって',
    // LEGAL 必須制約6
    '円安が業績の追い風になった（2024年度）[2]',
    '（いま4.00%[n]）が設定した3%を下回ると、この条件そのものが成り立たなくなる',
    // 指示文が書かせる文・画面の定型
    '配当利回り（いま4.00%[3]）が、設定した3%を下回ると、この条件そのものが成り立たなくなる。',
    '初期資金$100,000を想定した仮想資金のシミュレーションである。',
    'このレポートは、この先の株価や値動きの向きを示さない。',
    '事業が強いことと、いまの値段で持つことの良し悪しは別の問いであり、このレポートは後者を判定しない。',
    '終値が50日移動平均を下抜けで売り（いまの終値 187.20 USD・50日線 185.10 USD）[1]。',
    'どこに境目を置くかは、記録を書く人が自分で決めるところ。',
    '【注目】に1つだけ書くなら、上の確かめる点のどれを選び、それはなぜか？',
    '円高が進むと、海外売上の円換算が減る。',
    'Apple reports record quarterly revenue',
    // 過去の事実の英語の見出し（レビュー C-1 の伏せない例）
    'Apple shares rose 3% after earnings',
    'Microsoft beats estimates',
    'Apple shares rose 3% after earnings（Reuters）',
    'Nvidia revenue jumped 94% last quarter',
    'Tesla stock fell 5% on Monday',
    'Amazon raises dividend to $0.25 per share',
    // qa の実測で消えた例（「84.13USD」＋「しうる」）。区分B の将来から「うる・得る・期待」を外した
    '5. **(a) ドル指数DXY・WTI原油（マクロ）** — (b) DXY=103.73（…）、WTI=84.13USD（…）[3] — (c) 輸出・コスト環境は自動車の利益率（前提4）に影響しうるため — (d) …',
    '原油（WTI=84.13USD[3]）はコストに影響しうる。',
    '配当（年$0.96[3]）を得るには、権利確定日に持っている必要がある。',
    '前期は$1.2Bの利益を得た[2]。',
    // qa の3回目: 「織り込んで」で問いが消えた・いまの値動きの描写は伏せない・倍率でない「高い」は伏せない
    '- 【見立て】に、勝率33.3%という過去実測[4]をどう織り込んで書くか。',
    '【注目】に、決算の数字をどう織り込んで書くか？',
    'Apple Stock Polishes Breakout…',
    // qa の4回目: 会社名の Target（所有格・文頭）は将来の語に数えない
    'Target’s Shoppers Are Coming Back as Store Traffic Jumps 5% After Falling 2.2% a Year Ago. Can the Momentum Last?',
    "Target's Shoppers Are Coming Back as Store Traffic Jumps 5% After Falling 2.2% a Year Ago. Can the Momentum Last?",
    'Target Shoppers Return as Traffic Jumps 5%',
    'Target Raises Quarterly Dividend to $1.14',
    "Walmart and Target's sales rose 3% last quarter",
    // qa の4回目: 「市場」の後に名詞が続く形は、値づけの「織り込」に数えない
    '- 【見立て】に、市場環境をどう織り込んで書くか。',
    '【注目】に、市場指標の変化をどう織り込むか？',
    '市場全体の動きを計画に織り込んでいる（会社の説明）[2]。',
    'ROEが高い（151.9%[1]）。',
    '営業利益率が高い水準で保たれている[2]。',
    '為替の前提を計画に織り込んでいる（会社の説明）[2]。',
    // qa の2回目: 「織り込」だけで問いが消えた
    '【見立て】に、金利の変化をどう織り込みますか？',
    '【降りる条件】に、為替の前提をどう織り込むか？',
    '52週高値 243.37・52週安値 148.80・現在値 160.12[1]。',
    'この教訓の警戒水準（最大ドローダウン20%）には該当しません。',
    REPORT_SOURCES_LINE,
    // 倍率は、実測値と定義だけなら伏せない
    'PER=39.19x（株価を1株あたり利益で割った値）[1]。',
    'PEG=2.85x（PERを利益の伸び率で割った値）[1]。',
    '割安重視の読者向けに、PER・PBRを先に取り上げる。',
    '営業利益率は30.1%と高めである[2]。',
    // 過去の事実の英語（"a dip"・"prices in" に当てない形）
    'Apple shares dipped 2% on Tuesday',
    'Oil prices rose 3% last week',
    'Oil prices in Europe rose',
    'Home prices in the U.S. climbed 4% last year',
    'Nvidia priced its notes at par',
    // 実測で消えた例（レビュー W-2）
    'この先の決算で、EPS（いま$6.08[2]）が増え続けるかを確かめる。',
    '今後の決算で売上高（いま$391.0B[2]）が保たれるか。',
    '配当（いま年$0.96[3]）が今後も続くか。',
    '1株配当（いま90円[2]）が来期も維持されるか。',
    '$100,000が一時$71,600まで下落した[3]',
    '株価は過去5年でプラス180%と大きく上昇した',
    '営業利益率は前年から1.2pt改善した',
    'バイ&ホールドなら…になっていた可能性がある',
    '高値は$250まで上がった[1]。',
    '株価は前日比マイナス0.50%だった[1]。',
    FORWARD_MASK_TEXT,
    FORWARD_MASK_SECTION_TEXT,
    `## ${OUTLOOK_HEADING}`,
    ...OUTLOOK_SUBHEADINGS.map(s => `### ${s}`),
  ]
  for (const s of KEEP) check(`伏せない: ${s}`, untouched(s), JSON.stringify(maskForwardLooking(s)))
}

// ── D. 形 ────────────────────────────────────────────────────────────────
console.log('D. 形（文ごと・印を残す・まとめる・2回かけても同じ）')
{
  const r1 = maskForwardLooking('A。目標株価は$250。B。')
  check('混ざった行は当たった1文だけ置き換わる（masked=1）', r1.masked === 1 && r1.text === `A。${FORWARD_MASK_TEXT}B。`, JSON.stringify(r1))

  const r2 = maskForwardLooking('- 目標株価は$250。')
  check('箇条の印「- 」が残る', r2.masked === 1 && r2.text === `- ${FORWARD_MASK_TEXT}`, JSON.stringify(r2))
  for (const [prefix, name] of [['• ', '• '], ['* ', '* '], ['1. ', '1. '], ['  - ', '字下げした - '], ['## ', '## '], ['### ', '### ']] as const) {
    const r = maskForwardLooking(`${prefix}目標株価は$250。`)
    check(`行頭の印「${name}」が残る`, r.masked === 1 && r.text === `${prefix}${FORWARD_MASK_TEXT}`, JSON.stringify(r))
  }

  const r3 = maskForwardLooking('A。目標株価は$250。上値は重い。B。')
  check('続けて当たった2文は印1つにまとまり、masked は文の数（2）', r3.masked === 2 && r3.text === `A。${FORWARD_MASK_TEXT}B。`, JSON.stringify(r3))

  const r4 = maskForwardLooking('目標株価は$250！本当に？A。')
  check('「！」「？」でも文に分ける', r4.masked === 1 && r4.text === `${FORWARD_MASK_TEXT}本当に？A。`, JSON.stringify(r4))

  const multi = [
    '## 現状分析', '現在値 200.00 USD[1]。今後、株価は$250まで上昇する可能性がある。', '',
    '- 強み: 営業利益率 30.1%[2]。', '- 上値余地がある。', '',
    `## ${OUTLOOK_HEADING}`, '### 強みとリスク（いまの事実から）', '- リスク: 目標株価の引き下げ。', '- 押し目を待つ。', '',
    '### 書くときの問い', '【注目】に何を書くか？',
  ].join('\n')
  const once = maskForwardLooking(multi)
  const twice = maskForwardLooking(once.text)
  check('2回かけても文は変わらない（2回目の masked は 0）', twice.text === once.text && twice.masked === 0, JSON.stringify(twice))
  check('何も当たらない文章は1文字も変えない', untouched('## 現状分析\n現在値 200.00 USD[1]。\n\n- 強み: 営業利益率 30.1%[2]。'))
  check('空の文字列はそのまま', maskForwardLooking('').text === '' && maskForwardLooking('').masked === 0)
  check('行の数え方: 伏せた文は全部で4', once.masked === 4, `masked=${once.masked}`)

  // 見出しの下が全部伏せられたとき（LEGAL suggestion 4）
  check('小見出しごと全部伏せたときの1行は決まった文', FORWARD_MASK_SECTION_TEXT === '（この小見出しの文は、すべて表示していません）')
  const lines = once.text.split('\n')
  const at = lines.indexOf('### 強みとリスク（いまの事実から）')
  check('小見出しの下の文がすべて伏せられたら、本文の代わりに「この小見出しの文は、すべて表示していません」の1行（見出しと次の見出しは残る）',
    at >= 0 && lines[at + 1] === FORWARD_MASK_SECTION_TEXT && lines[at + 2] === '' && lines[at + 3] === '### 書くときの問い'
    && lines.filter(l => l === FORWARD_MASK_SECTION_TEXT).length === 1, JSON.stringify(lines))
  check('一部だけ伏せた見出しの下は、その1行にしない（残った文と印を出す）',
    lines[1] === `現在値 200.00 USD[1]。${FORWARD_MASK_TEXT}` && lines[3] === '- 強み: 営業利益率 30.1%[2]。' && lines[4] === `- ${FORWARD_MASK_TEXT}`, JSON.stringify(lines.slice(0, 6)))
  check('伏せた文が無い見出しの下は変えない（最後の小見出し）', lines[lines.length - 1] === '【注目】に何を書くか？')
  {
    const r = maskForwardLooking('### A\n目標株価は$250。[3]\n\n### B\n本文。')
    check('引用番号だけが残っても「全部伏せた」と数える', r.text === `### A\n${FORWARD_MASK_SECTION_TEXT}\n\n### B\n本文。` && r.masked === 1, JSON.stringify(r))
  }
  {
    const r = maskForwardLooking('目標株価は$250。\n上値は重い。')
    check('見出しの前（先頭）の文は、全部伏せても文ごとの印のまま', r.text === `${FORWARD_MASK_TEXT}\n${FORWARD_MASK_TEXT}` && r.masked === 2, JSON.stringify(r))
  }
  // 強調の印（レビュー W-3）: 結果に「****」を残さない・印の数は偶数
  for (const [s, want] of [
    ['**目標株価は$300です。**', `**${FORWARD_MASK_TEXT}**`],
    ['強み。**目標株価は$300です。**次。', `強み。**${FORWARD_MASK_TEXT}**次。`],
    ['**強み。目標株価は$250。**残り。', `**強み。${FORWARD_MASK_TEXT}**残り。`],
    ['**A。B目標株価**C。D。', `**A。**${FORWARD_MASK_TEXT}D。`],
    ['- **リスク**: 目標株価は$300。', `- ${FORWARD_MASK_TEXT}`],
  ] as const) {
    const r = maskForwardLooking(s)
    check(`強調の印: ${s} → 「****」が無い・印は偶数`, r.text === want && !r.text.includes('****') && (r.text.match(/\*\*/g) ?? []).length % 2 === 0 && r.masked === 1, JSON.stringify(r))
  }
  // 改行をまたぐ文（レビュー W-1）
  {
    const r = maskForwardLooking('今後、株価は\n$250まで上昇する。次の文。')
    check('改行をまたぐ文: 前の行が「。」で終わらず、次の行が印なしで続くとき、つないで判定して両方伏せる',
      r.text === `${FORWARD_MASK_TEXT}\n${FORWARD_MASK_TEXT}次の文。` && r.masked === 2, JSON.stringify(r))
    check('改行をまたぐ文: 2回かけても同じ', maskForwardLooking(r.text).text === r.text && maskForwardLooking(r.text).masked === 0)
    const en = maskForwardLooking('Analysts raise price\ntarget on Apple')
    check('改行をまたぐ英語の語（price＋改行＋target）も伏せる', en.masked === 2 && !en.text.includes('price') && !en.text.includes('target'), JSON.stringify(en))
    const a = '現在値 200.00 USD[1]。\n今後の決算で確かめる。'
    check('前の行が「。」で終わっていれば、つながない', untouched(a))
    const b = '現在値 200.00 USD[1]\n- 今後の決算で確かめる。'
    check('次の行に行頭の印（- ）があれば、つながない', untouched(b))
    const c = '## 現在値 200.00 USD\n今後の決算で確かめる。'
    check('見出しの行は、次の行とつながない', untouched(c))
    const d = '売上は 391.0B\n（2024年度）[2]。'
    check('つないでも当たらなければ、1文字も変えない', untouched(d))
  }
}

// ── E. stableStreamingText ───────────────────────────────────────────────
console.log('E. 流れている途中は、書き終わった所までだけ')
{
  check("stableStreamingText('A。B途中') === 'A。'", stableStreamingText('A。B途中') === 'A。')
  check('改行でも区切る', stableStreamingText('## 見出し\n本文の途中') === '## 見出し\n')
  check('区切りがまだ無ければ空', stableStreamingText('書きかけ') === '' && stableStreamingText('') === '')
  check('書き終わった文章はそのまま', stableStreamingText('A。B。') === 'A。B。' && stableStreamingText('A！B？') === 'A！B？')
  const stream = '現在値 200.00 USD[1]。今後、株価は$250まで上昇する可能性がある。次の文'
  let leaked = false
  for (let i = 1; i <= stream.length; i++) {
    const shown = maskForwardLooking(stableStreamingText(stream.slice(0, i))).text
    if (shown.includes('$250') || shown.includes('上昇する')) leaked = true
  }
  check('1文字ずつ流しても、伏せる文の一部が一度も画面に出ない', !leaked)
}

// ── E2. 途中で止まったときの知らせ ───────────────────────────────────────
console.log('E2. 途中で止まったか（「## 引用元」の見出しの後に、決まった1行が出ているか）')
{
  check('知らせの文は決まった文', REPORT_TRUNCATED_TEXT === 'AIの文は途中で止まりました。最後の節まで届いていません。' && !REPORT_TRUNCATED_TEXT.includes('上限') && REPORT_LAST_HEADING === '引用元')
  check('止まった文は、伏せる判定に当たらない（自分の知らせを伏せない）', !isForwardLooking(REPORT_TRUNCATED_TEXT))
  check('引用元の決まった1行は決まった文で、伏せる判定に当たらない',
    REPORT_SOURCES_LINE === '番号[n]の出所は、このレポートの下の「引用元・参照リンク」に並べています（開くと番号ごとに見られます）。' && !isForwardLooking(REPORT_SOURCES_LINE))
  const body = '## 前提\n本文。\n\n## AIトレーダーの実績\n実績は1件です[4]。\n\n## 根拠チェーン\n矛盾なし。\n\n'
  const full = `${body}## 引用元\n${REPORT_SOURCES_LINE}`
  check('見出しの後に決まった1行があれば false（最後まで届いた）', isReportTruncated(full) === false)
  check('最後まで届いた文章は、伏せる関数を掛けても1文字も変わらない', untouched(full))
  check('改行が CRLF でも false', isReportTruncated(full.replace(/\n/g, '\r\n')) === false)
  check('揺れを許す: 末尾の「。」が無い・行末に空白・間に空行・全角の［ｎ］・強調の印・箇条の印',
    [
      `${body}## 引用元\n${REPORT_SOURCES_LINE.replace(/。$/, '')}`,
      `${body}## 引用元\n${REPORT_SOURCES_LINE}  \n`,
      `${body}## 引用元\n\n${REPORT_SOURCES_LINE}\n`,
      `${body}## 引用元\n${REPORT_SOURCES_LINE.replace('[n]', '［ｎ］')}`,
      `${body}## 引用元\n**${REPORT_SOURCES_LINE}**`,
      `${body}## 引用元\n- 番号[n]の出所は、 このレポートの下の「引用元・参照リンク」に並べています（開くと番号ごとに見られます）。`,
      `${body}## 引用元\n番号[n]の出所は、このレポートの下の「引用元・参照リンク」に並べています(開くと番号ごとに見られます)。`,
    ].every(t => isReportTruncated(t) === false))
  const cut = '## 前提\n本文。\n\n## AIトレーダーの実績\nこの銘柄のクローズ済み仮想売買は1件です['
  check('6節目の途中で止まった文章（qa の1回目の形）は true', isReportTruncated(cut) === true)
  // qa の2回目（NVDA・4,937字）: 「## 引用元」の見出しは出たが、一覧の1行目の途中で止まった
  const cutInSources = `${body}## 引用元\n[1] Yahoo Finance — NVDA 銘柄ページ（株価・5年チャ`
  check('「## 引用元」の見出しの後、一覧の途中で止まった文章（qa の2回目の形）は true', isReportTruncated(cutInSources) === true)
  check('見出しだけ出て中身が無い・決まった1行の途中で止まった場合も true',
    isReportTruncated(`${body}## 引用元`) && isReportTruncated(`${body}## 引用元\n`) && isReportTruncated(`${body}## 引用元\n番号[n]の出所は、このレポートの下の「引用元・参`))
  check('旧い1行（「…に並べています。」で終わる・括弧書きが無い）では「届いた」と判定しない',
    isReportTruncated(`${body}## 引用元\n番号[n]の出所は、このレポートの下の「引用元・参照リンク」に並べています。`) === true
    && isReportTruncated(`${body}## 引用元\n番号[n]の出所は、このレポートの下の「引用元・参照リンク」に並べています（開くと番号ごとに`) === true)
  check('決まった1行が見出しより前にあるだけでは false にしない（見出しの後に要る）', isReportTruncated(`${REPORT_SOURCES_LINE}\n${body}## 引用元\n[1] Yahoo`) === true)
  check('空の文章は true（まだ何も届いていない）', isReportTruncated('') === true)
  check('「### 引用元」や、文の中の「## 引用元」は見出しに数えない',
    isReportTruncated(`### 引用元\n${REPORT_SOURCES_LINE}`) && isReportTruncated(`最後の「## 引用元」まで書く。\n${REPORT_SOURCES_LINE}`))
  check('止まった文章に stableStreamingText を掛けると、書きかけの末尾が落ちる（…1件です[／[1] Yahoo Finance — NVDA…）',
    stableStreamingText(cut) === '## 前提\n本文。\n\n## AIトレーダーの実績\n' && !maskForwardLooking(stableStreamingText(cut)).text.includes('1件です[')
    && stableStreamingText(cutInSources) === `${body}## 引用元\n` && !stableStreamingText(cutInSources).includes('Yahoo'))
}

// ── F. 引用元一覧（C1） ──────────────────────────────────────────────────
console.log('F. 引用元一覧のラベルにも同じ判定（ニュースの見出し）')
{
  check('伏せたときの文は法務の文そのまま', SOURCE_MASK_TEXT === '（見出しに、このサイトで書かない言い方を含むため表示していません）')
  const a = maskSourceLabel('Apple price target raised to $300 by Morgan Stanley（Reuters）')
  check('英語の見出し（price target）: 見出しを伏せ、出所だけ残す', a.masked && a.text === `${SOURCE_MASK_TEXT}— 出所（Reuters）`, a.text)
  const b = maskSourceLabel('トヨタの目標株価を３，５００円に引き上げ（日本経済新聞）')
  check('日本語の見出し（目標株価・全角数字）: 見出しを伏せ、出所だけ残す', b.masked && b.text === `${SOURCE_MASK_TEXT}— 出所（日本経済新聞）` && !b.text.includes('目標株価'), b.text)
  const c = maskSourceLabel('Why Apple stock could hit $300, a 20% upside（ニュース）')
  check('出所が取れなかったときの既定（ニュース）もそのまま出す', c.masked && c.text === `${SOURCE_MASK_TEXT}— 出所（ニュース）`, c.text)
  const d = maskSourceLabel('Analysts see upside for Apple')
  check('末尾に出所の括弧が無ければ「出所不明」', d.masked && d.text === `${SOURCE_MASK_TEXT}— 出所（出所不明）`, d.text)
  for (const [label, publisher] of [
    ['Nvidia Stock Could Soar 50%（Motley Fool）', 'Motley Fool'],
    ['Nvidia Stock Price Prediction 2030: Where will it be?（24/7 Wall St.）', '24/7 Wall St.'],
    ['3 Reasons to Buy Nvidia Stock Now（Motley Fool）', 'Motley Fool'],
    ['Why Nvidia Stock Could Soar（Motley Fool）', 'Motley Fool'],
    ['Apple could hit $300（Barrons.com）', 'Barrons.com'],
  ] as const) {
    const r = maskSourceLabel(label)
    check(`引用元で伏せる（実測で漏れた見出し）: ${label}`, r.masked && r.text === `${SOURCE_MASK_TEXT}— 出所（${publisher}）`, r.text)
  }
  for (const label of [
    'Apple shares rose 3% after earnings（Reuters）',
    'Microsoft beats estimates（Bloomberg）',
    'Apple reports record quarterly revenue（ニュース）',
    'Nvidia revenue jumped 94% last quarter（CNBC）',
    'トヨタ、4〜9月期の営業利益は2兆円（日本経済新聞）',
  ]) {
    const r = maskSourceLabel(label)
    check(`引用元で伏せない（過去の事実の見出し）: ${label}`, !r.masked && r.text === label, r.text)
  }
  const e = maskSourceLabel('Apple reports record quarterly revenue（Reuters）')
  check('当たらない見出しは1文字も変えない', !e.masked && e.text === 'Apple reports record quarterly revenue（Reuters）')
  check('伏せたあとの文にもう一度かけても変わらない', maskSourceLabel(a.text).text === a.text && !maskSourceLabel(a.text).masked)

  // サーバーが作る決まったラベル（app/api/report/prepare/route.ts）は伏せない
  const route = read('app/api/report/prepare/route.ts')
  check('前提: ニュースのラベルは「見出し（出所）」の形（route.ts を読むだけ）', route.includes("label: `${nw.title}（${nw.publisher || 'ニュース'}）`"))
  const FIXED = [
    'Yahoo Finance — AAPL 銘柄ページ（株価・5年チャート・指標）',
    'Yahoo Finance — 7203.T 決算（年次・複数期）',
    'Yahoo Finance — マクロ/市場指標（S&P500・Nasdaq・VIX・米金利・ドル指数・原油）',
    'InvestSim バックテストエンジン（実データ純計算・5年日足）',
    'InvestSim AIトレーダー実績・学習メモリ（全AIセッション）',
    'Claude AI（claude-opus-4-8）',
  ]
  const hit = FIXED.filter(l => maskSourceLabel(l).masked)
  check('サーバーが作る決まったラベル6種は伏せない', hit.length === 0, hit.join(' / '))
  check('前提: その決まったラベルの形が route.ts に今もある',
    route.includes('銘柄ページ（株価・5年チャート・指標）') && route.includes('決算（年次・複数期）') && route.includes('マクロ/市場指標（S&P500・Nasdaq・VIX・米金利・ドル指数・原油）')
    && route.includes('InvestSim バックテストエンジン（実データ純計算・5年日足）') && route.includes('InvestSim AIトレーダー実績・学習メモリ（全AIセッション）'))
}

// ── G. 画面への配線と必須の表記 ──────────────────────────────────────────
console.log('G. 画面（app/learn/page.tsx・components/analyze/AnalyzeBanner.tsx）への配線と必須の表記')
{
  const page = read('app/learn/page.tsx')
  check('page は @/lib/report/outlook から maskForwardLooking・stableStreamingText・maskSourceLabel を読む',
    /import \{[^}]*\bmaskForwardLooking\b[^}]*\} from '@\/lib\/report\/outlook'/.test(page)
    && /import \{[^}]*\bstableStreamingText\b[^}]*\} from '@\/lib\/report\/outlook'/.test(page)
    && /import \{[^}]*\bmaskSourceLabel\b[^}]*\} from '@\/lib\/report\/outlook'/.test(page))
  check('全文を出すのは、書き終わり（done）かつ最後の見出しまで届いたときだけ。流れている途中・失敗・途中停止・上限で止まったときは、書き終わった文まで',
    page.includes("maskForwardLooking(reportPhase === 'done' && !isReportTruncated(report) ? report : stableStreamingText(report))") && page.includes('[report, reportPhase]')
    && !page.includes("reportPhase === 'generating' ? stableStreamingText(report)") && !page.includes("reportPhase === 'done' ? report :"))
  check('途中で止まった判定は、done に限らず generating 以外のすべての状態で行う（失敗・途中停止も同じ扱い）',
    page.includes("const reportTruncated = report !== '' && reportPhase !== 'generating' && isReportTruncated(report)"))
  {
    const at = page.indexOf('{REPORT_TRUNCATED_TEXT}')
    check('途中で止まった知らせの1行: text-small text-ink-2・本文と同じ面の中（畳まない＝引用元の DetailsSection より前）・文は定数から',
      at > 0 && /\{reportTruncated && \(\s*<p className="[^"]*\btext-small text-ink-2\b[^"]*">\{REPORT_TRUNCATED_TEXT\}<\/p>\s*\)\}/.test(page)
      && page.indexOf('<MarkdownView text={shown.text}') < at && at < page.indexOf('{/* Sources */}'))
  }
  check('<MarkdownView text={report} の形が残っていない（生の文を描かない）・描くのは shown.text だけ',
    !page.includes('<MarkdownView text={report}') && page.includes('<MarkdownView text={shown.text} allowedUrls={reportLinkUrls} />')
    && (page.match(/<MarkdownView /g) ?? []).length === 1)
  // AI の文の中のリンク（レビュー W-5）
  {
    const allowed = new Set(['https://finance.yahoo.com/quote/AAPL'])
    check('isAllowedReportLink: 引用元の URL と完全に一致するものだけ true（前方一致・末尾の違い・別ドメインは false）',
      isAllowedReportLink('https://finance.yahoo.com/quote/AAPL', allowed)
      && !isAllowedReportLink('https://finance.yahoo.com/quote/AAPL/', allowed)
      && !isAllowedReportLink('https://finance.yahoo.com/quote/AAPL?x=1', allowed)
      && !isAllowedReportLink('https://finance.yahoo.com.evil.example/quote/AAPL', allowed)
      && !isAllowedReportLink('https://evil.example/', allowed)
      && !isAllowedReportLink('https://evil.example/', new Set()))
    check('page: 押せる形にしてよい URL は bundle.sources の URL だけから作る',
      page.includes('new Set((bundle?.sources ?? []).flatMap(s => (s.url ? [s.url] : [])))'))
    const at = page.indexOf('function renderInline(')
    const fn = page.slice(at, page.indexOf('function MarkdownView('))
    const anchors = fn.match(/<a /g) ?? []
    check('page: renderInline の <a> は2つで、どちらも直前に isAllowedReportLink の確認がある（通らなければ <span> の文字だけ）',
      at > 0 && anchors.length === 2
      && /if \(!isAllowedReportLink\(md\[2\], allowedUrls\)\) return <span key=\{key\}>\{md\[1\]\}<\/span>\s*return <a key=\{key\} href=\{md\[2\]\}/.test(fn)
      && /if \(!isAllowedReportLink\(part, allowedUrls\)\) return <span key=\{key\} className="break-all">\{part\}<\/span>\s*return <a key=\{key\} href=\{part\}/.test(fn))
    check('page: renderInline の呼び出しはすべて allowedUrls を渡す',
      (page.match(/renderInline\(/g) ?? []).length === 3 && (page.match(/renderInline\([^\n]*, allowedUrls\)/g) ?? []).length === 2)
  }
  // W6 の1行（一字も変えない）
  const W6 = 'AIの文のうち{shown.masked}文は、このサイトで書かない言い方（この先の株価や値動きに触れる言い方）を含んでいたため、表示していません。'
  check('伏せた数の1行は法務の文そのまま（W6）', page.includes(W6))
  const w6At = page.indexOf(W6)
  const before = page.slice(Math.max(0, w6At - 260), w6At)
  check("その1行は generating 以外のすべての状態で masked > 0 なら出す（done に限らない）",
    before.includes("{reportPhase !== 'generating' && shown.masked > 0 && (") && !page.includes("reportPhase === 'done' && shown.masked"))
  check('その1行の文字は text-small text-ink-2（畳まない＝DetailsSection の外・本文と同じ面の中）',
    /<p className="[^"]*\btext-small text-ink-2\b[^"]*">\s*AIの文のうち/.test(page)
    && page.indexOf('<MarkdownView text={shown.text} />') < w6At && w6At < page.indexOf('{/* Sources */}'))
  // W10
  check('レポート生成ボタンの横の文は法務の文そのまま（W10）',
    page.includes('この条件（プリセット「{preset.label}」・{symbol}）でAIがレポート（現状分析・決算書の推移・AIトレーダーの実績・{OUTLOOK_HEADING}）を執筆します。この先の株価や値動きの見通しは出しません（AIの文に混じったときは、その文を伏せます）。'))
  // C1
  check('引用元一覧は s.label をそのまま描かない（maskSourceLabel(s.label) を通す・リンクは残す）',
    page.includes('maskSourceLabel(s.label)') && !page.includes('>{s.label}<') && page.includes('href={s.url}'))
  // 必須制約7
  const store = ['localStorage', 'sessionStorage', 'indexedDB', 'document.cookie'].filter(w => page.includes(w))
  check('page は伏せる前の文をブラウザの保存領域に残さない（localStorage・sessionStorage・indexedDB・cookie を使わない）', store.length === 0, store.join(', '))
  check('page: 「レポートは保存されません」と既存の免責が残っている',
    page.includes('レポートは保存されません（画面を離れると消えます）。') && page.includes('資金はすべて仮想であり、実際の投資成果を保証しません。'))
  const out = read('lib/report/outlook.ts')
  const io = ['localStorage', 'sessionStorage', 'fetch(', 'console.', "from 'node:", 'process.env'].filter(w => out.includes(w))
  check('outlook.ts は純関数と定数だけ（保存・通信・記録をしない）', io.length === 0, io.join(', '))

  const banner = read('components/analyze/AnalyzeBanner.tsx')
  check('AnalyzeBanner: 並べる画面は「いまはありません」（ホームの言い方にそろえる・「準備中です」と約束しない）',
    banner.includes('あなたが書いたメモとAIのメモを左右に並べて読む画面は、いまはありません。') && !banner.includes('準備中です')
    && read('lib/entry/home-text.ts').includes("compare: '自分のメモとAIのメモを左右に並べて読む画面は、いまはありません。'"))
  check('AnalyzeBanner: 免責の文はそのまま',
    banner.includes('本ページのAIレポートは投資助言ではありません。') && banner.includes('投資判断はご自身の責任で行ってください。'))
}

// ── H. 全体の語 ──────────────────────────────────────────────────────────
console.log('H. 全体の語（未来予想・根拠つき）')
{
  const appFiles = [...walk('app'), ...walk('components')]
  const libFiles = walk('lib')
  const has = (files: string[], w: string) => files.filter(f => read(f).includes(w))
  const a = has(appFiles, '未来予想')
  check(`「未来予想」が app/**・components/** に0件（注釈も・${appFiles.length}ファイル）`, appFiles.length > 50 && a.length === 0, a.join(', '))
  const l = has(libFiles, '未来予想')
  check('「未来予想」は lib/** では lib/report/outlook.ts だけ（伏せる語の一覧と注釈）', JSON.stringify(l) === JSON.stringify(['lib/report/outlook.ts']), l.join(', '))
  const k = has(appFiles, '根拠つき')
  check('「根拠つき」が app/**・components/** に0件', k.length === 0, k.join(', '))
}

// ── 結果 ─────────────────────────────────────────────────────────────────
console.log('')
if (failures > 0) {
  console.error(`NG: ${failures}件のチェックが失敗しました（合格 ${passes}件）`)
  process.exit(1)
}
console.log(`OK: 全${passes}チェック合格（/learn AIレポート・この先の株価や値動きに触れる文を伏せる）`)
