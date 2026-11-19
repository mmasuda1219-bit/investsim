// /learn の AIレポートの節「この先に確かめたいこと」（旧「未来予想」）の呼び名と、
// 「この先の株価や値動きに触れる言い方」を画面で伏せるための純関数（2026-11-18）。
//
// 正: docs/design/report-outlook-2026-11-18/SPEC.md（strategist）と LEGAL.md（legal-compliance）。
// 食い違うところは LEGAL が優先。
//
// 目的（不変条件が守りたいもの）:
//  - ホームの約束「この先の株価は出しません。」を、レポートの画面でも本当にする。
//    指示文（lib/report/prompt.ts）で禁じたうえで、AI がうっかり書いた文を画面で文ごと伏せる。
//  - 伏せたことは隠さない（伏せた文の数を画面の1行で示す）。
//
// 限界（DECISIONS.md に MC が記録する）:
//  - 伏せるのは表示だけ。生の文はブラウザに届く（app/api は凍結中のためサーバー側では消せない）。
//  - 決まった語を使わない言い換えは抜けうる（指示文と qa の実地確認で補う）。
//
// ここは純関数と定数だけ（I/O なし・保存なし）。伏せる前の文をどこにも残さない（LEGAL 必須制約7）。
// lib/report/prompt.ts と lib/report/profile.ts の両方が読むので、輪にならないようこの1ファイルに置く。

import { FORBIDDEN_IN_OUTPUT } from '@/lib/investors/rulebooks/forbidden'

/** 節の見出し（「## 」は付けない）。オーナー決定 2026-11-18。 */
export const OUTLOOK_HEADING = 'この先に確かめたいこと'

/** 節の中の5つの小見出し（「### 」は付けない）。名前で引く（添字で読まない）。 */
export const OUTLOOK_SUB = {
  premise: 'この条件が前提にしていること',
  verify: '次に出る情報で確かめる点',
  strengthsRisks: '強みとリスク（いまの事実から）',
  // 「合図」は売買シグナルを連想させるので「変化」（LEGAL suggestion 1）。
  // 「前提が…」で始めないのは、「## 前提」の文字列を含んで見出しの検査に誤って当たるため。
  broken: '崩れたと読める変化',
  questions: '書くときの問い',
} as const

/** 小見出しの並び（この順序で出させる）。 */
export const OUTLOOK_SUBHEADINGS: readonly string[] = [
  OUTLOOK_SUB.premise,
  OUTLOOK_SUB.verify,
  OUTLOOK_SUB.strengthsRisks,
  OUTLOOK_SUB.broken,
  OUTLOOK_SUB.questions,
]

// ── 分量（2026-11-18・オーナー決定: 書ける量の上限は上げず、各節を短く書かせる） ─────────────
// 上限（maxTokens 4500）では、長く書くと6節目の途中で止まり、この節まで届かなかった（qa の実測）。
// 節ごとの目安の字数をここ1か所に置き、指示文（prompt.ts）と検査が同じ数を読む。
// qa の2回目の実測: AI は目安を約2割超えて書く（4,000字の目安で 4,937字・引用元の一覧の途中で止まった）。
// そこで目安を合計 3,400字に下げ、引用元の節は決まった1行だけにした。
// qa の3回目の実測: 3回とも最後の1行まで届いたが、AI は目安の約1.35倍を書き、上限との差が 146 トークンの回があった。
// 全体の目安を「およそ3,000字」に下げた（節の目安の合計は 2,930。合計は全体の目安を超えない）。

/** レポート全体の目安の字数（和文・およその数。節の目安の合計はこれを超えない） */
export const REPORT_TOTAL_CHARS = 3000

/** 9つの見出し（「## 」は付けない）と、節ごとの目安の字数。並びは出力の順。合計は REPORT_TOTAL_CHARS 以下。 */
export const REPORT_SECTION_CHARS: readonly (readonly [heading: string, chars: number])[] = [
  ['前提', 120],
  ['使用理論', 250],
  ['バックテスト結果', 400],
  ['現状分析', 350],
  ['決算書分析（複数期推移）', 350],
  ['AIトレーダーの実績', 200],
  [OUTLOOK_HEADING, 950],
  ['根拠チェーン', 250],
  // 引用元は決まった1行だけ（REPORT_SOURCES_LINE）。一覧は画面がレポートの下に出している
  ['引用元', 60],
]

