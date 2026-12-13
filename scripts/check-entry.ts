// トップページ（入口画面）の検査。L2「静かな楽器」（2026-10-14）→ Steep の様式（2026-10-25）→ **黒の地・オーナーの手本で作り直した
// S-D2a 版（2026-11-16・DECISIONS.md 2026-11-14・docs/design/home-2026-11-14/{PLAN,LEGAL,SPEC}.md）** に合わせて大きく書き換えた。
//   $env:PATH = "C:\Program Files\nodejs;$env:PATH"; npx tsx scripts/check-entry.ts
//
// ■ S-D2a で「残した／差し替えた／新しく足した」（reviewer 用。末尾の「情報:」行にも出す）
//  残した（意味を変えない）:
//   - 法務の定数（DISCLAIMER_TEXT・NOTE_AI・PICK_NOTE・「記録するだけの練習です。売買で実際のお金は1円も動きません。」＝2026-12-10 出荷S1 で1文目を改めた。
//     文の正は docs/design/no-cash-jp-2026-12-10/LEGAL.md #6）が一字も変わらず・
//     畳まず（<details> 無し）・opacity を下げず・13px 未満にせず・末尾の免責は共通部品 <Disclaimer part="general" /> で地の上・手書き免責が無い
//   - ホームの禁止語（見本／お手本／模範／正解例／自動売買／的中／当たった／外れた／正解率／点数／採点／評価…・FORBIDDEN_IN_OUTPUT・名人／投資家・R6・R9・R12）
//   - 3段は <ol aria-label="このサイトの3つの段">・data-stage が write → compare → review＝NAV の順・呼び名は labelOf(href)・主張は hintOf(href)・添字で NAV を読まない・番号を出さない
//   - 学ぶ節は {SHOW_LAB_9983 && ( の内側・/study の入口はその1本だけ・STUDY_STAGE から読む・FIXED_COMPANY_NOTE を import・数字は lib/lab/9983.ts の Sourced
//   - /watch は {SHOW_AI_WATCH && ( の内側の1本（二択。規則は check-watch-reachable.ts）
//   - AI の実例: PICK_NOTE → AnswerCheckCard up/down → NOTE_AI。読み込み中（Skeleton×2）・失敗（role="status"・ERROR_LINE）・無い（EMPTY_LINE）の3状態の文はそのまま
//   - 全員に同じものを同じ順で（localStorage／cookie／useSearchParams 無し・fetch は /api/entry/examples の1本・状態機械4つ・15秒で打ち切り）
//   - 読み口 app/api/entry/examples/route.ts の外形・lib/entry/samples.ts の関数・フッターの枠（R10）・SITE_DESC
//   - home.module.css の opacity は 0 と 1 だけ・infinite 無し・R4・スクロールの入場無し・transition: all 無し
//  差し替えた（見た目の値。Steep 版 → 黒の地）:
//   - 明朝（Noto Serif JP）の import と --font-display → 読み込まない（SPEC §2-F）。h1/h2 は clamp の段階・700・−0.02em・palt
//   - h1 の文「買う理由を書いて、残す。／N営業日後に、読み返す。」→「その判断、／根拠を書けますか。」（LEGAL 行3）。支えの1文は HERO_SUPPORT
//   - 角丸 12/16 の2種 → カード 20・札 6・ボタン 999 の3種。ボタン 48px → 白いピル 56px。1px の線・グラデーション（光の玉だけ）を許す
//   - 実演パネル（DemoPanel）・断片（CompareView／RecordView／RereadView）・--wash・--panel の検査 → 外した（部品は消さず import しなくなっただけ）
//   - 文言は lib/entry/home-text.ts の定数と、LEGAL §3 の文を一字違わず照合する形に
//  新しく足した（SPEC §2-G 1〜4・9・10、LEGAL §2・§4）:
//   - 光の玉: 生の色は --orb-indigo・--orb-cyan の2つだけ／濃さ上限 .50／.20／filter・backdrop-filter・word-break: keep-all 無し／疑似要素は3つだけ／
//     芯の上で --ink が 4.5 以上（計算）／.heroGlow の中は <h1 だけ・.startGlow は <h2 だけ／1円の行・Disclaimer・PICK_NOTE・NOTE_AI が玉と .rise の外
//   - h1 は1行9字まで・h2 は1行12字まで（390px）
//   - FAQ は <dl>。Q4 の答えは LEGAL の引用と一致し、/privacy から写した4文が app/privacy/page.tsx の部分文字列
//   - LEGAL §2-5 の語（判断の質／良い判断／雑な判断／勝った／負けた／添削／運と実力の切り分け）と「無料」「料金」「有料」「準備中」「まだ」が無い
//   - lib/entry/home-text.ts が SEED-FIXTURE を import しない・数（営業日・回・件・点の線）を定数から組む
//   - AI の実例の節に見出し・点・4マスの札が無く、how の外（独立区画）にある
// ■ S-D2b（2026-11-17）で足した・直した（点を使う4つの節 memo → axes → process → review。PLAN §3 S-D2b・LEGAL §2・§4）
//  足した: 節の並び（who の後・how の前）／配点が SCORE_WEIGHTS と一致（数字を画面に書かない）／記入例の点を scoreRecord で出している・満点でない・
//          【降りる条件】は数字の無い文・/trade の必須を満たす・社名の横に「（架空）」・証券コードや株価や日付が無い／規則の1行は scoreRecord と SCORE_ITEM_RULE から／
//          QUADRANT_NAME_NOTE → SCOPE_NOTE が4マスの直下（同じ図の中・「運」の1文より前）／4マスは本物の <table>・件数や丸や割合が無い・「運」だけ 2px --ink／
//          「表示例」「架空」の明記（札・aria-label・figcaption）／見本データ（seed・/dev）を import していない／lib/review/report の定数に LEGAL §2-5 の語が無い（QUADRANT_SUB の「実力」だけ例外）
//  直した（意味は変えない）: 「S-D2b の節はまだ無い」→ 節が4つある／QUADRANT_NAME_NOTE の import の照合を1行の一致 → 名前と出所の一致に／
//          letter-spacing は見出しと大きな数字（.bigNum）だけ／--surface は棒の下地（.barTrack・aria-hidden・文字を載せない）だけ
// PASS の合計は S2 出荷時（150件）を下回らない（2026-09-28 の不変条件）。
//
// 実ネットワーク不要。ファイルを読むだけ。選び方の純関数の検査は scripts/check-answer-examples.ts。

import fs from 'fs'
import path from 'path'
import { DISCLAIMER_TEXT } from '../components/ui/Disclaimer'
import { FORBIDDEN_IN_OUTPUT, forbiddenWordsIn } from '../lib/investors/rulebooks/forbidden'
import { firstSentence, isFullyShowable, isShowable, isTextShowable, pickSamples, type SampleDecision } from '../lib/entry/samples'
import { composeFrom, fieldsFor, validateFrom } from '../lib/trade/reason'
import { MIN_ELAPSED_BUSINESS_DAYS } from '../lib/entry/answer-examples'
import { MIN_RECORDS } from '../lib/review/patterns'
import { MIN_RECORDS_FOR_TENDENCY } from '../lib/review/report/aggregate'
import { EXIT_RULE_TEXT_ONLY, PROCESS_THRESHOLD, SCORE_WEIGHTS, scoreRecord } from '../lib/review/report/score'
import {
  COMPLETENESS_LABEL, QUADRANT_AXIS_LABEL, QUADRANT_EMPHASIS, QUADRANT_NAME_NOTE, QUADRANT_SUB, SCOPE_NOTE, SCORE_ITEM_LABEL, SCORE_ITEM_RULE,
  SCORE_PAST_NOTE, SCORE_SOURCE_NOTE, SCORE_TITLE, ofText,
} from '../lib/review/report/text'
import { COMPLETENESS_KEYS, QUADRANT_KEYS, SCORE_KEYS } from '../lib/review/report/types'
import { LAB_9983, fyLabel } from '../lib/lab/9983'
import { FIXED_COMPANY_NOTE } from '../lib/lab/fixed-note'
import { formatSignedPercent } from '../lib/lab/money'
import { signWord } from '../lib/lab/display'
import { SHOW_LAB_9983 } from '../lib/features'
import * as T from '../lib/entry/home-text'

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
// 注釈を落としたコード（注釈に書いた「『今日』は書かない」を誤検知しないため）。文字列の中の // は残す（check-signals-undecidable.ts と同じ）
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
const count = (s: string, needle: string | RegExp) => (typeof needle === 'string' ? s.split(needle).length - 1 : (s.match(needle) ?? []).length)
/** `from` 以降で最初の `to` までを切り出す（無ければ空） */
function between(s: string, from: string, to: string): string {
  const i = s.indexOf(from)
  if (i < 0) return ''
  const j = s.indexOf(to, i + from.length)
  return j < 0 ? '' : s.slice(i, j + to.length)
}
/** CSS をセレクタ→本文の組に分ける（@media の入れ子は中身を平らに読む） */
function cssBlocks(css: string): { selector: string; body: string }[] {
  const out: { selector: string; body: string }[] = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(css))) {
    const selector = m[1].trim()
    if (selector.startsWith('@')) continue
    out.push({ selector, body: m[2] })
  }
  return out
}
/** `<div className={s.X}` で始まる要素の中身（開きタグの後から、対応する </div> の前まで）。光の玉を包む要素の中に何があるかを見る */
function divInner(src: string, open: string): string | null {
  const start = src.indexOf(open)
  if (start < 0) return null
  const tagEnd = src.indexOf('>', start)
  let depth = 0
  let i = start
  while (i < src.length) {
    if (src.startsWith('<div', i) && /[\s>]/.test(src[i + 4] ?? '')) { depth++; i += 4; continue }
    if (src.startsWith('</div>', i)) { depth--; if (depth === 0) return src.slice(tagEnd + 1, i); i += 6; continue }
    i++
  }
  return null
}

// ── 色の計算（WCAG 2.1。半透明は #000000 に α合成した実効色。check-theme.ts と同じ手順） ──
type RGB = [number, number, number]
const hexRgb = (h: string): RGB => [0, 2, 4].map(i => parseInt(h.slice(1 + i, 3 + i), 16)) as RGB
const blend = (fg: RGB, a: number, base: RGB): RGB => fg.map((c, i) => Math.round(a * c + (1 - a) * base[i])) as RGB
const lum = ([r, g, b]: RGB) => { const f = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
const contrast = (a: RGB, b: RGB) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 }
const hex = ([r, g, b]: RGB) => '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('').toUpperCase()

const pageRaw = read('app/(night)/page.tsx')
const page = stripComments(pageRaw)
const layout = stripComments(read('app/(night)/layout.tsx'))
const rootLayout = stripComments(read('app/layout.tsx'))
const css = read('app/globals.css').replace(/\/\*[\s\S]*?\*\//g, '')
const homeCss = read('components/entry/home.module.css').replace(/\/\*[\s\S]*?\*\//g, '')
const homeCssBlocks = cssBlocks(homeCss)
const homeTextRaw = read('lib/entry/home-text.ts')
const homeText = stripComments(homeTextRaw)
const fragments = stripComments(read('components/entry/fragments.tsx'))
const disclaimer = stripComments(read('components/ui/Disclaimer.tsx'))
const samplesSrc = stripComments(read('lib/entry/samples.ts'))
const card = stripComments(read('components/AnswerCheckCard.tsx'))
const privacyRaw = read('app/privacy/page.tsx')
const route = exists('app/api/entry/examples/route.ts') ? stripComments(read('app/api/entry/examples/route.ts')) : ''

const NOTE_AI = 'これは、このサイトのAIが仮想資金で出した判断の記録です。▲▼はAIの判断の分類で、特定の銘柄の売買を推奨するものではありません。'
const PICK_NOTE = '判断日が古い順に、値上がりした例と値下がりした例を1件ずつ。成績のよい判断を選んでいるのではありません。'
const MONEY_LINE = '記録するだけの練習です。<br />売買で実際のお金は1円も動きません。'

/** 段の呼び名を components/SiteNav.tsx の NAV から**読む**（import しない＝SiteNav は 'use client' で StockSearch・AuthMenu を引き込むため） */
function navSrc(): string { return stripComments(read('components/SiteNav.tsx')) }
function navBody(): string { const src = navSrc(); return src.slice(src.indexOf('export const NAV = ['), src.indexOf('] as const')) }
function navLabel(href: string): string {
  const m = new RegExp(`\\{ href: '${href}',\\s+label: '([^']+)'`).exec(navBody())
  if (!m) throw new Error(`navLabel: ${href} が NAV に無い`)
  return m[1]
}
function navHas(href: string): boolean { return navBody().includes(`{ href: '${href}',`) }
const STUDY = (() => {
  const m = /export const STUDY_STAGE = \{ href: '([^']+)', label: '([^']+)', hint: '([^']+)' \} as const/.exec(navSrc())
  if (!m) throw new Error('STUDY_STAGE が components/SiteNav.tsx に無い')
  return { href: m[1], label: m[2], hint: m[3] }
})()

// 節の切り出し（page の JSX の目印で区切る）
const hero = between(page, 'data-section="hero"', '</section>')
const who = between(page, 'data-section="who"', '</section>')
const memo = between(page, 'data-section="memo"', '</section>')
const axes = between(page, 'data-section="axes"', '</section>')
const processSec = between(page, 'data-section="process"', '</section>')
const reviewSec = between(page, 'data-section="review"', '</section>')
const how = between(page, 'data-section="how"', '</section>')
const ai = between(page, 'data-section="ai-examples"', '<section aria-labelledby="not-heading"')
const notSec = between(page, 'data-section="not"', '</section>')
const faq = between(page, 'data-section="faq"', '</section>')
const start = between(page, 'data-section="start"', '</section>')
const stagesList = between(page, '<ol className={`${s.grid3} ${s.stages} ${s.afterHead}`}', '</ol>')
const stStudy = between(page, 'data-stage="study"', '</li>')
const stWrite = between(page, 'data-stage="write"', '</li>')
const stCompare = between(page, 'data-stage="compare"', '</li>')
const stReview = between(page, 'data-stage="review"', '</li>')
const STAGES = [['write', '/trade', stWrite], ['compare', '/learn', stCompare], ['review', '/review', stReview]] as const
/** 学ぶ節（{SHOW_LAB_9983 && ( の内側）と、それを除いたページ（＝いま描画されるもの） */
const studyGate = /\{SHOW_LAB_9983 && \(([\s\S]*?)<\/li>\s*\)\}/.exec(page)
const pageWithoutStudy = studyGate ? page.replace(studyGate[0], '') : page
/** 画面に出る文言の置き場すべて（禁止語の走査対象。注釈は落としてある） */
const screen = page + '\n' + layout + '\n' + homeText + '\n' + fragments + '\n' + card
const heroGlowInner = divInner(page, '<div className={s.heroGlow}>')
/**
 * JSX の文字の部分だけ（タグとタグの間の文字から、閉じた {…} を落としたもの。.map( の中の文字も拾う）。
 * 節に数字や和文を直書きしていないこと（＝定数から描いていること）を HAND_WRITTEN で見る
 */
function textNodes(src: string): string {
  return [...src.replace(/=>/g, ' ').matchAll(/>([^<>]*)</g)].map(m => m[1].replace(/\{[^{}]*\}/g, ' ').trim()).filter(t => t.length > 0).join(' ')
}
const HAND_WRITTEN = /[0-9０-９ぁ-んァ-ヶ一-龠]/
const startGlowInner = divInner(page, '<div className={s.startGlow}>')

console.log('■ 免責（DISCLAIMER_TEXT）と手書き免責の撤去（§6-11・R7・R11・LEGAL 論点7）')
check('トップ: <Disclaimer part="general" /> を1回（共通部品）', count(page, '<Disclaimer part="general" />') === 1 && page.includes("from '@/components/ui/Disclaimer'"))
check('Disclaimer: part="general" で DISCLAIMER_TEXT を出す（文言は部品の定数。ページで作り直さない）', disclaimer.includes("part !== 'investor' ? DISCLAIMER_TEXT") && DISCLAIMER_TEXT.length > 100 && !page.includes(DISCLAIMER_TEXT) && !homeText.includes(DISCLAIMER_TEXT))
check('トップ: 免責は末尾・start の節の外（光の玉の外）・地の上・線で区切らない',
  /<div className=\{s\.disclaimer\} data-section="disclaimer">\s*<Disclaimer part="general" \/>\s*<\/div>\s*<\/div>\s*\)\s*\}/.test(page)
  && page.indexOf('data-section="start"') < page.indexOf('data-section="disclaimer"') && !start.includes('Disclaimer') && !page.includes('border-t'))
check('home.module.css: 免責はブロック中央寄せ・文は左（.disclaimer: flex・justify-content: center・text-align: left）・opacity 無し',
  /\.disclaimer \{[^}]*display: flex;[^}]*justify-content: center;[^}]*text-align: left;/.test(homeCss) && !/\.disclaimer \{[^}]*opacity/.test(homeCss))
check('トップ・layout・文言・断片: 「投資助言・代理業には該当しません」の自己断定が無い', !screen.includes('該当しません'))
check('トップ: 手書きの免責（「InvestSim は投資判断を練習するためのシミュレーターです」・手本の「投資助言や売買の推奨を行うサービスではありません」）が無い',
  !screen.includes('InvestSim は投資判断を練習するためのシミュレーターです') && !screen.includes('投資助言や売買の推奨を行うサービスではありません'))
