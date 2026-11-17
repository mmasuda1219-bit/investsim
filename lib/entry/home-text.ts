import { MIN_ELAPSED_BUSINESS_DAYS } from '@/lib/entry/answer-examples'
import { MIN_RECORDS } from '@/lib/review/patterns'
import { MIN_RECORDS_FOR_TENDENCY } from '@/lib/review/report/aggregate'
import { PROCESS_THRESHOLD } from '@/lib/review/report/score'
import { fieldsFor } from '@/lib/trade/reason'

/**
 * ホーム（app/(night)/page.tsx）の文言の唯一の置き場（S-D2a・2026-11-16。PLAN §3・LEGAL §3 の行ごとの判定が正）。
 *
 *  - ここにあるのは legal-compliance（docs/design/home-2026-11-14/LEGAL.md §3）を通した「使う文／修正文」だけ。
 *    △（直す）の行は修正文を、○の行は使う文を**一字も変えずに**定数にしている。新しい言い回しをここで作らない
 *    （迷ったら LEGAL の文か既存の定数）。scripts/check-entry.ts が LEGAL の文と一字違わないことを照合する
 *  - **既存の法務の定数はここに写さない**: DISCLAIMER_TEXT（components/ui/Disclaimer.tsx）・NOTE_AI（components/entry/fragments.tsx）・
 *    PICK_NOTE（page.tsx の中）・「仮想資金の練習です。売買で実際のお金は1円も動きません。」（page.tsx のヒーローに文字で）・
 *    QUADRANT_NAME_NOTE（lib/review/report/text.ts）は、使う側が元の定数を import する（二重管理で片方だけ変わるのを防ぐ）
 *  - 数（営業日・回数・件数・点の線）は定数から組み立てる。直書きしない（MIN_ELAPSED_BUSINESS_DAYS・MIN_RECORDS・
 *    MIN_RECORDS_FOR_TENDENCY・PROCESS_THRESHOLD。「問いは3つ」の 3 と欄の名も lib/trade/reason.ts の fieldsFor('buy') から）
 *  - 見本データ（scripts/fixtures/review-report-seed.ts・SEED-FIXTURE）をここから import しない（LEGAL §2-1）。表示例の数字は
 *    S-D2b でここに別定数として置く
 *  - 書かない語（LEGAL §2-5・PLAN 決定4・5・DESIGN §7）: 判断の質／良い判断／雑な判断／勝った／負けた／添削／運と実力の切り分け／
 *    このまま続けたら／過去の似た場面では／無料／料金／有料／準備中／まだ／見送り／逆のシナリオ／点数／評価／見本／お手本
 *  - 'use client' は付けない。components/SiteNav.tsx（'use client'）の labelOf / hintOf もここでは呼ばない（段の呼び名は page.tsx が路から引く）
 *
 * 点を使う節（memo・axes・process・review）の文言は S-D2b で足す（LEGAL §3 の行 10〜24・45〜47）。
 */

// ── hero（LEGAL 行3・4・5） ──────────────────────────────────────────────────
/** h1 の2行（<br /> で切る）。問いの形（行3 ○） */
export const HERO_H1_LINES = ['その判断、', '根拠を書けますか。'] as const
/** 支えの1文（行4 ○。提案「やめる条件」→「降りる条件」を採用＝欄の名前とそろえる） */
export const HERO_SUPPORT = '買う理由と、降りる条件を書いて残す練習場です。'
/** 主ボタン（決定5・Q1。行き先は /trade 固定） */
export const PRIMARY_BUTTON = '1件目のメモを書く'
/** 主ボタンの直下（行5・41 △軽。/review もログインが要るので「保存するときだけ」にしない） */
export const LOGIN_NOTE = '記録を残すときは、ログインが要ります。'
/** 文字リンク（/review/backfill） */
export const BACKFILL_LINK = '過去に買った株を記録する →'

// ── who（LEGAL 行6・7・8） ───────────────────────────────────────────────────
export const WHO_ITEMS = [
  { title: '個別株をはじめて間もない人へ', body: '買った理由を、書いて残すところから。' },
  // 行7 △: /learn に自動スクリーニングがあるので「銘柄は選びません」と言い切らない
  { title: '銘柄を勧めません', body: '選ぶのはあなたです。このサイトは、あなたが書いた理由を残し、あとでその後の株価と並べます。' },
  // 行8 △軽: 見出しに「売買で」を足して有利誤認の芽を摘む
  { title: '売買で実際のお金は動きません', body: '仮想資金で売買を記録します。過去に実際に買った株を、あとから記録することもできます。' },
] as const