/** 最後の見出し。これが出ていなければ、レポートは途中で止まっている。 */
export const REPORT_LAST_HEADING = REPORT_SECTION_CHARS[REPORT_SECTION_CHARS.length - 1][0]

/**
 * 「## 引用元」の下に書かせる、決まった1行。引用元の一覧（番号・ラベル・リンク）は画面がレポートの下の
 * 「引用元・参照リンク」に出しているので、AI には一覧を書かせない（書ける量を使わない・見出しを写させない）。
 * この1行が出ていることが「最後まで書き終わった」印になる。
 * 一覧は畳んであるので、開けば番号ごとに見られることを添える（2026-11-19）。
 */
export const REPORT_SOURCES_LINE = '番号[n]の出所は、このレポートの下の「引用元・参照リンク」に並べています（開くと番号ごとに見られます）。'

/** 指示文の各見出しの直下に置く目安の1行（例:「【分量の目安: 1,100字以内】」。引用元だけは「決まった1行だけ」）。 */
export function sectionBudgetNote(heading: string): string {
  const row = REPORT_SECTION_CHARS.find(([h]) => h === heading)
  if (!row) throw new Error(`分量の目安が無い見出し: ${heading}`)
  if (heading === REPORT_LAST_HEADING) return '【分量の目安: 決まった1行だけ】'
  return `【分量の目安: ${row[1].toLocaleString('en-US')}字以内】`
}

// 見比べるためにそろえる: NFKC・空白と強調の印を取る・末尾の「。」の有無は問わない
function squash(s: string): string {
  return s.normalize('NFKC').replace(/[\s*]/g, '').replace(/。+$/, '')
}

/**
 * レポートが途中で止まっているか。
 * 最後の見出し「## 引用元」の行があり、その後に決まった1行（REPORT_SOURCES_LINE）が出ていれば「最後まで届いた」。
 * 見出しだけ出て中身の途中で止まった場合（qa の実測）も、止まったと判定する。
 * 書ける量の上限で止まっても、サーバーは「完了」として返すので、画面の側で見分ける。
 */
export function isReportTruncated(text: string): boolean {
  const lines = text.split(/\r?\n/)
  const at = lines.findIndex(l => l.trim() === `## ${REPORT_LAST_HEADING}`)
  if (at < 0) return true
  const want = squash(REPORT_SOURCES_LINE)
  return !lines.slice(at + 1).some(l => squash(l).includes(want))
}

/** 途中で止まったときに、本文の直下に出す1行。通信の失敗でも同じ文が出るので、原因（書ける量の上限）は言い切らない。 */
export const REPORT_TRUNCATED_TEXT = 'AIの文は途中で止まりました。最後の節まで届いていません。'

/**
 * 区分A: この語が入っている文は伏せる（否定の文・引用の中でも）。
 * 日本語はそのまま含まれるかを見る。英数字だけの語は「単語として」大文字小文字を区別せずに見る
 * （語の区切りは空白・ハイフン・下線。末尾の s・ed・ing は許す）。
 * "PT" だけは大文字のときだけ（"1.2pt"＝ポイント、"kept" に当たらないように）。
 */