check('トップ・layout・文言・断片・カード: <details> を使わない（免責・注記・FAQ を畳まない＝R7）', !screen.includes('<details'))
check('トップ・カード: 注記・免責に opacity を足していない（R7）', !/opacity-\d|opacity:/.test(page) && !/opacity-\d|opacity:/.test(card))
check('home.module.css: opacity は 0 と 1 だけ（入場の始点・終点。注記を薄める小数の opacity が無い）', !/opacity:\s*0?\.\d/.test(homeCss) && count(homeCss, 'opacity: 0;') === 1 && count(homeCss, 'opacity: 1;') === 1)
check('トップ: 13px 未満の文字を作らない（text-caption・text-[1?px] を使わない）', !/text-caption|text-\[(?:[0-9]|1[0-2])px\]/.test(page))
{
  const sizes = [...homeCss.matchAll(/font-size:\s*(\d+)px/g)].map(m => Number(m[1]))
  const clampMins = [...homeCss.matchAll(/clamp\((\d+)px/g)].map(m => Number(m[1]))
  check(`home.module.css: 13px 未満の文字が無い（px の宣言 ${sizes.length} 件・clamp の下限 ${clampMins.length} 件すべて 13 以上。最小 ${Math.min(...sizes, ...clampMins)}px）`,
    sizes.length > 0 && [...sizes, ...clampMins].every(n => n >= 13))
}
check('法務の注記の段階: .note は 15px・--ink-2（NOTE_AI）／.money は 16px・--ink（1円の行）／ログインの文 .loginNote は 14px・--ink-2',
  /\.note \{[^}]*font-size: 15px;[^}]*color: var\(--ink-2\);/.test(homeCss) && /\.money \{[^}]*font-size: 16px;[^}]*color: var\(--ink\);/.test(homeCss) && /\.loginNote \{[^}]*font-size: 14px;[^}]*color: var\(--ink-2\);/.test(homeCss))

console.log('■ 書かない語（法務 (G)・2026-09-29・LEGAL §2-5・PLAN 決定4・5・DESIGN §7）')
for (const w of ['リスクゼロ', 'うまくなる', '上手くなる', 'おすすめ', '買い時', '売り時', '無料', '今日']) {
  check(`トップ・layout・文言・断片・カード: 「${w}」が 0 件`, !screen.includes(w))
}
for (const w of ['見本', 'お手本', '模範', '正解例', '自動売買', '的中', '当たった', '外れた', '正解率']) {
  check(`トップ・layout・文言・断片・カード: 「${w}」が 0 件（legal-compliance 2026-09-29）`, !screen.includes(w))
}
// 2026-12-10（出荷S1・docs/design/no-cash-jp-2026-12-10/LEGAL.md）: 残高をなくしたので、トップと文言に「仮想資金」を書かない
// （AI の実例の注記 NOTE_AI は components/entry/fragments.tsx の定数で、AI の資金の話なのでそのまま＝ここでは見ない）
check('トップ・文言: 「仮想資金」が 0 件（page ＋ home-text。2026-12-10 出荷S1）', !(page + homeText).includes('仮想資金'))
// LEGAL §2-5（2026-11-16）: 見出し・本文・aria-label に出さない語。「実力」は QUADRANT_SUB 描画時だけ例外（S-D2b）。QUADRANT_NAME_NOTE は import（文字列はここに無い）
for (const w of ['判断の質', '良い判断', '雑な判断', '勝った', '負けた', '添削', '運と実力の切り分け', '実力']) {
  check(`トップ・文言: 「${w}」が 0 件（LEGAL §2-5）`, !(page + homeText).includes(w))
}
// PLAN 決定4・5・Q4・差し替え表で却下した手本の語。「まだ」「準備中」は約束に読める（LEGAL 行27）。EMPTY_LINE（法務の定型文・そのまま）だけ除く
{
  const pageNoEmpty = page.split('\n').filter(l => !l.includes('const EMPTY_LINE')).join('\n')
  for (const w of ['このまま続けたら', '過去の似た場面では', '無料で始める', '料金', '有料', '準備中', 'まだ', '見送り', '逆のシナリオ', 'AIが見る', '点数', '評価', '赤線', 'お問い合わせ']) {
    check(`トップ・文言: 「${w}」が 0 件（手本から外した語・約束に読める語）`, !(pageNoEmpty + homeText).includes(w))
  }
}
check('「答え合わせ」を使うなら同じ節に「正解を出すのはこのサイトではありません」（使っていなければ合格）', !screen.includes('答え合わせ') || screen.includes('正解を出すのはこのサイトではありません'))
const OLD_WORDING = ['AIと名人と自分', 'まずAIの判断を見てみる', 'AIも、同じ形式で理由を書いています', '投資判断の練習場', '買う理由を書いて残し、あとで株価と読み返す。', 'できることは3つ', 'AIは、いまこう考えています', '4つの段階', 'このサイトは、3つの画面でできています', '株を売り買いする前に、その理由を書いて残す場所です。',
  '買う理由を書いて、残す。', '最初の1件は、短くてかまいません。', '与えるのは、上の文そのままです。', '待つことが、このサイトの決まりです。', '左右に並べて読む画面は準備中です。', '理由と、やめる条件を書かないと記録できません。', '結果ではなく、考え方を']
const oldHits = OLD_WORDING.filter(w => screen.includes(w))
check('トップ: 旧文言（S1c・S1・S2・L2・Steep 版の見出し・本文・手本の支えの1文）が残っていない', oldHits.length === 0, oldHits.join(' / '))
check('トップ・layout・文言・断片・カード: 「名人」「投資家」の語が無い（名人を隠している間・注釈を除く）', !/名人|投資家/.test(screen))
check('トップ: 見出しに「再現」を入れない（法務: 変化を約束する語にしない）', !between(page, '<h1', '</h1>').includes('再現') && !homeText.includes('再現'))
check('トップ・文言・断片・カード: 断定・将来の語（儲か／必ず／勝て／稼／上達）が無い（R6）', !/儲か|必ず|勝て|稼|上達/.test(screen))
check('トップ・layout・文言・断片・カード: 急かす語（今だけ／先着／残り）・記章の語（認証／公式／保証／安心）が無い（R9・R12）', !/今だけ|先着|残り[0-9０-９]|認証|公式|保証|安心/.test(screen))
check('トップ・文言: 採点の語（採点／合格／診断／アドバイス／助言／相談）が無い（良し悪しを判定しない）', !/採点|合格|診断|アドバイス|助言|相談/.test(page + homeText))
{
  // AI 出力向けの禁止語も画面の文言に無い。注記の打消し（「推奨するものではありません」）だけ例外
  // 学ぶ節で描画される文字列（1社固定の断り・説明文・出典の文字・期の呼び名）も照合する。SHOW_LAB_9983 = false で描画しないが、戻す日に備えて続ける
  const studyRendered = [FIXED_COMPANY_NOTE, STUDY.hint, LAB_9983.netProfit.yoy?.source.label ?? '', LAB_9983.price.changePct.source.label, fyLabel(LAB_9983.company.latestFy)].join('\n')
  const copy = (page + '\n' + homeText + '\n' + fragments + '\n' + card + '\n' + studyRendered).split('推奨するものではありません').join('')
  const hits = forbiddenWordsIn(copy, FORBIDDEN_IN_OUTPUT)
  check('トップ・文言・断片・カード・学ぶ節の描画文字列: FORBIDDEN_IN_OUTPUT の語が画面の文言に無い（打消しの注記を除く）', hits.length === 0 && studyRendered.includes('この会社を勧めるものではありません'), hits.join(' / '))
}
check('トップ: AI推論を走らせない（/api/ai-session/[id]/tick・/api/analyze を呼ばない）', !/\/tick|\/api\/analyze|anthropic/i.test(page + homeText))
check('架空の判断・銘柄を書いていない（AAPL 等のティッカーの直書きがページ・文言に無い）', !/['"](?:AAPL|MSFT|NVDA|TSLA|AMZN|7203\.T|9984\.T)['"]/.test(page + homeText))
check('トップ・文言: 番号の段ラベル（01 書く／02 くらべる／03 読み返す）と padStart が無い', !/0[1-3] (?:書く|くらべる|読み返す)/.test(screen) && !/padStart\(/.test(page))
check('トップ: 「1」「2」「3」「01」の数字だけの文字列を画面に出さない（手本の番号を落とす＝PLAN 行「how 番号」）', !/[>"'`]\s*0?[1-3]\s*[<"'`]/.test(page))

console.log('■ lib/entry/home-text.ts（文言の唯一の置き場。LEGAL §3 の文と一字違わず・数は定数から・見本データを import しない）')
check("home-text.ts: 'use client' を付けない・SiteNav（labelOf／hintOf）を import しない（呼び名は page.tsx が路から引く）", !/use client/.test(homeText) && !homeText.includes('SiteNav') && !/labelOf|hintOf/.test(homeText))
check('home-text.ts: 見本データ（SEED_FIXTURE の見本ファイル）を import しない（LEGAL §2-1）', !homeText.includes('review-report-seed') && !homeText.includes('SEED_FIXTURE') && !homeText.includes('/dev/review-report'))
check('home-text.ts: 法務の定数（DISCLAIMER_TEXT・NOTE_AI・PICK_NOTE・1円の行・QUADRANT_NAME_NOTE）を写していない（元の定数を使う側が import）',
  !homeText.includes(DISCLAIMER_TEXT) && !homeText.includes(NOTE_AI) && !homeText.includes(PICK_NOTE) && !homeText.includes('1円も動きません') && !homeText.includes(QUADRANT_NAME_NOTE))
check('home-text.ts: 数（営業日・回・件・点の線）は定数から組む（${MIN_ELAPSED_BUSINESS_DAYS}営業日・${MIN_RECORDS}回・${MIN_RECORDS_FOR_TENDENCY}件・${PROCESS_THRESHOLD}点）。直書きの数が無い',
  homeText.includes('${MIN_ELAPSED_BUSINESS_DAYS}営業日') && homeText.includes('${MIN_RECORDS}回') && homeText.includes('${MIN_RECORDS_FOR_TENDENCY}件') && homeText.includes('${PROCESS_THRESHOLD}点未満')
  && !/[0-9０-９]営業日|[0-9０-９]回書く|[0-9０-９]件たまる|[0-9０-９]点未満/.test(homeText))
check('home-text.ts: 「問いは3つ（…）」と必須の欄は lib/trade/reason.ts の fieldsFor(\'buy\') から組む（欄の名を書き直さない）',
  homeText.includes("fieldsFor('buy')") && homeText.includes('BUY_FIELDS.length') && homeText.includes('f.required') && !homeText.includes('問いは3つ'))
// LEGAL §3 の文（○の使う文／△の修正文）。ここが照合の正（新しい言い回しを作らない）
const LEGAL = {
  h1: ['その判断、', '根拠を書けますか。'],
  support: '買う理由と、降りる条件を書いて残す練習場です。',
  login: '記録を残すときは、ログインが要ります。',
  button: '1件目のメモを書く',
  backfill: '過去に買った株を記録する →',
  who: [
    ['個別株をはじめて間もない人へ', '買った理由を、書いて残すところから。'],
    ['銘柄を勧めません', '選ぶのはあなたです。このサイトは、あなたが書いた理由を残し、あとでその後の株価と並べます。'],
    ['売買で実際のお金は動きません', '売買は、記録として残すだけです。過去に実際に買った株を、あとから記録することもできます。'],
  ],
  howH2: ['1件の記録が、', '3つの段で育つ。'],
  howWrite: '問いは3つ（見立て・注目・降りる条件）。【見立て】と【降りる条件】を書かないと記録できません。',
  howCompare: '自分のメモとAIのメモを左右に並べて読む画面は、いまはありません。',
  howReview: `${MIN_ELAPSED_BUSINESS_DAYS}営業日ほど経つと、書いたメモを、その後の株価と並べて読み返します。書いたときに何を考えていたかが、そのまま残っています。同じことを${MIN_RECORDS}回書くと、共通するところを1つだけ出します。記録が${MIN_RECORDS_FOR_TENDENCY}件たまると、書けている項目の傾向を出します。`,
  notH2: 'やらないこと。',
  not: [
    ['銘柄を勧めること', 'あなたが買う銘柄を勧めることも、この先いくらになるかを示すことも、しません。'],
    ['この先の値動きの予想', 'この先の株価は出しません。'],
    ['出どころの無い数字', '株価には、出所と時点を書きます。点と件数は、あなたの記録を決まった規則で数えたものです。例の数字には『架空』と書きます。'],
  ],
  faqH2: 'よくある質問',
  q1: ['実際に株を持っていなくても使えますか。', '使えます。売買は記録として残すだけで、実際のお金は動きません。過去に実際に買った株を、あとから記録することもできます。'],
  q2: ['結果はどうやって決まりますか。', '売り終えたとき（売値と買値を比べます）、または書いた予定の期間が過ぎたとき（買った日の終値と、期間が過ぎた最初の日の終値を比べます）です。期間を書いていない記録は、売り終えるまで『結果待ち』です。'],
  q3: ['点が低いと、買った値より下で終えるということですか。', `いいえ。点は、書いた欄の中身だけから決まった規則で付けます。株価や損益は使いません。点の高い・低いは、その後の株価が上か下かを示すものではありません。${PROCESS_THRESHOLD}点未満で、買った値より上で終えた記録を、このサイトでは『運』と呼んでいます。`],
  q4: ['メモは誰かに見られますか。', 'あなたの記録は、あなた自身の画面に表示するために保存します。照らし合わせた結果と点は、あなた以外の人には表示しません。第三者への提供や広告には使いません。個人情報を扱うのは運営者だけです。あなたが書いた文と、保存した記録は、現在、外部の AI に送っていません。例外（「くらべる」の AIレポート）と、保存先・消し方は、プライバシーポリシーに書いています。'],
  start: 'まずは1件。',
}
check('hero: h1 は「その判断、／根拠を書けますか。」（LEGAL 行3 ○）', JSON.stringify([...T.HERO_H1_LINES]) === JSON.stringify(LEGAL.h1))
check('hero: 支えの1文は「買う理由と、降りる条件を書いて残す練習場です。」（行4 ○・提案「降りる条件」を採用）', T.HERO_SUPPORT === LEGAL.support)
check('hero/start: ログインの文は「記録を残すときは、ログインが要ります。」（行5・41 △軽の修正文。「保存するときだけ」ではない）', T.LOGIN_NOTE === LEGAL.login && !screen.includes('保存するときだけ'))
check('hero/start: 主ボタン「1件目のメモを書く」・文字リンク「過去に買った株を記録する →」（決定5・Q1）', T.PRIMARY_BUTTON === LEGAL.button && T.BACKFILL_LINK === LEGAL.backfill)
check('who: 3枚の見出しと本文が LEGAL 行6（○）・7（△）・8（△軽）の文', JSON.stringify(T.WHO_ITEMS.map(i => [i.title, i.body])) === JSON.stringify(LEGAL.who), JSON.stringify(T.WHO_ITEMS))
check('how: h2「1件の記録が、／3つの段で育つ。」（行25 ○）', JSON.stringify([...T.HOW_H2_LINES]) === JSON.stringify(LEGAL.howH2))
check('how 1（書く）: 「問いは3つ（見立て・注目・降りる条件）。【見立て】と【降りる条件】を書かないと記録できません。」（行26 △軽）', T.HOW_BODY.write === LEGAL.howWrite, T.HOW_BODY.write)
check('how 1: 必須の欄は reason.ts の required と一致（見立て・降りる条件が必須、注目は任意）', fieldsFor('buy').filter(f => f.required).map(f => f.label).join('・') === '見立て・降りる条件')
check('how 2（くらべる）: 「自分のメモとAIのメモを左右に並べて読む画面は、いまはありません。」（行27 △軽）', T.HOW_BODY.compare === LEGAL.howCompare)
check('how 3（振り返り）: N営業日…5回…10件 の文（行28 ○条件。数は定数・「…」は 2026-10-25 版の文のまま）', T.HOW_BODY.review === LEGAL.howReview, T.HOW_BODY.review)
check('how 3: 「同じことを5回書くと、共通するところを1つだけ出します。」の実物が /review にある（lib/review/patterns.ts の MIN_RECORDS＝5・PriceSincePanel）',
  MIN_RECORDS === 5 && exists('lib/review/patterns.ts') && exists('components/review/PriceSincePanel.tsx') && MIN_RECORDS_FOR_TENDENCY === 10 && MIN_ELAPSED_BUSINESS_DAYS === 20)
check('not: h2「やらないこと。」・3枚の見出し（30b △）と本文（31 △軽・32 ○条件・33 △）', T.NOT_H2 === LEGAL.notH2 && JSON.stringify(T.NOT_ITEMS.map(i => [i.title, i.body])) === JSON.stringify(LEGAL.not), JSON.stringify(T.NOT_ITEMS))
check('faq: h2「よくある質問」・Q1（行35 ○）', T.FAQ_H2 === LEGAL.faqH2 && T.FAQ_Q1.q === LEGAL.q1[0] && T.FAQ_Q1.a === LEGAL.q1[1])
check('faq: Q2（行36 △・OUTCOME_DEFINITION と一致させた文）', T.FAQ_Q2.q === LEGAL.q2[0] && T.FAQ_Q2.a === LEGAL.q2[1], T.FAQ_Q2.a)
check('faq: Q3（行37 △・論点5）。点は PROCESS_THRESHOLD から', T.FAQ_Q3.q === LEGAL.q3[0] && T.FAQ_Q3.a === LEGAL.q3[1] && PROCESS_THRESHOLD === 60, T.FAQ_Q3.a)
check('faq: Q3 の答えの直後に QUADRANT_NAME_NOTE（lib/review/report/text.ts から import・一字も変えない・page に文字列で書かない）',
  /import \{[^}]*\bQUADRANT_NAME_NOTE\b[^}]*\} from '@\/lib\/review\/report\/text'/.test(page) && faq.includes('<dd className={s.faqA}>{FAQ_Q3.a}{QUADRANT_NAME_NOTE}</dd>') && !page.includes(QUADRANT_NAME_NOTE) && QUADRANT_NAME_NOTE.includes('呼び名'))
check('faq: Q4 の問いと答えの全文が LEGAL 行38 の引用と一字違わない', T.FAQ_Q4.q === LEGAL.q4[0] && T.FAQ_Q4_FULL === LEGAL.q4[1], T.FAQ_Q4_FULL)
for (const q of T.FAQ_Q4.quotes) {
  check(`faq Q4: 「${q.slice(0, 18)}…」は app/privacy/page.tsx の部分文字列（一字も変えずに写す。/privacy を改めるときは同じコミットで）`, privacyRaw.includes(q))
}
check('faq Q4: 1文目（3章①の言い換え）と結びの1文は /privacy の本文にそのまま無い（写しは4文。照合の対象を取り違えない）', !privacyRaw.includes(T.FAQ_Q4.intro) && !privacyRaw.includes(T.FAQ_Q4.tail.before + T.FAQ_Q4.tail.link))
check('faq Q4: 結びの「くらべる」は NAV の呼び名と一致・「プライバシーポリシー」だけが /privacy へのリンク',
  T.FAQ_Q4.tail.before.includes(`「${navLabel('/learn')}」`) && faq.includes('<Link href="/privacy" className={s.inlineLink}>{FAQ_Q4.tail.link}</Link>{FAQ_Q4.tail.after}') && count(faq, '<Link') === 1)
check('start: h2「まずは1件。」（行40 ○・単位は「件」）', T.START_H2 === LEGAL.start && !screen.includes('まずは1枚'))

console.log('■ ヒーロー（SPEC §2-C hero・§2-B 光の玉・LEGAL 論点7。R3: 騰落率を置かない）')
const h1 = between(page, '<h1', '</h1>')
check('h1 は {HERO_H1_LINES[0]}<br />{HERO_H1_LINES[1]} の2行・className は `${s.h1} ${s.rise}`（入場は h1 だけ）',
  h1.includes('>{HERO_H1_LINES[0]}<br />{HERO_H1_LINES[1]}</h1>') && h1.includes('className={`${s.h1} ${s.rise}`}') && count(page, 's.rise') === 1)
check('h1 は1つだけ（display は1画面に1つ）・ヒーローより下に h1 が無い', count(page, '<h1') === 1 && count(page.slice(page.indexOf('data-section="who"')), '<h1') === 0)
check(`h1 の各行は9字以下（390px・36px で1行に収まる。SPEC §2-G 4）: ${T.HERO_H1_LINES.map(l => `${l}（${[...l].length}字）`).join(' / ')}`, T.HERO_H1_LINES.every(l => [...l].length <= 9))
{
  const h2s = [...T.MEMO_H2_LINES, T.AXES_H2, ...T.PROCESS_H2_LINES, ...T.REVIEW_H2_LINES, T.HOW_H2_LINES[0], T.HOW_H2_LINES[1], T.NOT_H2, T.FAQ_H2, T.START_H2]
  check(`h2 の各行は12字以下（SPEC §2-G 4）: ${h2s.map(l => `${l}（${[...l].length}字）`).join(' / ')}`, h2s.every(l => [...l].length <= 12))
}
check('.heroGlow の中は <h1 だけ（光の玉の下端＝見出しの下端。支えの1文・1円の行・ボタンが玉の上に乗らない＝SPEC §2-G 3）',
  heroGlowInner != null && /^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*$/.test(heroGlowInner) && !/<p|<Link|<a |<div|<span/.test(heroGlowInner), heroGlowInner ?? '.heroGlow が無い')
check('支えの1文: <p className={s.support}>{HERO_SUPPORT}</p> が .heroGlow の直後（玉の外・入場なし）',
  /<\/div>\s*<p className=\{s\.support\}>\{HERO_SUPPORT\}<\/p>/.test(hero) && !hero.includes('{s.support} ${s.rise}'))
check(`1円の行: 「${MONEY_LINE}」を一字も変えず <p className={s.money}> で、支えの1文の直下・主ボタンの上・玉の外・入場なし（LEGAL 論点7・§4）`,
  hero.includes(`<p className={s.money}>${MONEY_LINE}</p>`) && hero.indexOf('{HERO_SUPPORT}') < hero.indexOf(MONEY_LINE) && hero.indexOf(MONEY_LINE) < hero.indexOf('href="/trade"')
  && !(heroGlowInner ?? '').includes('1円') && !/s\.money\} \$\{s\.rise|\$\{s\.rise\} \$\{s\.money/.test(page))
check('home.module.css: .money は 16px・1.7・--ink・opacity 無し（15px 以上・--ink-2 以上）', /\.money \{[^}]*font-size: 16px;[^}]*line-height: 1\.7;[^}]*color: var\(--ink\);/.test(homeCss) && !/\.money \{[^}]*opacity/.test(homeCss))
check('主ボタン: /trade「{PRIMARY_BUTTON}」が s.button（ヒーローに1つ）→ ログインの文 → 文字リンク /review/backfill の順',
  /<Link href="\/trade" className=\{s\.button\}>\{PRIMARY_BUTTON\}<\/Link>\s*<p className=\{s\.loginNote\}>\{LOGIN_NOTE\}<\/p>\s*<Link href="\/review\/backfill" className=\{s\.textLink\}>\{BACKFILL_LINK\}<\/Link>/.test(hero) && count(hero, 'className={s.button}') === 1)
check('ヒーローに騰落率が無い（changePct・fmtSignedPct・answerSentence・% を置かない＝R3）', hero.length > 0 && !/changePct|fmtSignedPct|answerSentence|%/.test(hero))
check('ヒーロー・ページ・文言に /stocks/ へのリンクが無い（法務条件）', !(page + homeText).includes('/stocks/'))
check('ヒーロー: 中央そろえ・max 960px・上 --hero-pt・下 64px（768 以上 96px）・overflow-x: clip',
  /\.hero \{[^}]*padding: var\(--hero-pt\) 0 64px;[^}]*text-align: center;[^}]*overflow-x: clip;/.test(homeCss) && homeCss.includes('.hero { padding-bottom: 96px; }') && /\.heroInner \{[^}]*max-width: 960px;/.test(homeCss))