// ── how（3段。LEGAL 行25〜29） ───────────────────────────────────────────────
/** h2 の2行（行25 ○） */
export const HOW_H2_LINES = ['1件の記録が、', '3つの段で育つ。'] as const
const BUY_FIELDS = fieldsFor('buy')
const BUY_REQUIRED = BUY_FIELDS.filter(f => f.required)
/** 各段の本文（見出し labelOf・主張 hintOf は page.tsx が NAV から路で引く）。鍵は data-stage */
export const HOW_BODY = {
  // 行26 △軽: 必須の欄は reason.ts の required と一致させる（【見立て】と【降りる条件】）
  write: `問いは${BUY_FIELDS.length}つ（${BUY_FIELDS.map(f => f.label).join('・')}）。${BUY_REQUIRED.map(f => `【${f.label}】`).join('と')}を書かないと記録できません。`,
  // 行27 △軽: 「準備中」「まだ」は約束に読めるので「いまはありません」
  compare: '自分のメモとAIのメモを左右に並べて読む画面は、いまはありません。',
  // 行28 ○条件: 数は定数。「…」は 2026-10-25 版 page.tsx の文のまま。「5回」は lib/review/patterns.ts の MIN_RECORDS（実物が /review にある）。
  // 「10件」は aggregate.ts の MIN_RECORDS_FOR_TENDENCY（論点4。「あと◯件」の形にしない＝R12）
  review: `${MIN_ELAPSED_BUSINESS_DAYS}営業日ほど経つと、書いたメモを、その後の株価と並べて読み返します。書いたときに何を考えていたかが、そのまま残っています。同じことを${MIN_RECORDS}回書くと、共通するところを1つだけ出します。記録が${MIN_RECORDS_FOR_TENDENCY}件たまると、書けている項目の傾向を出します。`,
} as const

// ── not（LEGAL 行30・30b・31〜33） ───────────────────────────────────────────
export const NOT_H2 = 'やらないこと。'
export const NOT_ITEMS = [
  // 30b △: 「推奨」は禁止語。31 △軽: AI の実例が AI の買いを見せるので「あなたが買う銘柄を」
  { title: '銘柄を勧めること', body: 'あなたが買う銘柄を勧めることも、この先いくらになるかを示すことも、しません。' },
  // 32 ○条件: 言い切り（qa: /learn の AI レポートに将来の値が出ないことを確認）
  { title: 'この先の値動きの予想', body: 'この先の株価は出しません。' },
  // 33 △: AI の文中の数字は規則で数えたものではないので、株価／点と件数／例の数字に分けて書く
  { title: '出どころの無い数字', body: '株価には、出所と時点を書きます。点と件数は、あなたの記録を決まった規則で数えたものです。例の数字には『架空』と書きます。' },
] as const

// ── faq（LEGAL 行34〜39。<dl> で全部見せる・<details> にしない） ─────────────
export const FAQ_H2 = 'よくある質問'
/** Q1（行35 ○） */
export const FAQ_Q1 = { q: '実際に株を持っていなくても使えますか。', a: '使えます。仮想資金で売買を記録します。過去に実際に買った株を、あとから記録することもできます。' } as const
/** Q2（行36 △。OUTCOME_DEFINITION と一致させた文） */
export const FAQ_Q2 = {
  q: '結果はどうやって決まりますか。',
  a: '売り終えたとき（売値と買値を比べます）、または書いた予定の期間が過ぎたとき（買った日の終値と、期間が過ぎた最初の日の終値を比べます）です。期間を書いていない記録は、売り終えるまで『結果待ち』です。',
} as const
/** Q3（行37 △・論点5）。末尾に QUADRANT_NAME_NOTE（lib/review/report/text.ts）を続ける（page.tsx が import。ここに写さない） */
export const FAQ_Q3 = {
  q: '点が低いと、買った値より下で終えるということですか。',
  a: `いいえ。点は、書いた欄の中身だけから決まった規則で付けます。株価や損益は使いません。点の高い・低いは、その後の株価が上か下かを示すものではありません。${PROCESS_THRESHOLD}点未満で、買った値より上で終えた記録を、このサイトでは『運』と呼んでいます。`,
} as const
/**
 * Q4（行38 △・論点5「3章②だけだと『誰にも見られない』の誤った安心」）。LEGAL の文を 1文目（3章①の言い換え）・
 * /privacy から一字も変えずに写した4文（3章②・6章・11章）・結びの1文（「プライバシーポリシー」が /privacy へのリンク）に分けて持つ。
 * scripts/check-entry.ts が (a) つなげた全文が LEGAL の引用と一致 (b) quotes の各文が app/privacy/page.tsx の部分文字列 であることを見る。
 * /privacy を改めるときは同じコミットでここも直す。
 */
export const FAQ_Q4 = {
  q: 'メモは誰かに見られますか。',
  intro: 'あなたの記録は、あなた自身の画面に表示するために保存します。',
  quotes: [
    '照らし合わせた結果と点は、あなた以外の人には表示しません。',
    '第三者への提供や広告には使いません。',
    '個人情報を扱うのは運営者だけです。',
    'あなたが書いた文と、保存した記録は、現在、外部の AI に送っていません。',
  ],
  tail: { before: '例外（「くらべる」の AIレポート）と、保存先・消し方は、', link: 'プライバシーポリシー', after: 'に書いています。' },
} as const
/** Q4 の答えの全文（照合用。画面では tail.link だけを <Link href="/privacy"> にする） */
export const FAQ_Q4_FULL = `${FAQ_Q4.intro}${FAQ_Q4.quotes.join('')}${FAQ_Q4.tail.before}${FAQ_Q4.tail.link}${FAQ_Q4.tail.after}`

// ── start（LEGAL 行40・41） ──────────────────────────────────────────────────
export const START_H2 = 'まずは1件。'
