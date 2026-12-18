// 見た目の土台（トークン・ロゴ・動き）の検査（旧 check-night-theme.ts。S1a・2026-09-25 新設 → SV1a で「:root 一本化」に
// 反転 → L1・2026-10-12 で「明るい地」に再反転 → S-D1・2026-11-16 で「黒の地 #000000」に切り替え）。
//   $env:PATH = "C:\Program Files\nodejs;$env:PATH"; npx tsx scripts/check-theme.ts
//
// 見るもの（正は DECISIONS.md 2026-11-14「サイト全体を黒の地（#000）に切り替え…」・docs/design/home-2026-11-14/SPEC.md §2-A・§2-D・§2-G、
// DESIGN.md §5-1・§9）:
//  - app/globals.css の :root が黒の地の値である（22 トークンが過不足なく・値も一致。別名 5 件・--font-jp・
//    color-scheme: dark 以外の宣言が無い＝トークンの個数を増やしていない。2026-09-24 の不変条件を維持）
//  - 範囲付きの仕掛けが残っていない: [data-theme] ブロック・`.shadow-float` の上書き・
//    app/(night)/layout.tsx の data-theme と 100vmax の地の塗り・SiteNav の `/` だけの出し分け（SV1a で撤去したまま）
//  - @theme inline の登録名 27 件が同じ対応のまま。--shadow-float の生値は1枚（据え置き）。--radius-card は 20px（S-D1）
//  - 旧の暗い地（2026-09-24〜10-12: #0A0C10・#EEF1F5・#2DD4BF…）と明るい地（L1: #F6F8FB・#0F766E・#111111…）の値が
//    globals.css の注釈の外に残っていない（#2DD4BF は図の強調点では許す。文字には使わない＝不変条件）
//  - 純黒 #000000 を使ってよいのは --bg・--on-brand・--scrim の元の色だけ（SPEC §2-G 7。本文の文字には使わない＝DESIGN §8）。
//    文字のトークンが #000000 / #FFFFFF でない。手本の注記色 #6E6E73（地の上 4.14）が app/・components/・lib/ に無い（§2-G 5）
//  - 文字リンクの下線の規則（`:not([aria-current])` を含む2行）が @layer base にある（§2-G 6）
//  - backdrop-filter / backdrop-blur（すりガラス）が globals.css と app/・components/ に無い（§2-G 12・R11）
//  - コントラストを実際に計算して閾値を満たす（文字 4.5／輪郭 3.0／区切り線 1.3）。
//    半透明は地 #000000 に α合成した実効色に直してから比べる（カードの上に重ねる組は #0F0F0F に合成。designer と同じ手順・sRGB 8bit の単純α）。
//    手順の検算: #1A4787 on #FFFFFF = 9.15 ／ #2566B2 on #FFFFFF = 5.80 ／ #C03535 on #FFFFFF = 5.52 ／
//    #8A5300 on #FDF3E1 = 5.75（2026-09-11 の記録。地の向きに関係なく毎回走る）。さらに PLAN §4・SPEC §2-A の数字
//    （却下値 4.14・1.27・1.09、採用値 19.29・8.16・6.44・1.55・1.40・7.57）を同じ手順で再現する
//  - --surface・--brand-tint を #0F0F0F に重ねた上でも --muted が 4.5 以上（§2-G 8）
//  - 向き: --brand-strong は --brand より暗く、差が 1.3 以上（黒の地のホバーは白いピルを「少し沈める」。差 1.09 では見えない）／
//    --on-brand は --brand-strong の上で 4.5 以上／--warning-ink は --brand より輝度が低い（注意を光らせない）
//  - SiteNav.tsx に text-emerald-700 が残っていない（注釈を除く）・全ページで暗い地用のロゴ（logo-night.svg / logo-mark-night.svg）・
//    帯は bg-background で境目は 1px の --border（ヘッダーは scrolled のときだけ・下部ナビは常に）・影と backdrop-blur を持たない・
//    NAV の href・label・順序が変わっていない（hint の文言は固定しない。原則12 が守るのは並び・呼び名・行き先の3つ）
//  - AuthMenu のログインは文字ボタン（白い塗りを主ボタンと2つにしない）。StockSearch は面 --card＋縁の線（SPEC §2-D 4・5）
//  - 回り続ける動き（`infinite` と Tailwind の animate-spin / pulse / ping / bounce）が許可リスト（読み込み中・AIが書いている
//    最中の表示）以外に無い（DECISIONS R4）。ReplayStages の点滅は {thinking && …} の内側だけ
//  - ロゴ: public/logo-night.svg / logo-mark-night.svg が正（幾何は元と同一・文字 #EEF1F5 は地の上 18.54・全色が図形 3:1 以上）。
//    明るい地用の logo.svg / logo-mark.svg は削除せず無傷で残す（戻すときのため）。ログイン画面も暗い地用のロゴ
//  - ルートグループ app/(night)/: layout は Server Component（'use client' 無し）で、にじみ（radial-gradient）は持たない
//    （L2・2026-10-14 決定(2)④で撤去。children をそのまま返すだけ）。ホームの目印は S-D2a（2026-11-16）の構成。詳細は scripts/check-entry.ts。
//    app/layout.tsx の root の viewport は themeColor #000000（= --bg）・colorScheme dark（= :root の color-scheme）で、
//    フッターの枠（R10）を全ページに持つ（境目は線ではなく空白）
//  - チャート: components/chartTheme.ts の FALLBACK が面 --card #0F0F0F に合成した実効色と一致（二重管理のずれを防ぐ）。
//    系列5色（you / ai / master / baseline / earnings）は変えていない。StockChart のローソク足は
//    上げ＝中空（面 --card・輪郭 --ink）／下げ＝--ink-2 の塗り
//
//  - /trade の見た目（S-D3・2026-11-17。SPEC §2-E → 2026-12-04 作り直し・docs/design/trade-2026-12-04/SPEC.md）: 面は trade.module.css の .face
//    （--card＋縁の線＋角丸 20px＋上端の光沢。影・すりガラスなし）が2枚／白い塗りは記録ボタン（h-14 rounded-full）の1つだけ／
//    ▲買う・▼売る の選択中は白塗りでなく --brand-tint＋--brand の輪郭で aria-pressed を持つ／銘柄チップ（PRESET）は無い・最初は空で始める／
//    入力欄は rounded-field・bg-background・輪郭 --border-input（誤りだけ --danger）／LoginLink は副ボタン／旧い形（rounded-xl・bg-panel…）が無い／
//    光の玉は h1 を包む .titleGlow の疑似要素だけ（藍 .40・水色 .16 まで・色はホームと同じ2つ）／12px 未満が無い／理由の欄のヒントは clip-path で隠す
//    （display: none にしない）／法務の2文は一字そのまま・12px 以上・--ink-2／書体は /trade の中だけパソコンの標準書体（D2）
//
//  - /learn の見た目（S-D4・2026-11-17。SPEC §2-E）: 面は必ず bg-card＋縁の線＋rounded-card（線の無い面が無い）／ボタン3種はピル・白い塗りは
//    BUTTON_PRIMARY の1か所／選択チップ5か所は選択中に ring-1 ring-inset ring-brand・それ以外は bg-transparent hover:border-ink／
//    札は rounded-field（無彩色は輪郭だけ）／入力欄は /trade と同じ形／等幅書体（font-mono）・旧い形・半透明が無い／
//    赤（-danger）は誤りの帯 RESULT_ERROR とプロ条件の入力の誤りの文だけ。条件の行を外す「削除」は副ボタン（--ink）で赤にしない（2026-11-23 オーナー決定）
//
// S-D1 で「残した／期待値を差し替えた／新しく足した」検査の一覧は、この検査の末尾の「情報:」行にも出す（reviewer 用）。

import fs from 'fs'
import path from 'path'
import { spawnSync } from 'child_process'

const ROOT = process.cwd()
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const exists = (rel: string) => fs.existsSync(path.join(ROOT, rel))

let passed = 0
let failed = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) {
    passed++
    console.log(`  PASS ${name}`)
  } else {
    failed++
    console.log(`  FAIL ${name}${detail ? '  ' + detail : ''}`)
  }
}

// ── 色の計算（WCAG 2.1 相対輝度） ──────────────────────────────────────
type RGB = [number, number, number]
const BLACK_BG: RGB = [0, 0, 0] // #000000 = --bg
const CARD_BG: RGB = [15, 15, 15] // #0F0F0F = --card

function parseColor(v: string): { rgb: RGB; a: number } {
  const hex = /^#([0-9a-f]{6})$/i.exec(v.trim())
  if (hex) {
    const n = parseInt(hex[1], 16)
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], a: 1 }
  }
  const fn = /^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([0-9.]+))?\s*\)$/.exec(v.trim())
  if (fn) return { rgb: [+fn[1], +fn[2], +fn[3]], a: fn[4] == null ? 1 : +fn[4] }
  throw new Error(`色として読めない: ${v}`)
}
/** 半透明を base（既定 #000000）に α合成した実効色（8bit に丸める＝designer と同じ前提） */
function effective(v: string, base: RGB = BLACK_BG): RGB {
  const { rgb, a } = parseColor(v)
  return rgb.map((c, i) => Math.round(a * c + (1 - a) * base[i])) as RGB
}
function luminance([r, g, b]: RGB): number {
  const lin = (c: number) => {
    c /= 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
const r2 = (x: number) => Math.round(x * 100) / 100
/** 2色とも base（既定 #000000）の上の実効色に直してから比べる */
const ratio = (fg: string, bg: string, base: RGB = BLACK_BG) => r2(contrast(effective(fg, base), effective(bg, base)))
/** 不透明どうしをそのまま比べる（検算用） */
const ratioRaw = (fg: string, bg: string) => r2(contrast(parseColor(fg).rgb, parseColor(bg).rgb))
const hex = ([r, g, b]: RGB) => '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('').toUpperCase()

// ── CSS の読み取り ───────────────────────────────────────────────────────
const stripCssComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')
/** .tsx の注釈（ブロック・行頭または空白のあとの //）を落とす。注釈に書いた旧名を「残っている」と誤検知しないため */
const stripTsComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
/** `selector {` から、行頭の `}` までの中身 */
function cssBlock(css: string, selector: string): string | null {
  const i = css.indexOf(`${selector} {`)
  if (i < 0) return null
  const j = css.indexOf('\n}', i)
  return j < 0 ? null : css.slice(i + selector.length + 2, j)
}
function declarations(body: string): Map<string, string> {
  const m = new Map<string, string>()
  for (const line of stripCssComments(body).split('\n')) {
    const t = line.trim()
    if (!t) continue
    const mm = /^([a-zA-Z-][a-zA-Z0-9-]*)\s*:\s*(.+?)\s*;$/.exec(t)
    if (mm) m.set(mm[1], mm[2].replace(/\s+/g, ' '))
  }
  return m
}
function sameMap(actual: Map<string, string>, expected: Record<string, string>): string[] {
  const problems: string[] = []
  for (const [k, v] of Object.entries(expected)) {
    if (!actual.has(k)) problems.push(`欠け ${k}`)
    else if (actual.get(k) !== v) problems.push(`${k}: 期待「${v}」 実際「${actual.get(k)}」`)
  }
  for (const k of actual.keys()) if (!(k in expected)) problems.push(`余分 ${k}`)
  return problems
}
/** app/・components/・lib/ の該当拡張子のファイル一覧（node_modules・.next は除く） */
function walkFiles(dirs: string[], re: RegExp): string[] {
  const files: string[] = []
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.next') walk(p) }
      else if (re.test(e.name)) files.push(p)
    }
  }
  for (const d of dirs) walk(path.join(ROOT, d))
  return files
}
const rel = (f: string) => path.relative(ROOT, f).replace(/\\/g, '/')

// 黒の地（SPEC §2-A の最終値。PLAN §3 の出発点から designer がコントラスト実測で1件を調整＝★。globals.css の各行に理由）
//   ★ --brand-strong: PLAN の #FFFFFF は --brand #F5F5F7 との差 1.09 でホバーが見えない → #D1D1D6（1.40）
const TOKENS: Record<string, string> = {
  '--bg': '#000000', '--card': '#0F0F0F', '--surface': 'rgb(255 255 255 / .08)', '--brand-tint': 'rgb(255 255 255 / .10)',
  '--ink': '#F5F5F7', '--ink-2': '#A1A1A6', '--muted': '#8E8E93',
  '--brand': '#F5F5F7', '--brand-strong': '#D1D1D6', '--on-brand': '#000000', '--focus': '#FFFFFF',
  '--success': '#30D158', '--success-tint': '#0E2616', '--danger': '#FF6B6B', '--danger-tint': '#2B1212',
  '--warning-ink': '#FFD60A', '--warning-tint': '#2A2405',
  '--border': 'rgb(255 255 255 / .18)', '--border-input': 'rgb(255 255 255 / .45)', '--axis': 'rgb(255 255 255 / .38)', '--rule-line': 'rgb(255 255 255 / .16)',
  '--scrim': 'rgb(0 0 0 / .72)',
}
// トークン以外に :root に置いてよいもの（別名 5 件は S1a 以前と同じ対応・日本語フォント・color-scheme）。
// --shadow-float は :root に置かない（@theme inline 側に生値。同名にすると自己参照になる）
const FLOAT_SHADOW = '0 24px 60px -20px rgb(0 0 0 / .25)'
const ROOT_EXTRA: Record<string, string> = {
  '--panel': 'var(--card)', '--accent': 'var(--brand)', '--accent-strong': 'var(--brand-strong)',
  '--accent-ink': 'var(--brand)', '--on-accent': 'var(--on-brand)',
  '--font-jp': "'Noto Sans JP Variable'",
  'color-scheme': 'dark',
}
// S1a 以前（2026-09-11）からの :root のトークン名。個数の不変条件（22）はこの一覧との比較で担保する
const TOKEN_NAMES_S1A = [
  '--bg', '--card', '--surface', '--brand-tint', '--ink', '--ink-2', '--muted', '--brand', '--brand-strong', '--on-brand', '--focus',
  '--success', '--success-tint', '--danger', '--danger-tint', '--warning-ink', '--warning-tint',
  '--border', '--border-input', '--axis', '--rule-line', '--scrim',
]
/** 文字として使うトークン（#000000 / #FFFFFF を禁じる対象。--focus は枠・--on-brand はボタンの短い語なので除く） */
const TEXT_TOKENS = ['--ink', '--ink-2', '--muted', '--brand', '--brand-strong', '--success', '--danger', '--warning-ink']
/** 純黒（#000000 / rgb(0 0 0 …)）を値に持ってよいトークン（SPEC §2-G 7） */
const PURE_BLACK_ALLOWED = ['--bg', '--on-brand', '--scrim']
// 文字リンクの下線（SPEC §2-D 1 の CSS をそのまま。@layer base に置く）
const LINK_UNDERLINE = [
  'a:is(.text-brand,.text-accent,.text-accent-ink):not([aria-current]){text-decoration-line:underline;text-decoration-thickness:1px;text-underline-offset:.2em;text-decoration-color:var(--border-input)}',
  'a:is(.text-brand,.text-accent,.text-accent-ink):not([aria-current]):hover{text-decoration-color:currentColor}',
]