check('支えの1文の段階: clamp(18px, 0.9vw + 14.5px, 24px)・1.6・400・--ink-2', /\.support \{[^}]*font-size: clamp\(18px, 0\.9vw \+ 14\.5px, 24px\);[^}]*line-height: 1\.6;[^}]*font-weight: 400;[^}]*color: var\(--ink-2\);/.test(homeCss))
check('トップ: text-display（52px / 900）を使わない・font-bold を使わない（太さは 400／600／700）', !page.includes('text-display') && !/font-bold|font-extrabold/.test(page))

console.log('■ 光の玉（SPEC §2-B・§2-G 1〜3。静止・filter 無し・濃さ上限・芯の上の文字）')
check('home.module.css: 生の色の値は --orb-indigo: 94 92 230 と --orb-cyan: 100 210 255 の2つだけ（ほかに #hex・rgb(数字・color-mix が無い）',
  homeCss.includes('--orb-indigo: 94 92 230;') && homeCss.includes('--orb-cyan: 100 210 255;') && !/#[0-9a-fA-F]{3,8}\b/.test(homeCss) && !/rgba?\(\s*\d/.test(homeCss) && !homeCss.includes('color-mix'))
{
  const indigoAlphas = [...homeCss.matchAll(/rgb\(var\(--orb-indigo\) \/ (0?\.\d+|0|1)\)/g)].map(m => Number(m[1]))
  const cyanAlphas = [...homeCss.matchAll(/rgb\(var\(--orb-cyan\) \/ (0?\.\d+|0|1)\)/g)].map(m => Number(m[1]))
  check(`光の玉の濃さ上限: 藍 ≤ .50（最大 ${Math.max(...indigoAlphas)}・${indigoAlphas.length} 段）／水色 ≤ .20（最大 ${Math.max(...cyanAlphas)}・${cyanAlphas.length} 段）。opacity ではなくグラデーション各段の透明度で`,
    indigoAlphas.length >= 5 && cyanAlphas.length >= 5 && Math.max(...indigoAlphas) <= 0.5 && Math.max(...cyanAlphas) <= 0.2)
  check('光の玉の色は rgb(var(--orb-…) / α) の形でだけ使う（var(--orb-…) の参照がすべてこの形）', count(homeCss, 'var(--orb-') === indigoAlphas.length + cyanAlphas.length)
  // 芯の上の文字の比（SPEC §2-G 1）。藍 .50・水色 .20 を地 #000000 に合成、重なりは水色を藍の芯に重ねる。正は globals.css の --ink
  const inkHex = /--ink:\s*(#[0-9A-Fa-f]{6})/.exec(between(css, ':root {', '\n}'))?.[1]
  check('globals.css の --ink が読める（#RRGGBB）', inkHex != null, String(inkHex))
  if (inkHex) {
    const ink = hexRgb(inkHex)
    const indigo = blend([94, 92, 230], Math.max(...indigoAlphas), [0, 0, 0])
    const cyan = blend([100, 210, 255], Math.max(...cyanAlphas), [0, 0, 0])
    const overlap = blend([100, 210, 255], Math.max(...cyanAlphas), indigo)
    for (const [name, core] of [['藍の芯', indigo], ['水色の芯', cyan], ['重なり', overlap]] as const) {
      const r = contrast(ink, core)
      check(`光の玉の${name} ${hex(core)} の上で --ink ${inkHex} は 4.5 以上（${r}）`, r >= 4.5)
    }
  }
}
check('home.module.css: filter・backdrop-filter・infinite・word-break: keep-all が無い（SPEC §2-G 2・R4・R11）', !/(?:^|[^-])filter\s*:|backdrop-filter|infinite|word-break:\s*keep-all/.test(homeCss))
{
  const pseudo = [...new Set(homeCssBlocks.map(b => b.selector).filter(sel => /::(?:before|after)/.test(sel)))]
  check('疑似要素は .heroGlow::before（藍）・.heroGlow::after（水色）・.startGlow::before の3つだけ（content は3つ）',
    JSON.stringify(pseudo.sort()) === JSON.stringify(['.heroGlow::after', '.heroGlow::before', '.startGlow::before']) && count(homeCss, "content: '';") === 3, pseudo.join(' / '))
  check('グラデーションは光の玉の疑似要素の中だけ（radial-gradient ×3・linear-gradient 無し）',
    homeCssBlocks.filter(b => /gradient/.test(b.body)).every(b => /Glow::(?:before|after)$/.test(b.selector)) && count(homeCss, 'radial-gradient(') === 3 && !homeCss.includes('linear-gradient'))
}
check('.heroGlow / .startGlow は position: relative・isolation: isolate。疑似要素は absolute・z-index: -1・pointer-events: none・下端 bottom: 0（見出しの下端より下に出さない）',
  /\.heroGlow \{[^}]*position: relative;[^}]*isolation: isolate;/.test(homeCss) && /\.startGlow \{[^}]*position: relative;[^}]*isolation: isolate;/.test(homeCss)
  && homeCssBlocks.filter(b => /Glow::(?:before|after)$/.test(b.selector) && b.body.includes('content')).every(b => /position: absolute;[^}]*z-index: -1;[^}]*pointer-events: none;/.test(b.body))
  && /\.heroGlow::before \{[^}]*top: calc\(-1 \* var\(--hero-pt\)\);[^}]*bottom: 0;/.test(homeCss) && /\.startGlow::before \{[^}]*top: calc\(-1 \* var\(--start-pt\)\);[^}]*bottom: 0;/.test(homeCss))
check('hero の藍: left 50%・translateX(-50%)・width min(960px, 170vw)。水色: left 70%・width min(560px, 60vw)・bottom 35%・1024px 未満は display: none',
  /\.heroGlow::before \{[^}]*left: 50%;[^}]*transform: translateX\(-50%\);[^}]*width: min\(960px, 170vw\);/.test(homeCss)
  && /\.heroGlow::after \{[^}]*display: none;[^}]*left: 70%;[^}]*width: min\(560px, 60vw\);[^}]*bottom: 35%;/.test(homeCss) && homeCss.includes('@media (min-width: 1024px) {\n  .heroGlow::after { display: block; }'))
check('start の玉: width min(880px, 170vw)・藍 .50 → 水色 .20（40%）→ .06 → .02 → 0', /\.startGlow::before \{[^}]*width: min\(880px, 170vw\);[^}]*rgb\(var\(--orb-indigo\) \/ \.50\) 0%,\s*rgb\(var\(--orb-cyan\) \/ \.20\) 40%,\s*rgb\(var\(--orb-cyan\) \/ \.06\) 70%,\s*rgb\(var\(--orb-cyan\) \/ \.02\) 85%,\s*rgb\(var\(--orb-cyan\) \/ 0\) 100%\)/.test(homeCss))
check('玉の上に注記を置かない: 1円の行・Disclaimer・PICK_NOTE・NOTE_AI・QUADRANT_NAME_NOTE・ログインの文が .heroGlow／.startGlow の中に無く、.rise を持つ要素は h1 だけ',
  [heroGlowInner ?? '', startGlowInner ?? ''].every(inner => !/1円|Disclaimer|PICK_NOTE|NOTE_AI|QUADRANT_NAME_NOTE|LOGIN_NOTE|HERO_SUPPORT/.test(inner)) && count(page, '${s.rise}') === 1 && h1.includes('${s.rise}'))

console.log('■ who（見出しなし・3枚のカード）')
check('who: <section aria-label …> に h1/h2/h3 が無く、<ul> の3枚（WHO_ITEMS.map）・見出し p.cardTitle・本文 p.cardBody', !/<h[1-6]/.test(who) && who.includes('{WHO_ITEMS.map(item => (') && who.includes('<li key={item.title} className={s.card}>') && who.includes('<p className={s.cardTitle}>{item.title}</p>') && who.includes('<p className={s.cardBody}>{item.body}</p>') && T.WHO_ITEMS.length === 3)
check('who: 上 0・下 --sec-pad・max 1040px・≥1024 で3列（gap 16）・未満 1列（gap 12）', homeCss.includes('.who {\n  padding: 0 0 var(--sec-pad);\n}') && homeCss.includes('.whoList { max-width: 1040px; }')
  && /\.grid3 \{[^}]*grid-template-columns: minmax\(0, 1fr\);[^}]*gap: 12px;/.test(homeCss) && /@media \(min-width: 1024px\) \{\s*\.grid3 \{\s*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);\s*gap: 16px;/.test(homeCss))
check('カード: 透けない --card＋1px --border・角丸 20px（--r-card）・見出し 18/600 --ink・本文 15/1.75 --ink-2',
  /\.card \{[^}]*border: 1px solid var\(--border\);[^}]*border-radius: var\(--r-card\);[^}]*background: var\(--card\);/.test(homeCss) && homeCss.includes('--r-card: 20px;')
  && /\.cardTitle \{[^}]*font-size: 18px;[^}]*font-weight: 600;[^}]*color: var\(--ink\);/.test(homeCss) && /\.cardBody \{[^}]*font-size: 15px;[^}]*line-height: 1\.75;[^}]*color: var\(--ink-2\);/.test(homeCss))

// ── S-D2b（2026-11-17）: 点を使う4つの節。数と語は lib/review/report の定数から・記入例の点は scoreRecord・例には「架空」「表示例」 ──
// LEGAL §3 の文（○の使う文／△の修正文）。新しい言い回しを作らない
const LEGAL_B = {
  memoH2: ['答えは出さない。', '書いたことを、残す。'],
  memoAria: '判断メモの記入例（架空）',
  memoBadge: '架空の記入例',
  memoCompany: 'ハヤマ製菓（架空）',
  memoFiction: '記入例の会社は架空です。',
  axesH2: '点が付く、5つのこと。',
  axesNote: '数字は配点です。合計100点。',
  processH2: ['結果と、', '書いた過程は別もの。'],
  processAria: '判断プロセス点と結果の4マス',
  luck: `「運」は、${PROCESS_THRESHOLD}点未満で、買った値より上で終えた記録に付けた呼び名です。`,
  reviewH2: ['続けると、', '書けていない欄が見える。'],
  reviewAria: '記録に書けている項目の表示例（数字は架空）',
  reviewCaption: '24件書いた場合の表示例です。数字は架空です。',
}
const LEGAL_2_5 = ['判断の質', '良い判断', '雑な判断', '勝った', '負けた', '添削', '運と実力の切り分け']