export const REPORT_FORWARD_TERMS: readonly string[] = [
  // 将来の株価・目安
  '未来予想', '目標株価', '株価目標', '目標価格', '理論株価', '適正株価', '妥当株価', '想定株価',
  '予想株価', '株価予想', '株価予測', '株価見通し', 'フェアバリュー', '上値', '下値',
  '上昇余地', '下落余地', '値上がり余地', 'アップサイド', 'ダウンサイド',
  // 筋書き
  '強気シナリオ', '中立シナリオ', '弱気シナリオ', 'メインシナリオ', 'ベースシナリオ',
  // 高い安いの判定・市場の読み
  '正当化', '織り込み済', '織り込まれ', 'コンセンサス', '楽観しすぎ', '悲観しすぎ', '過小評価', '過大評価',
  '割安な水準', '割高な水準', '割安感', '割高感', '割高です',
  // 「織り込」だけだと「【見立て】に…をどう織り込みますか？」という問いまで消える（qa の2回目）。
  // 「織り込んで」も「…という過去実測[4]をどう織り込んで書くか」という問いを消した（qa の3回目）ので、
  // 区分A は値づけの意味にしかならない2つの形だけにし、ほかの形は「株価／市場」との組み合わせ（区分B）で見る
  // 52週の高値・安値に対する位置の読み（qa の2回目:「現在値は安値寄りです」）
  '安値寄り', '高値寄り',
  // 株価の倍率に付ける評価の語（qa の実測で伏せられずに出た・2026-11-18）
  '割高でない', '割安でない', '株価が高い状態', '株価が安い状態', '割高圏', '割安圏', '関心を引く水準',
  // qa の3回目の漏れ:「PER39.25x・PBR45.70x[1]という倍率の高さ」。「高い／高さ」だけでは見ない（「ROEが高い」まで消える）
  '倍率の高さ', '倍率の低さ', '倍率が高', '倍率が低',
  // 教訓の言い回しの引用で出た（qa の最終確認:「PER40x超はバリュエーション警戒」）
  'バリュエーション警戒',
  // 将来のリターン・売買の線
  '目標利回り', '想定リターン', '期待リターン', '損切りライン', '利確ライン',
  // 株価への効き方（LEGAL W7）
  '好材料', '悪材料', '買い材料', '売り材料', '材料視',
  // 売買の時期（LEGAL W8）
  '押し目', '買い場', '仕込み', '狙い目', '好機',
  // 英語（LEGAL C2。ニュースの見出しに混じる）
  'price target', 'target price', 'PT', 'upside', 'downside', 'fair value', 'bull case', 'bear case',
  'overvalued', 'undervalued', 'forecast', 'outperform', 'underperform', 'buy rating', 'sell rating',
  'strong buy', 'sell alert',
  // 銘柄選びの誘い（qa の3回目・引用元の見出し）
  'stock picks', 'top picks', "pros' picks",
  // 英語の見出しの、将来の株価と売買の誘い（レビュー C-1・2026-11-18）。"buy" 単独は伏せない（MC 判断）
  'prediction', 'price prediction', 'price objective',
  'reason to buy', 'reasons to buy', 'buy now', 'time to buy', 'stock to buy', 'stocks to buy',
  // qa の実測で漏れた英語の見出し（2026-11-18）
  // "prices in" 単独は入れない（"Oil prices in Europe rose" に当たる）
  'better buy', 'buy the dip', 'a dip', 'already prices in', 'priced in', 'fall further',
]

/**
 * forbidden.ts（凍結・1か所が正）から値で選んで使う語。ここに写した名前で
 * FORBIDDEN_IN_OUTPUT を絞るので、あちらから消えた語はここでも効かなくなる
 * （検査 check-report-forward-guard が「選んだ語がすべて実在する」ことを見る）。
 * 使わない語: 「べき」（注目すべき）・「必ず」（必ずしも）・「上がる」「下がる」（金利や指標の向き）・「私は」。
 */
const PICK_FROM_FORBIDDEN: readonly string[] = [
  'おすすめ', '推奨', '買い時', '売り時', 'あなたの場合', '儲か', '割安です', '間違いな', '私なら',
]
export const REPORT_PICKED_FORBIDDEN_NAMES: readonly string[] = PICK_FROM_FORBIDDEN
export const REPORT_TERMS_FROM_FORBIDDEN: readonly string[] =
  FORBIDDEN_IN_OUTPUT.filter(w => PICK_FROM_FORBIDDEN.includes(w))

/** 画面で伏せる語のすべて（区分A＋forbidden.ts から選んだ語）。 */
export const ALL_FORWARD_TERMS: readonly string[] = [...REPORT_FORWARD_TERMS, ...REPORT_TERMS_FROM_FORBIDDEN]

/** 指示文に差し込む「書かない語」の1行（画面で伏せる語をすべて並べる。AI に伏せる語を隠さない）。 */
export const FORWARD_TERMS_LINE = ALL_FORWARD_TERMS.map(t => `「${t}」`).join('')

// ── 区分B: 同じ文に2つがそろったら伏せる組み合わせ ─────────────────────────
// 判定は「そろえた文字」（下の forJudging）に対して行う（全角の数字・記号・括弧は半角になっている）。

/** 価格: 通貨記号＋数字／数字＋通貨の単位（円高・円安は除く）／「株価…◯%」 */
export const PRICE_PATTERN =
  /[$＄¥￥]\s?\d|\d[\d,]*(?:\.\d+)?\s?(?:ドル|円(?![高安])|USD|JPY)|株価[^。]{0,12}?[+＋\-−]?\d+(?:\.\d+)?\s?%/i