function cssChecks() {
  console.log('■ app/globals.css')
  const css = read('app/globals.css')
  const cssCode = stripCssComments(css)

  const rootBody = cssBlock(css, ':root')
  check('globals.css: :root ブロックがある', rootBody != null)
  const root = rootBody == null ? new Map<string, string>() : declarations(rootBody)
  const rootProblems = sameMap(root, { ...TOKENS, ...ROOT_EXTRA })
  check(`globals.css: :root は黒の地の値（${Object.keys(TOKENS).length} トークンが過不足なく・値も一致。別名5・--font-jp・color-scheme 以外は無い）`, rootProblems.length === 0, rootProblems.join(' / '))
  check('globals.css: トークン名の集合は 2026-09-11 以来の :root と同じ（個数 22 を増やしていない・減らしていない）',
    TOKEN_NAMES_S1A.length === Object.keys(TOKENS).length && TOKEN_NAMES_S1A.every(k => k in TOKENS) && TOKEN_NAMES_S1A.every(k => root.has(k)))
  check('globals.css: :root の color-scheme は dark（app/layout.tsx の viewport.colorScheme と同じ値）', root.get('color-scheme') === 'dark')
  check('globals.css: :root に --shadow-float を置いていない（@theme inline と同名にすると自己参照）', !root.has('--shadow-float'))

  // 範囲付きの仕掛けは撤去済みのまま（明暗2本を持たない・DESIGN §9）
  check('globals.css: [data-theme] ブロックが無い（明暗2本を持たない・黒一本）', cssBlock(cssCode, '[data-theme="night"]') == null && !cssCode.includes('data-theme'))
  check('globals.css: 並びは :root → @theme inline', cssCode.indexOf(':root {') > -1 && cssCode.indexOf(':root {') < cssCode.indexOf('@theme inline {'))

  const theme = cssBlock(css, '@theme inline')
  check('globals.css: @theme inline がある', theme != null)
  const themeDecl = theme == null ? new Map<string, string>() : declarations(theme)
  const colorNames = [...TOKEN_NAMES_S1A, '--panel', '--accent', '--accent-strong', '--accent-ink', '--on-accent']
  // 登録名は原則「--color-」＋トークン名。--bg だけは bg-background として登録されている（Tailwind の bg- 接頭辞と重なるため）
  const registered = (k: string) => (k === '--bg' ? '--color-background' : `--color-${k.slice(2)}`)
  const missingReg = colorNames.filter(k => themeDecl.get(registered(k)) !== `var(${k})`)
  check('globals.css: @theme inline は無変更（27 色の登録名が同じ対応のまま）', [...themeDecl.keys()].filter(k => k.startsWith('--color-')).length === 27 && missingReg.length === 0, missingReg.join(', '))
  check('globals.css: @theme inline の --shadow-float は1枚（据え置き。白い縁の2枚目は無い）', themeDecl.get('--shadow-float') === FLOAT_SHADOW && !(themeDecl.get('--shadow-float') ?? '').includes(','), themeDecl.get('--shadow-float'))
  check('globals.css: 旧の暗い地の2枚重ね（0 0 0 1px rgb(255 255 255 / .06)）が残っていない', !cssCode.includes('rgb(255 255 255 / .06)'))
  // S-D1（SPEC §2-A・§2-G 12）: 角丸は3種類（札と入力欄 6px・カード 20px・ボタンはピル）。カードは 12px → 20px
  check('globals.css: 角丸は --radius-field 6px・--radius-card 20px（S-D1 で 12px → 20px）', themeDecl.get('--radius-field') === '6px' && themeDecl.get('--radius-card') === '20px', `${themeDecl.get('--radius-field')} / ${themeDecl.get('--radius-card')}`)

  const utilities = cssCode.slice(cssCode.lastIndexOf('@layer utilities'))
  check('globals.css: .bg-accent:hover の規則は残っている（--brand-strong が沈める方向＝通常のホバー）', utilities.includes('.bg-accent:hover { background-color: var(--accent-strong); }'))
  check('globals.css: `.shadow-float` の上書きが無い（@theme inline の生値だけ）', !utilities.includes('.shadow-float {'))
  // S-D1（SPEC §2-D 1・§2-G 6）: 文字リンクの下線。黒の地では --brand が --ink と同じ白なので、色だけではリンクが分からない
  const base = cssBlock(cssCode, '@layer base') ?? ''
  check('globals.css: 文字リンクの下線の規則（text-brand / text-accent / text-accent-ink の <a>・:not([aria-current])・1px・.2em・--border-input・ホバーで currentColor）が @layer base にある',
    LINK_UNDERLINE.every(l => base.includes(l)), LINK_UNDERLINE.filter(l => !base.includes(l)).join(' / '))
  // 2026-09-25 S1c: 入場アニメ（DESIGN §5-6）の @keyframes rise を1つだけ足した。infinite は無い（R4）
  check('globals.css: @keyframes は入場の rise 1つだけ・infinite は無い（R4）',
    (cssCode.match(/@keyframes/g) ?? []).length === 1 && cssCode.includes('@keyframes rise') && !/infinite/.test(cssCode))
  check('globals.css: animate-rise は .85s・cubic-bezier(.2,.75,.2,1)・backwards（遅延中のちらつき防止）で @theme inline に登録',
    themeDecl.get('--animate-rise') === 'rise .85s cubic-bezier(.2,.75,.2,1) backwards')
  check('globals.css: display は 52px / 1.26 / 900 / 字間 -0.035em（DESIGN §5-2 の大見出し。1画面に1つ）',
    themeDecl.get('--text-display') === '52px' && themeDecl.get('--text-display--line-height') === '1.26'
      && themeDecl.get('--text-display--font-weight') === '900' && themeDecl.get('--text-display--letter-spacing') === '-0.035em')
  // 旧の値が注釈の外に残っていない。#2DD4BF は文字に使わない（不変条件）
  check('globals.css: 旧の暗い地の値（#0A0C10 / #EEF1F5 / #2DD4BF / #5EEAD4 / #04201C）が注釈の外に残っていない', !/#0A0C10|#EEF1F5|#2DD4BF|#5EEAD4|#04201C/i.test(cssCode))
  check('globals.css: 明るい地（L1）の値（#F6F8FB / #0F766E / #115E59 / #111111 / #4A4D55 / #64686F / rgb(13 148 136）が注釈の外に残っていない', !/#F6F8FB|#0F766E|#115E59|#111111|#4A4D55|#64686F|rgb\(13 148 136/i.test(cssCode))
  // S-D1（SPEC §2-G 7・DESIGN §8）: 純黒は地・ボタンの短い語・幕の元の色だけ。本文の文字には使わない。純白も文字には使わない
  const pureBlack = [...root.entries()].filter(([, v]) => /#000000|#000\b|rgb\(0 0 0/i.test(v)).map(([k]) => k)
  check(`globals.css: 純黒 #000000 / rgb(0 0 0 …) を値に持つトークンは --bg・--on-brand・--scrim だけ（実際: ${pureBlack.join(', ')}）`,
    pureBlack.length === PURE_BLACK_ALLOWED.length && pureBlack.every(k => PURE_BLACK_ALLOWED.includes(k)))
  check('globals.css: 純黒 #000000 は :root の外（body・@layer）に書かれていない（出現は --bg と --on-brand の2つだけ）', (cssCode.match(/#000000|#000\b/gi) ?? []).length === 2)
  const badText = TEXT_TOKENS.filter(k => /^#(?:000000|FFFFFF)$/i.test(root.get(k) ?? ''))
  check('globals.css: 文字のトークン（--ink / --ink-2 / --muted / --brand / --brand-strong / --success / --danger / --warning-ink）が #000000 / #FFFFFF でない', badText.length === 0, badText.join(', '))
  check('globals.css: すりガラス（backdrop-filter）が無い（R11・SPEC §2-G 12）', !/backdrop-filter|backdrop-blur/.test(cssCode))
}

function contrastChecks() {
  console.log('■ コントラスト（半透明は #000000 に α合成した実効色で比較。カードの上に重ねる組は #0F0F0F に合成）')
  // 手順の検算（DESIGN.md §5-1 の 2026-09-11 の実測値と一致すること。地の向きに関係なく毎回走る）
  check('検算: #1A4787 on #FFFFFF = 9.15', ratioRaw('#1A4787', '#FFFFFF') === 9.15, String(ratioRaw('#1A4787', '#FFFFFF')))
  check('検算: #2566B2 on #FFFFFF = 5.80', ratioRaw('#2566B2', '#FFFFFF') === 5.8, String(ratioRaw('#2566B2', '#FFFFFF')))
  check('検算: #C03535 on #FFFFFF = 5.52', ratioRaw('#C03535', '#FFFFFF') === 5.52, String(ratioRaw('#C03535', '#FFFFFF')))
  check('検算: #8A5300 on #FDF3E1 = 5.75', ratioRaw('#8A5300', '#FDF3E1') === 5.75, String(ratioRaw('#8A5300', '#FDF3E1')))
  // PLAN §4「黒の地のコントラスト」・SPEC §2-A の数字を同じ手順で再現（却下値・採用値・境界）。正はこの出力
  const T = TOKENS
  const repro: [string, number, number][] = [
    ['--ink #F5F5F7 は地の上 19.29（採用）', ratio(T['--ink'], T['--bg']), 19.29],
    ['--ink #F5F5F7 はカード #0F0F0F の上 17.60（採用）', ratio(T['--ink'], T['--card'], CARD_BG), 17.6],
    ['--ink-2 #A1A1A6 は 8.16（採用・本文と注記に可）', ratio(T['--ink-2'], T['--bg']), 8.16],
    ['手本の注記色 #6E6E73 は 4.14（却下・文字 4.5 未達＝R7）', ratio('#6E6E73', T['--bg']), 4.14],
    ['--muted #8E8E93 は 6.44（採用）', ratio(T['--muted'], T['--bg']), 6.44],
    ['手本の枠線 白 12% は 1.27（却下・区切り線 1.3 未達）', ratio('rgb(255 255 255 / .12)', T['--bg']), 1.27],
    ['--border 白 18% は 1.55（採用）', ratio(T['--border'], T['--bg']), 1.55],
    ['PLAN の --brand-strong #FFFFFF は --brand との差 1.09（却下・ホバーが見えない）', ratioRaw('#FFFFFF', T['--brand']), 1.09],
    ['★ --brand-strong #D1D1D6 は --brand との差 1.40（採用）', ratioRaw(T['--brand-strong'], T['--brand']), 1.4],
    ['--on-brand #000000 on --brand 19.29（白いピルの黒い文字）', ratio(T['--on-brand'], T['--brand']), 19.29],
    ['--danger #FF6B6B は 7.57（採用・入力の誤り専用）', ratio(T['--danger'], T['--bg']), 7.57],
    ['--rule-line on --surface 1.27（不足 → --bg と --card の上だけ）', ratio(T['--rule-line'], T['--surface']), 1.27],
  ]
  for (const [name, got, want] of repro) check(`再現: ${name}`, got === want, `実際 ${got}`)
  check('再現: --surface .08 の実効色は地の上 #141414・--brand-tint .10 は #1A1A1A', hex(effective(T['--surface'])) === '#141414' && hex(effective(T['--brand-tint'])) === '#1A1A1A', `${hex(effective(T['--surface']))} / ${hex(effective(T['--brand-tint']))}`)

  const TEXT = 4.5, OUTLINE = 3.0, LINE = 1.3
  type Pair = [string, string]
  const onSurfaces = (fg: string, bgs: string[]): Pair[] => bgs.map(b => [fg, b])
  const text: Pair[] = [
    ...onSurfaces('--ink', ['--bg', '--card', '--surface', '--brand-tint']),
    ...onSurfaces('--ink-2', ['--bg', '--card', '--surface', '--brand-tint']),
    ...onSurfaces('--muted', ['--bg', '--card', '--surface', '--brand-tint']),
    ...onSurfaces('--brand', ['--bg', '--card', '--surface', '--brand-tint']),
    ...onSurfaces('--brand-strong', ['--bg', '--card']),
    ['--on-brand', '--brand'], ['--on-brand', '--brand-strong'],
    ...onSurfaces('--success', ['--bg', '--card', '--success-tint']),
    ...onSurfaces('--danger', ['--bg', '--card', '--danger-tint']),
    ...onSurfaces('--warning-ink', ['--bg', '--card', '--warning-tint']),
  ]
  const outline: Pair[] = [
    ...onSurfaces('--border-input', ['--bg', '--card', '--surface']),
    ...onSurfaces('--focus', ['--bg', '--card', '--surface']),
    ['--brand', '--bg'],
  ]
  const line: Pair[] = [
    ...onSurfaces('--border', ['--bg', '--card', '--surface']),
    ...onSurfaces('--rule-line', ['--bg', '--card']),
    // --axis は図形の線（数直線の軸）。オーナー選択で「文字を併記するので WCAG 1.4.11 の必須対象にしない」とした
    // （DESIGN §5-1・2026-09-18）。区切り線 1.3 だけ課す（黒の地では 3.39 で 3:1 にも届く）
    ...onSurfaces('--axis', ['--bg', '--card']),
  ]
  /** 下地が --card のときは半透明の前景をカード #0F0F0F に重ねる。それ以外は地 #000000 に重ねる */
  const pairRatio = (fg: string, bg: string) => ratio(T[fg], T[bg], bg === '--card' ? CARD_BG : BLACK_BG)
  const run = (label: string, pairs: Pair[], min: number) => {
    const rows: string[] = []
    for (const [fg, bg] of pairs) {
      const r = pairRatio(fg, bg)
      check(`${label} ${min}: ${fg} on ${bg} = ${r.toFixed(2)}`, r >= min)
      rows.push(`${fg} on ${bg} ${r.toFixed(2)}`)
    }
    // 測った値の一覧（DESIGN.md §5-1 の「検査が毎回計算」の欄の正）。閾値は上の check が課す
    console.log(`  情報: 実測一覧（${label.replace(' ≥', '')}・${min} 以上）: ${rows.join(' / ')}`)
  }
  run('文字 ≥', text, TEXT)
  run('輪郭 ≥', outline, OUTLINE)
  run('区切り線 ≥', line, LINE)
  // SPEC §2-G 8: 半透明の面をカード #0F0F0F に重ねた上でも、いちばん薄い文字 --muted が読める
  for (const face of ['--surface', '--brand-tint']) {
    const r = ratio(T['--muted'], T[face], CARD_BG)
    check(`文字 ≥ ${TEXT}: --muted on ${face}（カード #0F0F0F に重ねた ${hex(effective(T[face], CARD_BG))}）= ${r.toFixed(2)}`, r >= TEXT)
  }

  // 向きの規則（SPEC §2-A「4つの状態」・§2-G 7）: ホバーは白いピルを少し沈める方向で、差は 1.3 以上。注意は --brand より輝度が低い
  const lum = (k: string) => luminance(effective(T[k]))
  check('向き: --brand-strong は --brand より暗い（黒の地のホバーは白いピルを「少し沈める」）', lum('--brand-strong') < lum('--brand'))
  check(`向き: --brand-strong と --brand の差は 1.3 以上（${ratioRaw(T['--brand-strong'], T['--brand'])}。1.09 ではホバーが見えない）`, ratioRaw(T['--brand-strong'], T['--brand']) >= 1.3)
  check(`向き: --on-brand は --brand-strong の上で 4.5 以上（${ratio(T['--on-brand'], T['--brand-strong'])}）`, ratio(T['--on-brand'], T['--brand-strong']) >= 4.5)
  check('向き: --warning-ink は --brand より輝度が低い（注意を光らせず、白いピルより目立たせない）', lum('--warning-ink') < lum('--brand'))

  // 参考値（閾値は課さない。使い方の制約として DESIGN に書かれている数字）
  console.log('  情報: --card vs --bg', ratio(T['--card'], T['--bg']), '（単独では見分けにくい → 必ず --border と対で使う）')
  console.log('  情報: --surface vs --bg', ratio(T['--surface'], T['--bg']), '／ --brand-tint vs --bg', ratio(T['--brand-tint'], T['--bg']), '／ --surface on --card', ratio(T['--surface'], T['--card'], CARD_BG), '／ --brand-tint on --card', ratio(T['--brand-tint'], T['--card'], CARD_BG))
  console.log('  情報: --rule-line vs --surface', ratio(T['--rule-line'], T['--surface']), '（1.3 未満 → --rule-line は --bg と --card の上だけ）')
  console.log('  情報: --axis on --bg', ratio(T['--axis'], T['--bg']), '／ on --card', ratio(T['--axis'], T['--card'], CARD_BG), '（図形の線だけ）')
  // ホームの光の玉（S-D2a で描く。SPEC §2-B）: 芯の色の上の文字の比。閾値は S-D2a の検査（§2-G 1）で課す。ここは情報だけ
  const indigo = effective('rgb(94 92 230 / .50)'), cyan = effective('rgb(100 210 255 / .20)'), overlap = effective('rgb(100 210 255 / .20)', indigo)
  const onOrb = (fg: string, orb: RGB) => r2(contrast(parseColor(T[fg]).rgb, orb))
  console.log(`  情報: 光の玉の芯（S-D2a 用）: 藍 .50 ${hex(indigo)} の上 --ink ${onOrb('--ink', indigo)} / --ink-2 ${onOrb('--ink-2', indigo)} / --muted ${onOrb('--muted', indigo)} ／ 水色 .20 ${hex(cyan)} の上 --ink ${onOrb('--ink', cyan)} / --ink-2 ${onOrb('--ink-2', cyan)} ／ 重なり ${hex(overlap)} の上 --ink ${onOrb('--ink', overlap)} / --ink-2 ${onOrb('--ink-2', overlap)}（玉の上は --ink の見出しだけ）`)
}

function navChecks() {
  console.log('■ components/SiteNav.tsx・AuthMenu.tsx・StockSearch.tsx')
  const nav = read('components/SiteNav.tsx')
  // 注釈を落として見る（注釈に「旧 emerald は…」「明るい地用の logo.svg」と書いてあるので、生ファイルでは誤検知する）
  const navSrc = stripTsComments(nav)
  check('SiteNav: text-emerald-700 が残っていない（旧ブランド色の残り・DESIGN §10 P1。注釈を除く）', !navSrc.includes('text-emerald'))
  check('SiteNav: 下部ナビは現在地 text-brand font-semibold・他は text-ink-2（SPEC §2-D 3）', nav.includes("active ? 'text-brand font-semibold' : 'text-ink-2'"))
  // `/` だけの出し分け（const night = path === '/'・data-theme={theme}）は無いまま。usePathname は現在地の判定にだけ使う
  check("SiteNav: `/` だけの出し分けが無い（const night / theme / data-theme を持たない）",
    !navSrc.includes("path === '/'") && !navSrc.includes('data-theme') && !/\bconst (?:night|theme)\b|\{night\b|\btheme\}/.test(navSrc))
  check('SiteNav: ロゴは全ページで暗い地用（logo-night.svg / logo-mark-night.svg）・明るい地用の logo.svg / logo-mark.svg を src に使っていない',
    navSrc.includes('src="/logo-night.svg"') && navSrc.includes('src="/logo-mark-night.svg"') && !navSrc.includes('src="/logo.svg"') && !navSrc.includes('src="/logo-mark.svg"'))
  // S-D1（SPEC §2-D 3）: 帯は地と同じ bg-background。境目は 1px の --border（黒の地では影が見えない）。ヘッダーは scrolled のときだけ、下部ナビは常に
  check('SiteNav: ヘッダーの帯は bg-background border-b で、下線は scrolled のときだけ border-border（先頭は border-transparent）。影（shadow-[）・bg-panel・backdrop-blur を持たない',
    navSrc.includes("bg-background border-b transition-colors duration-150 ${scrolled ? 'border-border' : 'border-transparent'}") && !navSrc.includes('shadow-[') && !navSrc.includes('bg-panel') && !navSrc.includes('backdrop-blur'))
  check('SiteNav: 下部ナビの帯は bg-background border-t border-border', navSrc.includes('grid grid-cols-3 bg-background border-t border-border'))
  check('SiteNav: 段のリンクは丸い形（rounded-full）・現在地 bg-brand-tint text-ink font-semibold・他 text-ink-2 hover:text-ink（font-medium と bg-surface のホバーは外した）',
    navSrc.includes("'bg-brand-tint text-ink font-semibold'") && navSrc.includes("'text-ink-2 hover:text-ink'") && /rounded-full text-sm whitespace-nowrap/.test(navSrc) && !navSrc.includes('font-medium') && !navSrc.includes('hover:bg-surface'))
  // 2026-09-25 S1b（レビュー指摘）: hint の文言は固定しない。原則12 が守るのは href・label・順序の3つ
  const navBody = navSrc.slice(navSrc.indexOf('export const NAV = ['), navSrc.indexOf('] as const'))
  const navEntries = [...navBody.matchAll(/\{ href: '([^']+)',\s+label: '([^']+)',\s+hint: '[^']*' \}/g)].map(m => [m[1], m[2]])
  // 2026-10-19 オーナー決定（S-L1b）: 3段から**4段**へ（1段目に「学ぶ」・「読み返す」の段の呼び名を「振り返り」に）。
  // 2026-11-07 オーナー決定（D5・S-L2 を 2026-11-12 に実施）: 「学ぶ」を段から外して**3段**「書く→くらべる→振り返り」へ
  // （作ったものは消さず SHOW_LAB_9983=false で見せないだけ。段の定義は SiteNav の STUDY_STAGE に退避＝NAV の外なのでここでは数えない）。
  // /watch は段に置かない（フッターの常設リンク。scripts/check-watch-reachable.ts）
  const NAV_FIXED = [['/trade', '書く'], ['/learn', 'くらべる'], ['/review', '振り返り']]
  check('SiteNav: NAV の href・label・順序が変わっていない（原則12・3段。hint の文言は固定しない）', JSON.stringify(navEntries) === JSON.stringify(NAV_FIXED) && nav.includes('] as const'), JSON.stringify(navEntries))
  // 段の番号は 2026-10-19 に全廃（DESIGN.md §6-7・§10-00）。下部ナビは段の数と同じ3列（2026-11-12 から。それまで4列）で、番号の span を描かない
  check('SiteNav: 下部ナビは grid-cols-3（段の数と同じ）・段の番号（{i + 1}）を描かない', navSrc.includes('grid grid-cols-3') && !navSrc.includes('grid-cols-4') && !/\{i \+ 1\}/.test(navSrc))

  // S-D1（SPEC §2-D 4）: ヘッダーの「ログイン」は文字ボタン。主ボタン（白いピル）と白い塗りを2つにしない。押せる範囲 44px（min-h-11）
  const auth = stripTsComments(read('components/AuthMenu.tsx'))
  check('AuthMenu: ログインは文字ボタン（shrink-0 inline-flex min-h-11 items-center rounded-full px-3 text-sm text-ink-2 hover:text-ink）・白い塗り（bg-accent / bg-brand）を持たない',
    auth.includes('<LoginLink className="shrink-0 inline-flex min-h-11 items-center rounded-full px-3 text-sm text-ink-2 hover:text-ink" />') && !/LoginLink className="[^"]*bg-(?:accent|brand)\b/.test(auth))

  // S-D1（SPEC §2-D 5）: 検索は面 --card＋縁の線。黒の地では影がほとんど見えないので浮いている印は線が担う
  const search = stripTsComments(read('components/StockSearch.tsx'))
  check('StockSearch: 既製色の札（bg-red-50/text-red-700/bg-blue-50/text-blue-700）が無い', !/bg-red-50|text-red-700|bg-blue-50|text-blue-700/.test(search))
  check('StockSearch: 市場の札は無彩色・輪郭だけ（rounded-field border border-border text-ink-2。bg-surface の塗りは外した）', search.includes('rounded-field border border-border text-ink-2') && !search.includes('bg-surface text-ink-2'))
  check('StockSearch: 回る輪の切れ目は border-t-ink（border-t-white を使わない）', search.includes('border-t-ink') && !search.includes('border-t-white'))
  check('StockSearch: 入力欄の外枠は bg-card border border-border-input rounded-field（輪郭 3:1 の線・札と同じ角丸）', search.includes('bg-card border border-border-input rounded-field') && !search.includes('bg-panel'))
  check('StockSearch: 候補の面は bg-card border border-border rounded-field shadow-float・行は bg-transparent hover:bg-surface（hover:bg-border を使わない）',
    search.includes('bg-card border border-border rounded-field overflow-hidden z-50 shadow-float') && search.includes('bg-transparent hover:bg-surface') && !search.includes('hover:bg-border'))
  check('StockSearch: 影は shadow-float（Tailwind 既定の shadow-xl を使わない）', !search.includes('shadow-xl'))
}

function routeChecks() {
  console.log('■ app/(night)/・app/layout.tsx')
  check('app/page.tsx は無い（app/(night)/page.tsx へ移動済み。両方あると / が衝突する）', !exists('app/page.tsx') && exists('app/(night)/page.tsx'))
  const layoutRaw = exists('app/(night)/layout.tsx') ? read('app/(night)/layout.tsx') : ''
  const layout = stripTsComments(layoutRaw)
  check('app/(night)/layout.tsx がある（にじみを page の外に置く器。フォルダ名は履歴のまま）', layoutRaw.length > 0)
  check("layout: 'use client' を付けていない（Server Component のまま）", !/['"]use client['"]/.test(layout))
  check('layout: data-theme を持たない（明暗2本を持たない）', !layout.includes('data-theme'))
  check('layout: 地を 100vmax の box-shadow で塗る仕掛けが無い（<body> の bg-background が地）', !layout.includes('100vmax'))
  check('layout: viewport の上書きが無い（root の themeColor と同値になるため撤去）', !layout.includes('export const viewport'))
  check('layout: フッターの枠を持たない（app/layout.tsx へ移して全ページに）', !layout.includes('<footer'))
  // L2（2026-10-14 決定(2)④）: にじみ（radial-gradient の2つ）は撤去した。光の玉（S-D2a・SPEC §2-B）は home.module.css の疑似要素で描き、layout には置かない
  check('layout: にじみが無い（radial-gradient・aria-hidden・-z-10 が 0 件）・children をそのまま返す', (layout.match(/radial-gradient|gradient\(/g) ?? []).length === 0 && !layout.includes('-z-10') && layout.includes('return <>{children}</>'))
  check('layout: 明るい青緑 rgb(45 212 191 と藍 rgb(129 140 248 の直値が無い（にじみごと撤去）', !layout.includes('rgb(45_212_191') && !layout.includes('rgb(129_140_248'))
  const page = exists('app/(night)/page.tsx') ? read('app/(night)/page.tsx') : ''
  check("page: 'use client' のまま", /^'use client'/.test(page))
  check('page: 旧の --surface の地の塗り（shadow-[0_0_0_100vmax_var(--surface)]）を持たない', !page.includes('var(--surface)]') && !page.includes('shadow-[0_0_0_100vmax_var(--surface)]'))
  // S-D2a（2026-11-16・黒の地・オーナーの手本）の目印。構成の詳細は scripts/check-entry.ts（光の玉・3段・文言の照合・法務）
  // 段は3つ（write／compare／review の順）。学ぶ（data-stage="study"）は段から外し、{SHOW_LAB_9983 && ( の内側に残すだけ
  check('page: 中身の目印（見出しの文は lib/entry/home-text.ts の HERO_H1_LINES・主ボタン /trade「1件目のメモを書く」・3段の data-stage（write／compare／review）と見出し labelOf（h3）・光の玉 .heroGlow/.startGlow・AIの実例の選び方・共通部品の免責）',
    page.includes('{HERO_H1_LINES[0]}<br />{HERO_H1_LINES[1]}') && page.includes("from '@/lib/entry/home-text'") && page.includes('href="/trade"') && page.includes('className={s.button}>{PRIMARY_BUTTON}</Link>')
      && ['write', 'compare', 'review'].every(k => page.includes(`data-stage="${k}"`))
      && ['/trade', '/learn', '/review'].every(h => page.includes(`{labelOf('${h}')}</h3>`))
      && page.includes('className={s.heroGlow}') && page.includes('className={s.startGlow}')
      && page.includes('判断日が古い順に、値上がりした例と値下がりした例を1件ずつ。') && page.includes('<Disclaimer part="general" />')
      && !page.includes('買う理由を書いて、残す。') && !page.includes('与えて、返ってくる') && !page.includes('同じ1件が、こう変わる')
      && !page.includes('株を売り買いする前に、その理由を書いて残す場所です。') && !page.includes('このサイトは、3つの画面でできています'))
  check('page: 明朝（noto-serif-jp）を読まない・DemoPanel（実演パネル）を置かない（S-D2a・SPEC §2-F）', !page.includes('noto-serif-jp') && !page.includes('DemoPanel') && !stripTsComments(layoutRaw).includes('noto-serif-jp'))
  const rootLayout = stripTsComments(read('app/layout.tsx'))
  check("app/layout.tsx: root の viewport は黒の地（themeColor '#000000'・colorScheme 'dark'）", rootLayout.includes("themeColor: '#000000'") && rootLayout.includes("colorScheme: 'dark'"))
  check("app/layout.tsx: themeColor は :root の --bg と同じ値・colorScheme は :root の color-scheme と同じ値（viewport と CSS の整合）",
    rootLayout.includes(`themeColor: '${TOKENS['--bg']}'`) && rootLayout.includes(`colorScheme: '${ROOT_EXTRA['color-scheme']}'`))
  check("app/layout.tsx: 旧の値（'#F6F8FB'・colorScheme 'light'・'#0A0C10'）が残っていない", !rootLayout.includes('#F6F8FB') && !rootLayout.includes("colorScheme: 'light'") && !rootLayout.includes('#0A0C10'))
  check('app/layout.tsx: <body> は bg-background text-ink（トークン経由。直値の色を書かない）', rootLayout.includes('<body className="min-h-full flex flex-col bg-background text-ink">'))
  const footer = rootLayout.slice(rootLayout.indexOf('<footer'), rootLayout.indexOf('</footer>'))
  // L2（2026-10-14 決定(2)③）: フッターと本文の境目は線（border-t）ではなく空白（mt-16）
  check('app/layout.tsx: フッターの枠（R10）を全ページに＝<main> の外・線ではなく空白（mt-16・border-t 無し）・small/--muted・<a> にしない（行き先が未整備）',
    footer.length > 0 && rootLayout.indexOf('</main>') < rootLayout.indexOf('<footer') && !footer.includes('border-t') && footer.includes('mt-16') && footer.includes('text-small text-muted') && !footer.includes('<a')
      && ['InvestSim', '運営者情報', 'お問い合わせ', 'プライバシーポリシー', '利用規約', '準備中'].every(w => footer.includes(w)))
  check('app/layout.tsx: スマホの下部ナビに隠れない余白（pb-20 md:pb-5）はフッターが持つ（<main> からは外した）', footer.includes('pb-20 md:pb-5') && !/<main className="[^"]*pb-20/.test(rootLayout))
  // 範囲印がどこにも残っていないこと（app・components の .tsx）
  const files = walkFiles(['app', 'components'], /\.tsx$/)
  const withTheme = files.filter(f => stripTsComments(fs.readFileSync(f, 'utf8')).includes('data-theme')).map(rel)
  check(`data-theme 属性が app/・components/ のどこにも無い（走査 ${files.length} ファイル）`, withTheme.length === 0, withTheme.join(', '))
  // #2DD4BF（明るい青緑）を文字に使っていない（不変条件）。text-[#2DD4BF] / color: '#2DD4BF' の形を見る
  const tealText = files.filter(f => /text-\[#2DD4BF\]|color:\s*['"]#2DD4BF['"]/i.test(stripTsComments(fs.readFileSync(f, 'utf8')))).map(rel)
  check('#2DD4BF を文字色に使っていない（図の強調点だけ＝DECISIONS 2026-10-12 不変条件）', tealText.length === 0, tealText.join(', '))
  // S-D1（SPEC §2-G 12・R11）: すりガラスをどこにも置かない
  const blur = files.filter(f => /backdrop-blur|backdrop-filter/.test(stripTsComments(fs.readFileSync(f, 'utf8')))).map(rel)
  check('backdrop-blur / backdrop-filter（すりガラス）が app/・components/ のどこにも無い（R11）', blur.length === 0, blur.join(', '))
}

function tradeChecks() {
  // S-D3（2026-11-17。正は docs/design/home-2026-11-14/SPEC.md §2-E「共通」「S-D3 /trade」・§2-D 8 の持ち越し一覧）。
  // 2026-12-04 に画面を作り直した（正は docs/design/trade-2026-12-04/SPEC.md）: 面・見出し・株価の行・法務の1行は
  // app/trade/trade.module.css が持つ。銘柄チップ・説明文・注意色の帯・残高の行は消した。定数（FIELD・SECONDARY・SELECTED・REASON_SKIN…）は変えていない。
  // 欄の数・問いの文言は check-trade-reason / check-headings / check-signals-undecidable が見る。
  console.log('■ /trade の見た目（S-D3 → 2026-12-04 作り直し・app/trade/page.tsx と app/trade/trade.module.css）')
  const t = stripTsComments(read('app/trade/page.tsx'))
  const count = (s: string, sub: string) => s.split(sub).length - 1
  /** const NAME = '…' の中身（1行の文字列リテラル） */
  const constOf = (name: string) => new RegExp('const ' + name + " = '([^'\\n]*)'").exec(t)?.[1] ?? null
  /** className={`…`} の中身を、目印の文字列の直後から1つ取る */
  const templateAfter = (marker: RegExp) => new RegExp(marker.source + '\\s*className=\\{\\x60([^\\x60]*)\\x60\\}').exec(t)?.[1] ?? ''
  /** クラス名として現れるか（bg-brand が bg-brand-tint に当たらないように）。「無いこと」を見る検査にだけ使うので、
   *  状態付き（hover:bg-brand・disabled:bg-panel・sm:rounded-lg）も当てる＝直前の `:` を除外しない（2026-11-17 レビュー W2） */
  const hasClass = (s: string, cls: string) => new RegExp('(?<![\\w-])' + cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w-])').test(s)

  // 使うクラスの色名・角丸が @theme inline に実在する（無い名前を書くと Tailwind は黙って何も出さない）
  const themeDecl = declarations(cssBlock(stripCssComments(read('app/globals.css')), '@theme inline') ?? '')
  const NEEDED = ['--color-card', '--color-background', '--color-surface', '--color-border', '--color-border-input', '--color-ink', '--color-ink-2', '--color-muted',
    '--color-brand', '--color-brand-strong', '--color-brand-tint', '--color-on-brand', '--color-focus', '--color-danger', '--color-warning-ink', '--color-success',
    '--radius-field', '--radius-card', '--shadow-float']
  const missing = NEEDED.filter(n => !themeDecl.has(n))
  check('/trade が使う色・角丸・影の名前が @theme inline に実在する（bg-brand-tint・border-border-input・rounded-field ほか）', missing.length === 0, missing.join(', '))

  // 面（2026-12-04・docs/design/trade-2026-12-04/SPEC.md §3）: 縁の線と対（--card と地の差は 1.10）。角丸 20px・上端の光沢。
  // 見た目は app/trade/trade.module.css の .face が持つ（定数 FACE は消した）
  const mod = stripCssComments(read('app/trade/trade.module.css'))
  const face = cssBlock(mod, '.face') ?? ''
  check('面: 定数 FACE は無い・.face は --card＋1px --border＋角丸 var(--r-card)（20px）＋上端の光沢（--ink 5% → 透明 160px）',
    constOf('FACE') === null && !/\bFACE\b/.test(t) && face.includes('border: 1px solid var(--border);') && face.includes('border-radius: var(--r-card);') && mod.includes('--r-card: 20px;')
    && face.includes('background: linear-gradient(to bottom, color-mix(in srgb, var(--ink) 5%, transparent) 0, transparent 160px), var(--card);'), face.replace(/\s+/g, ' '))
  check('面: .face は overflow・box-shadow・transform・isolation を持たない（検索の候補を切らない・影を使わない）。重なりの順は .pick（z-index 2）＞ .decide（z-index 1）',
    face.length > 0 && !/overflow|box-shadow|transform|isolation/.test(face) && face.includes('position: relative;') && /\.pick \{\s*z-index: 2;\s*\}/.test(mod) && /\.decide \{\s*z-index: 1;\s*\}/.test(mod))
  check('面: <section> は2つ（銘柄・あなたの判断）で、名前は aria-label が持つ（h2 は置かない）',
    count(t, '<section') === 2 && t.includes('<section aria-label="銘柄" className={\x60${s.face} ${s.pick}\x60}>') && t.includes('<section aria-label="あなたの判断" className={\x60${s.face} ${s.decide}\x60}>') && count(t, '<h2') === 0,
    `section ${count(t, '<section')} 個・h2 ${count(t, '<h2')} 個`)
  check('横幅を広げやすい作り: 2枚の面は .grid（grid-template-columns: minmax(0, 1fr)・最大幅 var(--col)）・--col は .page に 680px・株価の行はコンテナクエリ（.face が container-type: inline-size・@container (min-width: 480px)）',
    /\.grid \{[^}]*grid-template-columns: minmax\(0, 1fr\);[^}]*max-width: var\(--col\);/.test(mod) && (cssBlock(mod, '.page') ?? '').includes('--col: 680px;') && (cssBlock(mod, '.page') ?? '').includes('--head-max: 960px;')
    && face.includes('container-type: inline-size;') && mod.includes('@container (min-width: 480px) {') && t.includes('<div className={s.grid}>'))
  const old = ['rounded-xl', 'rounded-lg', 'rounded-md', 'bg-panel', 'bg-accent', 'text-on-accent', 'shadow-xl', 'hover:bg-border'].filter(c => hasClass(t, c))
  check('旧い形（rounded-xl / rounded-lg / bg-panel / bg-accent / shadow-xl / hover:bg-border）が残っていない', old.length === 0, old.join(', '))

  // 白い塗り（bg-brand）は記録ボタン1つだけ。銘柄チップ・LoginLink・▲▼ は塗らない
  const SELECTED = constOf('SELECTED') ?? ''
  const SECONDARY = constOf('SECONDARY') ?? ''
  const fills = (t.match(/(?<![\w-])bg-brand(?![\w-])/g) ?? []).length // hover:bg-brand なども数える（レビュー W2）
  check('白い塗り（bg-brand text-on-brand）は記録ボタンの1か所だけ', count(t, 'bg-brand text-on-brand') === 1 && fills === 1, `bg-brand ${fills} か所`)
  check('選択中: SELECTED は border border-brand ring-1 ring-inset ring-brand bg-brand-tint text-brand（白塗りでない）',
    SELECTED === 'border border-brand ring-1 ring-inset ring-brand bg-brand-tint text-brand' && !hasClass(SELECTED, 'bg-brand') && !hasClass(SELECTED, 'text-on-brand'), SELECTED || '無い')
  check('副ボタン: SECONDARY は rounded-full border border-border-input bg-transparent text-ink hover:border-ink hover:bg-surface',
    SECONDARY === 'rounded-full border border-border-input bg-transparent text-ink hover:border-ink hover:bg-surface', SECONDARY || '無い')

  // 銘柄チップは消した（2026-12-04 オーナー決定。入口に並べた数銘柄と最初の AAPL が「推奨」に見える）。最初は空で始める（D1）
  check('銘柄チップ: PRESET が無い（定数・map・aria-pressed={symbol === s} のどれも残っていない）', !/\bPRESET\b/.test(t) && !t.includes('aria-pressed={symbol === s}') && !t.includes('symbol === s ? SELECTED'))
  check("最初の銘柄: 引き継ぎ（?symbol=）が無ければ空で始める（useState(handedOver || '')）。銘柄が空なら株価を取りに行かず状態を空に戻す・'AAPL' の決め打ちが無い",
    t.includes("useState(handedOver || '')") && !t.includes("'AAPL'") && /if \(!symbol\) \{\s*setLoading\(false\); setQuote\(null\); setQuoteError\(null\); setListed\(null\)\s*return\s*\}/.test(t) && t.includes("params.get('symbol')"))

  // ▲買う／▼売る
  const side = t.slice(t.indexOf("{(['buy', 'sell'] as const).map(a => ("), t.indexOf('<label htmlFor="shares"'))
  check('▲買う／▼売る: flex-1 h-12 rounded-full・aria-pressed={action === a}・選択中 SELECTED／それ以外 SECONDARY（緑・赤・白で塗らない）・文字「選択中」',
    side.includes('flex-1 h-12 rounded-full ') && side.includes('aria-pressed={action === a}') && side.includes('action === a ? SELECTED : SECONDARY')
    && !/success|danger/.test(side) && !hasClass(side, 'bg-brand') && side.includes('選択中</span>'))
  check('▲買う／▼売る: role="group" aria-label="買うか売るか" で包む', t.includes('<div role="group" aria-label="買うか売るか" className="flex gap-2">\n') || /<div role="group" aria-label="買うか売るか" className="flex gap-2">\s*\{\(\['buy', 'sell'\] as const\)\.map/.test(t))

  // 記録ボタン（主ボタン・1画面に1つ）
  const submitBtn = templateAfter(/disabled=\{!canTrade\}\s*onClick=\{submit\}/)
  check('記録ボタン: w-full h-14 rounded-full・bg-brand text-on-brand・enabled:hover:bg-brand-strong・enabled:active:translate-y-px',
    submitBtn.startsWith('w-full h-14 rounded-full ') && submitBtn.includes('bg-brand text-on-brand enabled:hover:bg-brand-strong enabled:active:translate-y-px') && !hasClass(submitBtn, 'h-12') && !hasClass(submitBtn, 'rounded-card'), submitBtn)
  check('記録ボタン: 押せないときは disabled:bg-surface disabled:text-muted disabled:border disabled:border-border',
    ['disabled:bg-surface', 'disabled:text-muted', 'disabled:border', 'disabled:border-border', 'disabled:cursor-not-allowed'].every(c => submitBtn.split(' ').includes(c)) && submitBtn.includes('${FOCUS_RING}'), submitBtn)
  // 押せない理由（2026-12-04）: ボタンの下に1行・先に当てはまるものを1つだけ。ボタンと aria-describedby で結ぶ
  check('記録ボタン: 押せない理由は下の1行（<p id="trade-block">）で、ボタンの aria-describedby が disabled の直前にある',
    /aria-describedby=\{\[showBlock && 'trade-block', sharesShort && 'shares-err'\]\.filter\(Boolean\)\.join\(' '\) \|\| undefined\}\s*disabled=\{!canTrade\}\s*onClick=\{submit\}/.test(t) && t.includes('{showBlock && <p id="trade-block" className={s.note}>{blockReason}</p>}'))
  {
    // 判定は lib/trade/trade-state.ts の純粋な関数に出した（レビュー S1）。順序と組み合わせは scripts/check-trade-state.ts が動かして確かめる。
    // ここでは「3文がその関数に1回ずつあり、画面は文を自分で持たない」ことだけを見る
    const REASONS = ['銘柄を選ぶと記録できます。', '株数を1以上にすると記録できます。', '必須の問いを埋めると記録できます。理由のない取引は記録しません。']
    const state = stripTsComments(read('lib/trade/trade-state.ts'))
    check('記録ボタン: 押せない理由の3文（銘柄 → 株数 → 必須の問い）は lib/trade/trade-state.ts に1回ずつ・app/trade/page.tsx は文を自分で持たない',
      REASONS.every(r => count(state, `'${r}'`) === 1 && count(t, r) === 0) && exists('scripts/check-trade-state.ts'))
  }
  check("記録の成否: role=\"status\"・成功は text-success に文字リンク {labelOf('/review')} →・失敗は text-danger（残高の行は置かない）",
    t.includes("<p role=\"status\" className={\x60text-sm leading-normal text-center ${result.ok ? 'text-success' : 'text-danger'}\x60}>") && t.includes("{result.ok && <Link href=\"/review\" className=\"text-brand hover:text-brand-strong ml-2\">{labelOf('/review')} →</Link>}")
    && !t.includes('仮想の残高') && !t.includes('portfolio.cash'))

  // 入力欄（輪郭は 3:1 以上の --border-input。--border は 1.55 で部品の輪郭に足りない＝SPEC §2-D 8）
  const FIELD = constOf('FIELD') ?? ''
  check('入力欄: FIELD は rounded-field bg-background border text-base text-ink placeholder:text-muted＋focus-visible の枠（輪郭に --border を使わない）',
    FIELD.includes('rounded-field bg-background border text-base text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2') && !hasClass(FIELD, 'border-border'), FIELD)
  check('入力欄: ふだんの輪郭 FIELD_OK は border-border-input hover:border-ink focus:border-ink・誤りの輪郭 FIELD_ERROR は border-danger',
    constOf('FIELD_OK') === 'border-border-input hover:border-ink focus:border-ink' && constOf('FIELD_ERROR') === 'border-danger')
  check('入力欄: 検索欄は w-full min-w-0 h-12 ＋ FIELD ＋ FIELD_OK（高さ 48px）', t.includes('className={\x60w-full min-w-0 h-12 ${FIELD} ${FIELD_OK}\x60}'))
  check('入力欄: 検索欄は見えるラベル <label htmlFor="trade-symbol">銘柄</label> と結ぶ（aria-label は外した）・placeholder は「銘柄名かティッカーで検索」',
    t.includes('<label htmlFor="trade-symbol" className={s.label}>銘柄</label>') && t.includes('id="trade-symbol"') && !t.includes('aria-label="銘柄を検索"') && t.includes('placeholder="銘柄名かティッカーで検索"'))
  check('入力欄: 株数欄は w-32 h-12 ＋ FIELD・保有を超える売りのときだけ FIELD_ERROR（aria-invalid と直下の文 #shares-err を結ぶ）・ラベルは <label htmlFor="shares" …>',
    t.includes('className={\x60w-32 h-12 tabular-nums ${FIELD} ${sharesShort ? FIELD_ERROR : FIELD_OK}\x60}') && t.includes('aria-invalid={sharesShort || undefined}')
    && t.includes("aria-describedby={sharesShort ? 'shares-err' : undefined}") && t.includes('<p id="shares-err" className="mt-2 text-sm leading-normal text-danger tabular-nums">記録上の持ち株は{held}株です</p>')
    && t.includes('<label htmlFor="shares" className={s.label}>株数</label>'))
  // 保有株数の判定は、保有の一覧（portfolio）が読めたときだけ（2026-12-04。ログインしていない人に「保有は0株です」と出していた不具合）
  // 式は lib/trade/trade-state.ts の tradeState() が持つ（レビュー W1・S1。銘柄を選ぶ前・取得中は赤くしない＝hasQuote も条件）。動きは scripts/check-trade-state.ts
  // 2026-12-10（出荷S1）: 言い方を「保有」から「記録上の持ち株」に（文の正は docs/design/no-cash-jp-2026-12-10/LEGAL.md）
  check('保有の判定: 画面は tradeState()（lib/trade/trade-state）を使い、保有は一覧が読めていないとき null で渡す・式を自分で持たない・株価の行に「記録上の持ち株 N株」を出さない',
    t.includes("import { tradeState } from '@/lib/trade/trade-state'") && /const \{ validShares, sharesShort, ready, blockReason \} = tradeState\(\{/.test(t)
    && t.includes('held: portfolio === null ? null : held,') && t.includes('hasSymbol: !!symbol,') && t.includes('hasQuote: !!quote && !notListed,') && t.includes('resultShown: !!result,')
    && t.includes('const canTrade = ready && !submitting') && !t.includes('held >= sharesNum')
    && /const sharesShort = i\.held !== null && i\.hasQuote && i\.action === 'sell' && validShares && !enoughShares && !i\.resultShown/.test(stripTsComments(read('lib/trade/trade-state.ts')))
    && t.includes("const heldNote = action === 'sell' && portfolio !== null && symbol ? \x60記録上の持ち株 ${held}株\x60 : null") && !t.includes('・保有 {held}株') && !t.includes('保有は{held}株です') && !t.includes('\x60保有 ${held}株\x60'))
  check('入力欄: <input> は検索欄と株数欄の2つだけ（S-D3 で欄を足していない）', count(t, '<input') === 2 && count(t, '<textarea') === 0 && count(t, '<select') === 0)
  check('検索の候補: 面 bg-card＋縁の線 border-border・rounded-field・shadow-float、行は bg-transparent hover:bg-surface（StockSearch と同じ形）',
    t.includes('overflow-y-auto rounded-field border border-border bg-card shadow-float') && t.includes('text-left bg-transparent hover:bg-surface'))

  // 理由の入力欄（部品 components/ReasonFields.tsx は凍結中＝check-lab-9983 (f)。包みから同じ形にする）
  const skin = t.slice(t.indexOf('const REASON_SKIN = ['), t.indexOf("].join(' ')"))
  const skinClasses = [...skin.matchAll(/'([^']*)'/g)].flatMap(m => m[1].split(' ')).filter(Boolean)
  const SKIN = ['[&_textarea]:rounded-field', '[&_textarea]:bg-background', '[&_textarea]:border-border-input', '[&_textarea]:hover:border-ink', '[&_textarea]:focus:border-ink',
    '[&_textarea]:focus-visible:outline-2', '[&_textarea]:focus-visible:outline-solid', '[&_textarea]:focus-visible:outline-focus', '[&_textarea]:focus-visible:outline-offset-2',
    '[&_textarea[aria-invalid=true]]:border-danger', '[&_textarea[aria-invalid=true]]:hover:border-danger', '[&_textarea[aria-invalid=true]]:focus:border-danger']
  check('理由の入力欄: REASON_SKIN が textarea を入力欄と同じ形にする（rounded-field・bg-background・border-border-input・hover/focus は --ink・枠・誤りは border-danger）。過不足なし',
    JSON.stringify([...skinClasses].sort()) === JSON.stringify([...SKIN].sort()), skinClasses.filter(c => !SKIN.includes(c)).concat(SKIN.filter(c => !skinClasses.includes(c))).join(', '))
  check('理由の入力欄: <ReasonFields> は <div className={REASON_SKIN}> の直下に1つ', /<div className=\{REASON_SKIN\}>\s*<ReasonFields\b/.test(t) && count(t, '<ReasonFields') === 1)
  const rf = stripTsComments(read('components/ReasonFields.tsx'))
  // REASON_SKIN は「部品が <textarea> を描き、focus:outline-none を持つ」前提で書いてある（だから outline-solid まで上書きしている）。
  // 部品が別の要素（input・div）に変わると、上書きは黙って効かなくなる（レビュー S2）
  check('ReasonFields: 入力欄は <textarea> 1つで focus:outline-none を持つ（REASON_SKIN の [&_textarea]:… と outline-solid の上書きの前提）',
    rf.split('<textarea').length - 1 === 1 && !rf.includes('<input') && /<textarea[\s\S]*?focus:outline-none[\s\S]*?\/>/.test(rf))
  check('ReasonFields: 「（必須）」は text-brand・「（任意）」は text-muted・誤りの文は text-danger で aria-invalid と結ぶ',
    rf.includes('<span className="text-brand">（必須）</span>') && rf.includes('<span className="text-muted">（任意）</span>') && rf.includes('aria-invalid={showErr || undefined}') && rf.includes('className="text-sm text-danger leading-relaxed"'))

  // 未ログインの案内（2026-12-04: 注意色の帯をやめ、地の上の静かな1行＋副ボタン）と LoginLink（副ボタン。白い塗りを主ボタンと2つにしない）
  check('未ログインの案内: s.login の中に LOGIN_NOTE（lib/entry/home-text）の1行と LoginLink。注意色（bg-warning-tint）の帯を使わない',
    /\{signedIn === false && \(\s*<div className=\{s\.login\}>\s*<p>\{LOGIN_NOTE\}<\/p>\s*<LoginLink /.test(t) && t.includes("import { LOGIN_NOTE } from '@/lib/entry/home-text'") && !t.includes('warning-tint')
    && !t.includes('売買の記録を残すにはログインが必要です'))
  const login = /<LoginLink className=\{\x60([^\x60]*)\x60\} \/>/.exec(t)?.[1] ?? ''
  check('LoginLink: 副ボタンの形（SECONDARY）・押せる範囲 44px（min-h-11）・白い塗りを持たない',
    login.includes('${SECONDARY}') && login.split(' ').includes('min-h-11') && !hasClass(login, 'bg-brand') && !hasClass(login, 'bg-accent'), login)

  // 赤は入力の誤り専用（＋サーバーが記録を断ったときの文）。損益・方向・装飾に使わない
  const rest = t.replace(skin, '')
  // 接頭辞（text / border / bg / ring / outline / fill …）も状態付き（focus:border-danger）も限定せずに数える（レビュー W2）
  const dangers = (rest.match(/(?<![\w])[a-z-]*-danger(?:-tint)?(?![\w-])/g) ?? []).length
  check('赤（-danger）は REASON_SKIN の外に4か所だけ: FIELD_ERROR・一覧に無いティッカー・保有を超える売り・記録の失敗', dangers === 4, String(dangers))
  check('半透明の重ね（opacity-・色/数字）と backdrop を /trade に持ち込んでいない（R11）', !/(?:bg|text|border|ring|outline|shadow|fill|stroke|decoration)-[^\s'"\x60]+\/\d|opacity-[\d\[]|backdrop-/.test(t))

  // ── 2026-12-04 の作り直し（docs/design/trade-2026-12-04/SPEC.md）で足した検査 ──
  const pageBlock = cssBlock(mod, '.page') ?? ''
  const home = stripCssComments(read('components/entry/home.module.css'))
  // 光の玉: 生の色はホームと同じ2つ・濃さはホーム（.50／.20）より弱く・見出しを包む要素の疑似要素だけ
  check('光の玉: --orb-indigo: 94 92 230・--orb-cyan: 100 210 255 は home.module.css と同じ値（.page の局所変数。globals.css に置かない・home.module.css を読み込まない）',
    ['--orb-indigo: 94 92 230;', '--orb-cyan: 100 210 255;'].every(d => pageBlock.includes(d) && home.includes(d)) && !stripCssComments(read('app/globals.css')).includes('--orb-') && !t.includes('home.module.css'))
  {
    const indigo = [...mod.matchAll(/rgb\(var\(--orb-indigo\) \/ (0?\.\d+|0|1)\)/g)].map(m => Number(m[1]))
    const cyan = [...mod.matchAll(/rgb\(var\(--orb-cyan\) \/ (0?\.\d+|0|1)\)/g)].map(m => Number(m[1]))
    check(`光の玉: 濃さの上限は藍 .40・水色 .16（実際 ${Math.max(...indigo)}／${Math.max(...cyan)}）・色は rgb(var(--orb-…) / α) の形でだけ使う`,
      indigo.length === 6 && cyan.length === 6 && Math.max(...indigo) === 0.4 && Math.max(...cyan) === 0.16 && count(mod, 'var(--orb-') === indigo.length + cyan.length)
    check('光の玉: 生の色の値はこの2つだけ（ほかに #hex・rgb(数字 が無い）', !/#[0-9a-fA-F]{3,8}\b/.test(mod) && !/rgba?\(\s*\d/.test(mod))
  }
  {
    const pseudo = [...mod.matchAll(/([.\w-]+)::(before|after)/g)]
    const before = cssBlock(mod, '.titleGlow::before') ?? ''
    const after = cssBlock(mod, '.titleGlow::after') ?? ''
    check('光の玉: 疑似要素は .titleGlow の ::before／::after だけ・::before は bottom: 0（見出しの下端より下に出さない）・水色は 1024px 以上だけ',
      pseudo.length > 0 && pseudo.every(m => m[1] === '.titleGlow') && before.includes('bottom: 0;') && before.includes('top: calc(-1 * (var(--top-pad) + 20px));') && before.includes('width: min(720px, 150vw);')
      && after.includes('display: none;') && after.includes('bottom: 30%;') && after.includes('left: 72%;') && after.includes('width: min(440px, 40vw);') && /@media \(min-width: 1024px\) \{\s*\.titleGlow::after \{ display: block; \}/.test(mod),
      pseudo.map(m => m[0]).join(','))
    check('光の玉: forced-colors（色を強制する設定）では出さない', /@media \(forced-colors: active\) \{\s*\.titleGlow::before,\s*\.titleGlow::after \{\s*display: none;/.test(mod))
  }
  check('光の玉: .titleGlow の中は h1（s.title）だけ（注記・ボタン・ログインの行を玉の上に置かない）',
    count(t, 's.titleGlow') === 1 && /<div className=\{s\.titleGlow\}>\s*<h1 className=\{s\.title\}>(?:(?!<\/h1>)[\s\S])*<\/h1>\s*<\/div>/.test(t) && count(t, '<h1') === 1)
  check('モジュール: filter・backdrop-filter・infinite・opacity・animation が無い（ぼかし・すりガラス・回り続ける動き・薄める指定を持たない）',
    !/(?:^|[^-])filter\s*:|backdrop-filter|infinite|opacity|animation|@keyframes/.test(mod))
  check('モジュール: 動きを減らす設定（prefers-reduced-motion: reduce）では transition を .01ms にする', /@media \(prefers-reduced-motion: reduce\) \{[^}]*\{\s*transition-duration: \.01ms !important;/.test(mod))
  check('モジュール: --brand（白い塗り）・--danger・--success・--warning を使わない（白い塗りは記録ボタン1つ・赤の数は page.tsx の側で数える）', !/var\(--(?:brand|danger|success|warning)/.test(mod))
  {
    const sizes = [...mod.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map(m => Number(m[1]))
    const clampMins = [...mod.matchAll(/font-size:\s*clamp\((\d+(?:\.\d+)?)px/g)].map(m => Number(m[1]))
    const tiny = (t.match(/text-\[(\d+(?:\.\d+)?)px\]/g) ?? []).filter(x => Number(/\d+(?:\.\d+)?/.exec(x)![0]) < 12)
    check(`字: 12px 未満が無い（モジュールの px ${sizes.length} 件・clamp の下限 ${clampMins.length} 件。最小 ${Math.min(...sizes, ...clampMins)}px。page.tsx に text-[Npx] の小さい字も無い）`,
      sizes.length > 0 && [...sizes, ...clampMins].every(n => n >= 12) && tiny.length === 0, tiny.join(' / '))
    const steps = [...new Set(sizes)].sort((a, b) => a - b)
    check(`字: 大きさは h1（clamp(30px, 3.2vw + 18px, 56px)）と 28・17・16・14・12 の段だけ（実際 ${steps.join('・')}）・太さは 400／600／700（700 は h1 だけ）`,
      steps.every(n => [12, 14, 16, 17, 28].includes(n)) && (cssBlock(mod, '.title') ?? '').includes('font-size: clamp(30px, 3.2vw + 18px, 56px);') && clampMins.length === 1
      && [...new Set([...mod.matchAll(/font-weight:\s*(\w+)/g)].map(m => m[1]))].every(w => ['400', '600', '700'].includes(w)) && count(mod, 'font-weight: 700;') === 1 && (cssBlock(mod, '.title') ?? '').includes('font-weight: 700;'))
  }
  check('h1: s.title は行間 1.1・字間 −0.02em・palt・text-wrap: balance・--ink。折り返しは句の境目だけ（s.phrase が2つ・inline-block）',
    ['line-height: 1.1;', 'letter-spacing: -0.02em;', "font-feature-settings: 'palt';", 'text-wrap: balance;', 'color: var(--ink);'].every(d => (cssBlock(mod, '.title') ?? '').includes(d))
    && t.includes('<h1 className={s.title}><span className={s.phrase}>買う理由を書いて、</span><span className={s.phrase}>残す</span></h1>') && (cssBlock(mod, '.phrase') ?? '').includes('display: inline-block;'))
  // 書体（オーナー決定 D2）: /trade の中だけパソコンの標準書体
  check('書体（D2）: .page の font-family は -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Segoe UI", "Yu Gothic UI", "Meiryo", system-ui, sans-serif・入力欄とボタンと textarea は inherit',
    pageBlock.includes('font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Segoe UI", "Yu Gothic UI", "Meiryo", system-ui, sans-serif;')
    && /\.page :where\(input, button, textarea\) \{\s*font-family: inherit;\s*\}/.test(mod) && t.includes('<div className={s.page}>') && t.includes("import s from './trade.module.css'"))
  // レビュー S4: .page は <main> の左右の余白の分だけ外へ広げている（光の玉を画面の端で切るため）。<main> の余白を変えたら --gutter も変える
  check('器の広げ幅: app/layout.tsx の <main> は px-4 sm:px-6（16px／640px 以上 24px）で、モジュールの --gutter も 16px／640px 以上 24px・.page は margin-inline と padding-inline で打ち消す・overflow-x: clip',
    /<main className="[^"]*\bpx-4 sm:px-6\b[^"]*">/.test(stripTsComments(read('app/layout.tsx'))) && pageBlock.includes('--gutter: 16px;') && /@media \(min-width: 640px\) \{\s*\.page \{ --gutter: 24px; \}/.test(mod)
    && pageBlock.includes('margin-inline: calc(-1 * var(--gutter));') && pageBlock.includes('padding-inline: var(--gutter);') && pageBlock.includes('overflow-x: clip;'))
  check('書体（D2）: 範囲は /trade の中だけ（app/globals.css の body の書体は Geist＋Noto Sans JP のまま）',
    stripCssComments(read('app/globals.css')).includes('font-family: var(--font-geist-sans), var(--font-jp), system-ui, -apple-system, sans-serif;'))
  // 理由の欄（凍結中の部品を外の包みから整える）
  {
    const hint = cssBlock(mod, '.reason label + p') ?? ''
    check('理由の欄: ヒント（label + p）は画面から隠すだけで読み上げには残す（clip-path: inset(50%)・1px 四方・position: absolute。display: none・visibility にしない）',
      ['position: absolute;', 'width: 1px;', 'height: 1px;', 'overflow: hidden;', 'clip-path: inset(50%);', 'white-space: nowrap;', 'margin: 0;'].every(d => hint.includes(d)) && !/display:\s*none|visibility/.test(hint)
      && !/\.reason[^{]*\{[^}]*(?:display:\s*none|visibility)/.test(mod) && !/aria-hidden/.test(t))
    check('理由の欄: 包み <div className={s.reason}> が1つで、その直下に <div className={REASON_SKIN}> → <ReasonFields>',
      count(t, 'className={s.reason}') === 1 && /<div className=\{s\.reason\}>\s*<div className=\{REASON_SKIN\}>\s*<ReasonFields\b/.test(t))
    check('理由の欄: 問いは 17px/1.5/600・（必須）（任意）は 14px/400・欄の間は 32px',
      /\.reason label \{[^}]*font-size: 17px;\s*line-height: 1\.5;\s*font-weight: 600;/.test(mod) && /\.reason label span \{\s*font-size: 14px;\s*font-weight: 400;/.test(mod) && /\.reason > div > div \{[^}]*gap: 32px;/.test(mod))
  }
  // 法務の1行（弱めない）
  {
    const legal = cssBlock(mod, '.legal') ?? ''
    const size = Number(/font-size:\s*(\d+(?:\.\d+)?)px/.exec(legal)?.[1] ?? 0)
    // 1文目は 2026-12-10 の出荷S1 の文（残高をなくした。文の正は docs/design/no-cash-jp-2026-12-10/LEGAL.md #1）。直書きで照らす。
    // その前は 2026-12-04 にオーナーが選んだ「仮想資金による練習で、…」（legal-compliance の案B）
    check('法務の1行: 2文とも一字そのまま（「実際のお金が動かない練習の記録で、実際の証券口座・決済とは一切連携しません。」「このページは特定の銘柄の売買を推奨するものではありません。」）で <p className={s.legal}> の中に1回ずつ',
      /<p className=\{s\.legal\}>\s*<span>実際のお金が動かない練習の記録で、実際の証券口座・決済とは一切連携しません。<\/span>\s*<span>このページは特定の銘柄の売買を推奨するものではありません。<\/span>\s*<\/p>/.test(t)
      && count(t, '実際のお金が動かない練習の記録で、実際の証券口座・決済とは一切連携しません。') === 1 && count(t, 'このページは特定の銘柄の売買を推奨するものではありません。') === 1)
    {
      const state = stripTsComments(read('lib/trade/trade-state.ts'))
      const GONE = ['仮想資金', '仮想の残高', '$100,000']
      const left = GONE.filter(w => t.includes(w) || mod.includes(w) || state.includes(w))
      check('法務の1行: 残高の言葉（「仮想資金」「仮想の残高」「$100,000」）が /trade に残っていない（app/trade/page.tsx・trade.module.css・lib/trade/trade-state.ts）', left.length === 0, left.join(' / '))
    }
    // レビュー S2: 2文目は /review/backfill の法務の注記と同じ文（片方だけ書き換わらないよう、/trade の <span> の中身が backfill の本文に含まれるかで比べる）。
    // 1文目は /trade だけの文なので、上の検査の直書きが照合先。ただし後半「実際の証券口座・決済とは一切連携しません。」は backfill の注記と同じ言い回しなので、そこだけ照らす
    const spans = [.../<p className=\{s\.legal\}>([\s\S]*?)<\/p>/.exec(t)?.[1].matchAll(/<span>([^<]*)<\/span>/g) ?? []].map(m => m[1])
    const backfillText = stripTsComments(read('app/review/backfill/page.tsx')).replace(/\s+/g, '')
    check('法務の1行: 2文目（「…売買を推奨するものではありません。」）は app/review/backfill/page.tsx の法務の注記に一字そのまま含まれる',
      spans.length === 2 && spans[1].length > 20 && backfillText.includes(spans[1]), spans.join(' | '))
    check('法務の1行: 1文目の後半「実際の証券口座・決済とは一切連携しません。」は app/review/backfill/page.tsx の注記と同じ言い回し',
      spans.length === 2 && spans[0].endsWith('実際の証券口座・決済とは一切連携しません。') && backfillText.includes('実際の証券口座・決済とは一切連携しません。'), spans[0] ?? '')
    check(`法務の1行: 12px 以上（${size}px）・--ink-2・薄めない（opacity・aria-hidden・<details が無い）`, size >= 12 && legal.includes('color: var(--ink-2);') && !/opacity/.test(legal) && !/<details|aria-hidden/.test(t))
  }
  check('消した文が残っていない（「なぜそう判断したかを必ず書いてください」「米国の主要取引所（NYSE」・段ラベル・残高の行・「仮想資金」）',
    !t.includes('なぜそう判断したかを必ず書いてください') && !t.includes('米国の主要取引所（NYSE') && !t.includes('<p className="text-caption text-muted">書く</p>') && !t.includes('仮想の残高') && !t.includes('仮想資金'))
  check('株価の行: aria-live="polite" の中・銘柄を選ぶまで出さない（{symbol && (）・前日比は色でなく符号（+／−／±・取れないときは「—」）・数字は株価1つ（チャートを置かない）',
    /<div aria-live="polite">\s*\{symbol && \(\s*<div className=\{s\.quote\}>/.test(t) && t.includes('quote.changePercent == null') && t.includes("{quote.changePercent === 0 ? '±' : quote.changePercent > 0 ? '+' : '−'}")
    && count(t, 'className={s.price}') === 1 && !/<svg|Chart|Sparkline/.test(t))

  // ── 2026-12-10 の出荷S1（残高をなくす・docs/design/no-cash-jp-2026-12-10/PLAN.md）で足した検査 ──
  check('金額: 株価と「株価×株数」は formatPrice(quote.symbol, …)（lib/market/universe-core）で出す。$ を画面で直書きしない（usd( が無い・「概算」が無い）',
    t.includes('<span className={s.price}>{formatPrice(quote.symbol, quote.price)}</span>') && t.includes('\x60株価×株数 ${formatPrice(quote.symbol, sharesNum * quote.price)}\x60')
    && !/\busd\(/.test(t) && !t.includes('概算') && !/\x60\$\$\{/.test(t) && !t.includes("toLocaleString('en-US'"))
  check('売買単位: 株数欄の min・step は lotOf(symbol)（東証 100・米国 1）。銘柄を選び直したとき、株数欄が触られていなければ既定値に入れ直す',
    t.includes('const lot = lotOf(symbol)') && /min=\{lot\}\s*step=\{lot\}\s*value=\{shares\}/.test(t) && t.includes('if (!sharesTouched) setShares(defaultShares(next))')
    && t.includes('setShares(e.target.value); setSharesTouched(true);') && t.includes("useState(defaultShares(handedOver || ''))"))
  check('検索の候補: 「東証」の札は marketOfSymbol(m.symbol) で決める（API が返す market の値を信じない＝m.market を読まない）',
    t.includes("{marketOfSymbol(m.symbol) === 'JP' && <span className=\"ml-auto shrink-0 text-xs text-muted\">東証</span>}") && !/\bm\.market\b/.test(t))
  {
    const source = cssBlock(mod, '.source') ?? ''
    const size = Number(/font-size:\s*(\d+(?:\.\d+)?)px/.exec(source)?.[1] ?? 0)
    check(`株価の出どころと時点（R8）: 株価の行のすぐ下に <p className={s.source}>{quoteSourceNote(quote)}</p> が1つ・12px 以上（${size}px）・--ink-2・薄めない`,
      t.includes('<p className={s.source}>{quoteSourceNote(quote)}</p>') && count(t, 's.source') === 1 && size >= 12 && source.includes('color: var(--ink-2);') && !/opacity/.test(source)
      && t.indexOf('className={s.price}') < t.indexOf('className={s.source}') && t.indexOf('className={s.source}') < t.indexOf('aria-label="あなたの判断"'))
  }
}


function learnChecks() {
  // S-D4（2026-11-17。正は docs/design/home-2026-11-14/SPEC.md §2-E「共通」「S-D4 /learn」・§2-D 8 の持ち越し一覧・§2-G 11）。
  // 見た目の値だけを固定する。タブの構成・文言・字の段階・法務の注記は check-features / check-headings / check-analyze-* が見る。
  // 「無いこと」を見る検査は、状態付き（hover:… / sm:… / disabled:…）のクラスも数える（S-D3 のレビュー W2 と同じ作り）。
  console.log('■ /learn の見た目（S-D4・app/learn/page.tsx と components/analyze/*.tsx）')
  const PAGE = 'app/learn/page.tsx'
  const parts = fs.readdirSync(path.join(ROOT, 'components/analyze')).filter(f => f.endsWith('.tsx')).sort().map(f => `components/analyze/${f}`)
  const files = [PAGE, ...parts]
  const src = new Map(files.map(f => [f, stripTsComments(read(f))] as const))
  const t = src.get(PAGE) ?? ''
  const of = (name: string) => src.get(`components/analyze/${name}.tsx`) ?? ''
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  /** クラス名として現れる回数（bg-card が bg-card-x に当たらない。直前の `:` は除外しない＝hover:bg-card も数える） */
  const countClass = (s: string, cls: string) => (s.match(new RegExp('(?<![\\w-])' + esc(cls) + '(?![\\w-])', 'g')) ?? []).length
  const count = (s: string, sub: string) => s.split(sub).length - 1
  /** const NAME = '…' または const NAME = `…`（1行）の中身。型注釈や改行のあとに来る形（const NAME =\n  '…'）も読む */
  const constOf = (s: string, name: string) => new RegExp('const ' + name + " =\\s*(?:'([^'\\n]*)'|\\x60([^\\x60\\n]*)\\x60)").exec(s)?.slice(1).find(v => v != null) ?? null
  /** ファイルごとの件数を「ファイル名 n」で並べる（FAIL のときの手がかり） */
  const where = (cls: string) => files.map(f => [f, countClass(src.get(f) ?? '', cls)] as const).filter(([, n]) => n > 0).map(([f, n]) => `${f.replace('components/analyze/', '')} ${n}`).join('・')

  check('検査の対象: page.tsx と components/analyze の部品 10 個（部品が増減したらこの節の対象を見直す）', parts.length === 10, parts.map(p => p.replace('components/analyze/', '')).join(', '))

  // 使うクラスの色名・角丸が @theme inline に実在する（無い名前を書くと Tailwind は黙って何も出さない）
  const themeDecl = declarations(cssBlock(stripCssComments(read('app/globals.css')), '@theme inline') ?? '')
  const NEEDED = ['--color-card', '--color-background', '--color-surface', '--color-border', '--color-border-input', '--color-ink', '--color-ink-2', '--color-muted',
    '--color-brand', '--color-brand-strong', '--color-brand-tint', '--color-on-brand', '--color-focus', '--color-danger', '--color-danger-tint', '--color-warning-ink', '--color-warning-tint',
    '--radius-field', '--radius-card']
  const missing = NEEDED.filter(n => !themeDecl.has(n))
  check('/learn が使う色・角丸の名前が @theme inline に実在する（ring-brand・bg-background・border-border-input・rounded-field ほか）', missing.length === 0, missing.join(', '))

  // 面: --card と地の差は 1.10。必ず 1px の輪郭と対（DESIGN.md §6-6・SPEC §2-D 8「線なしの bg-card rounded-card 面」）
  check('面: BAND は bg-card border border-border rounded-card・FACE は ${BAND} p-5 sm:p-6', constOf(t, 'BAND') === 'bg-card border border-border rounded-card' && constOf(t, 'FACE') === '${BAND} p-5 sm:p-6', `${constOf(t, 'BAND')} / ${constOf(t, 'FACE')}`)
  const bare = files.filter(f => countClass(src.get(f) ?? '', 'bg-card') !== count(src.get(f) ?? '', 'bg-card border border-border rounded-card'))
  check('面: bg-card は、どのファイルでも必ず「bg-card border border-border rounded-card」の形（輪郭の無い面・面の色を塗ったチップやボタンが無い）', bare.length === 0, bare.join(', '))
  const bandUses = count(t, '${BAND}') + count(t, '${FACE}') + count(t, 'className={FACE}')
  check('面: page.tsx の面は BAND / FACE から作る（設定帯・ニーズ軸の一覧・候補の一覧・条件の一覧・レポート本文ほか 11 か所＋FACE の定義 1）・bg-card を直書きしない',
    bandUses === 12 && countClass(t, 'bg-card') === 1, `BAND/FACE ${bandUses} か所・bg-card ${countClass(t, 'bg-card')} か所`)
  check('設定帯: 銘柄シンボル・初期資金の面は FACE（輪郭つき）', t.includes('<div className={\x60${FACE} grid grid-cols-1 sm:grid-cols-2 gap-4\x60}>'))
  check('設定帯: ニーズ軸の一覧（radiogroup）は2つとも BAND＋overflow-hidden', count(t, 'role="radiogroup" aria-labelledby="needs-preset-heading" className={\x60${BAND} overflow-hidden\x60}') === 1
    && count(t, 'role="radiogroup" aria-labelledby="screen-preset-heading" className={\x60${BAND} overflow-hidden\x60}') === 1)
  check('設定帯: 読者プロファイル・条件のまとめ・詳細の開閉・指標の表は輪郭つきの面', ['ReaderProfilePanel', 'ConditionSummaryBar', 'DetailsSection', 'MetricStrip'].every(n => of(n).includes('className="bg-card border border-border rounded-card ')))
  const OLD = ['rounded-xl', 'rounded-lg', 'rounded-md', 'bg-panel', 'bg-accent', 'text-on-accent', 'shadow-xl', 'hover:bg-border']
  const old = OLD.filter(c => files.some(f => countClass(src.get(f) ?? '', c) > 0))
  check('旧い形（rounded-xl / rounded-lg / rounded-md / bg-panel / bg-accent / shadow-xl / hover:bg-border）が残っていない', old.length === 0, old.map(c => `${c}: ${where(c)}`).join(' | '))
  check('等幅書体（font-mono）を使わない（DESIGN.md §5-2。初期資金の欄・ティッカー・表の数字は Geist＋tabular-nums）', where('font-mono') === '', where('font-mono'))

  // 帯の中の行・表の左右の余白は FACE と同じ 20px／24px（文字の左端を1本に保つ）
  const OLD_INSET = ['px-4', 'mx-4', '-mx-4', 'pr-4', 'pl-4', 'p-4'] // レビュー S2（2026-11-17）: p-4・pl-4 も数える
  const inset = OLD_INSET.filter(c => countClass(t, c) > 0)
  check('余白: page.tsx に旧い左右の余白（px-4 / mx-4 / -mx-4 / pr-4 / pl-4 / p-4）が残っていない（行は mx-5 sm:mx-6・面は p-5 sm:p-6）', inset.length === 0 && constOf(t, 'SETTINGS_ROW_WRAP') === 'mx-5 sm:mx-6 border-t border-border first:border-t-0', inset.join(', '))
  const partInset = parts.map(f => [f, OLD_INSET.reduce((n, c) => n + countClass(src.get(f) ?? '', c), 0)] as const).filter(([, n]) => n > 0)
  check('余白: 部品に残る 16px の余白（px-4 ほか）はタブ（ModeScopeBar）と「削除」ボタン（ProConditionPicker）の2つだけ＝面や行の余白ではない',
    JSON.stringify(partInset) === JSON.stringify([['components/analyze/ModeScopeBar.tsx', 1], ['components/analyze/ProConditionPicker.tsx', 1]]), JSON.stringify(partInset))
  check('誤りの帯: RESULT_ERROR は bg-danger-tint rounded-card px-5 py-3 sm:px-6 text-small text-danger（左右の余白は面と同じ・色は変えていない）',
    constOf(t, 'RESULT_ERROR') === 'bg-danger-tint rounded-card px-5 py-3 sm:px-6 text-small text-danger', constOf(t, 'RESULT_ERROR') ?? '無い')

  // 内訳の3列の表（レビュー W1）: 文字の左端をそろえるのは1列目だけ。2・3列目は列の間を詰め、幅 360px で「実測: …」が折れにくいようにする
  {
    const m = of('MetricStrip')
    const gate = m.slice(m.indexOf('{gateBreakdown.map('))
    check('内訳の表（MetricStrip）: 1列目は py-3 pl-5 sm:pl-6（右の余白なし）・2列目は px-3 py-3・3列目は py-3 pr-5 sm:pr-6（左の余白なし）。whitespace-nowrap で幅を押し広げない',
      gate.includes('<th scope="row" className="py-3 pl-5 sm:pl-6 text-left align-top font-normal text-ink-2">')
      && gate.includes('<td className="px-3 py-3 text-right align-top tabular-nums text-muted">')
      && gate.includes('<td className="py-3 pr-5 sm:pr-6 text-right align-top">')
      && countClass(gate, 'px-5') === 0 && countClass(gate, 'sm:px-6') === 0)
  }

  // font-mono を外した所の数字は tabular-nums（桁の幅をそろえる）で残す（レビュー S2）
  {
    const m = of('MetricStrip')
    const e = of('ExecutionPlanCard')
    const lost = [
      ['MetricStrip: 指標の値の td', m.includes('<td className="px-5 py-3 sm:px-6 text-right align-top tabular-nums">')],
      ['MetricStrip: 内訳の実測の td', m.includes('<td className="px-3 py-3 text-right align-top tabular-nums text-muted">')],
      ['MetricStrip: tabular-nums は2か所', countClass(m, 'tabular-nums') === 2],
      ['ExecutionPlanCard: 値の td', e.includes("className={\x60px-5 sm:px-6 text-right align-top tabular-nums ${f.sub ? 'pt-3' : 'py-3'}\x60}")],
      ['ExecutionPlanCard: 補足の p', e.includes('<p className="[contain:inline-size] text-caption text-muted tabular-nums">')],
      ['ExecutionPlanCard: 往復の li', e.includes('<li key={i} className="mx-5 sm:mx-6 border-t border-border py-3 text-small text-ink-2 tabular-nums first:border-t-0">')],
      ['page.tsx: 候補の順位', t.includes('<span className="w-5 shrink-0 text-small text-muted tabular-nums">{i + 1}</span>')],
      ['page.tsx: ゲート内訳の li', t.includes('<li key={i} className="text-sm text-ink-2 tabular-nums leading-relaxed">')],
      ['page.tsx: 引用元の番号', t.includes('<span className="text-muted tabular-nums">[{s.id}]</span>')],
      ['page.tsx: tabular-nums は8か所', countClass(t, 'tabular-nums') === 8],
    ].filter(([, ok]) => !ok).map(([label]) => label)
    check('数字: font-mono を外した所（指標の値・内訳の実測・成績の値と補足・往復の行・候補の順位・ゲート内訳・引用元の番号）に tabular-nums が残っている', lost.length === 0, lost.join('・'))
  }

  // ボタン: 3つともピル。白い塗り（bg-brand）は BUTTON_PRIMARY の1か所だけ（どれを主にするかは画面の状態で1つに決まる）
  const BASE = constOf(t, 'BUTTON_BASE') ?? ''
  check('ボタン: BUTTON_BASE は rounded-full（rounded-card でない）・min-h-12・キーボードの枠', BASE.split(' ').includes('rounded-full') && !BASE.includes('rounded-card') && BASE.split(' ').includes('min-h-12')
    && BASE.includes('focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'), BASE)
  check('主ボタン: BUTTON_PRIMARY は ${BUTTON_BASE} bg-brand text-on-brand hover:bg-brand-strong active:translate-y-px', constOf(t, 'BUTTON_PRIMARY') === '${BUTTON_BASE} bg-brand text-on-brand hover:bg-brand-strong active:translate-y-px', constOf(t, 'BUTTON_PRIMARY') ?? '無い')
  check('副ボタン: BUTTON_SECONDARY は ${BUTTON_BASE} border border-border-input bg-transparent text-ink hover:border-ink hover:bg-surface', constOf(t, 'BUTTON_SECONDARY') === '${BUTTON_BASE} border border-border-input bg-transparent text-ink hover:border-ink hover:bg-surface', constOf(t, 'BUTTON_SECONDARY') ?? '無い')
  check('押せないボタン: BUTTON_DISABLED は ${BUTTON_BASE} bg-surface text-muted border border-border cursor-not-allowed', constOf(t, 'BUTTON_DISABLED') === '${BUTTON_BASE} bg-surface text-muted border border-border cursor-not-allowed', constOf(t, 'BUTTON_DISABLED') ?? '無い')
  const fills = files.map(f => [f, countClass(src.get(f) ?? '', 'bg-brand') + countClass(src.get(f) ?? '', 'text-on-brand')] as const).filter(([, n]) => n > 0)
  check('白い塗り（bg-brand / text-on-brand）は page.tsx の BUTTON_PRIMARY の1か所だけ（チップ・札・部品は塗らない）', JSON.stringify(fills) === JSON.stringify([[PAGE, 2]]) && count(t, 'bg-brand text-on-brand') === 1, JSON.stringify(fills))
  const pills = files.map(f => [f, countClass(src.get(f) ?? '', 'rounded-full')] as const).filter(([, n]) => n > 0)
  check('ピル（rounded-full）は押せるボタンだけ: page.tsx の BUTTON_BASE と ProConditionPicker の「削除」。札・チップ・MetricStrip・ExecutionPlanCard に無い（SPEC §2-G 11）',
    JSON.stringify(pills) === JSON.stringify([[PAGE, 1], ['components/analyze/ProConditionPicker.tsx', 1]]), JSON.stringify(pills))
  // 2026-11-23 オーナー決定: 条件の行を外す「削除」は赤にしない（「＋ 条件を追加」で入れ直せる・保存した記録は消さない）。
  // 赤（--danger）は入力の誤りと元に戻せない操作だけ（DESIGN.md §5-1・§6-1）。/learn に元に戻せない操作は無い
  const removeCls = constOf(of('ProConditionPicker'), 'removeButtonClass') ?? ''
  check('「削除」ボタン: 副ボタンの形（rounded-full border border-border-input bg-transparent … hover:border-ink hover:bg-surface）・文字は --ink（副ボタンと同じ）',
    removeCls === 'min-h-11 rounded-full border border-border-input bg-transparent px-4 text-small font-semibold text-ink transition-colors hover:border-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2', removeCls || '無い')
  check('「削除」ボタン: removeButtonClass に赤（-danger。hover: などの状態付きも）が無く、「削除」の2か所とも removeButtonClass を使う',
    removeCls !== '' && !/danger/.test(removeCls) && count(of('ProConditionPicker'), 'className={removeButtonClass}') === 2, `${removeCls || '無い'}・使う所 ${count(of('ProConditionPicker'), 'className={removeButtonClass}')}`)
  {
    // 接頭辞（text / bg / border / ring …）も状態付き（hover:text-danger）も限定せずに数える（/trade・backfill の検査と同じ作り）
    const DANGER = /(?<![\w])[a-z-]*-danger(?:-tint)?(?![\w-])/g
    const reds = files.map(f => [f, ((src.get(f) ?? '').match(DANGER) ?? []).length] as const).filter(([, n]) => n > 0)
    check('赤（-danger）は page.tsx の3か所だけ: 誤りの帯 RESULT_ERROR（bg-danger-tint・text-danger）とプロ条件の入力の誤りの文。components/analyze の部品には1つも無い',
      JSON.stringify(reds) === JSON.stringify([[PAGE, 3]]), JSON.stringify(reds))
    check('赤の使い先: RESULT_ERROR は role="alert" の失敗の知らせ3か所だけ・入力の誤りの文は {proCondition.error} を出す <p className="text-small text-danger max-w-[42rem]"> の1か所',
      count(t, 'className={RESULT_ERROR}') === 3 && count(t, '<div role="alert" className={RESULT_ERROR}>') === 3 && count(t, 'RESULT_ERROR') === 4
      && /\{'error' in proCondition && \(\s*<p className="text-small text-danger max-w-\[42rem\]">\s*\{proCondition\.error\}\s*<\/p>/.test(t),
      `RESULT_ERROR ${count(t, 'RESULT_ERROR')}・role=alert ${count(t, '<div role="alert" className={RESULT_ERROR}>')}`)
  }

  // 選択チップ（5か所）: 選択中は --brand の輪郭＋内側の ring、それ以外は面を塗らずホバーで輪郭が --ink
  const SEL = 'border-brand ring-1 ring-inset ring-brand bg-brand-tint text-brand'
  const IDLE = 'border-border-input bg-transparent text-ink hover:border-ink'
  const chipHosts: [string, string, string][] = [[PAGE, t, 'settingsChipClass'], ['InvestorModelPicker', of('InvestorModelPicker'), 'chipClass'], ['ProConditionPicker', of('ProConditionPicker'), 'chipClass'], ['ReaderProfilePanel', of('ReaderProfilePanel'), 'chipClass']]
  for (const [label, s, fn] of chipHosts) {
    const body = new RegExp('const ' + fn + ' = \\(selected: boolean\\) =>\\s*\\x60([^\\x60]*)\\x60').exec(s)?.[1] ?? ''
    check(`チップ（${label.replace('app/learn/', '')}）: CHIP_SELECTED は ${SEL}・CHIP_IDLE は ${IDLE}・${fn} は rounded-field border ＋ selected ? CHIP_SELECTED : CHIP_IDLE`,
      constOf(s, 'CHIP_SELECTED') === SEL && constOf(s, 'CHIP_IDLE') === IDLE && body.includes(' rounded-field border ') && /\$\{\s*selected \? CHIP_SELECTED : CHIP_IDLE\s*\}/.test(body), `${constOf(s, 'CHIP_SELECTED')} / ${constOf(s, 'CHIP_IDLE')}`)
  }
  const msb = of('ModeScopeBar')
  const chipGroup = msb.slice(msb.indexOf('function ChipGroup'), msb.indexOf('export interface ModeScopeBarProps'))
  check('チップ（ModeScopeBar の対象範囲）: aria-pressed={selected}・選択中 / それ以外 / 押せない（border-border bg-surface text-muted）の3つの形',
    chipGroup.includes('aria-pressed={selected}') && chipGroup.includes(`? '${SEL}'`) && chipGroup.includes(`: '${IDLE}'`) && chipGroup.includes("? 'border-border bg-surface text-muted cursor-not-allowed'") && chipGroup.includes('min-h-11 rounded-field border '))
  const oldChip = files.filter(f => /bg-brand-tint text-brand/.test((src.get(f) ?? '').replace(new RegExp(esc(SEL), 'g'), '')) || (src.get(f) ?? '').includes('text-ink hover:bg-surface'))
  check('チップ: 旧い形（ring の無い選択中・面を塗った「bg-card text-ink hover:bg-surface」）がどのファイルにも無い', oldChip.length === 0, oldChip.join(', '))
  const tabGroup = msb.slice(msb.indexOf('function TabGroup'), msb.indexOf('function ChipGroup'))
  check('タブ（ModeScopeBar のモード）: 現状のまま＝現在のタブは border-brand text-ink font-semibold の下線 2px・面も ring も持たない',
    tabGroup.includes('border-b-2') && tabGroup.includes("? 'border-brand text-ink font-semibold'") && countClass(tabGroup, 'ring-1') === 0 && countClass(tabGroup, 'bg-brand-tint') === 0 && countClass(tabGroup, 'rounded-field') === 0)

  // 札: 角丸 6px。無彩色は面を塗らず --border の輪郭、注意は --warning-tint の面
  const ms = of('MetricStrip')
  check('札（MetricStrip）: PILL は inline-block rounded-field px-2.5 text-small font-semibold whitespace-nowrap・PILL_NEUTRAL は ${PILL} border border-border bg-transparent text-ink・PILL_WARNING は ${PILL} bg-warning-tint text-warning-ink',
    constOf(ms, 'PILL') === 'inline-block rounded-field px-2.5 text-small font-semibold whitespace-nowrap' && constOf(ms, 'PILL_NEUTRAL') === '${PILL} border border-border bg-transparent text-ink' && constOf(ms, 'PILL_WARNING') === '${PILL} bg-warning-tint text-warning-ink',
    `${constOf(ms, 'PILL')} / ${constOf(ms, 'PILL_NEUTRAL')} / ${constOf(ms, 'PILL_WARNING')}`)
  check('札（ExecutionPlanCard）: PILL_NEUTRAL は inline-block rounded-field px-2.5 text-small font-semibold whitespace-nowrap border border-border bg-transparent text-ink',
    constOf(of('ExecutionPlanCard'), 'PILL_NEUTRAL') === 'inline-block rounded-field px-2.5 text-small font-semibold whitespace-nowrap border border-border bg-transparent text-ink', constOf(of('ExecutionPlanCard'), 'PILL_NEUTRAL') ?? '無い')
  check('札（page.tsx）: 「不成立」は TAG_WARNING（rounded-field bg-warning-tint … text-warning-ink）・透明性のタグは TAG_NEUTRAL（rounded-field border border-border bg-transparent・bg-surface を塗らない）',
    constOf(t, 'TAG_WARNING') === 'rounded-field bg-warning-tint px-2.5 font-semibold text-warning-ink' && constOf(t, 'TAG_NEUTRAL') === 'rounded-field border border-border bg-transparent px-2 py-0.5 text-caption text-ink-2'
    && t.includes('<span className={TAG_WARNING}>不成立</span>') && t.includes('<span key={i} className={TAG_NEUTRAL}>'), `${constOf(t, 'TAG_WARNING')} / ${constOf(t, 'TAG_NEUTRAL')}`)

  // 入力欄: /trade と同じ形（面は地の色・輪郭は 3:1 以上の --border-input。--border は 1.55 で部品の輪郭に足りない＝SPEC §2-D 8）
  const FIELD_SHAPE = 'placeholder:text-muted hover:border-ink focus:border-ink focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'
  check('入力欄: FIELD は rounded-field bg-background border border-border-input px-3 py-2 text-body text-ink ＋ホバー・フォーカスで輪郭 --ink ＋キーボードの枠',
    constOf(t, 'FIELD') === `rounded-field bg-background border border-border-input px-3 py-2 text-body text-ink ${FIELD_SHAPE}`, constOf(t, 'FIELD') ?? '無い')
  check('入力欄: 銘柄シンボルは w-full ＋ FIELD・初期資金は w-full tabular-nums ＋ FIELD（等幅書体でなく桁ぞろえの数字）',
    count(t, 'className={\x60w-full ${FIELD}\x60}') === 1 && count(t, 'className={\x60w-full tabular-nums ${FIELD}\x60}') === 1 && /type="number" min="1000" step="1000"\s*value=\{capital\}\s*onChange=\{[^\n]*\}\s*className=\{\x60w-full tabular-nums \$\{FIELD\}\x60\}/.test(t))
  check('入力欄: page.tsx の <input> は5つ（文字の欄2つ＋ラジオ3つ）のまま＝S-D4 で欄を足していない', count(t, '<input') === 5 && count(t, 'type="radio"') === 3 && count(t, '<textarea') === 0 && count(t, '<select') === 0, `input ${count(t, '<input')}・radio ${count(t, 'type="radio"')}`)
  check('入力欄（ProConditionPicker）: fieldClass も同じ形（rounded-field bg-background border border-border-input … tabular-nums ＋ホバー・フォーカス・枠）',
    constOf(of('ProConditionPicker'), 'fieldClass') === `rounded-field bg-background border border-border-input px-3 py-2 text-body text-ink tabular-nums ${FIELD_SHAPE}`, constOf(of('ProConditionPicker'), 'fieldClass') ?? '無い')

  const alpha = files.filter(f => /(?:bg|text|border|ring|outline|shadow|fill|stroke|decoration)-[^\s'"\x60]+\/\d|opacity-[\d\[]|backdrop-/.test(src.get(f) ?? ''))
  check('半透明の重ね（opacity-・色/数字）と backdrop を /learn に持ち込んでいない（R11）', alpha.length === 0, alpha.join(', '))
}

function reviewChecks() {
  // S-D5（2026-11-17。正は docs/design/home-2026-11-14/SPEC.md §2-E「共通」「S-D5 /review」「図の点検」・§2-D 8 の持ち越し一覧）。
  // 見た目の値だけを固定する。節の並び・文言・字の段階・法務の注記・点の計算は check-review* / check-headings が見る。
  // 「無いこと」を見る検査は、状態付き（hover:… / sm:… / disabled:…）のクラスも数える（S-D3 のレビュー W2 と同じ作り）。
  console.log('■ /review の見た目（S-D5・app/review/**・components/review-report/**・components/habits/HabitSummary.tsx）')
  const PAGE = 'app/review/page.tsx'
  const REC = 'app/review/[recordId]/page.tsx'
  const BF = 'app/review/backfill/page.tsx'
  const HAB = 'components/habits/HabitSummary.tsx'
  const RR = 'components/review-report/'
  const parts = walkFiles(['components/review-report'], /\.tsx?$/).map(rel).sort()
  const files = [PAGE, REC, BF, HAB, ...parts]
  const src = new Map(files.map(f => [f, stripTsComments(read(f))] as const))
  const of = (f: string) => src.get(f) ?? ''
  const t = of(PAGE), rec = of(REC), bf = of(BF), hab = of(HAB)
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  /** クラス名として現れる回数（bg-card が bg-card-x に当たらない。直前の `:` は除外しない＝hover:bg-card も数える） */
  const countClass = (s: string, cls: string) => (s.match(new RegExp('(?<![\\w-])' + esc(cls) + '(?![\\w-])', 'g')) ?? []).length
  const count = (s: string, sub: string) => s.split(sub).length - 1
  /** const NAME = '…'（1行）の中身 */
  const constOf = (s: string, name: string) => new RegExp('const ' + name + " = '([^'\\n]*)'").exec(s)?.[1] ?? null
  const short = (f: string) => f.replace(RR, '').replace('app/review/', 'review/').replace('components/habits/', '')
  /** ファイルごとの件数（0 件のファイルは載せない）。期待との突き合わせと FAIL のときの手がかりに使う */
  const tally = (cls: string) => files.map(f => [short(f), countClass(of(f), cls)] as const).filter(([, n]) => n > 0)
  const where = (cls: string) => tally(cls).map(([f, n]) => `${f} ${n}`).join('・')
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

  check('検査の対象: app/review の3画面・HabitSummary・components/review-report の 17 ファイル（部品 9・補助 2・図 6。増減したらこの節の対象を見直す）',
    parts.length === 17 && [PAGE, REC, BF, HAB].every(exists), parts.map(short).join(', '))
  // この節の対象は固定の3ファイル（PAGE・REC・BF）。app/review に画面や部品が増えたら、ここで落ちて対象への入れ忘れに気づく（レビュー S3・2026-11-17）
  const reviewTsx = walkFiles(['app/review'], /\.tsx$/).map(rel).sort()
  check('検査の対象: app/review 配下の .tsx は page.tsx・[recordId]/page.tsx・backfill/page.tsx の3つだけ（増減したら、この節の対象のリストを直す）',
    same(reviewTsx, [PAGE, REC, BF].sort()), reviewTsx.join(', '))

  // 使うクラスの色名・角丸が @theme inline に実在する（無い名前を書くと Tailwind は黙って何も出さない）
  const themeDecl = declarations(cssBlock(stripCssComments(read('app/globals.css')), '@theme inline') ?? '')
  const NEEDED = ['--color-card', '--color-background', '--color-surface', '--color-border', '--color-border-input', '--color-ink', '--color-ink-2', '--color-muted',
    '--color-brand', '--color-brand-strong', '--color-brand-tint', '--color-on-brand', '--color-focus', '--color-danger', '--color-warning-ink', '--color-warning-tint',
    '--radius-field', '--radius-card']
  const missing = NEEDED.filter(n => !themeDecl.has(n))
  check('/review が使う色・角丸の名前が @theme inline に実在する（ring-brand・bg-background・border-border-input・rounded-field ほか）', missing.length === 0, missing.join(', '))

  // 面: --card と地の差は 1.10。必ず 1px の輪郭と対（DESIGN.md §6-6・SPEC §2-D 8「線なしの bg-card rounded-card 面」）
  // 面の書き方は3通りだけ（並びが違うだけで同じ4クラス）。それ以外の bg-card は下の「例外」に名前で挙げたものだけ
  const FACE_FORMS = ['bg-card border border-border rounded-card', 'bg-card rounded-card border border-border', 'rounded-card bg-card border border-border']
  const faces = (s: string) => FACE_FORMS.reduce((n, f) => n + count(s, f), 0)
  const bare = files.map(f => [short(f), countClass(of(f), 'bg-card') - faces(of(f))] as const).filter(([, n]) => n !== 0)
  check('面: bg-card は必ず「bg-card＋border border-border＋rounded-card」の組。例外は /review のレールの丸印（線を隠す下地）と LuckQuadrant のマス（縁は edge で足す）の2つだけ',
    same(bare, [['review/page.tsx', 1], ['LuckQuadrant.tsx', 1]]) && t.includes('rounded-full border-2 border-brand bg-card" />'), JSON.stringify(bare))
  // 2026-12-10（出荷S1）: 残高の4つの数字の行（<dl>）を消したので、/review の面は 7 → 6
  check('面: /review は 6 つ（骨組み・未ログイン・空の状態・記録の一覧・記録上の持ち株の表・やり直す）とも輪郭つき。[recordId] は 6 つ・backfill は FACE と未ログインの 2 つ・HabitSummary は dl と ul の 2 つ',
    faces(t) === 6 && faces(rec) === 6 && faces(bf) === 2 && faces(hab) === 2, `${faces(t)} / ${faces(rec)} / ${faces(bf)} / ${faces(hab)}`)
  // レビュー S2（2026-11-17）: [recordId] だけ余白を変えていないのは意図。凍結が解けて部品側を直すときは、この検査と一緒に px-5 sm:px-6 へ動かす
  check('面: [recordId] の未ログイン以外の5面（読み込み中・書いたことのカード・売るときに書いたこと・言ったこと vs やったこと・起きたことの頻度）は px-4 のまま＝同じ画面に並ぶ凍結中の PremiseChain・PrimarySources（px-4）と文字の左端をそろえるため。p-5 / px-5 にしない',
    count(rec, 'bg-card rounded-card border border-border') === 5 && (rec.match(/className="bg-card rounded-card border border-border (?:[^"]* )?px-4[ "]/g) ?? []).length === 5
    && countClass(rec, 'px-4') === 5 && countClass(rec, 'px-5') === 1 && countClass(rec, 'p-5') === 1
    && stripTsComments(read('components/review/PremiseChain.tsx')).includes('<ol className="bg-card rounded-card border border-border px-4 py-4">')
    && stripTsComments(read('components/review/PrimarySources.tsx')).includes('<div className="bg-card rounded-card border border-border px-4 py-3 space-y-3">'),
    `px-4 ${countClass(rec, 'px-4')}・px-5 ${countClass(rec, 'px-5')}・p-5 ${countClass(rec, 'p-5')}`)
  // 2026-12-10（出荷S1）: 残高の行（<dl className="… px-5 py-3 sm:px-6 min-h-14 …">）は消したので、無いことを見る
  check('面: /review の面の余白は p-5 sm:p-6（未ログイン・空の状態・記録の一覧・やり直す）・行の帯は左右だけ 20px／24px（mx-5 sm:mx-6）。旧い px-4 py-5 / px-4 py-4 / mx-4 が無い・残高の行（<dl>）は無い',
    count(t, 'bg-card border border-border rounded-card p-5 sm:p-6') === 4 && !t.includes('<dl className="bg-card')
    && t.includes('<li key={i} className="mx-5 sm:mx-6 border-t border-border first:border-t-0 min-h-14 ') && countClass(t, 'mx-4') === 0 && countClass(t, 'p-4') === 0 && !/px-4 py-[45]/.test(t))
  check('表（/review の保有）: 文字の左端・右端を面にそろえる＝1列目だけ pl-5 … sm:pl-6・最後の列だけ pr-5 … sm:pr-6（見出し行と本体の両方）。見出し行の bg-surface は現状のまま',
    t.includes('<th className="text-left pl-5 pr-4 py-2 sm:pl-6 font-normal whitespace-nowrap">銘柄</th>') && t.includes('<th className="text-right pl-4 pr-5 py-2 sm:pr-6 font-normal whitespace-nowrap">増減</th>')
    && t.includes('<td className="pl-5 pr-4 py-3 sm:pl-6 min-w-[10rem]">') && t.includes('<td className="pl-4 pr-5 py-3 sm:pr-6 text-right tabular-nums">') && t.includes('<tr className="bg-surface text-muted">'))
  check('HabitSummary: dl と ul は bg-card border border-border rounded-card px-5 sm:px-6（線なしの面が無い）',
    hab.includes('<dl className="bg-card border border-border rounded-card px-5 sm:px-6">') && hab.includes('<ul className="bg-card border border-border rounded-card px-5 sm:px-6">'))

  const OLD = ['rounded-xl', 'rounded-lg', 'rounded-md', 'bg-panel', 'bg-accent', 'text-on-accent', 'shadow-xl', 'hover:bg-border', 'focus:outline-none', 'focus:border-brand']
  const old = OLD.filter(c => tally(c).length > 0)
  check('旧い形（rounded-xl / rounded-lg / rounded-md / bg-panel / bg-accent / text-on-accent / shadow-xl / hover:bg-border / focus:outline-none / focus:border-brand）が残っていない', old.length === 0, old.map(c => `${c}: ${where(c)}`).join(' | '))
  check('等幅書体（font-mono）を使わない（DESIGN.md §5-2）。backfill の銘柄コードは font-semibold text-ink tabular-nums', where('font-mono') === '' && bf.includes('<span className="font-semibold text-ink tabular-nums">{t.symbol}</span>'), where('font-mono'))

  // 白い塗り（bg-brand）は主ボタンだけ: /review 2（「過去の取引を入れる」＋未ログインのログイン。同時には出ない）・[recordId] 1（未ログイン）・backfill 2（未ログイン＋送るボタン。同時には出ない）
  check('白い塗り（bg-brand / text-on-brand）は主ボタンだけ: /review 2・[recordId] 1・backfill 2。部品（review-report・HabitSummary）は塗らない',
    same(tally('bg-brand'), [['review/page.tsx', 2], ['review/[recordId]/page.tsx', 1], ['review/backfill/page.tsx', 2]]) && same(tally('text-on-brand'), tally('bg-brand')), `${where('bg-brand')} ／ ${where('text-on-brand')}`)
  const lead = /<Link\s+href="\/review\/backfill"\s+className="([^"]*)"\s*>\s*過去の取引を入れる/.exec(t)?.[1] ?? ''
  check('主ボタン（/review「過去の取引を入れる」）: h-14 rounded-full・bg-brand text-on-brand・hover:bg-brand-strong active:translate-y-px・キーボードの枠（rounded-card でない）',
    lead === 'inline-flex h-14 w-full sm:w-auto items-center justify-center rounded-full bg-brand px-8 text-body font-semibold text-on-brand transition-colors hover:bg-brand-strong active:translate-y-px focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2', lead)
  const LOGIN = '<LoginLink className="inline-flex h-12 items-center justify-center rounded-full bg-brand px-5 text-body font-semibold text-on-brand transition-colors hover:bg-brand-strong active:translate-y-px focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2">'
  check('未ログインのログイン（/review・[recordId]）: h-12 のピル・主ボタンの形', count(t, LOGIN) === 1 && count(rec, LOGIN) === 1)
  check('副ボタン（/review）: 空の状態の /trade は h-12 rounded-full border border-border-input bg-transparent … hover:border-ink hover:bg-surface',
    /href="\/trade"\s+className="inline-flex h-12 items-center justify-center rounded-full border border-border-input bg-transparent px-5 text-body font-semibold text-ink transition-colors hover:border-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"/.test(t))
  check('副ボタン（/review「記録をすべて消す」）: 同じ副ボタンの形・文字は --danger のまま（この画面で唯一の赤いボタン）',
    t.includes('className="shrink-0 whitespace-nowrap h-11 rounded-full border border-border-input bg-transparent px-4 text-small font-semibold text-danger transition-colors hover:border-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"'))
  check('ピル（rounded-full）は押せるボタンと丸印だけ: /review 5（主2・副2・レールの丸印）・[recordId] 1・backfill 2・LuckQuadrant 1（マスの中の丸）。札はピルにしない',
    same(tally('rounded-full'), [['review/page.tsx', 5], ['review/[recordId]/page.tsx', 1], ['review/backfill/page.tsx', 2], ['LuckQuadrant.tsx', 1]]), where('rounded-full'))

  // 札: 角丸 6px。無彩色は面を塗らず --border の輪郭（R11: 半透明の面 --surface の上に文字を置かない）
  const TAG = 'rounded-field border border-border px-2 text-caption text-ink'
  check('札（/review の日付レール）: 「実際の取引の記録」「この回」は rounded-field border border-border … text-caption text-ink（bg-surface・rounded-full でない）',
    count(t, `<span className="${TAG}">`) === 2 && t.includes(`<span className="${TAG}">実際の取引の記録</span>`) && t.includes(`{flagged && <span className="${TAG}">この回</span>}`))
  check('札（[recordId]）: 出どころ・株数の2つも同じ形',
    count(rec, TAG) === 2 && rec.includes(`<span className="${TAG}">{record.source === 'past' ? '実際の取引の記録' : '練習場の売買'}</span>`) && rec.includes(`<span className="${TAG} tabular-nums">`))
  check('[recordId] の BADGE: rounded-field border border-border … text-caption text-ink（bg-surface を外した＝R11・rounded-card でない）',
    rec.includes('<span className="max-w-full sm:max-w-[22rem] rounded-field border border-border px-3 py-1 text-caption text-ink">{BADGE}</span>'))
  // --surface（半透明）が残ってよい所を名前で固定する: 骨組み・表の見出し行・面の中の副ボタンのホバー・押せないボタン
  check('bg-surface が残るのは /review 5（骨組みの棒2・表の見出し行1・副ボタンのホバー2）と backfill 1（押せない送るボタン）だけ。[recordId]・HabitSummary・review-report の部品には無い',
    same(tally('bg-surface'), [['review/page.tsx', 5], ['review/backfill/page.tsx', 1]]) && count(t, 'rounded-field bg-surface" />') === 2 && count(t, 'hover:border-ink hover:bg-surface') === 2 && bf.includes('disabled:bg-surface'), where('bg-surface'))

  // レポートの部品
  const toc = of(RR + 'ReportToc.tsx')
  check('ReportToc: 札のホバーは線を --ink に（hover:border-ink・面を塗らない）。PC は線を透明で持ち md:hover:border-ink（md:border-0 で線ごと消さない）',
    toc.includes('className="flex items-baseline gap-2 whitespace-nowrap rounded-field border border-border px-3 py-1.5 text-small text-ink hover:border-ink md:border-transparent md:px-2 md:whitespace-normal md:hover:border-ink"')
    && countClass(toc, 'md:border-0') === 0)
  const lq = of(RR + 'LuckQuadrant.tsx')
  check('LuckQuadrant: 4マスとも rounded-card bg-card＋縁（段で面の色を変えない）。「運」（QUADRANT_EMPHASIS）だけ border-2 border-ink・ほかは border border-border',
    lq.includes('<div className={\x60rounded-card bg-card ${edge} p-3 space-y-2 min-w-0\x60} data-report-quadrant={k}>') && lq.includes("const edge = emphasis ? 'border-2 border-ink' : 'border border-border'")
    && lq.includes('const emphasis = k === QUADRANT_EMPHASIS') && !/\bground\b/.test(lq) && countClass(lq, 'border-2') === 1)
  {
    // ホームの4マス（components/entry/home.module.css）と同じ値であること。ホーム側は読むだけ（値の正は check-entry）
    const home = stripCssComments(read('components/entry/home.module.css'))
    const cell = declarations(cssBlock(home, '.quadCell') ?? '')
    // .quadLuck は1行の規則（{ … } が同じ行）なので cssBlock でなく正規表現で読む
    const luck = /\.quadLuck\s*\{\s*border:\s*([^;}]+);\s*\}/.exec(home)?.[1].trim()
    check('LuckQuadrant とホームの4マスがそろっている: .quadCell は面 var(--card)・線 1px solid var(--border)・角丸 var(--r-card)（＝20px。Tailwind 側の --radius-card も 20px）、.quadLuck は 2px solid var(--ink)',
      cell.get('background') === 'var(--card)' && cell.get('border') === '1px solid var(--border)' && cell.get('border-radius') === 'var(--r-card)' && luck === '2px solid var(--ink)'
      && /--r-card:\s*20px/.test(home) && themeDecl.get('--radius-card') === '20px',
      `${cell.get('background')} / ${cell.get('border')} / ${cell.get('border-radius')} / ${luck} / --radius-card ${themeDecl.get('--radius-card')}`)
  }
  const TILE = 'className="rounded-card border border-border px-3 py-2 min-w-0"'
  check('SimilarScenes・EarningsScenes: 3つの数の札は面を塗らず --border の輪郭だけ（2つの部品で同じ class）',
    of(RR + 'SimilarScenes.tsx').includes(`${TILE} data-similar-count={k}`) && of(RR + 'EarningsScenes.tsx').includes(`${TILE} data-earnings-count={k}`))

  // 図: 系列色・棒・レーダー・材料の塗り分けは S-D5 で触らない（SPEC §2-E「CompletenessBars・DivergingBars・Radar・MATERIAL_FILL 不変」）。
  // 比べる相手は固定の blob（S-D4 のコミット 8c0b4e0 の時点。HEAD と比べるとコミット後は自分自身と比べることになる）。
  // 図を意図して直すスライスでは、この表を新しい blob に差し替える（git hash-object <path>）
  {
    const FROZEN: Record<string, string> = {
      'components/review-report/charts/CompletenessBars.tsx': 'acefcfb5d65950b76f4ca6bd59d07721ab88dda5',
      'components/review-report/charts/DivergingBars.tsx': 'b29ecd594292e859e47ee9da9ec0fd211996b88b',
      'components/review-report/charts/Radar.tsx': '034658f023d08dfc8f2942423144f02a0f5b13af',
      'components/review-report/charts/ScoreLine.tsx': 'ea0ac2c39a2716524ce513dae8fb4b7addf35470',
      'components/review-report/charts/MonthBars.tsx': 'a37dd6c69355d331621b01d2c54ece43ad310cfc',
      'components/review-report/charts/Donut.tsx': '8ac4ca35686e224f5821084d090a49af8e173c10',
      'components/review-report/palette.ts': 'ecca342da2784173eddce1a7cff5cba13f671f07',
    }
    const changed = Object.entries(FROZEN).filter(([f, blob]) => {
      const r = spawnSync('git', ['hash-object', '--', f], { cwd: ROOT, encoding: 'utf8' })
      return r.status !== 0 || r.stdout.trim() !== blob
    }).map(([f]) => short(f))
    check('図の部品 6 つ（CompletenessBars・DivergingBars・Radar・ScoreLine・MonthBars・Donut）と palette.ts（MATERIAL_FILL）は S-D4 の時点（8c0b4e0）から無変更', changed.length === 0, changed.join(', '))
    const sl = of(RR + 'charts/ScoreLine.tsx'), rd = of(RR + 'charts/Radar.tsx')
    // 基準の線（軸・目盛り・前回の形）は 1px〜1.5px の無彩色で、系列（SERIES.you）より先に描く＝後ろに回る
    // ※ いまは上の blob 凍結が先に落ちるので重複して見える。図を直して FROZEN の表を差し替えたときに効く検査（レビュー S1・2026-11-17）
    check('図: 基準の線は細い無彩色で系列の後ろ（ScoreLine は --axis / --border の 1px の線が path より前・Radar は目盛り 1px と前回の破線が今回の形より前）',
      sl.indexOf('stroke="var(--axis)" strokeWidth={1}') > 0 && sl.indexOf('stroke="var(--border)" strokeWidth={1}') > 0 && sl.indexOf('stroke="var(--border)" strokeWidth={1}') < sl.indexOf('<path')
      && rd.indexOf('stroke="var(--border)" strokeWidth={1}') > 0 && rd.indexOf('{previous && <polygon') > rd.indexOf('stroke="var(--border)" strokeWidth={1}') && rd.indexOf('{previous && <polygon') < rd.indexOf('strokeWidth={SERIES.you.width}'))
  }

  // ── /review/backfill ──
  check('backfill 面: FACE は p-5 sm:p-6 rounded-card bg-card border border-border・<section> は4つとも FACE（何を・買ったとき・その後・記録済み）',
    constOf(bf, 'FACE') === 'p-5 sm:p-6 rounded-card bg-card border border-border' && count(bf, '<section') === 4 && (bf.match(/<section className=\{\x60\$\{FACE\} space-y-[34]\x60\}>/g) ?? []).length === 4, constOf(bf, 'FACE') ?? '無い')
  check('backfill 未ログイン: 面は rounded-card bg-card border border-border・ログインは h-12 のピル（主ボタンの形＋キーボードの枠）',
    bf.includes('<div className="rounded-card bg-card border border-border p-8 text-center space-y-4">')
    && bf.includes('<LoginLink className={\x60inline-flex h-12 items-center justify-center rounded-full bg-brand px-5 text-sm font-medium text-on-brand transition-colors hover:bg-brand-strong active:translate-y-px ${FOCUS_RING}\x60} />'))
  // 入力欄: /trade と同じ形（面は地の色・輪郭は 3:1 以上の --border-input。--border は 1.55 で部品の輪郭に足りない＝SPEC §2-D 8）
  const trade = stripTsComments(read('app/trade/page.tsx'))
  const FIELD = constOf(bf, 'FIELD') ?? ''
  check('backfill 入力欄: FIELD は w-full px-3 py-2 rounded-field bg-background border text-ink placeholder:text-muted＋focus-visible の枠（輪郭に --border を使わない）。/trade の FIELD と違うのは幅と字の大きさだけ',
    FIELD === 'w-full px-3 py-2 rounded-field bg-background border text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'
    && FIELD.replace('w-full ', '') === (constOf(trade, 'FIELD') ?? '').replace('text-base ', '') && countClass(FIELD, 'border-border') === 0, FIELD)
  check('backfill 入力欄: FIELD_OK は border-border-input hover:border-ink focus:border-ink・FIELD_ERROR は border-danger（/trade と同じ値）',
    constOf(bf, 'FIELD_OK') === 'border-border-input hover:border-ink focus:border-ink' && constOf(bf, 'FIELD_ERROR') === 'border-danger'
    && constOf(bf, 'FIELD_OK') === constOf(trade, 'FIELD_OK') && constOf(bf, 'FIELD_ERROR') === constOf(trade, 'FIELD_ERROR'))
  const fieldUses = (bf.match(/className=\{\x60\$\{FIELD\} (?:\$\{FIELD_OK\}|\$\{dateOrder \? FIELD_OK : FIELD_ERROR\}) text-(?:base|sm)(?: tabular-nums)?\x60\}/g) ?? []).length
  check('backfill 入力欄: <input> は6つ（銘柄・株数・買った日・買値・売った日・売値）のまま・6つとも FIELD（S-D5 で欄を足していない・字の大きさは欄ごとに元のまま）',
    count(bf, '<input') === 6 && fieldUses === 6 && count(bf, '<textarea') === 0 && count(bf, '<select') === 0 && count(bf, '${FIELD_OK} text-base\x60') === 1
    && count(bf, '${FIELD_OK} text-sm tabular-nums\x60') === 2 && count(bf, '${FIELD_OK} text-base tabular-nums\x60') === 2, `input ${count(bf, '<input')}・FIELD ${fieldUses}`)
  check('backfill 入力欄: 売った日は、買った日より前のときだけ FIELD_ERROR（aria-invalid と直下の文 #bf-sellday-err を結ぶ。出る条件と文は元のまま）',
    bf.includes('className={\x60${FIELD} ${dateOrder ? FIELD_OK : FIELD_ERROR} text-base tabular-nums\x60}') && bf.includes('aria-invalid={!dateOrder || undefined}')
    && bf.includes("aria-describedby={!dateOrder ? 'bf-sellday-err' : undefined}") && bf.includes('<p id="bf-sellday-err" className="text-sm text-danger">売った日は買った日より後にしてください</p>'))
  // 理由の入力欄（部品 components/ReasonFields.tsx は凍結中＝check-lab-9983 (f)。/trade と同じ包みから同じ形にする）
  const skinOf = (s: string) => {
    const body = s.slice(s.indexOf('const REASON_SKIN = ['), s.indexOf("].join(' ')"))
    return [...body.matchAll(/'([^']*)'/g)].flatMap(m => m[1].split(' ')).filter(Boolean).sort()
  }
  check('backfill 理由の入力欄: REASON_SKIN は /trade の REASON_SKIN と同じ 12 クラス（過不足なし）',
    skinOf(bf).length === 12 && same(skinOf(bf), skinOf(trade)), skinOf(bf).filter(c => !skinOf(trade).includes(c)).concat(skinOf(trade).filter(c => !skinOf(bf).includes(c))).join(', '))
  check('backfill 理由の入力欄: <ReasonFields> は2つ（買ったとき・売ったとき）とも <div className={REASON_SKIN}> の直下',
    count(bf, '<ReasonFields') === 2 && (bf.match(/<div className=\{REASON_SKIN\}>\s*<ReasonFields\b/g) ?? []).length === 2)
  // 「まだ持っている／もう売った」
  const sold = bf.slice(bf.indexOf('{([false, true] as const).map(v => ('), bf.indexOf('{!sold && ('))
  // 2026-12-04: /trade の銘柄チップは消したので、IDLE は /trade と照合しない（値だけを固定する）。SELECTED は /trade の ▲買う／▼売る と同じ値
  check('backfill「まだ持っている／もう売った」: aria-pressed={sold === v}・選択中は SELECTED（border border-brand ring-1 ring-inset ring-brand bg-brand-tint text-brand＝/trade の選択中と同じ）・それ以外は IDLE',
    sold.includes('aria-pressed={sold === v}') && sold.includes('sold === v ? SELECTED : IDLE') && constOf(bf, 'SELECTED') === 'border border-brand ring-1 ring-inset ring-brand bg-brand-tint text-brand'
    && constOf(bf, 'SELECTED') === constOf(trade, 'SELECTED') && constOf(bf, 'IDLE') === 'border border-border-input text-ink-2 hover:text-ink hover:border-ink',
    `${constOf(bf, 'SELECTED')} / ${constOf(bf, 'IDLE')}`)
  check('backfill「まだ持っている／もう売った」: 角丸は rounded-field・押せる範囲 44px（min-h-11）・キーボードの枠。白塗り（bg-brand / bg-accent）もピルも持たない',
    sold.includes('className={\x60flex-1 min-h-11 px-3 py-2 rounded-field text-sm font-semibold transition-colors ${FOCUS_RING} ${') && countClass(sold, 'bg-brand') === 0 && countClass(sold, 'text-on-brand') === 0 && countClass(sold, 'rounded-full') === 0)
  // 送るボタン（主ボタン・1画面に1つ）
  const submitBtn = /disabled=\{!canSubmit\}\s*onClick=\{submit\}\s*className=\{\x60([^\x60]*)\x60\}/.exec(bf)?.[1] ?? ''
  check('backfill 送るボタン: w-full h-12 rounded-full・bg-brand text-on-brand・enabled:hover:bg-brand-strong・enabled:active:translate-y-px・押せないときは disabled:bg-surface disabled:text-muted disabled:border disabled:border-border',
    submitBtn.startsWith('w-full h-12 rounded-full ') && submitBtn.includes('bg-brand text-on-brand enabled:hover:bg-brand-strong enabled:active:translate-y-px')
    && ['disabled:bg-surface', 'disabled:text-muted', 'disabled:border', 'disabled:border-border', 'disabled:cursor-not-allowed'].every(c => submitBtn.split(' ').includes(c)) && submitBtn.includes('${FOCUS_RING}'), submitBtn)
  check('backfill 記録済みの行: 面を塗らず border border-border rounded-field（面の中の行）', bf.includes('<li key={t.id} className="flex items-center gap-3 text-sm border border-border rounded-field px-3 py-2">'))
  {
    // 赤は入力の誤りと取り消せない操作だけ。接頭辞も状態付き（hover:text-danger）も限定せずに数える
    const skinBody = bf.slice(bf.indexOf('const REASON_SKIN = ['), bf.indexOf("].join(' ')"))
    const dangers = (bf.replace(skinBody, '').match(/(?<![\w])[a-z-]*-danger(?:-tint)?(?![\w-])/g) ?? []).length
    check('backfill 赤（-danger）は REASON_SKIN の外に4か所だけ: FIELD_ERROR・売った日の文・記録の失敗・「消す」のホバー', dangers === 4, String(dangers))
  }

  const alpha = files.filter(f => /(?:bg|text|border|ring|outline|shadow|fill|stroke|decoration)-[^\s'"\x60]+\/\d|opacity-[\d\[]|backdrop-/.test(of(f)))
  check('半透明の重ね（opacity-・色/数字）と backdrop を /review に持ち込んでいない（R11）', alpha.length === 0, alpha.map(short).join(', '))
}

function forbiddenColorChecks() {
  console.log('■ 使わない色（SPEC §2-G 5）')
  // 手本（Claude Design の Main.dc.html）の注記色 #6E6E73 は地の上 4.14 で文字 4.5 未達。--muted #8E8E93 を使う
  const files = walkFiles(['app', 'components', 'lib'], /\.(tsx?|css|mjs)$/)
  const hits = files.filter(f => {
    const src = fs.readFileSync(f, 'utf8')
    return /#6E6E73/i.test(f.endsWith('.css') ? stripCssComments(src) : stripTsComments(src))
  }).map(rel)
  check(`#6E6E73（手本の注記色・地の上 4.14）が app/・components/・lib/ に無い（走査 ${files.length} ファイル）`, hits.length === 0, hits.join(', '))
}

function logoChecks() {
  console.log('■ ロゴ（黒の地＝暗い地用の *-night.svg が正。明るい地用は残す）')
  const svgColors = (svg: string) => [...svg.matchAll(/(?:fill|stop-color)="(#[0-9A-Fa-f]{6})"/g)].map(m => m[1])
  const geometry = (svg: string) => [...svg.matchAll(/<(?:path|circle|rect)\b[^>]*?(?:\sd="[^"]*"|\scx="[^"]*"\scy="[^"]*"\sr="[^"]*")/g)].map(m => m[0].replace(/\s(?:fill|stop-color)="[^"]*"/g, ''))
  const BG = TOKENS['--bg']
  // 明るい地用の元ファイルは削除せず無傷で残す（戻すときのため）
  check('public/logo.svg は無傷で残っている（文字 #0D1725 ×2・mk 始点 #172F55。2026-09-11 オーナー提供の幾何）', (read('public/logo.svg').match(/fill="#0D1725"/g) ?? []).length === 2 && read('public/logo.svg').includes('stop-color="#172F55"'))
  check('public/logo-mark.svg は無傷で残っている（mk 始点 #172F55）', read('public/logo-mark.svg').includes('stop-color="#172F55"') && !read('public/logo-mark.svg').includes('#EEF1F5'))
  for (const [orig, night] of [['public/logo.svg', 'public/logo-night.svg'], ['public/logo-mark.svg', 'public/logo-mark-night.svg']]) {
    check(`${night} がある（黒の地のロゴ）`, exists(night))
    if (!exists(night)) continue
    const o = read(orig), n = read(night)
    check(`${night}: 幾何（path / circle）が ${orig} と同一（色だけ差し替え）`, JSON.stringify(geometry(o)) === JSON.stringify(geometry(n)) && geometry(n).length > 0, `${geometry(o).length} vs ${geometry(n).length}`)
    const dark = svgColors(n).filter(c => ratioRaw(c, BG) < 3.0)
    check(`${night}: 全色が地 ${BG} の上で図形 3:1 以上`, dark.length === 0, dark.map(c => `${c}=${ratioRaw(c, BG)}`).join(', '))
  }
  check(`public/logo-night.svg: 文字の色 #EEF1F5 ×2 は地 ${BG} の上で 4.5 以上（${ratioRaw('#EEF1F5', BG)}）`, (read('public/logo-night.svg').match(/fill="#EEF1F5"/g) ?? []).length === 2 && ratioRaw('#EEF1F5', BG) >= 4.5)
  check('app/icon.svg は今回触っていない（白い角丸タイルのまま。判断は S7 の残り）', read('app/icon.svg').includes('rx="88" fill="#FFFFFF"'))
  const login = stripTsComments(read('app/auth/login/page.tsx'))
  check('ログイン画面: ロゴは暗い地用の logo-night.svg・明るい地用の logo.svg を src に使っていない', login.includes('src="/logo-night.svg"') && !login.includes('src="/logo.svg"'))
  check('ログイン画面: 既製色（text-red-* / bg-red-* / border-red-*）が無い。エラー帯は role="alert"＋text-danger bg-danger-tint', !/text-red-|bg-red-|border-red-/.test(login) && login.includes('role="alert" className="mb-4 text-caption text-danger bg-danger-tint'))
  check('ログイン画面: Google ロゴの公式色（#4285F4 / #34A853 / #FBBC05 / #EA4335）は変えない', ['#4285F4', '#34A853', '#FBBC05', '#EA4335'].every(c => login.includes(`fill="${c}"`)))
}

function chartChecks() {
  console.log('■ チャート（components/chartTheme.ts・StockChart.tsx）')
  const theme = read('components/chartTheme.ts')
  const fallbackBody = theme.slice(theme.indexOf('const FALLBACK: ChartTheme = {'), theme.indexOf('}', theme.indexOf('const FALLBACK: ChartTheme = {')))
  const fb = (k: string) => (new RegExp(`\\b${k}:\\s*'(#[0-9A-Fa-f]{6})'`).exec(fallbackBody) ?? [])[1]
  // FALLBACK は :root のトークンをチャートの面 --card（#0F0F0F）に合成した実効色（SSR・取得失敗時の保険）
  const onCard = (k: string) => hex(effective(TOKENS[k], CARD_BG))
  const expectFb: Record<string, string> = {
    background: onCard('--card'), text: onCard('--muted'), grid: onCard('--border'), border: onCard('--border'),
    ink: onCard('--ink'), ink2: onCard('--ink-2'), muted: onCard('--muted'), accent: onCard('--brand'),
  }
  const fbProblems = Object.entries(expectFb).filter(([k, v]) => (fb(k) ?? '').toUpperCase() !== v).map(([k, v]) => `${k}: 期待 ${v} 実際 ${fb(k)}`)
  check(`chartTheme.ts: FALLBACK は :root を面 #0F0F0F に合成した実効色（background ${expectFb.background}・text ${expectFb.text}・grid/border ${expectFb.grid}・ink ${expectFb.ink}・ink2 ${expectFb.ink2}・accent ${expectFb.accent}）`, fbProblems.length === 0, fbProblems.join(' / '))
  const themeCode = stripTsComments(theme)
  check('chartTheme.ts: 旧の暗い地の実効色（#131518 / #878A8E / #313336 / #EEF1F5 / #A0A3A7 / #2DD4BF）が残っていない', !/#131518|#878A8E|#313336|#EEF1F5|#A0A3A7|#2DD4BF/i.test(themeCode))
  check('chartTheme.ts: 明るい地（L1）の実効色（#FFFFFF / #64686F / #D1D1D1 / #111111 / #4A4D55 / #0F766E）が残っていない', !/#FFFFFF|#64686F|#D1D1D1|#111111|#4A4D55|#0F766E/i.test(themeCode))
  check('chartTheme.ts: SERIES.earnings は #A8761F（系列5色は変えない。旧 #C08A2E は無い）', /earnings:\s*\{\s*color:\s*'#A8761F'/.test(theme) && !/color:\s*'#C08A2E'/.test(theme))
  check('chartTheme.ts: 他の4系列は変えていない（you #5681DC / ai #8E5BC4 / master #C26A2A / baseline #7C889B）',
    /you:\s*\{\s*color:\s*'#5681DC'/.test(theme) && /ai:\s*\{\s*color:\s*'#8E5BC4'/.test(theme) && /master:\s*\{\s*color:\s*'#C26A2A'/.test(theme) && /baseline:\s*\{\s*color:\s*'#7C889B'/.test(theme))
  for (const [k, c] of [['you', '#5681DC'], ['ai', '#8E5BC4'], ['master', '#C26A2A'], ['baseline', '#7C889B'], ['earnings', '#A8761F']]) {
    check(`chartTheme.ts: 系列 ${k} ${c} は面 #0F0F0F の上で図形 3:1 以上（${ratioRaw(c, TOKENS['--card'])}）`, ratioRaw(c, TOKENS['--card']) >= 3.0)
  }
  const stock = stripTsComments(read('components/StockChart.tsx'))
  check('StockChart: ローソク足は上げ＝中空（面 th.background＝--card #0F0F0F・不透明）／下げ＝th.ink2 の塗り・輪郭と芯は th.ink',
    /upColor:\s*th\.background,\s*downColor:\s*th\.ink2/.test(stock) && stock.includes('borderUpColor: th.ink, borderDownColor: th.ink') && stock.includes('wickUpColor: th.ink, wickDownColor: th.ink'))
  check('StockChart: ローソク足を緑・赤で塗り分けていない（--success / --danger を使わない）', !/upColor:\s*th\.(?:success|danger)|downColor:\s*th\.(?:success|danger)|#(?:16A34A|22C55E|DC2626|EF4444|3FA96F|F87171)/i.test(stock))
}

function motionChecks() {
  console.log('■ 動き（DECISIONS R4）')
  const files = walkFiles(['app', 'components', 'lib'], /\.(tsx?|css|mjs)$/)
  // 2026-09-25 S1b（レビュー指摘）: 旧は `infinite` の grep だけで、Tailwind の回り続ける既製クラス
  // （animate-spin / pulse / ping / bounce）を見ていなかった。正規表現を広げ、許可リスト（ファイル → 理由）を持つ。
  // 注釈は行数を保ったまま落とす（注釈に書いた「animate-pulse を使わない」を誤検知しないため）
  const MOTION = /\binfinite\b|\banimate-(?:spin|pulse|ping|bounce)\b/
  const stripKeepLines = (s: string, css: boolean) => {
    const noBlock = s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ''))
    return css ? noBlock : noBlock.replace(/(^|\s)\/\/[^\n]*/g, '$1')
  }
  const hits = new Map<string, number[]>()
  for (const f of files) {
    const lines = stripKeepLines(fs.readFileSync(f, 'utf8'), f.endsWith('.css')).split('\n')
    const nums = lines.map((l, i) => (MOTION.test(l) ? i + 1 : 0)).filter(n => n > 0)
    if (nums.length) hits.set(rel(f), nums)
  }
  // 許可リスト: 読み込み中・AIが書いている最中の表示だけ（DECISIONS R4「読み込み表示」）。装飾の動きはここに足さない
  // 2026-09-29 S1「3段の道」: app/(night)/page.tsx はプレビュー②（読み込み中の骨組み）を右列ごと撤去したので外した。
  // S2「プレゼン型ホーム」（同日）の読み込み表示は動かない薄い枠（aria-busy）にしたので、戻していない
  const ALLOWED: Record<string, string> = {
    'app/learn/page.tsx': '結果の読み込み中の骨組み（data-skeleton）と、AIレポートが流れてくる間だけ点滅する書き込み位置の印',
    'app/review/page.tsx': '読み込み中の骨組み（aria-busy）',
    'app/watch/client.tsx': 'セッション復元中の骨組み（aria-busy）',
    'app/simulate/page.tsx': '実行中の回る輪',
    'components/ChartWithControls.tsx': 'チャートの読み込み中の回る輪',
    'components/EarningsPanel.tsx': '決算の読み込み中の骨組み',
    'components/StockSearch.tsx': '検索の読み込み中の回る輪',
    'components/watch/replay/ReplayStages.tsx': '「AI が判断を書いています」の間だけ点滅する3つの点（thinking のときだけ描画）',
  }
  const offenders = [...hits.keys()].filter(f => !(f in ALLOWED))
  check(`R4: 回り続ける動き（infinite / animate-spin・pulse・ping・bounce）が許可リスト（読み込み中・AIが書いている最中の表示）以外に無い（走査 ${files.length} ファイル・該当 ${hits.size}）`,
    offenders.length === 0, offenders.map(f => `${f}:${hits.get(f)!.join(',')}`).join(' / '))
  const stale = Object.keys(ALLOWED).filter(f => !hits.has(f))
  check('R4: 許可リストに、もう動きを持たないファイルが残っていない（リストを現実に合わせて保つ）', stale.length === 0, stale.join(', '))
  for (const f of Object.keys(ALLOWED).filter(f => hits.has(f))) console.log(`  情報: ${f}:${hits.get(f)!.join(',')} — ${ALLOWED[f]}`)
  // ReplayStages の点滅は装飾ではなく「AIが考えている最中」の表示であること: animate-pulse は {thinking && ( … )} の内側にだけある
  const replay = read('components/watch/replay/ReplayStages.tsx')
  const thinkingStart = replay.indexOf('{thinking && (')
  const thinkingEnd = thinkingStart > -1 ? replay.indexOf(')}', thinkingStart) : -1
  const inside = thinkingStart > -1 && thinkingEnd > thinkingStart ? replay.slice(thinkingStart, thinkingEnd) : ''
  const pulsesAll = (replay.match(/animate-pulse/g) ?? []).length
  const pulsesInside = (inside.match(/animate-pulse/g) ?? []).length
  check('ReplayStages: 点滅する点は {thinking && ( … )} の内側にだけ（AIが判断を書いている最中の表示であって装飾ではない）', pulsesAll > 0 && pulsesAll === pulsesInside, `all=${pulsesAll} inside=${pulsesInside}`)
}

cssChecks()
contrastChecks()
navChecks()
routeChecks()
tradeChecks()
learnChecks()
reviewChecks()
forbiddenColorChecks()
logoChecks()
chartChecks()
motionChecks()

console.log('')
console.log('情報: S-D1（2026-11-16）で L1 版から変えた検査の一覧（reviewer 用）')
console.log('  残した: data-theme が無い／トークン22個（名前の集合）／@theme inline 27 色／直書き色（#2DD4BF の文字・既製色）が無い／infinite が無い（R4 許可リスト）／')
console.log('          viewport と :root の整合／FALLBACK がトークンと一致／NAV の href・label・順序／下部ナビ 3 列・番号なし／フッターの枠（R10）／')
console.log('          app/(night)/layout の形／ホームの目印（S-D2a で差し替えた）／ロゴの幾何が元と同一・元ファイル無傷／StockChart のローソク足／検算4件')
console.log('  期待値を差し替えた: :root の22値・color-scheme dark・themeColor #000000／再現の数字（PLAN §4・SPEC §2-A）／コントラストの合成先（#F6F8FB → #000000・カードは #0F0F0F）／')
console.log('          向き（brand-strong は brand より暗く差 1.3 以上）／ロゴ *-night.svg が正／SiteNav の帯（影 → 1px の線）・段のリンク・下部ナビの文字色／')
console.log('          StockSearch の面と札／FALLBACK の値／旧値の不在（暗い地・明るい地の両方）／--radius-card 20px')
console.log('  新しく足した: 純黒は --bg・--on-brand・--scrim だけ（§2-G 7）／文字トークンが #000000・#FFFFFF でない／リンク下線の規則（§2-G 6）／')
console.log('          --muted が --surface・--brand-tint をカードに重ねた上で 4.5 以上（§2-G 8）／#6E6E73 の不在（§2-G 5）／backdrop-filter の不在（§2-G 12）／')
console.log('          AuthMenu の文字ボタン／系列5色が面 #0F0F0F の上で 3:1／光の玉の芯の上の比（情報のみ・閾値は S-D2a）')
console.log('  S-D3 で足した: 「/trade の見た目」の節（面・白い塗りは記録ボタン1つ・選択中の形と aria-pressed・入力欄の輪郭・LoginLink・旧い形の不在）。既存の検査は変えていない')
console.log('  2026-12-04（/trade の作り直し）で変えた: 「/trade の見た目」の節。面は FACE → trade.module.css の .face（2枚）・銘柄チップの3件は「PRESET が無い」に・注意色の帯は s.login＋LOGIN_NOTE に・')
console.log('          検索欄と株数欄は h-12・backfill の IDLE は /trade と照合しない。足した: 光の玉（色・濃さ・疑似要素・中は h1 だけ）／12px 未満なし／ヒントの隠し方／法務の2文／消した文の不在／s.reason の包み／書体 D2／押せない理由／保有の判定')
console.log('  S-D4 で足した: 「/learn の見た目」の節（面と輪郭・ピルのボタン・白い塗りは1か所・選択チップ5か所・札・入力欄・等幅書体と旧い形の不在）。既存の検査は変えていない')
console.log('  S-D5 で足した: 「/review の見た目」の節（面と輪郭・主ボタンと副ボタンのピル・札と BADGE・bg-surface の残る所・ReportToc・LuckQuadrant とホームの4マス・図の部品の無変更・backfill の入力欄と選択中と送るボタン）。既存の検査は変えていない')
console.log('')
console.log(`PASS ${passed} 件 / FAIL ${failed} 件`)
if (failed) process.exit(1)
console.log('すべてPASS')