console.log('■ 点を使う節の共通（S-D2b。数と語は lib/review/report の定数・見本データを使わない・LEGAL §2）')
check('page: 配点は SCORE_WEIGHTS（score.ts）・語は text.ts・並びは SCORE_KEYS（types.ts）から import（LEGAL §2-7）',
  page.includes("import { SCORE_WEIGHTS } from '@/lib/review/report/score'") && page.includes("import { SCORE_KEYS } from '@/lib/review/report/types'")
  && ['COMPLETENESS_LABEL', 'QUADRANT_AXIS_LABEL', 'QUADRANT_EMPHASIS', 'QUADRANT_NAME_NOTE', 'QUADRANT_SUB', 'SCOPE_NOTE', 'SCORE_ITEM_LABEL', 'SCORE_ITEM_RULE', 'SCORE_PAST_NOTE', 'SCORE_SOURCE_NOTE', 'SCORE_TITLE', 'ofText']
    .every(n => new RegExp(`import \\{[^}]*\\b${n}\\b[^}]*\\} from '@\\/lib\\/review\\/report\\/text'`).test(page)))
check('page・home-text.ts: lib/review/report の文を文字列で書き直していない（SCOPE_NOTE・SCORE_SOURCE_NOTE・SCORE_PAST_NOTE・配点の規則・4マスの軸の文が直書きで無い）',
  [SCOPE_NOTE, SCORE_SOURCE_NOTE, SCORE_PAST_NOTE, QUADRANT_NAME_NOTE, QUADRANT_AXIS_LABEL.good, QUADRANT_AXIS_LABEL.rough, ...SCORE_KEYS.map(k => SCORE_ITEM_RULE[k])].every(t => !(page + homeText).includes(t)))
check('page: QUADRANT_LABEL（「良い判断・負けた」などの旧ラベル）を import しない（決定3・LEGAL §2-5）', !/\bQUADRANT_LABEL\b/.test(page + homeText))
{
  // 画面に描く lib/review/report の定数そのものに LEGAL §2-5 の語が無い（「実力」は QUADRANT_SUB の描画時だけ例外）
  const rendered = [SCOPE_NOTE, SCORE_SOURCE_NOTE, SCORE_PAST_NOTE, SCORE_TITLE, QUADRANT_NAME_NOTE, ...Object.values(QUADRANT_AXIS_LABEL), ...Object.values(QUADRANT_SUB),
    ...SCORE_KEYS.flatMap(k => [SCORE_ITEM_LABEL[k], SCORE_ITEM_RULE[k]]), ...COMPLETENESS_KEYS.map(k => COMPLETENESS_LABEL[k])].join('\n')
  const hits = LEGAL_2_5.filter(w => rendered.includes(w))
  check('ホームに描く lib/review/report の定数に LEGAL §2-5 の語（判断の質／良い判断／雑な判断／勝った／負けた／添削／運と実力の切り分け）が無い', hits.length === 0, hits.join(' / '))
  const withJitsuryoku = [SCOPE_NOTE, SCORE_SOURCE_NOTE, SCORE_PAST_NOTE, SCORE_TITLE, ...Object.values(QUADRANT_AXIS_LABEL), ...SCORE_KEYS.flatMap(k => [SCORE_ITEM_LABEL[k], SCORE_ITEM_RULE[k]])].filter(t => t.includes('実力'))
  check('「実力」が出るのは QUADRANT_SUB の描画（4マスの呼び名）と、その断り QUADRANT_NAME_NOTE だけ', withJitsuryoku.length === 0 && Object.values(QUADRANT_SUB).includes('実力'))
}
{
  // LEGAL §2-1: 見本データ（SEED-FIXTURE・/dev/review-report）を import・参照しない。ホームに関わるファイル全部を見る
  const homeFiles = ['app/(night)/page.tsx', 'app/(night)/layout.tsx', 'lib/entry/home-text.ts', 'components/entry/home.module.css']
  const hits = homeFiles.filter(f => /review-report-seed|SEED_FIXTURE|SEED-FIXTURE|scripts\/fixtures|\/dev\/review-report/.test(stripComments(read(f))))
  check('ホーム（page・layout・home-text.ts・home.module.css）: 見本データ（SEED_FIXTURE の見本ファイル・/dev の見本の画面）を import・参照しない（LEGAL §2-1）', hits.length === 0, hits.join(', '))
  check('表示例の数字は lib/entry/home-text.ts の別定数（REVIEW_EXAMPLE_TOTAL・REVIEW_EXAMPLE_BARS）で、page の4節には数字も和文も直書きしない（すべて定数から描く）',
    homeText.includes('export const REVIEW_EXAMPLE_TOTAL = ') && homeText.includes('export const REVIEW_EXAMPLE_BARS') && [memo, axes, processSec, reviewSec].every(sec => !HAND_WRITTEN.test(textNodes(sec))), [memo, axes, processSec, reviewSec].map(textNodes).join(' ｜ '))
}
check('4節の文字部分に、式で包んだ直書き（{\'文字\'}・{"文字"}・{`文字`}・{数字}）が無い（定数から描く）',
  [memo, axes, processSec, reviewSec].every(sec => [...sec.replace(/=>/g, ' ').matchAll(/>([^<>]*)</g)].every(m => !/\{\s*['"`\d]/.test(m[1]))))
check('一覧の <ul>（axes の配点・review の棒）に role="list"（list-style: none でも一覧として読み上げる）', axes.includes('<ul role="list" className={`${s.card} ${s.axes} ${s.afterLead}`}>') && reviewSec.includes('<ul role="list" className={s.barList}>'))
check('4節の aria-label は home-text.ts の定数から（文字列で直書きしない）・4節とも <figure> または一覧で、<details>・赤（--danger／text-danger）・AnswerCheckCard が無い',
  memo.includes('<figure aria-label={MEMO_ARIA}') && processSec.includes('<figure aria-label={PROCESS_ARIA}') && reviewSec.includes('<figure aria-label={REVIEW_ARIA}')
  && !/aria-label="/.test(memo + axes + processSec + reviewSec) && !/<details|text-danger|danger|AnswerCheckCard/.test(memo + axes + processSec + reviewSec))
check('4節に結果に結びつく数を出さない（騰落率・月ごとの点・レーダー・材料別平均の部品や関数を使わない＝LEGAL §2-2）',
  !/returnText|changePct|monthDeltaText|Radar|MATERIAL_RETURN|DivergingBars|LuckQuadrant|CompletenessBars|aggregateReport|quadrantLead/.test(memo + axes + processSec + reviewSec + homeText))
check('4節に光の玉・入場の動きを置かない（.heroGlow／.startGlow／.rise が4節に無い。process の玉は置かない＝SPEC §2-B）', !/Glow|s\.rise/.test(memo + axes + processSec + reviewSec))
check('home.module.css: 図の中の注記 .figNote は 15px・1.7・--ink-2（法務の注記の段階。opacity 無し）・大きな数字 .bigNum は 700・tabular-nums・−0.02em・--ink',
  /\.figNote \{[^}]*font-size: 15px;[^}]*line-height: 1\.7;[^}]*color: var\(--ink-2\);/.test(homeCss) && !/\.figNote \{[^}]*opacity/.test(homeCss)
  && /\.bigNum \{[^}]*font-weight: 700;[^}]*font-variant-numeric: tabular-nums;[^}]*letter-spacing: -0\.02em;[^}]*color: var\(--ink\);/.test(homeCss))
check('home.module.css: いちばん書けていない項目だけ --warning-ink（.barWeak の文字）。ほかに --warning-ink を使わない', homeCssBlocks.filter(b => /var\(--warning-ink\)/.test(b.body)).map(b => b.selector.replace(/\s+/g, ' ')).join('|') === '.barWeak .barLabel, .barWeak .barValue')

console.log('■ memo（判断メモの記入例・架空。LEGAL 行9〜13・45・論点6。点は scoreRecord の計算結果）')
check('memo: h2「答えは出さない。／書いたことを、残す。」（行9 ○）・{MEMO_H2_LINES[0]}<br />{MEMO_H2_LINES[1]}', JSON.stringify([...T.MEMO_H2_LINES]) === JSON.stringify(LEGAL_B.memoH2) && memo.includes('<h2 id="memo-heading" className={s.h2}>{MEMO_H2_LINES[0]}<br />{MEMO_H2_LINES[1]}</h2>'))
check('memo: 図の aria-label は「判断メモの記入例（架空）」（行45 △。「添削」を入れない・「架空」を入れる）', T.MEMO_ARIA === LEGAL_B.memoAria && T.MEMO_ARIA.includes('架空'))
check('memo: 札「架空の記入例」が図の内側・上端（<dl> より前。LEGAL §2-6・§4）', T.MEMO_BADGE === LEGAL_B.memoBadge && memo.indexOf('<figure') < memo.indexOf('<p className={s.badge}>{MEMO_BADGE}</p>') && memo.indexOf('{MEMO_BADGE}') < memo.indexOf('<dl') && memo.indexOf('<dl') < memo.indexOf('</figure>'))
{
  const all = page + homeText
  const names = count(all, 'ハヤマ製菓')
  check(`memo: 社名は「ハヤマ製菓（架空）」。「ハヤマ製菓」のすべての出現（${names} 件）の直後に「（架空）」（論点6）`, T.MEMO_COMPANY === LEGAL_B.memoCompany && names >= 1 && names === count(all, 'ハヤマ製菓（架空）'))
}
{
  const buy = fieldsFor('buy')
  const parts: Record<string, string> = { ...T.MEMO_PARTS }
  const entryReason = composeFrom(buy, parts)
  const again = scoreRecord({ id: 'check-entry', seq: 1, source: 'practice', entryAt: 0, entryReason })
  check('memo: 記入例の点は scoreRecord で出している（home-text.ts が /trade と同じ composeFrom で文を組み scoreRecord に渡す。数字を手で書かない）',
    homeText.includes("export const MEMO_ENTRY_REASON = composeFrom(fieldsFor('buy'), MEMO_PARTS)") && /export const MEMO_SCORE = scoreRecord\(\{[^}]*source: 'practice'[^}]*entryReason: MEMO_ENTRY_REASON \}\)/.test(homeText)
    && T.MEMO_ENTRY_REASON === entryReason && JSON.stringify(T.MEMO_SCORE) === JSON.stringify(again), JSON.stringify(T.MEMO_SCORE))
  check('memo: 画面の点は {MEMO_SCORE.total}・満点は {SCORE_FULL}（配点の合計）・呼び名は {SCORE_TITLE}。数字の直書きが無い',
    memo.includes('<span className={s.scoreLabel}>{SCORE_TITLE}</span>') && memo.includes('<span className={`${s.bigNum} ${s.scoreNum}`}>{MEMO_SCORE.total}</span>') && memo.includes('<span className={s.scoreOf}>/ {SCORE_FULL}</span>')
    && homeText.includes('export const SCORE_FULL = SCORE_KEYS.reduce((sum, key) => sum + SCORE_WEIGHTS[key], 0)') && T.SCORE_FULL === 100 && SCORE_TITLE === '判断プロセス点')
  const total = T.MEMO_SCORE.total
  const itemOf = (k: string) => T.MEMO_SCORE.items.find(i => i.key === k)
  check(`memo: 記入例は満点にしない（${total} / ${T.SCORE_FULL}。0 より大きく満点より小さい。「お手本」にしない＝論点6・行12）`, total !== null && total > 0 && total < T.SCORE_FULL)
  check(`memo: 【降りる条件】は数字の無い文（${itemOf('exitRule')?.max}点のうち${itemOf('exitRule')?.earned}点＝EXIT_RULE_TEXT_ONLY。空欄にしない＝/trade では必須・行10）`,
    itemOf('exitRule')?.earned === EXIT_RULE_TEXT_ONLY && itemOf('exitRule')?.max === SCORE_WEIGHTS.exitRule && T.MEMO_PARTS.exit.length > 0 && !/[0-9０-９]/.test(T.MEMO_PARTS.exit), T.MEMO_PARTS.exit)
  check('memo: 記入例は /trade の必須と最低文字数を満たす（validateFrom が ok。ありえない状態の例にしない）・3欄とも書いてある', validateFrom(buy, parts).ok && buy.every(f => (parts[f.key] ?? '').length > 0), JSON.stringify(validateFrom(buy, parts).byKey))
  const memoText = [T.MEMO_COMPANY, ...Object.values(T.MEMO_PARTS)].join('\n')
  check('memo: 証券コード・株価・買値・株数・日付・金額を書かない（4桁の数字・円・ドル・$・¥・株価・買値・株数・◯月◯日・◯年 が無い。論点6）',
    !/\d{4}|[0-9０-９]\s*(?:円|ドル|株|年|月|日)|[$¥]|株価|買値|株数|買った値/.test(memoText.normalize('NFKC')), memoText)
  const bad = [...forbiddenWordsIn(memoText, FORBIDDEN_IN_OUTPUT), ...['目標', '日経', 'TOPIX', 'S&P', 'ダウ', 'ナスダック', 'NASDAQ', '上がりそう', '割安', '割高'].filter(w => memoText.includes(w)), ...LEGAL_2_5.filter(w => memoText.includes(w))]
  check('memo: 記入例の文に禁止語（FORBIDDEN_IN_OUTPUT・LEGAL §2-5）・目標株価・実在の指数の名が無い', bad.length === 0, bad.join(' / '))
  // 規則の1行（行11 ○: SCORE_ITEM_RULE から導く。「書きましょう」にしない）
  const fieldLabels = buy.map(f => f.label)
  check('memo: 行は 銘柄 → 見立て → 注目 → 降りる条件（欄の名は reason.ts の label・値は MEMO_PARTS）', JSON.stringify(T.MEMO_ROWS.map(r => r.label)) === JSON.stringify(['銘柄', ...fieldLabels])
    && T.MEMO_ROWS[0].value === T.MEMO_COMPANY && T.MEMO_ROWS[0].rules.length === 0 && buy.every((f, i) => T.MEMO_ROWS[i + 1].value === parts[f.key]))
  const lines = T.MEMO_ROWS.flatMap(r => r.rules)
  const expected = SCORE_KEYS.map(k => ({ k, head: `${SCORE_ITEM_LABEL[k]}：${itemOf(k)?.max}点のうち${itemOf(k)?.earned}点` }))
  const okLines = expected.every(({ k, head }) => {
    const mine = lines.filter(l => l.startsWith(head))
    if (mine.length !== 1) return false
    const rest = mine[0].slice(head.length)
    if (rest === '') return true
    const m = /^（(.+)）$/.exec(rest)
    return m != null && SCORE_ITEM_RULE[k].includes(`${m[1]}＝${itemOf(k)?.earned}`)
  })
  check(`memo: 規則の1行は5項目を1回ずつ「項目名：N点のうちM点」（N・M は scoreRecord の結果）。括弧の句は SCORE_ITEM_RULE の「…＝M」の写し（${lines.length} 行）`, lines.length === SCORE_KEYS.length && okLines, lines.join(' ｜ '))
  check('memo: 規則の1行は指図にしない（書きましょう／書こう／してください／足りません が無い）・赤ペンなし（.memoRule は 14px・1.6・--ink-2）',
    !/書きましょう|書こう|してください|足りません|不足/.test(lines.join('') + homeText) && /\.memoRule \{[^}]*font-size: 14px;[^}]*line-height: 1\.6;[^}]*color: var\(--ink-2\);/.test(homeCss)
    && memo.includes('{row.rules.map(rule => (') && memo.includes('<p key={rule} className={s.memoRule}>{rule}</p>'))
}
check('memo: 点の直下・同じ図の中に SCOPE_NOTE →「記入例の会社は架空です。」（一字も変えない・LEGAL §4）',
  /\{SCORE_FULL\}<\/span>\s*<\/p>\s*(?:\{\}\s*)?<p className=\{s\.figNote\}>\{SCOPE_NOTE\}<\/p>\s*<p className=\{s\.figNote\}>\{MEMO_FICTION_NOTE\}<\/p>\s*<\/div>\s*<\/figure>/.test(memo) && T.MEMO_FICTION_NOTE === LEGAL_B.memoFiction
  && SCOPE_NOTE === 'この点は、書いた材料と過程についての点で、銘柄や売買の良し悪しではありません。')