/** 英語の文では「数字＋%」も値動きの大きさとして価格の側に数える（"Could Soar 50%"）。 */
export const PERCENT_PATTERN = /\d(?:\.\d+)?\s?%/

/** 将来: SPEC §6 ＋ LEGAL W8。「想定」は入れない（「初期資金$100,000を想定」に当たる）。
 *  テクニカル条件の定義（「50日線を上抜け」）は正当な記述なので「突破」「下抜け」は入れない。
 *  「まで下落した」のような過去形は、過去の事実なので外す（「$100,000が一時$71,600まで下落した」）。
 *  LEGAL W8 の「うる・得る・期待」は外した（qa の実測: 「WTI=84.13USD … 利益率に影響しうるため」という
 *  確かめる点の理由の文が丸ごと消えた。2026-11-18）。 */
export const FUTURE_PATTERN =
  /今後|将来|この先|先行き|来期|来年|翌期|中長期|見込|見通し|予想|目指|到達|可能性|だろう|でしょう|まで(?:上昇|下落|上が|下が|回復|戻|伸び|値上が|値下が)(?!した|しました|していた|った|っていた|りました|びた|びました|びていた)|意識され|視野|射程|メド|めど|節目|試す|抵抗線|支持線|はず/

/** 将来（英語・単語として・大文字小文字を区別しない）。レビュー C-1。 */
export const FUTURE_EN_PATTERN =
  /(?:^|[^a-z])(?:will|could|may|might|expects?|expected|predict|projected?|targets?|reach(?:es)?|hit|soar|surge|rally|double|triple|by\s+20\d\d)(?![a-z])/i

// 会社名の Target（米国の小売）を、将来の語 target(s) に数えない（qa の4回目: "Target's Shoppers Are Coming Back…" が伏せられた）。
// 見るのは2つの形だけ: 所有格の "Target's"、文頭の "Target" の直後が大文字で始まる語（"Target Shoppers…" "Target Corp"）。
// 文の途中の "Analysts Target $300" や小文字の "target" は、これまでどおり将来の語に数える。
const COMPANY_TARGET_POSSESSIVE = /(^|[^A-Za-z])Target's/g
const COMPANY_TARGET_LEADING = /^(\s*)Target(?=\s+[A-Z])/

// 英語の見出し「Why X Stock Could Soar」のように数字が無くても、見込みの語と値動きの語がそろえば伏せる
const EN_MODAL_PATTERN = /(?:^|[^a-z])(?:will|could|may|might|expects?|expected|predict|projected?)(?![a-z])/i
const EN_MOVE_PATTERN =
  /(?:^|[^a-z])(?:soar|surge|rally|double|triple|hit|reach(?:es)?|rise|fall|drop|jump|climb|plunge|crash|skyrocket)(?![a-z])/i

/** 株価への効き方（LEGAL W7）: 「株価」と、追い風・逆風などが同じ文にある。
 *  「プラス180%」「マイナス0.5%」のように直後が数字なら、実測値の符号なので外す。 */
export const STOCK_WORD_PATTERN = /株価/
export const STOCK_EFFECT_PATTERN = /追い風|逆風|(?:プラス|マイナス)(?!\s?\d)|支え|重し/

/** 値づけの意味の「織り込」: 「株価」か「市場」と同じ文にあるときだけ伏せる
 *  （「株価はこの材料を織り込んでいる」「市場は利下げを織り込んでいる」）。
 *  「【見立て】に…をどう織り込んで書くか」という問いは伏せない。
 *  「市場」は、市場そのものが主語のとき（市場は／が／も／で・市場参加者・市場関係者）だけ。
 *  「市場環境」「市場指標」「市場全体」のように名詞が続く形は数えない（qa の4回目:
 *  「【見立て】に、市場環境をどう織り込んで書くか。」が伏せられた）。 */
export const PRICING_SUBJECT_PATTERN = /株価|市場(?:は|が|も|で|参加者|関係者)/
export const PRICING_IN_PATTERN = /織り込/

/** 株価の倍率＋評価の語（qa の実測:「PEG=2.85x（…成長対比では高め）」「PER=19.65x（…高くない水準）」）。
 *  倍率は実測値と定義だけを書かせる。高い安いの読みは、いまの株価の高い安いの判定になる。
 *  「割安」「割高」そのものは入れない（「割安重視の読者向けに PER を…」に当たる。形の決まったものは区分A）。 */