check('memo の見た目: max 680px・カード・padding 24（768 以上 40）・dt 14 --ink-2（640 以上 96px の列）・dd 17/1.7 --ink・札 14 --ink-2＋1px --border＋角丸 6・点 48・「/ 100」16 --ink-2・点と注記の間 16px・下段の上に 1px --border',
  memo.includes('className={`${s.card} ${s.memo} ${s.afterHead}`}') && /\.memo \{[^}]*max-width: 680px;[^}]*padding: 24px;/.test(homeCss) && homeCss.includes('.memo { padding: 40px; }')
  && /\.memoDt \{[^}]*font-size: 14px;[^}]*color: var\(--ink-2\);/.test(homeCss) && /@media \(min-width: 640px\) \{\s*\.memoRow \{[^}]*grid-template-columns: 96px minmax\(0, 1fr\);/.test(homeCss)
  && /\.memoValue \{[^}]*font-size: 17px;[^}]*line-height: 1\.7;[^}]*color: var\(--ink\);/.test(homeCss)
  && /\.badge \{[^}]*border: 1px solid var\(--border\);[^}]*border-radius: var\(--r-chip\);[^}]*font-size: 14px;[^}]*color: var\(--ink-2\);/.test(homeCss)
  && /\.scoreNum \{[^}]*font-size: 48px;/.test(homeCss) && /\.scoreOf \{[^}]*font-size: 16px;[^}]*color: var\(--ink-2\);/.test(homeCss) && /\.scoreLine \{[^}]*align-items: baseline;[^}]*margin: 0 0 16px;/.test(homeCss)
  && /\.memoFoot \{[^}]*padding-top: 24px;[^}]*border-top: 1px solid var\(--border\);/.test(homeCss) && homeCss.includes('.memoRow + .memoRow { margin-top: 20px; }'))

console.log('■ axes（配点の一覧。LEGAL 行14〜17。数・名・規則は SCORE_WEIGHTS × SCORE_ITEM_LABEL × SCORE_ITEM_RULE）')
check('axes: h2「点が付く、5つのこと。」（行14 ○）・リードは {SCORE_SOURCE_NOTE}（行15 の提案。文を作り直さない）', T.AXES_H2 === LEGAL_B.axesH2 && /<h2 id="axes-heading" className=\{s\.h2\}>\{AXES_H2\}<\/h2>\s*<p className=\{s\.lead\}>\{SCORE_SOURCE_NOTE\}<\/p>/.test(axes)
  && SCORE_SOURCE_NOTE.includes('株価や損益は読んでいません。'))
check('axes: 配点が SCORE_WEIGHTS と一致（SCORE_KEYS.map で {SCORE_WEIGHTS[key]} │ {SCORE_ITEM_LABEL[key]} │ {SCORE_ITEM_RULE[key]} を描く。節に数字・項目名の直書きが無い）',
  axes.includes('{SCORE_KEYS.map(key => (') && axes.includes('<span className={`${s.bigNum} ${s.axisWeight}`}>{SCORE_WEIGHTS[key]}</span>') && axes.includes('<span className={s.axisName}>{SCORE_ITEM_LABEL[key]}</span>')
  && axes.includes('<span className={s.axisRule}>{SCORE_ITEM_RULE[key]}</span>') && !HAND_WRITTEN.test(textNodes(axes)), textNodes(axes))
check(`axes: 配点は 30／25／15／15／15（オーナー決定2。手本の 25/25/20/15/15 ではない）・合計 100・「5つのこと」＝項目は5つ: ${SCORE_KEYS.map(k => `${SCORE_WEIGHTS[k]} ${SCORE_ITEM_LABEL[k]}`).join('／')}`,
  JSON.stringify(SCORE_KEYS.map(k => SCORE_WEIGHTS[k])) === JSON.stringify([30, 25, 15, 15, 15]) && SCORE_KEYS.length === 5 && T.AXES_H2.includes(`${SCORE_KEYS.length}つ`) && SCORE_KEYS.reduce((a, k) => a + SCORE_WEIGHTS[k], 0) === T.SCORE_FULL)
check('axes: 一覧の直下（地の上）に「数字は配点です。合計100点。」＋SCORE_PAST_NOTE（行17 ○・§4。合計は SCORE_FULL から）',
  /<\/ul>\s*(?:\{\}\s*)?<p className=\{s\.axesNote\}>\{AXES_TOTAL_NOTE\}\{SCORE_PAST_NOTE\}<\/p>/.test(axes) && T.AXES_TOTAL_NOTE === LEGAL_B.axesNote && homeText.includes('`数字は配点です。合計${SCORE_FULL}点。`') && SCORE_PAST_NOTE.includes('85点満点を100点に換算'))
check('axes の見た目: max 880px・1枚のカードを行に分ける（行間に 1px --border・各行 py 20）・640 以上 72px │ 200px │ 残り・配点 40/700・項目名 18/600・規則 15 --ink-2・注記 15 --ink-2',
  axes.includes('<ul role="list" className={`${s.card} ${s.axes} ${s.afterLead}`}>') && /\.axes \{[^}]*max-width: 880px;/.test(homeCss) && /\.axis \{[^}]*padding: 20px 0;/.test(homeCss) && homeCss.includes('.axis + .axis { border-top: 1px solid var(--border); }')
  && homeCss.includes('.axis { grid-template-columns: 72px 200px minmax(0, 1fr); }') && /\.axisWeight \{[^}]*font-size: 40px;/.test(homeCss) && /\.axisName \{[^}]*font-size: 18px;[^}]*font-weight: 600;/.test(homeCss)
  && /\.axisRule \{[^}]*font-size: 15px;[^}]*color: var\(--ink-2\);/.test(homeCss) && /\.axesNote \{[^}]*font-size: 15px;[^}]*color: var\(--ink-2\);/.test(homeCss))

console.log('■ process（4マス。LEGAL 行18〜21・46・論点3・§2-2。呼び名だけの概念図）')
check('process: h2「結果と、／書いた過程は別もの。」（行18 ○）・図の aria-label「判断プロセス点と結果の4マス」（行46 △）', JSON.stringify([...T.PROCESS_H2_LINES]) === JSON.stringify(LEGAL_B.processH2) && T.PROCESS_ARIA === LEGAL_B.processAria
  && processSec.includes('<h2 id="process-heading" className={s.h2}>{PROCESS_H2_LINES[0]}<br />{PROCESS_H2_LINES[1]}</h2>'))
check('process: 本物の <table>（thead の列見出し th scope="col" は QUADRANT_AXIS_LABEL.loss → .win・行見出し th scope="row" は QUADRANT_AXIS_LABEL[row.axis]・マスは <td>）。<div> の格子で作らない（role は表の役割の明示だけ）',
  count(processSec, '<table') === 1 && count(processSec, '<thead') === 1 && count(processSec, '<tbody') === 1 && !/<div/.test(between(processSec, '<table', '</table>'))
  && [...processSec.matchAll(/role="([a-z]+)"/g)].map(m => m[1]).join(',') === 'table,rowgroup,row,cell,columnheader,columnheader,rowgroup,row,rowheader,cell'
  && /<th role="columnheader" scope="col" id="quad-col-loss" className=\{s\.quadCol\}>\{QUADRANT_AXIS_LABEL\.loss\}<\/th>\s*<th role="columnheader" scope="col" id="quad-col-win" className=\{s\.quadCol\}>\{QUADRANT_AXIS_LABEL\.win\}<\/th>/.test(processSec)
  && processSec.includes('<th role="rowheader" scope="row" id={`quad-row-${row.axis}`} className={s.quadRow}>{QUADRANT_AXIS_LABEL[row.axis]}</th>') && count(processSec, '<td') === 2 && processSec.includes('{QUADRANT_SUB[cell.key]}'))
{
  const rows = between(page, 'const QUADRANT_ROWS = [', '] as const')
  const keys = [...rows.matchAll(/key: '(\w+)'/g)].map(m => m[1])
  const axesOrder = [...rows.matchAll(/axis: '(\w+)'/g)].map(m => m[1])
  const cols = [...rows.matchAll(/col: '(\w+)'/g)].map(m => m[1])
  check('process: 4マスの並びは QUADRANT_KEYS と同じ（左上 不運 → 右上 実力 → 左下 学びの宝庫 → 右下 運）・段は 60点以上 → 未満・列は 下で終えた → 上で終えた',
    JSON.stringify(keys) === JSON.stringify([...QUADRANT_KEYS]) && JSON.stringify(axesOrder) === JSON.stringify(['good', 'rough']) && JSON.stringify(cols) === JSON.stringify(['loss', 'win', 'loss', 'win'])
    && QUADRANT_AXIS_LABEL.good === `判断プロセス点 ${PROCESS_THRESHOLD}点以上` && QUADRANT_AXIS_LABEL.rough === `判断プロセス点 ${PROCESS_THRESHOLD}点未満` && QUADRANT_AXIS_LABEL.loss === '下で終えた' && QUADRANT_AXIS_LABEL.win === '上で終えた', keys.join(','))
}
check('process: 4マスに数字が無い（件数・丸・割合を置かない＝LEGAL §2-2）。マスの中身は {QUADRANT_SUB[cell.key]} だけ・呼び名に数字が無い・ofText／count／% ／丸（rounded-full・<svg・<circle・<span）が節に無い',
  /<td[^>]*>\s*\{QUADRANT_SUB\[cell\.key\]\}\s*<\/td>/.test(processSec.replace(/=>/g, ' ')) && Object.values(QUADRANT_SUB).every(v => !/[0-9０-９%％]/.test(v)) && !HAND_WRITTEN.test(textNodes(processSec))
  && !/ofText|countText|\bcount\b|placed|%|rounded-full|<svg|<circle|<span|<ul|<li/.test(processSec), textNodes(processSec))
check('process: マスと見出しの対応は位置に頼らない（列見出しに id="quad-col-loss／win"・行見出しに id={`quad-row-${row.axis}`}・マスに headers={`quad-row-${row.axis} quad-col-${cell.col}`}。id は QUADRANT_ROWS の axis・col と一致）',
  processSec.includes('headers={`quad-row-${row.axis} quad-col-${cell.col}`}') && count(page, 'id="quad-col-loss"') === 1 && count(page, 'id="quad-col-win"') === 1 && count(page, 'id={`quad-row-${row.axis}`}') === 1
  && [...between(page, 'const QUADRANT_ROWS = [', '] as const').matchAll(/col: '(\w+)'/g)].every(m => ['loss', 'win'].includes(m[1])))
check('process: 左上の空きマス <td role="cell" className={s.quadCorner} /> は thead の先頭に残す（中身なし・aria-hidden を付けない＝列の数が tbody と合う）',
  /<tr role="row" className=\{s\.quadTr\}>\s*(?:\{\}\s*)?<td role="cell" className=\{s\.quadCorner\} \/>\s*<th role="columnheader"/.test(processSec) && !/quadCorner[^>]*aria-hidden/.test(processSec) && !/\.quadCorner \{[^}]*display: none/.test(homeCss))
check('process: マスの読み上げ名は QUADRANT_AXIS_LABEL から組む（aria-label={`段・列：呼び名`}。旧ラベルの語を使わない＝行46）',
  processSec.includes('aria-label={`${QUADRANT_AXIS_LABEL[row.axis]}・${QUADRANT_AXIS_LABEL[cell.col]}：${QUADRANT_SUB[cell.key]}`}'))
check('process: 「運」だけ 2px --ink の縁取り（QUADRANT_EMPHASIS のマスに .quadLuck。/review と同じ強さまで。塗り・グラデーション・太さの差・光の玉なし）',
  processSec.includes('className={cell.key === QUADRANT_EMPHASIS ? `${s.quadCell} ${s.quadLuck}` : s.quadCell}') && homeCss.includes('.quadLuck { border: 2px solid var(--ink); }') && QUADRANT_EMPHASIS === 'roughWin' && QUADRANT_SUB[QUADRANT_EMPHASIS] === '運'
  && homeCssBlocks.filter(b => /^\.quad/.test(b.selector)).every(b => !/gradient|shadow|var\(--brand|var\(--warning/.test(b.body)) && homeCssBlocks.filter(b => b.selector === '.quadLuck').every(b => !/background|font-weight/.test(b.body))
  && /\.quadCell \{[^}]*border: 1px solid var\(--border\);[^}]*border-radius: var\(--r-card\);[^}]*background: var\(--card\);/.test(homeCss))
check('process: QUADRANT_NAME_NOTE が4マスの直下（</table> の次の <figcaption>・同じ図の中）→ SCOPE_NOTE → 図を閉じてから「運」の1文（LEGAL 行20・§4）',
  /<\/table>\s*(?:\{\}\s*)?<figcaption className=\{s\.quadCaption\}>\s*<p className=\{s\.figNote\}>\{QUADRANT_NAME_NOTE\}<\/p>\s*<p className=\{s\.figNote\}>\{SCOPE_NOTE\}<\/p>\s*<\/figcaption>\s*<\/figure>\s*<p className=\{s\.processLine\}>\{PROCESS_LUCK_LINE\}<\/p>/.test(processSec)
  && count(page, '{QUADRANT_NAME_NOTE}') === 2 && QUADRANT_NAME_NOTE === '「実力」「運」などは、点と結果の組み合わせに付けた呼び名で、次の売買の結果を示すものではありません。')
check('process: 「運」の1文は LEGAL 行21 の代案（位置に頼らない。「右下」「気づきにくい」を書かない）。呼び名は QUADRANT_SUB・点の線は PROCESS_THRESHOLD から',
  T.PROCESS_LUCK_LINE === LEGAL_B.luck && homeText.includes('`「${QUADRANT_SUB[QUADRANT_EMPHASIS]}」は、${PROCESS_THRESHOLD}点未満で、買った値より上で終えた記録に付けた呼び名です。`') && !/右下|気づきにくい/.test(page + homeText), T.PROCESS_LUCK_LINE)
check('process の見た目: max 720px・thead／tbody は2列の格子（gap 12）・tr は display: contents・左上の空きマスは読み上げに残して場所を取らない（1px に切り抜く。display: none にしない）・行見出しは全幅の横書き（14 --ink-2・左・上 8px）・列見出し 14 --ink-2 中央・マス min-h 96（1024 以上 128）・呼び名 clamp(20px, 1vw + 16px, 28px)/600・注記は図の 20px 下・1文は 32px 下 18px（768 以上 20px）--ink-2',
  /\.quad \{[^}]*max-width: 720px;/.test(homeCss) && /\.quadGrid \{[^}]*display: grid;[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);[^}]*gap: 12px;/.test(homeCss) && homeCss.includes('.quadTr { display: contents; }') && /\.quadCorner \{\s*position: absolute;\s*width: 1px;\s*height: 1px;\s*padding: 0;\s*overflow: hidden;\s*clip-path: inset\(50%\);\s*\}/.test(homeCss) && /\.quadTable \{[^}]*position: relative;/.test(homeCss)
  && /\.quadRow \{[^}]*grid-column: 1 \/ -1;[^}]*padding: 8px 0 0;[^}]*font-size: 14px;[^}]*color: var\(--ink-2\);[^}]*text-align: left;/.test(homeCss) && /\.quadCol \{[^}]*font-size: 14px;[^}]*color: var\(--ink-2\);[^}]*text-align: center;/.test(homeCss)
  && /\.quadCell \{[^}]*min-height: 96px;[^}]*font-size: clamp\(20px, 1vw \+ 16px, 28px\);[^}]*font-weight: 600;/.test(homeCss) && homeCss.includes('.quadCell { min-height: 128px; }')
  && homeCss.includes('.quadCaption { margin-top: 20px; }') && /\.processLine \{[^}]*margin: 32px auto 0;[^}]*font-size: 18px;[^}]*color: var\(--ink-2\);[^}]*text-wrap: balance;/.test(homeCss) && homeCss.includes('.processLine { font-size: 20px; }'))
check('4マスの節と AI の実例の節を離す（process → review → how → AI の実例。上下に並べない＝LEGAL §2-4）・AI の実例に点や4マスの定数を使わない',
  page.indexOf('data-section="process"') < page.indexOf('data-section="review"') && page.indexOf('data-section="review"') < page.indexOf('data-section="how"') && page.indexOf('data-section="how"') < page.indexOf('data-section="ai-examples"')
  && !/MEMO_SCORE|SCORE_|QUADRANT_|SCOPE_NOTE|scoreRecord/.test(ai) && !/scoreRecord/.test(page))

console.log('■ review（書けている項目の棒・表示例。LEGAL 行22〜24・47。数字は架空・home-text.ts の別定数）')
check('review: h2「続けると、／書けていない欄が見える。」（行22 ○）・図の aria-label「記録に書けている項目の表示例（数字は架空）」（行47 △）', JSON.stringify([...T.REVIEW_H2_LINES]) === JSON.stringify(LEGAL_B.reviewH2) && T.REVIEW_ARIA === LEGAL_B.reviewAria
  && reviewSec.includes('className={s.h2}>{REVIEW_H2_LINES[0]}<br />{REVIEW_H2_LINES[1]}</h2>') && T.REVIEW_ARIA.includes('表示例') && T.REVIEW_ARIA.includes('架空'))
check('review: 「表示例」「架空」の明記＝figcaption「24件書いた場合の表示例です。数字は架空です。」が図の中・棒の直下（行24 ○・決定7。件数は REVIEW_EXAMPLE_TOTAL から）',
  T.REVIEW_CAPTION === LEGAL_B.reviewCaption && homeText.includes('`${REVIEW_EXAMPLE_TOTAL}件書いた場合の表示例です。数字は架空です。`') && /<\/ul>\s*(?:\{\}\s*)?<figcaption className=\{s\.barCaption\}>\{REVIEW_CAPTION\}<\/figcaption>\s*<\/figure>/.test(reviewSec)
  && /\.barCaption \{[^}]*margin-top: 24px;[^}]*font-size: 15px;[^}]*color: var\(--ink-2\);/.test(homeCss))
check(`review: 棒は COMPLETENESS_KEYS の固定順（${COMPLETENESS_KEYS.map(k => COMPLETENESS_LABEL[k]).join(' → ')}）・ラベルは {COMPLETENESS_LABEL[bar.key]}・「逆のシナリオ」など無い欄を出さない`,
  JSON.stringify(T.REVIEW_EXAMPLE_BARS.map(b => b.key)) === JSON.stringify([...COMPLETENESS_KEYS]) && reviewSec.includes('<span className={s.barLabel}>{COMPLETENESS_LABEL[bar.key]}</span>') && reviewSec.includes('{REVIEW_EXAMPLE_BARS.map(bar => ('))
check(`review: 値は ofText（件数を併記。割合だけにしない）・24 の内側で計算が合う・分母は4項目とも同じ（COMPLETENESS_CATALYST_NOTE が要らない形）: ${T.REVIEW_EXAMPLE_BARS.map(b => ofText(b.total, b.written)).join(' ／ ')}`,
  reviewSec.includes('<span className={s.barValue}>{ofText(bar.total, bar.written)}</span>') && T.REVIEW_EXAMPLE_TOTAL === 24 && T.REVIEW_EXAMPLE_BARS.every(b => b.total === T.REVIEW_EXAMPLE_TOTAL && Number.isInteger(b.written) && b.written >= 0 && b.written <= b.total)
  && ofText(24, 7) === '24件のうち7件（29%）' && T.REVIEW_EXAMPLE_BARS.some(b => ofText(b.total, b.written) === '24件のうち7件（29%）'))
{
  let weakest = T.REVIEW_EXAMPLE_BARS[0]
  for (const b of T.REVIEW_EXAMPLE_BARS) if (b.written / b.total < weakest.written / weakest.total) weakest = b
  check(`review: いちばん書けていない項目（${COMPLETENESS_LABEL[weakest.key]}・/review の CompletenessBars と同じ選び方）だけラベルと値を --warning-ink・600（赤 --danger は使わない。棒の色は変えない）`,
    T.REVIEW_EXAMPLE_WEAKEST === weakest.key && weakest.written < weakest.total && reviewSec.includes('className={bar.key === REVIEW_EXAMPLE_WEAKEST ? `${s.barRow} ${s.barWeak}` : s.barRow}')
    && /\.barWeak \.barLabel,\s*\.barWeak \.barValue \{\s*font-weight: 600;\s*color: var\(--warning-ink\);/.test(homeCss))
}
check('review: 棒の幅は (bar.written / bar.total) * 100 から出す（値の文字 ofText と同じ2つの数。幅を別の数で書かない）',
  reviewSec.includes('<span className={s.barFill} style={{ width: `${(bar.written / bar.total) * 100}%` }} />') && count(reviewSec, 'style=') === 1)
check('review の見た目: max 640px・地の上（カードにしない）・行間 20・640 以上 120px │ 棒 │ 値（gap 16・中央そろえ）・未満はラベルと値 → 棒の2行・ラベル 15 --ink-2・値 15 --ink tabular・棒 h10・999px・下地 --surface＋1px --border・塗り --ink・動きなし',
  reviewSec.includes('<figure aria-label={REVIEW_ARIA} className={`${s.bars} ${s.afterHead}`}>') && !reviewSec.includes('s.card') && /\.bars \{[^}]*max-width: 640px;/.test(homeCss) && /\.barList \{[^}]*row-gap: 20px;/.test(homeCss)
  && /\.barRow \{[^}]*grid-template-columns: minmax\(0, 1fr\) max-content;[^}]*grid-template-areas: 'label value' 'bar bar';[^}]*column-gap: 16px;[^}]*align-items: center;/.test(homeCss)
  && /@media \(min-width: 640px\) \{\s*\.barRow \{\s*grid-template-columns: 120px minmax\(0, 1fr\) max-content;\s*grid-template-areas: 'label bar value';/.test(homeCss)
  && /\.barLabel \{[^}]*font-size: 15px;[^}]*color: var\(--ink-2\);/.test(homeCss) && /\.barValue \{[^}]*font-size: 15px;[^}]*color: var\(--ink\);[^}]*font-variant-numeric: tabular-nums;/.test(homeCss)
  && /\.barTrack \{[^}]*height: 10px;[^}]*border: 1px solid var\(--border\);[^}]*border-radius: var\(--r-pill\);[^}]*background: var\(--surface\);/.test(homeCss) && /\.barFill \{[^}]*border-radius: var\(--r-pill\);[^}]*background: var\(--ink\);/.test(homeCss)
  && homeCssBlocks.filter(b => /^\.bar/.test(b.selector)).every(b => !/transition|animation|transform|gradient/.test(b.body)))

console.log('■ how（3段＝書く → くらべる → 振り返り。<ol>・番号の文字なし・見出しは路から引く）')
check('how: h2 は {HOW_H2_LINES[0]}<br />{HOW_H2_LINES[1]}・その下に <ol className={`${s.grid3} ${s.stages} ${s.afterHead}`} aria-label="このサイトの3つの段">',
  how.includes('<h2 id="how-heading" className={s.h2}>{HOW_H2_LINES[0]}<br />{HOW_H2_LINES[1]}</h2>') && stagesList.length > 0 && page.includes('aria-label="このサイトの3つの段">'))
check('3段: 描画される data-stage が write → compare → review の順（ナビの NAV と同じ）', [...pageWithoutStudy.matchAll(/data-stage="(\w+)"/g)].map(m => m[1]).join(',') === 'write,compare,review', [...pageWithoutStudy.matchAll(/data-stage="(\w+)"/g)].map(m => m[1]).join(','))
check('3段の並びは NAV の並びそのもの（/trade → /learn → /review）', JSON.stringify([...navBody().matchAll(/\{ href: '([^']+)',/g)].map(m => m[1])) === JSON.stringify(STAGES.map(([, href]) => href)))
check('各段: 小図 <StageFigure kind=…/>（aria-hidden）→ h3 {labelOf(href)} → 主張 {hintOf(href)} → 本文 {HOW_BODY.key} の順（同じ路から引く・添字で NAV を読まない）',
  STAGES.every(([key, href, st]) => st.includes(`<StageFigure kind="${key}" />`) && st.includes(`<h3 className={s.h3}>{labelOf('${href}')}</h3>`) && st.includes(`<p className={s.hint}>{hintOf('${href}')}</p>`) && st.includes(`<p className={s.stageBody}>{HOW_BODY.${key}}</p>`)
    && st.indexOf('<StageFigure') < st.indexOf('<h3') && st.indexOf('<h3') < st.indexOf('{hintOf(') && st.indexOf('{hintOf(') < st.indexOf('{HOW_BODY.')) && !/NAV\[/.test(page), STAGES.filter(([, , st]) => st.length === 0).map(([k]) => k).join(','))
check('段の呼び名は NAV と一致（書く／くらべる／振り返り・4字以内）・段から外した学ぶは STUDY_STAGE（「学ぶ」）', navLabel('/trade') === '書く' && navLabel('/learn') === 'くらべる' && navLabel('/review') === '振り返り' && ['/trade', '/learn', '/review'].every(h => navLabel(h).length <= 4) && STUDY.href === '/study' && STUDY.label === '学ぶ')
check('how: h2 と h3 だけ（h1 無し）。h3 は3つ（描画される段）＋学ぶ節の1つ', count(how, '<h1') === 0 && count(stagesList, '<h3') === 4 && count(pageWithoutStudy.slice(pageWithoutStudy.indexOf('data-section="how"')), '<h3') === 3)
{
  const fig = between(page, 'function StageFigure', '\n}\n')
  const lines = [...fig.matchAll(/<line ([^>]*)\/>/g)].map(m => m[1])
  check('小図: <rect>（横棒）と縦の破線 <line>（x1 === x2・stroke-dasharray 3 3）だけ。<path>／<polyline>／上がる線を描かない（R2）・aria-hidden・currentColor（--ink-2）',
    fig.length > 0 && !/<path|<polyline|<circle/.test(fig) && lines.length === 1 && /x1="104"[^>]*x2="104"/.test(lines[0]) && lines[0].includes('strokeDasharray="3 3"') && fig.includes('aria-hidden="true"') && count(fig, '<rect') === 11
    && /\.figure \{[^}]*width: 120px;[^}]*height: 56px;[^}]*color: var\(--ink-2\);/.test(homeCss))
}
check('how: カード（padding 28・768 以上 32）・h3 24/1.4/600・主張 17 --ink・本文 15 --ink-2・max 1104px',
  /\.stage \{\s*padding: 28px;/.test(homeCss) && homeCss.includes('.stage { padding: 32px; }') && /\.h3 \{[^}]*font-size: 24px;[^}]*line-height: 1\.4;[^}]*font-weight: 600;/.test(homeCss)
  && /\.hint \{[^}]*font-size: 17px;[^}]*color: var\(--ink\);/.test(homeCss) && /\.stageBody \{[^}]*font-size: 15px;[^}]*color: var\(--ink-2\);/.test(homeCss) && homeCss.includes('.stages { max-width: 1104px; }'))
check('home.module.css: 段の <ol> は list-style: none（番号の記号を出さない）', /\.grid3 \{[^}]*list-style: none;/.test(homeCss))

console.log('■ 学ぶ（段から外した・描画しない。コードは残す。1社固定の題材。数字は lib/lab/9983.ts の Sourced から）')
check('学ぶ: 節ごと {SHOW_LAB_9983 && ( の内側（false なら <li> ごと消える）・/study へのリンクも内側の1本だけ・SHOW_LAB_9983 = false・/study は NAV に無い',
  studyGate != null && /^\s*<li className=\{`\$\{s\.card\} \$\{s\.stage\}`\} data-stage="study"/.test(studyGate[1]) && count(page, '"/study"') === 1 && count(studyGate[1], '"/study"') === 1
  && page.includes("import { SHOW_AI_WATCH, SHOW_LAB_9983 } from '@/lib/features'") && SHOW_LAB_9983 === false && !navHas('/study'), `SHOW_LAB_9983=${SHOW_LAB_9983}／NAV に /study=${navHas('/study')}`)
check('学ぶ: 呼び名・説明文は STUDY_STAGE.label／STUDY_STAGE.hint（labelOf / hintOf の /study を使わない・文字列で書き直さない）・「学ぶを開く →」も STUDY_STAGE.label',
  studyGate != null && studyGate[1].includes('<h3 className={s.h3}>{STUDY_STAGE.label}</h3>') && studyGate[1].includes('<p className={s.stageBody}>{STUDY_STAGE.hint}</p>') && studyGate[1].includes('<Link href="/study" className={s.textLink}>{STUDY_STAGE.label}を開く →</Link>')
  && !/(?:labelOf|hintOf)\('\/study'\)/.test(page) && page.includes("import { STUDY_STAGE, hintOf, labelOf } from '@/components/SiteNav'") && !studyGate[1].includes('>学ぶ<') && !/STUDY_STAGE\./.test(pageWithoutStudy))
check('学ぶ: 1社固定の断りは /study と同じ定数 FIXED_COMPANY_NOTE を lib/lab/fixed-note.ts から import（文字列で書き直さない・app/study/client.tsx を import しない）・見出しの直下・本文と同じ段階（.hint 17px --ink）',
  page.includes("import { FIXED_COMPANY_NOTE } from '@/lib/lab/fixed-note'") && !page.includes('@/app/study/client') && /<h3 className=\{s\.h3\}>\{STUDY_STAGE\.label\}<\/h3>\s*(?:\{\}\s*)?<p className=\{s\.hint\}>\{FIXED_COMPANY_NOTE\}<\/p>/.test(stStudy) && !page.includes('この会社を勧めるものではありません'))
check('学ぶ: 題材の1行は事実だけ「純利益が増えたと発表された翌営業日に、株価は下がりました。なぜでしょう。」（評価の語を使わない）',
  stStudy.includes('<p className={s.stageBody}>純利益が増えたと発表された翌営業日に、株価は下がりました。なぜでしょう。</p>') && !/良い|好調|悪い|不調/.test(stStudy))
{
  const ann = LAB_9983.company.latestAnnouncement.value
  const d = new Date(`${ann}T00:00:00Z`)
  do { d.setUTCDate(d.getUTCDate() + 1) } while (d.getUTCDay() === 0 || d.getUTCDay() === 6)
  const nextBiz = d.toISOString().slice(0, 10)
  check('学ぶ: 題材の1行が data と食い違わない（純利益の前期比がプラス・発表日の次の平日が前日比の日・前日比がマイナス・前期比の出典の時点が発表日）',
    (LAB_9983.netProfit.yoy?.value ?? 0) > 0 && LAB_9983.price.changePct.value < 0 && nextBiz === LAB_9983.price.closeDate && LAB_9983.netProfit.yoy?.source.asOf === ann,
    `${LAB_9983.netProfit.yoy?.value} / ${LAB_9983.price.changePct.value} / 発表 ${ann} → 次の平日 ${nextBiz}・前日比の日 ${LAB_9983.price.closeDate}`)
}
check('学ぶ: 数字は LAB_9983.netProfit.yoy と LAB_9983.price.changePct の .value・出典は .source.label と .source.asOf・期は fyLabel・日は price.closeDate',
  page.includes('const STUDY_NET_PROFIT_YOY = LAB_9983.netProfit.yoy') && page.includes('const STUDY_PRICE_CHANGE = LAB_9983.price.changePct')
  && stStudy.includes('{signedWithWord(STUDY_NET_PROFIT_YOY.value)}') && stStudy.includes('{signedWithWord(STUDY_PRICE_CHANGE.value)}')
  && stStudy.includes('{STUDY_NET_PROFIT_YOY.source.label}・{STUDY_NET_PROFIT_YOY.source.asOf}') && stStudy.includes('{STUDY_PRICE_CHANGE.source.label}・{STUDY_PRICE_CHANGE.source.asOf}')
  && stStudy.includes('{LAB_9983.price.closeDate}') && stStudy.includes('{fyLabel(LAB_9983.company.latestFy)}'))
check('学ぶ: 数字と日付の直書きが無い（25.3・4.04・2026-10-0… がページに無い）', !/25\.3|4\.04|2026-10-0/.test(page))
check('学ぶ: 符号は formatSignedPercent（U+2212）と signWord（語）で示し、色を付けない（signStyle・text-danger・text-success を使わない）',
  page.includes("import { formatSignedPercent } from '@/lib/lab/money'") && page.includes("import { signWord } from '@/lib/lab/display'") && !/signStyle|signColor|text-danger|text-success/.test(page)
  && formatSignedPercent(-4.04) === '\u22124.04%' && signWord(-1) === 'マイナス' && signWord(1) === null)
check('学ぶ: 数字は .bigFigure（tabular-nums・--ink・色なし）・出典と時点は .meta（14px・--ink-2）×2', count(stStudy, 'className={s.meta}') === 2 && /\.bigFigure \{[^}]*color: var\(--ink\);[^}]*font-variant-numeric: tabular-nums;/.test(homeCss) && /\.meta \{[^}]*font-size: 14px;[^}]*color: var\(--ink-2\);/.test(homeCss))

console.log('■ AI の実例（実データ2件・how の下 96px の独立区画・見出しなし・点や4マスの札なし。LEGAL §2-3・§2-4・§4）')
check('AI の実例: <div data-section="ai-examples" className={s.aiExamples}> が how の <section> の外・not の前にある（独立区画）',
  ai.length > 0 && !how.includes('ai-examples') && page.indexOf('data-section="how"') < page.indexOf('data-section="ai-examples"') && page.indexOf('data-section="ai-examples"') < page.indexOf('data-section="not"')
  && /\.aiExamples \{[^}]*max-width: 1104px;[^}]*margin: 96px auto 0;[^}]*text-align: left;/.test(homeCss))
check('AI の実例: 見出し（h1〜h3）を置かない・点・4マス・架空の語を出さない（scoreRecord・QUADRANT・点・マス・架空が無い）', !/<h[1-6]/.test(ai) && !/scoreRecord|QUADRANT|点|マス|架空/.test(ai))
check('AI の実例: 選び方の1文（PICK_NOTE・一字違わず・small・--ink-2）が先頭', ai.indexOf('{PICK_NOTE}') < ai.indexOf('<AnswerCheckCard') && ai.includes('<p className="max-w-[42rem] text-small text-ink-2">{PICK_NOTE}</p>') && page.includes(`const PICK_NOTE = '${PICK_NOTE}'`) && !homeText.includes(PICK_NOTE))
check('AI の実例: AnswerCheckCard を up / down で1件ずつ・≥900 で2列（.twoUp）・面は透けない --card（.twoUp > article）',
  page.includes("from '@/components/AnswerCheckCard'") && ai.includes('<AnswerCheckCard example={examples.up} kind="up" />') && ai.includes('<AnswerCheckCard example={examples.down} kind="down" />')
  && /@media \(min-width: 900px\) \{\s*\.twoUp \{ grid-template-columns: 1fr 1fr; \}/.test(homeCss) && homeCss.includes('.twoUp > article { background: var(--card); }'))
check('AI の実例: 読み込み中は薄い面2つ（Skeleton・動かない）・失敗は role="status" の文（ERROR_LINE）・無いときは「まだ無い」の文（EMPTY_LINE）。架空で埋めない',
  count(ai, '<Skeleton') === 2 && ai.includes('<p role="status" className="text-small text-ink-2">{ERROR_LINE}</p>') && ai.includes("{state === 'empty' && <p className=\"text-small text-ink-2\">{EMPTY_LINE}</p>}")
  && /\.skeleton \{[^}]*border: 1px solid var\(--border\);[^}]*background: var\(--card\);/.test(homeCss))