export const MULTIPLE_PATTERN = /PER|PBR|PEG|EV\/EBITDA|株価収益率|株価純資産倍率/
export const MULTIPLE_VERDICT_PATTERN = /高め|低め|高くない|低くない|安くない|控えめ|妥当|成長対比|警戒水準/

/** 「（いま4.00%[n]）」「（いま$6.08[2]）」は指示文が書かせる実測値。組み合わせの判定の前に取り除く。 */
const CURRENT_VALUE_NOTE = /\(いま[^)]*\)/g

/** 伏せた文の代わりに置く印（LEGAL W6・一字も変えない）。 */
export const FORWARD_MASK_TEXT = '（この文は、このサイトで書かない言い方を含んでいたため表示していません）'

/** ある見出しの下の文がすべて伏せられたときに、本文の代わりに置く1行（LEGAL suggestion 4）。 */
export const FORWARD_MASK_SECTION_TEXT = '（この小見出しの文は、すべて表示していません）'

/** 引用元一覧で、見出しを伏せたときに置く文（LEGAL C1）。 */
export const SOURCE_MASK_TEXT = '（見出しに、このサイトで書かない言い方を含むため表示していません）'

const ASCII_ONLY = /^[\x20-\x7e]+$/
const JA_CHAR = /[\u3040-\u30ff\u3400-\u9fff]/

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 英数字だけの語を「単語として」探す正規表現にする（前後が英字でない・語の区切りは空白/ハイフン/下線）。
 *  後読み（lookbehind）は古い Safari で読み込み自体が失敗するので使わない。 */
function asciiTermRe(term: string): RegExp {
  const t = term.trim()
  // PT は大文字だけ・直前が英数字や「.」でないときだけ（"1.2pt"・"kept"・"pts" に当てない）
  if (t === 'PT') return /(?:^|[^A-Za-z0-9.])PT(?![A-Za-z])/
  const body = t.split(/\s+/).map(escapeRe).join('[\\s\\-–_]+')
  return new RegExp(`(?:^|[^a-z])${body}(?:s|ed|ing)?(?![a-z])`, 'i')
}

const JA_TERMS = ALL_FORWARD_TERMS.filter(t => !ASCII_ONLY.test(t)).map(t => t.normalize('NFKC'))
const ASCII_TERM_RES = ALL_FORWARD_TERMS.filter(t => ASCII_ONLY.test(t)).map(asciiTermRe)

/**
 * 判定のために文字をそろえる（判定だけに使い、表示には使わない）。
 *  - NFKC（全角の数字・英字・記号、半角カナ）・曲がった引用符をまっすぐに
 *  - 見えない文字（ゼロ幅の空白・結合子・BOM・ソフトハイフン）を取る
 *  - `[文字](URL)` は文字だけ（URL の中の語では判定しない）
 *  - 強調とコードの印（`**` `__` `` ` ``）を取る（「目**標**株価」）
 *  - 日本語どうしの間の空白を詰める（「目 標 株 価」）
 */