check('AI の実例: 注記（C）{NOTE_AI} が実例の後に1つ（.note・15px・--ink-2）。ページ全体で {NOTE_AI} は1つ・NOTE_AI は components/entry/fragments.tsx から import（文字列で書き直さない）',
  count(page, '{NOTE_AI}') === 1 && ai.includes('<p className={s.note}>{NOTE_AI}</p>') && ai.indexOf('<AnswerCheckCard') < ai.indexOf('{NOTE_AI}') && fragments.includes(`export const NOTE_AI =\n  '${NOTE_AI}'`) && !page.includes(NOTE_AI) && page.includes("from '@/components/entry/fragments'"))
check('AI の実例: /watch へ「AIの判断を全部読む →」は {SHOW_AI_WATCH && ( の内側の1本（二択。出し分けの規則は scripts/check-watch-reachable.ts）',
  /\{SHOW_AI_WATCH && \(\s*<Link href="\/watch" className=\{s\.textLink\}>AIの判断を全部読む →<\/Link>\s*\)\}/.test(ai) && count(page, 'href="/watch"') === 1)
check('AI の記録はヒーロー・who・memo・axes・process・review・how・not・faq・start に出さない（AnswerCheckCard は AI の実例の区画だけ）', !/<AnswerCheckCard/.test(hero + who + memo + axes + processSec + reviewSec + how + notSec + faq + start))
check('「まだ無い」の文は N営業日の条件を書く（MIN_ELAPSED_BUSINESS_DAYS から）・「20営業日」の直書きが無い',
  page.includes('const EMPTY_LINE = `並べて見せられるAIの記録は、まだありません（判断日から${MIN_ELAPSED_BUSINESS_DAYS}営業日以上たったものが要ります）。`') && !/20営業日/.test(page + homeText))
check('カード: 面は枠つき・出所の行がある（R8・R11）・14px（text-small）・12px（text-caption）が無い', card.includes('rounded-card border border-border p-4') && card.includes('{example.source}') && !card.includes('text-caption') && card.includes('<p className="text-small text-muted tabular-nums">{asOf}{elapsed}。縦の破線は判断日。</p>'))

console.log('■ not（枠だけのカード3枚）')
check('not: h2 {NOT_H2}・<ul> の3枚（NOT_ITEMS.map・s.outline）・見出し p.cardTitleLarge 20/600・本文 p.cardBody', notSec.includes('<h2 id="not-heading" className={s.h2}>{NOT_H2}</h2>') && notSec.includes('{NOT_ITEMS.map(item => (') && notSec.includes('<li key={item.title} className={s.outline}>')
  && notSec.includes('<p className={s.cardTitleLarge}>{item.title}</p>') && T.NOT_ITEMS.length === 3 && /\.cardTitleLarge \{[^}]*font-size: 20px;[^}]*font-weight: 600;/.test(homeCss))
check('枠だけのカード: 透明＋1px --border・角丸 20・padding 28・max 1040px', /\.outline \{[^}]*padding: 28px;[^}]*border: 1px solid var\(--border\);[^}]*border-radius: var\(--r-card\);[^}]*background: transparent;/.test(homeCss) && homeCss.includes('.notList { max-width: 1040px; }'))

console.log('■ faq（<dl> で全部見せる・左そろえ・max 720px）')
check('faq: <dl className={s.faqList}> に4組（div.faqItem → dt.faqQ → dd.faqA）・<details> 無し・h2 は左そろえの .faq の中',
  count(faq, '<div className={s.faqItem}>') === 4 && count(faq, '<dt className={s.faqQ}>') === 4 && count(faq, '<dd className={s.faqA}>') === 4 && !faq.includes('<details') && faq.includes('<h2 id="faq-heading" className={s.h2}>{FAQ_H2}</h2>')
  && /\.faq \{[^}]*text-align: left;/.test(homeCss) && /\.faqInner \{[^}]*max-width: 720px;/.test(homeCss))
check('faq: Q1〜Q4 がこの順（FAQ_Q1 → FAQ_Q2 → FAQ_Q3 → FAQ_Q4）', ['{FAQ_Q1.q}', '{FAQ_Q2.q}', '{FAQ_Q3.q}', '{FAQ_Q4.q}'].map(k => faq.indexOf(k)).every((i, n, a) => i >= 0 && (n === 0 || i > a[n - 1])))
check('faq: 組の上に 1px --border・py 24・最後は下にも線。dt 18/1.6/600 --ink・dd 8px あけて 16/1.8 --ink-2・max 40em',
  /\.faqItem \{[^}]*padding: 24px 0;[^}]*border-top: 1px solid var\(--border\);/.test(homeCss) && homeCss.includes('.faqItem:last-child { border-bottom: 1px solid var(--border); }')
  && /\.faqQ \{[^}]*font-size: 18px;[^}]*line-height: 1\.6;[^}]*font-weight: 600;[^}]*color: var\(--ink\);/.test(homeCss) && /\.faqA \{[^}]*margin: 8px 0 0;[^}]*max-width: 40em;[^}]*font-size: 16px;[^}]*line-height: 1\.8;[^}]*color: var\(--ink-2\);/.test(homeCss))
check('faq: h2 → 48px → <dl>（.faqList margin 48px 0 0）', /\.faqList \{[^}]*margin: 48px 0 0;/.test(homeCss))

console.log('■ start（光の玉は見出しの周りだけ。ボタンと文は玉の外）')
check('.startGlow の中は <h2 だけ（{START_H2}・`${s.h2} ${s.h2Start}`）', startGlowInner != null && /^\s*<h2 id="start-heading" className=\{`\$\{s\.h2\} \$\{s\.h2Start\}`\}>\{START_H2\}<\/h2>\s*$/.test(startGlowInner), startGlowInner ?? '.startGlow が無い')
check('start: .startGlow の後に 主ボタン /trade → ログインの文 → 文字リンク /review/backfill（ヒーローと同じ文言・同じ形・玉の外）',
  /<\/div>\s*<div className=\{`\$\{s\.actions\} \$\{s\.startActions\}`\}>\s*<Link href="\/trade" className=\{s\.button\}>\{PRIMARY_BUTTON\}<\/Link>\s*<p className=\{s\.loginNote\}>\{LOGIN_NOTE\}<\/p>\s*<Link href="\/review\/backfill" className=\{s\.textLink\}>\{BACKFILL_LINK\}<\/Link>/.test(start))
check('start: 上 --start-pt・下 --sec-pad・中央・max 720px・h2 は clamp(40px, 5.2vw + 20px, 88px)/1.12・ボタンまで 40px',
  /\.start \{[^}]*padding: var\(--start-pt\) 0 var\(--sec-pad\);[^}]*text-align: center;/.test(homeCss) && /\.startInner \{[^}]*max-width: 720px;/.test(homeCss)
  && /\.h2Start \{[^}]*font-size: clamp\(40px, 5\.2vw \+ 20px, 88px\);[^}]*line-height: 1\.12;/.test(homeCss) && homeCss.includes('.startActions { margin-top: 40px; }'))
check('href="/trade" の直書きはヒーローと start の2か所だけ（行き先が state で変わらない）・ボタンの文言は動詞（OK／送信／次へ を使わない）', count(page, 'href="/trade"') === 2 && !/href=\{[^}]*\?/.test(page) && !/>\s*(OK|送信|次へ)\s*</.test(page))

console.log('■ 節の並びと余白（SPEC §2-C 共通）')
{
  const SECTION_ORDER = ['hero', 'who', 'memo', 'axes', 'process', 'review', 'how', 'ai-examples', 'not', 'faq', 'start', 'disclaimer']
  const order = SECTION_ORDER.map(k => page.indexOf(`data-section="${k}"`))
  check('並び: hero → who → memo → axes → process → review → how → AI の実例 → not → faq → start → 免責（SPEC §2-C。点を使う4節は who の後・how の前）',
    order.every((i, n) => i >= 0 && (n === 0 || i > order[n - 1])), order.join(','))
  check('data-section は12個（節11＋disclaimer）で、同じ名前が2つ無い', count(page, 'data-section="') === SECTION_ORDER.length && SECTION_ORDER.every(k => count(page, `data-section="${k}"`) === 1))
}
check('home.module.css: 局所変数 --sec-pad 64/96/128・--hero-pt 80/96/120・--start-pt 96/128/160（<768／768〜1279／≥1280）',
  homeCss.includes('--sec-pad: 64px;') && homeCss.includes('--hero-pt: 80px;') && homeCss.includes('--start-pt: 96px;')
  && /@media \(min-width: 768px\) \{\s*\.page \{[^}]*--sec-pad: 96px;[^}]*--hero-pt: 96px;[^}]*--start-pt: 128px;/.test(homeCss)
  && /@media \(min-width: 1280px\) \{\s*\.page \{[^}]*--sec-pad: 128px;[^}]*--hero-pt: 120px;[^}]*--start-pt: 160px;/.test(homeCss))
check('home.module.css: 見出し → 中身 56px（スマホ 40）・リード → 中身 48px（32）・見出し → リード 20px', homeCss.includes('--after-head: 40px;') && homeCss.includes('--after-lead: 32px;') && /@media \(min-width: 768px\) \{\s*\.page \{[^}]*--after-head: 56px;[^}]*--after-lead: 48px;/.test(homeCss) && /\.lead \{[^}]*margin: 20px auto 0;/.test(homeCss))
check('home.module.css: 角丸は3種（--r-card 20px・--r-chip 6px・--r-pill 999px）。border-radius はすべてこの var（12px・16px・24px・50% が無い）',
  homeCss.includes('--r-card: 20px;') && homeCss.includes('--r-chip: 6px;') && homeCss.includes('--r-pill: 999px;') && homeCssBlocks.filter(b => /border-radius/.test(b.body)).every(b => /border-radius:\s*var\(--r-(?:card|chip|pill)\)/.test(b.body)))
check('home.module.css: 色はトークン（var(--…)）だけ。手本の注記色 #6E6E73・白 12% の枠が無い', !/#6E6E73|\/ \.12\)/.test(homeCss))
check('home.module.css: 太さは 400／600／700 だけ（500・900・bold が無い）', [...new Set([...homeCss.matchAll(/font-weight:\s*(\w+)/g)].map(m => m[1]))].every(w => ['400', '600', '700'].includes(w)), [...new Set([...homeCss.matchAll(/font-weight:\s*(\w+)/g)].map(m => m[1]))].join(','))
check('home.module.css: 見出しの段階 h1 clamp(36px, 6.4vw + 11px, 96px)/1.12/700/−0.02em/palt・h2 clamp(28px, 4.2vw + 12px, 64px)/1.2/700。text-wrap: balance・word-break 無し',
  /\.h1 \{[^}]*font-size: clamp\(36px, 6\.4vw \+ 11px, 96px\);[^}]*line-height: 1\.12;[^}]*font-weight: 700;[^}]*letter-spacing: -0\.02em;[^}]*font-feature-settings: 'palt';[^}]*text-wrap: balance;/.test(homeCss)
  && /\.h2 \{[^}]*font-size: clamp\(28px, 4\.2vw \+ 12px, 64px\);[^}]*line-height: 1\.2;[^}]*font-weight: 700;[^}]*letter-spacing: -0\.02em;[^}]*font-feature-settings: 'palt';/.test(homeCss) && !homeCss.includes('word-break'))
check('home.module.css: 本文 17px・1.8・--ink（.page）。リード 17px（768 以上 19px）・1.7・--ink-2・max 30em', /\.page \{[^}]*color: var\(--ink\);[^}]*font-size: 17px;[^}]*line-height: 1\.8;/.test(homeCss)
  && /\.lead \{[^}]*max-width: 30em;[^}]*font-size: 17px;[^}]*line-height: 1\.7;[^}]*color: var\(--ink-2\);/.test(homeCss) && homeCss.includes('.lead { font-size: 19px; }'))
check('home.module.css: 小さな上書きラベルを作らない（uppercase 無し・letter-spacing は見出し .h1/.h2/.h3 と大きな数字 .bigNum だけ＝SPEC §2-C 字の段階）', !/text-transform:\s*uppercase/.test(homeCss) && homeCssBlocks.filter(b => /letter-spacing/.test(b.body)).map(b => b.selector).join(',') === '.h1,.h2,.h3,.bigNum' && !/uppercase|tracking-/.test(page))
check('globals.css: :root のトークン（22個）は変えない（ホーム専用の寸法は home.module.css に閉じる）', count(between(css, ':root {', '\n}'), /^\s{2}--[a-z-]+:/gm) === 22 + 5 && !css.includes('--sec-pad') && !css.includes('--orb-') && !css.includes('--hero-pt'))
check('home.module.css: 旧 Steep 版の仕掛け（--wash・--panel・--font-display・--anchor・--peek・.ui[data-ui]・.stack・.layer）を持ち越していない',
  !/--wash|--panel|--font-display|--anchor|--peek|data-ui|\.stack|\.layer/.test(homeCss))

console.log('■ 操作部（主ボタンは白いピル・文字リンクは下線・焦点は --focus 2px）')
check('.button: 56px・左右 32px・999px（--r-pill）・--brand の塗り・--on-brand の文字・18/600・影なし・押下 translateY(1px)・ホバー --brand-strong（(hover: hover) の中）',
  /\.button \{[^}]*min-height: 56px;[^}]*padding: 0 32px;[^}]*border-radius: var\(--r-pill\);[^}]*background: var\(--brand\);[^}]*color: var\(--on-brand\);[^}]*font-size: 18px;[^}]*font-weight: 600;/.test(homeCss)
  && !/\.button \{[^}]*shadow/.test(homeCss) && homeCss.includes('.button:active { transform: translateY(1px); }') && /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.button:hover \{ background: var\(--brand-strong\); \}/.test(homeCss))
check('.textLink / .inlineLink: --ink・下線 1px --border-input（ホバーで currentColor）・.textLink は 16px・44px', /\.textLink \{[^}]*min-height: 44px;[^}]*font-size: 16px;[^}]*color: var\(--ink\);[^}]*text-decoration-line: underline;[^}]*text-decoration-color: var\(--border-input\);/.test(homeCss)
  && /\.inlineLink \{[^}]*color: var\(--ink\);[^}]*text-decoration-line: underline;[^}]*text-decoration-color: var\(--border-input\);/.test(homeCss) && /\.textLink:hover,\s*\.inlineLink:hover \{ text-decoration-color: currentColor; \}/.test(homeCss))