export function forJudging(text: string): string {
  return text
    .normalize('NFKC')
    // 曲がった引用符は NFKC では変わらないので、まっすぐな引用符にそろえる（"Pros’ Picks"）
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u200b-\u200d\ufeff\u00ad]/g, '')
    .replace(/\[([^\]]*)\]\(https?:\/\/[^)\s]*\)/g, '$1')
    .replace(/\*\*|__|`/g, '')
    .replace(/([\u3040-\u30ff\u3400-\u9fff])[ \t]+(?=[\u3040-\u30ff\u3400-\u9fff])/g, '$1')
}

/**
 * その文（または見出し1つ）が、このサイトで書かない言い方を含むか。
 */
export function isForwardLooking(sentence: string): boolean {
  const s = forJudging(sentence)
  // 区分A
  if (JA_TERMS.some(t => s.includes(t))) return true
  if (ASCII_TERM_RES.some(re => re.test(s))) return true
  // 区分B（指示文が書かせる「（いま◯◯[n]）」は実測値なので、取り除いてから見る）
  const b = s.replace(CURRENT_VALUE_NOTE, '')
  const english = !JA_CHAR.test(b)
  const price = PRICE_PATTERN.test(b) || (english && PERCENT_PATTERN.test(b))
  const en = b.replace(COMPANY_TARGET_POSSESSIVE, '$1').replace(COMPANY_TARGET_LEADING, '$1')
  const future = FUTURE_PATTERN.test(b) || FUTURE_EN_PATTERN.test(en)
  if (price && future) return true
  if (EN_MODAL_PATTERN.test(b) && EN_MOVE_PATTERN.test(b)) return true
  if (STOCK_WORD_PATTERN.test(b) && STOCK_EFFECT_PATTERN.test(b)) return true
  if (PRICING_SUBJECT_PATTERN.test(s) && PRICING_IN_PATTERN.test(s)) return true
  if (MULTIPLE_PATTERN.test(s) && MULTIPLE_VERDICT_PATTERN.test(s)) return true
  return false
}

// 行頭の印（箇条・見出し・番号）。MarkdownView が読む形を壊さないように残す。
const LINE_PREFIX = /^(\s*(?:(?:[-•*]|\d+[.)])\s+|#{1,6}\s+)?)([\s\S]*)$/
const HEADING_PREFIX = /^\s*#{1,6}\s+/
// 「。！？」で文に分ける（区切りは前の文に付ける）
const SENTENCE = /[^。！？]*[。！？]+|[^。！？]+$/g
const TERMINATED = /[。！？]\s*$/

/** 中身のある文か（空白・強調の印・引用番号・閉じ括弧だけの切れ端は中身に数えない）。 */
function hasContent(s: string): boolean {
  return s.replace(/\[\d+\]|[\s*」』）)。！？]/g, '') !== ''
}

/** すでに置いた印そのものか（2回かけたときに、印を文として判定し直さない）。 */
function isMaskText(s: string): boolean {
  const t = s.replace(/\*/g, '').trim()
  return t === FORWARD_MASK_TEXT || t === FORWARD_MASK_SECTION_TEXT
}

interface Piece {
  text: string
  /** 中身のある文か */
  content: boolean
  /** 判定の対象か（中身があり、すでに置いた印ではない） */
  judged: boolean
  hit: boolean
}

interface ParsedLine {
  prefix: string
  /** 行頭に箇条・番号・見出しの印があるか */
  hasMarker: boolean
  isHeading: boolean
  pieces: Piece[]
}

function parseLine(line: string): ParsedLine {
  const m = LINE_PREFIX.exec(line)
  const prefix = m ? m[1] : ''
  const body = m ? m[2] : line
  const pieces = (body.match(SENTENCE) ?? []).map((text): Piece => {
    const content = hasContent(text)
    const judged = content && !isMaskText(text)
    return { text, content, judged, hit: judged && isForwardLooking(text) }
  })
  return { prefix, hasMarker: prefix.trim() !== '', isHeading: HEADING_PREFIX.test(prefix), pieces }
}

/**
 * 改行をまたぐ文: ある行の最後の文が「。！？」で終わっておらず、次の行が行頭の印なしで続くとき、
 * 2つをつないでも判定する。当たったら両方を伏せる（「今後、株価は」＋改行＋「$250まで上がる」）。
 */
function judgeAcrossLines(lines: ParsedLine[]): void {
  for (let i = 0; i + 1 < lines.length; i++) {
    const a = lines[i]
    const b = lines[i + 1]
    if (a.isHeading || b.hasMarker) continue
    const tail = a.pieces[a.pieces.length - 1]
    const head = b.pieces[0]
    if (!tail || !head || !tail.judged || !head.judged) continue
    if (TERMINATED.test(tail.text)) continue
    if (tail.hit && head.hit) continue
    if (isForwardLooking(tail.text + head.text) || isForwardLooking(`${tail.text} ${head.text}`)) {
      tail.hit = true
      head.hit = true
    }
  }
}

interface LineResult {
  text: string
  isHeading: boolean
  /** この行で伏せた文の数 */
  masked: number
  /** この行に残った、中身のある文の数 */
  kept: number
}

function renderLine(line: ParsedLine): LineResult {
  let out = ''
  let masked = 0
  let kept = 0
  let inRun = false
  let runBoldMarks = 0
  const closeRun = () => {
    if (!inRun) return
    // 伏せた区間が強調の印（**）を奇数個含んでいたら、印の前に1つ補う。
    //  - 強調の外から始まった区間（開く側を呑んだ）→ 印の前で開き直し、後ろに残る閉じる側と対になる
    //  - 強調の中から始まった区間（閉じる側を呑んだ）→ 印の前で閉じる
    // 後ろに補うと「（…）****」のように印が連なるので、必ず前に置く。
    out += (runBoldMarks % 2 === 1 ? '**' : '') + FORWARD_MASK_TEXT
    inRun = false
    runBoldMarks = 0
  }
  for (const p of line.pieces) {
    if (p.hit) {
      inRun = true
      runBoldMarks += (p.text.match(/\*\*/g) ?? []).length
      masked++
    } else {
      closeRun()
      out += p.text
      if (p.content) kept++
    }
  }
  closeRun()
  return { text: line.prefix + out, isHeading: line.isHeading, masked, kept }
}

/**
 * AI の文から、この先の株価や値動きに触れる言い方を含む文を、文ごと伏せる。
 *  - 行頭の印（`- ` `• ` `## ` `### ` `1. `）は残す
 *  - 続けて当たった文は印1つにまとめる。masked は伏せた文の数（改行をまたいだ文は行ごとに数える）
 *  - ある見出しの下の文がすべて伏せられたら、本文の代わりに1行だけ置く
 *    （リスク側だけ消えて強みだけ残る、のような片寄りを見えるようにする）
 *  - 2回かけても文は変わらない（2回目の masked は 0）
 */
export function maskForwardLooking(text: string): { text: string; masked: number } {
  const parsed = text.split('\n').map(parseLine)
  judgeAcrossLines(parsed)
  const lines = parsed.map(renderLine)
  const out: string[] = []
  let masked = 0
  let i = 0
  while (i < lines.length) {
    // 見出しから次の見出しの手前までを1つのまとまりとして見る（先頭の見出し前の文はそのまま）
    let j = i + 1
    while (j < lines.length && !lines[j].isHeading) j++
    const head = lines[i]
    const body = lines.slice(i + 1, j)
    masked += head.masked
    const bodyMasked = body.reduce((n, l) => n + l.masked, 0)
    const bodyKept = body.reduce((n, l) => n + l.kept, 0)
    masked += bodyMasked
    out.push(head.text)
    if (head.isHeading && bodyMasked > 0 && bodyKept === 0) {
      out.push(FORWARD_MASK_SECTION_TEXT)
      // 次の見出しとの間の空行は残す
      let k = body.length
      while (k > 0 && body[k - 1].text.trim() === '') k--
      for (const l of body.slice(k)) out.push(l.text)
    } else {
      for (const l of body) out.push(l.text)
    }
    i = j
  }
  return { text: out.join('\n'), masked }
}

/**
 * 流れている途中の文章から、書き終わった所（最後の「。！？」か改行）までを返す。
 * 書きかけの文が、伏せる判定の前に一瞬見えるのを防ぐ。
 */
export function stableStreamingText(text: string): string {
  let last = -1
  for (const ch of ['。', '！', '？', '\n']) {
    const at = text.lastIndexOf(ch)
    if (at > last) last = at
  }
  return last < 0 ? '' : text.slice(0, last + 1)
}

/**
 * 引用元一覧の1件のラベル（ニュースの見出しを含む）を、本文と同じ判定で伏せる（LEGAL C1）。
 * 伏せたときは見出しの代わりに決まった文と出所だけを返す（リンクは呼ぶ側で残す）。
 * 出所は app/api/report/prepare/route.ts が作る「見出し（出所）」の末尾の括弧から取る。
 */
export function maskSourceLabel(label: string): { text: string; masked: boolean } {
  if (!isForwardLooking(label)) return { text: label, masked: false }
  const m = /（([^（）]*)）\s*$/.exec(label)
  const publisher = m && m[1].trim() !== '' && !isForwardLooking(m[1]) ? m[1].trim() : '出所不明'
  return { text: `${SOURCE_MASK_TEXT}— 出所（${publisher}）`, masked: true }
}

/**
 * AI の文の中の URL を押せる形にしてよいか。引用元一覧（アプリが用意した URL）と完全に一致するものだけ。
 * AI が自分で書いた URL や、ニュースの見出しに仕込まれた URL へは飛ばさない。
 */
export function isAllowedReportLink(url: string, allowed: ReadonlySet<string>): boolean {
  return allowed.has(url)
}