check('焦点: .button・.textLink・.inlineLink の :focus-visible は --focus の 2px＋2px', /\.button:focus-visible,\s*\.textLink:focus-visible,\s*\.inlineLink:focus-visible \{\s*outline: 2px solid var\(--focus\);\s*outline-offset: 2px;/.test(homeCss))
check('home.module.css: --brand の塗りは .button だけ（見出し・線・下線に使わない）', homeCssBlocks.filter(b => /var\(--brand\)/.test(b.body)).map(b => b.selector).join(',') === '.button')
check('home.module.css: --surface（半透明の膜）の上に文字を置かない（--surface は棒の下地 .barTrack だけ＝aria-hidden の飾りで中に文字が無い）・--danger／--success を使わない（赤ペン無し＝Q5）',
  homeCssBlocks.filter(b => /var\(--surface\)/.test(b.body)).map(b => b.selector).join(',') === '.barTrack' && !/var\(--danger\)|var\(--success\)/.test(homeCss)
  && /<span className=\{s\.barTrack\} aria-hidden="true">\s*<span className=\{s\.barFill\}[^>]*\/>\s*<\/span>/.test(page) && count(page, 's.barTrack') === 1)

console.log('■ 動き（入場は h1 だけ。光の玉は静止。スクロールの入場なし）')
check('スクロールの入場を置かない: data-reveal・IntersectionObserver・useReveal・data-motion が page・CSS に無く、components/entry/useReveal.ts が無い', !/data-reveal|IntersectionObserver|useReveal|data-motion/.test(page + homeCss) && !exists('components/entry/useReveal.ts'))
check('home.module.css: @keyframes は rise の1つ（opacity 0→1・translateY(18px)→none）・prefers-reduced-motion: no-preference の中だけ・遅延は 120ms 固定（--i 無し）',
  count(homeCss, '@keyframes') === 1 && /@keyframes rise \{\s*from \{ opacity: 0; transform: translateY\(18px\); \}\s*to \{ opacity: 1; transform: none; \}/.test(homeCss)
  && /@media \(prefers-reduced-motion: no-preference\) \{\s*\.rise \{\s*animation: rise 800ms var\(--ease-out\) backwards;\s*animation-delay: 120ms;/.test(homeCss) && !/var\(--i[,)]/.test(homeCss))
check('home.module.css: transition は性質を名指し（transition: all が無い）・ease-in（単独）を使わない・animation は .rise だけ', !/transition:\s*all/.test(homeCss) && !/[^-\w]ease-in(?!-out)\b/.test(homeCss) && count(homeCss, 'animation:') === 1)
check('R4: infinite が無い（page・layout・CSS・globals.css）・読み込み中は Skeleton（aria-busy）で animate-spin 等を使わない', !/infinite/.test(page + layout + homeCss + css) && page.includes('aria-busy="true"') && !/animate-(?:spin|pulse|ping|bounce)/.test(page))

console.log('■ 全員に同じものを同じ順で（法務 C3〜C5・設計制約8）')
check('トップ・文言: localStorage／sessionStorage／document.cookie／useSearchParams が無い', !/localStorage|sessionStorage|document\.cookie|useSearchParams/.test(page + homeText))
check('トップ: fetch は /api/entry/examples の1本だけ', count(page, 'fetch(') === 1 && page.includes("fetch('/api/entry/examples', { signal: ctrl.signal })"))
check('トップ: 時刻・乱数で中身を変えない（Date.now／Math.random／new Date が無い）', !/Date\.now|Math\.random|new Date\(/.test(page + homeText))
check('トップ: ログイン状態・利用者で出し分けない（session／cookies／headers／auth／user が無い）・選び方を画面で作り直していない（.sort／.filter／changePct の比較が無い）',
  !/\b(?:session|cookies|headers|auth|signedIn)\b/.test(page.replace(/\bheaders=\{`quad-row-/g, '')) && !/\.sort\(|\.filter\(/.test(page) && !/changePct\s*[<>]/.test(page))
check("トップ: 状態は loading / ready / empty / error の4つ・catch は 'error'・HTTP が ok でないと throw・形が違えば throw",
  page.includes("type HomeState = 'loading' | 'ready' | 'empty' | 'error'") && page.split('\n').filter(l => l.includes('.catch(')).every(l => l.includes("setState('error')")) && page.includes('if (!r.ok) throw') && page.includes('if (!isExamplesBody(body)) throw'))
check('トップ: AbortController で時間切れ（15秒）・アンマウントで abort と clearTimeout', page.includes('new AbortController()') && page.includes('FETCH_TIMEOUT_MS = 15_000') && page.includes('return () => { alive = false; clearTimeout(timer); ctrl.abort() }'))
check('トップ: 実例1件の形も確かめる（changePct・elapsedBusinessDays が数・bars が配列・action が ACTION_LABEL のキー）', page.includes("typeof e.changePct === 'number' && typeof e.elapsedBusinessDays === 'number'") && page.includes('Array.isArray(e.bars) && e.bars.every(isBar)') && page.includes("typeof e.action === 'string' && e.action in ACTION_LABEL"))
check('トップ: error は文で出す（role="status"・ERROR_LINE）。「まだ無い」の文（EMPTY_LINE）とは別・失敗を「無い」と見せない',
  page.includes("const ERROR_LINE = 'AIの判断の記録を読み込めませんでした。記録が消えたわけではありません。時間をおいて、ページを読み込み直してください。'") && page.includes('<p role="status" className="text-small text-ink-2">{ERROR_LINE}</p>'))

console.log('■ 読み口 app/api/entry/examples/route.ts の外形')
check('route: ファイルがあり GET だけを export（POST 等は無い・use client 無し）', route.length > 0 && route.includes('export async function GET()') && !/export async function (?:POST|PUT|DELETE|PATCH)/.test(route) && !route.includes('use client'))
check('route: 成功は CDN 1時間＋stale-while-revalidate 1日', route.includes("'public, s-maxage=3600, stale-while-revalidate=86400'"))
check('route: 候補が無い／条件を満たさない → 200 で { examples: null }', route.includes('const body: ExamplesBody = { examples: null }') && route.includes("return NextResponse.json(body, { headers: { 'Cache-Control': CACHE_1H } })"))
check('route: 失敗は 502＋no-store＋和文（失敗を「無い」と見せない。原因はサーバーのログにだけ）', route.includes('status: 502') && route.includes("'Cache-Control': 'no-store'") && route.includes("const READ_FAILED_MESSAGE = 'AIの判断の記録を読み込めませんでした'") && route.includes('console.error('))
check('route: データ源は ai_sessions の blob（listSessions → learning.allDecisions）。ai_decisions の表は読まない', route.includes("import { listSessions } from '@/lib/ai-trader/store'") && route.includes('s.learning.allDecisions') && !/ai_decisions|AI_DECISIONS_TABLE|decision-store/.test(route))
check('route: 日足は getHistory(symbol, period, { allowMock: false })（実データのみ）。getQuote を呼ばない（出所と時刻を1つに＝R8）', route.includes('getHistory(c.symbol, period, { allowMock: false })') && !route.includes('getQuote'))
check('route: 騰落率は日足の系列から出す（判断日の終値 → 最終足の終値）', route.includes('changePct: ((last.close - base.close) / base.close) * 100') && route.includes('const base = bars[baseIdx]'))
check('route: 騰落率に記録側の価格（c.price）を使っていない（実際の株価と食い違うため・原則9）', !/changePct[^\n]*c\.price/.test(route))
check('route: 騰落率の起点にした足の日付（baseAsOf）を返し、判断日より後の足が無い候補は外す（0 で埋めない）', route.includes('baseAsOf: isoDate(barMs(base))') && route.includes('if (baseIdx < 0) continue'))
check('route: 選び方は lib/entry/answer-examples.ts の純関数（pickAnswerExamples・isEligible）を使う', route.includes("from '@/lib/entry/answer-examples'") && route.includes('pickAnswerExamples(enriched)') && route.includes('.filter(isEligible)'))
check('route: 古い順に足していく（並べ替えの鍵は decidedAt → symbol → reasoning）', route.includes('a.decidedAt !== b.decidedAt') && route.includes('a.symbol !== b.symbol') && route.includes('a.reasoning < b.reasoning'))
check('route: 社名を返さない（Example に name が無い）', !/\bname\b/.test(between(route, 'export interface Example', '\n}')))
check('route: 出所は Yahoo Finance（source）・最終足の日付（priceAsOf）を返す', route.includes("const PRICE_SOURCE = 'Yahoo Finance'") && route.includes('priceAsOf: isoDate(barMs(last))'))
check('route: 銘柄ごとの取得失敗は飛ばして数え、1件も取れなければ throw（「無い」に倒さない）', route.includes('failures++') && route.includes('if (failures > 0 && fetched === 0) throw new Error('))
check('route: AI推論を走らせない（anthropic・runTick・callClaude を呼ばない）', !/anthropic|runTick|callClaude/i.test(route))
check('route: 営業日は土日を除いて数える（getUTCDay が 0・6 でない日）＝事前の絞り込みだけに使う', route.includes('if (dow !== 0 && dow !== 6) n++'))
check('route: 画面に出す経過日数と 20 の判定は日足の本数から（bars.length - 1 - baseIdx）',
  route.includes('const tradingDaysAfter = bars.length - 1 - baseIdx') && route.includes('if (tradingDaysAfter < MIN_ELAPSED_BUSINESS_DAYS) continue') && route.includes('elapsedBusinessDays: tradingDaysAfter'))
check('route: 本番で service-role が無ければ 502 に倒す（設定漏れを「まだ無い」に化けさせない）', route.includes("process.env.NODE_ENV === 'production' && !hasServiceRole()"))

console.log('■ フォント（SPEC §2-F: 明朝を読まない。Geist＋Noto Sans JP）・layout')
check("app/(night)/layout.tsx: import '@fontsource-variable/noto-serif-jp' が無い（明朝の読み込みをやめた。page・globals.css・app/layout.tsx にも無い）", !layout.includes('noto-serif-jp') && !rootLayout.includes('noto-serif-jp') && !css.includes('noto-serif-jp') && !page.includes('noto-serif-jp'))
check('package.json: @fontsource-variable/noto-serif-jp は残す（パッケージは消さない。戻すときは import の1行）', /"@fontsource-variable\/noto-serif-jp": "\^?5\.3\.1"/.test(read('package.json')))
check("home.module.css: font-family を宣言しない（見出しも本文の Geist＋Noto Sans JP）・'Noto Serif' が無い", !homeCss.includes('font-family') && !homeCss.includes('Noto Serif'))
check("app/(night)/layout.tsx: フッターを持たない・にじみを持たない・children をそのまま返す・'use client' 無し", !layout.includes('<footer') && !layout.includes('radial-gradient') && layout.includes('return <>{children}</>') && !/['"]use client['"]/.test(layout))
check('旧部品（DemoPanel・CompareView・RecordView・RereadView）は消さず、ホームから import しない', exists('components/entry/DemoPanel.tsx') && fragments.includes('export function CompareView') && fragments.includes('export function RecordView') && fragments.includes('export function RereadView')
  && !/DemoPanel|CompareView|RecordView|RereadView/.test(page))

console.log('■ フッター（R10）・SITE_DESC・DESIGN.md')
const footer = between(rootLayout, '<footer', '</footer>')
check('app/layout.tsx: フッターの枠に 運営者情報／お問い合わせ／プライバシーポリシー／利用規約（文字・準備中）', ['InvestSim', '運営者情報', 'お問い合わせ', 'プライバシーポリシー', '利用規約', '準備中'].every(w => footer.includes(w)))
const operatorLine = footer.split('\n').find(l => l.includes('運営者情報')) ?? ''
const operatorText = operatorLine.split(/<Link\b/)[0]
const lineLinks = [...operatorLine.matchAll(/<Link\s+href="([^"]*)"[^>]*>([^<]*)<\/Link>/g)].map(m => `${m[1]}=${m[2]}`)
check('app/layout.tsx: フッター3行目は /privacy・/terms だけ <Link>（href 正確）、「運営者情報・お問い合わせ（準備中）」は文字のまま・small/--muted・料金リンク無し', operatorLine.length > 0 && operatorText.includes('運営者情報・お問い合わせ（準備中）') && !/<a\b|<Link\b/.test(operatorText) && !/<a\b/.test(operatorLine) && lineLinks.join(',') === '/privacy=プライバシーポリシー,/terms=利用規約' && footer.includes('text-small text-muted') && !footer.includes('料金'))
check('app/layout.tsx: フッターに /watch への常設リンクが1本ある（{SHOW_AI_WATCH && ( の内側。出し分けの規則は scripts/check-watch-reachable.ts）', count(footer, 'href="/watch"') === 1 && footer.includes('{SHOW_AI_WATCH && ('))
check('app/layout.tsx: 「無料」はフッターの1文だけ・打消しとセット', count(rootLayout, '無料') === 1 && footer.includes('現在は無料で公開しています。将来、有料の機能を作る可能性があります。'))
const siteDesc = between(rootLayout, 'const SITE_DESC', '\n\n')
check('app/layout.tsx: SITE_DESC に 名人・投資家・無料・リスクゼロ・上手くなる・うまくなる が無い（検索結果と OGP に出る文）', siteDesc.length > 0 && !/名人|投資家|無料|リスクゼロ|上手くなる|うまくなる/.test(siteDesc), siteDesc)
check('app/layout.tsx: SITE_DESC は「実際のお金は1円も動きません」', siteDesc.includes('実際のお金は1円も動きません'))
const design = read('DESIGN.md')
check('DESIGN.md §4-2: 「R1〜R8 は機械で判定できる形」（R9〜R12 は機械判定でない）', design.includes('R1〜R8 は機械で判定できる形にしてあります') && !design.includes('すべて機械で判定できる形にしてあります'))
check('DESIGN.md §4-2 R3: 「ヒーロー（最初の1画面）のカードに騰落率を置かない」', design.includes('ヒーロー（最初の1画面）のカードに騰落率を置かない'))
check('DESIGN.md §10-00: ホームの正は S-D2a（黒の地・手本）で、明朝は読まない', design.includes('S-D2a') && design.includes('明朝（Noto Serif JP）は読まない') && !design.includes('**ホームの h1・h2 だけ Noto Serif JP**'))
const SIG_CHECK_NAME = 'globals.css: --axis と --rule-line が :root にある'
check('DESIGN.md §5-1・§10: check-signals-undecidable.ts を行番号（:数字）で参照していない（検査名で参照する）', !/check-signals-undecidable\.ts:\d+/.test(design))
check(`DESIGN.md §5-1・§10: 検査名「${SIG_CHECK_NAME}」で参照している（2か所）`, count(design, `「${SIG_CHECK_NAME}」`) === 2, `×${count(design, `「${SIG_CHECK_NAME}」`)}`)
check('check-signals-undecidable.ts に、その名前の検査が実際にある（DESIGN.md の参照が正しい）', read('scripts/check-signals-undecidable.ts').includes(`check('${SIG_CHECK_NAME}`))

console.log('■ lib/entry/samples.ts（禁止語の判定は1か所）')
check('samples.ts: isTextShowable が forbiddenWordsIn(…, FORBIDDEN_IN_OUTPUT) を呼ぶ唯一の場所。isShowable（冒頭1文）／isFullyShowable（全文）はそれを呼ぶ',
  samplesSrc.includes('return forbiddenWordsIn(text, FORBIDDEN_IN_OUTPUT).length === 0') && count(samplesSrc, 'forbiddenWordsIn(') === 1
  && samplesSrc.includes('return isTextShowable(firstSentence(d.reasoning))') && samplesSrc.includes('return isTextShowable(d.reasoning)') && !/from 'react'|fetch\(|localStorage/.test(samplesSrc))
const CLEAN = 'RSI81買われすぎ＋BB上限超え。'
const BAD_TAIL = `この先は${FORBIDDEN_IN_OUTPUT[FORBIDDEN_IN_OUTPUT.length - 1]}と見る。`
const D = (action: SampleDecision['action'], reasoning = CLEAN + '出来高は平均並み。'): SampleDecision => ({ action, reasoning })
check('firstSentence: 最初の「。」まで／「。」が無ければ全文', firstSentence(CLEAN + '出来高は平均並み。') === CLEAN && firstSentence('句点なし') === '句点なし')
check('isTextShowable: 禁止語を含む文は false・含まない文は true（forbidden.ts の実物の語で）', isTextShowable('この銘柄は上がる。') === false && isTextShowable(CLEAN) === true)
check('isShowable（冒頭1文）と isFullyShowable（全文）の違い: 2文目だけに禁止語 → 冒頭1文は通るが全文は通らない',
  isShowable(D('buy', CLEAN + BAD_TAIL)) === true && isFullyShowable(D('buy', CLEAN + BAD_TAIL)) === false && isFullyShowable(D('buy')) === true)
check('pickSamples: 0件／両方 buy → null。禁止語の件は飛ばす（関数は残しているので壊れていないことだけ見る）',
  pickSamples([]) === null && pickSamples([D('buy'), D('buy')]) === null && (() => { const a = D('buy'), c = D('hold'); const r = pickSamples([a, D('sell', CLEAN + BAD_TAIL), c]); return r !== null && r[0] === a && r[1] === c })())

console.log('')
console.log('情報: S-D2a（2026-11-16）で Steep 版から変えた検査の一覧（reviewer 用）')
console.log('  残した: 法務の定数が一字も変わらず・畳まず・薄めず・13px 未満なし／禁止語／3段と NAV・labelOf・hintOf・番号なし／学ぶ節のゲートと /study 入口／/watch 二択／')
console.log('          AI の実例の3状態・PICK_NOTE・NOTE_AI／全員に同じもの（fetch 1本・状態機械）／読み口の外形／samples.ts／フッター R10・SITE_DESC／opacity 0 と 1・infinite なし・スクロール入場なし')
console.log('  差し替えた: h1 の文と段階（明朝 → Geist＋Noto Sans JP 700・clamp）／角丸 2種 → 3種・ボタン 48 → 白いピル 56／1px の線・光の玉のグラデーションを許す／')
console.log('          実演パネル・断片・--wash・--panel の検査を外した（部品は残す）／文言は lib/entry/home-text.ts と LEGAL §3 の文で照合')
console.log('  新しく足した: 光の玉（生の色2つ・濃さ上限・filter なし・疑似要素3つ・芯の上で --ink 4.5）／.heroGlow は h1 だけ・.startGlow は h2 だけ／1円の行・Disclaimer・注記が玉と .rise の外／')
console.log('          h1 9字・h2 12字／FAQ <dl>・Q4 が /privacy の部分文字列／LEGAL §2-5 の語と 無料・料金・有料・準備中・まだ／home-text.ts の SEED 非 import・数は定数／AI の実例が how の外・見出しなし')
console.log('情報: S-D2b（2026-11-17）で足した・直した検査（reviewer 用）')
console.log('  足した: 節の並び（who → memo → axes → process → review → how）／配点が SCORE_WEIGHTS と一致／記入例の点は scoreRecord・満点でない・【降りる条件】は数字の無い文／')
console.log('          規則の1行は scoreRecord と SCORE_ITEM_RULE から／4マスは <table>・件数や丸や割合なし・「運」だけ 2px --ink・直下に QUADRANT_NAME_NOTE → SCOPE_NOTE／')
console.log('          「架空の記入例」「表示例」「架空」の明記／見本データ（seed・/dev）を import しない／lib/review/report の定数に LEGAL §2-5 の語が無い（QUADRANT_SUB の「実力」だけ例外）')
console.log('  直した（意味は同じ）: 「S-D2b の節はまだ無い」→ 4節がある／QUADRANT_NAME_NOTE の import の照合／letter-spacing に .bigNum／--surface は .barTrack だけ')
console.log('')
console.log(`PASS ${passed} 件 / FAIL ${failed} 件`)
if (failed) process.exit(1)
console.log('すべてPASS')
