// /privacy（プライバシーポリシー）と /terms（利用規約）の検査（2026-10-25 新設）。ネットワーク不要。
//   export PATH="$PATH:/c/Program Files/nodejs"; npx tsx scripts/check-legal-pages.ts          … 穴（【 】）は数えるだけ
//   export PATH="$PATH:/c/Program Files/nodejs"; npx tsx scripts/check-legal-pages.ts --ship   … 穴が1つでも残っていれば落とす（出荷前に MC が使う）
//
// 本文の正は legal-compliance の文案（2026-10-25）。見るもの:
//  (1) 2ページとも cookies・headers・auth・supabase を import しない（誰が開いても同じ中身）
//  (2) 2ページとも <details> と 12px 未満のクラス（text-[0〜11px]・text-xs）が無い
//  (3) #operator（1章）・#ai（6章）・#requests（10章）の id が /privacy にある
//  (4) /terms が Disclaimer を import して第2条の末尾で使い、DISCLAIMER_TEXT の本文を文字列として持っていない
//  (5) フッターに /privacy と /terms のリンクがあり、「現在は無料で公開しています。」の1文がフッターに1回・/watch の行が e6c666a と同じ
//  (6) ログイン画面に同意の1文と2つのリンクがある（12px 未満にしない）
//  (7) sitemap に2本ある
//  (8) PP に 3章2項の文（「決まった規則で照らし合わせ」）と 6章の「現在、外部の AI に送っていません」がある
//  (9) 穴の数（本文中の「【」）。--ship のときだけ 1つでも残っていれば落とす
//  (10) lib/features.ts の LAB_CRITIQUE_AI が false のまま
//  (11) 日付: REVISED_AT が入っているのに ESTABLISHED_AT が null なら落とす・null でない値は 'YYYY-MM-DD'
//  (12) metadata: 2ページの title・description が仕様の文字と一致・robots を書いていない

import fs from 'fs'
import path from 'path'
import { spawnSync } from 'child_process'
import { DISCLAIMER_TEXT } from '../components/ui/Disclaimer'
import { LAB_CRITIQUE_AI } from '../lib/features'
import {
  PRIVACY_REVISED_AT,
  PRIVACY_ESTABLISHED_AT,
  TERMS_REVISED_AT,
  TERMS_ESTABLISHED_AT,
  legalDateLine,
} from '../lib/legal/dates'
import sitemap from '../app/sitemap'

const SHIP = process.argv.includes('--ship')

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
/** 注釈を落とす（注釈に書いた語を「使っている」と誤検知しないため）。JSX の {/* *\/} も落ちる */
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')

const PAGES = { privacy: 'app/privacy/page.tsx', terms: 'app/terms/page.tsx' } as const
const src = { privacy: strip(read(PAGES.privacy)), terms: strip(read(PAGES.terms)) }

// 12px 未満のクラス（check-lab-9983.ts と同じ定義 text-[0〜11px] に、Tailwind 既定の text-xs（12px だが既定の行間・トークン外）を足す）
const SMALL_CLASS = /text-\[(?:[0-9]|1[01])px\]|\btext-xs\b/

console.log('(1) 認証・cookies を読まない')
for (const [k, f] of Object.entries(PAGES)) {
  const s = src[k as keyof typeof src]
  const imports = s.match(/^\s*import[^\n]*$/gm) ?? []
  const bad = imports.filter(l => /next\/headers|supabase|\/auth\b|lib\/auth|cookies|headers/i.test(l))
  check(`${f}: cookies・headers・auth・supabase を import しない`, bad.length === 0, bad.join(' | '))
  check(`${f}: cookies() / headers() を呼ばない`, !/\b(?:cookies|headers)\s*\(/.test(s))
  check(`${f}: 'use client' でない（サーバーコンポーネント）`, !/['"]use client['"]/.test(s))
}

console.log('(2) 畳まない・小さくしない')
for (const [k, f] of Object.entries(PAGES)) {
  const s = src[k as keyof typeof src]
  check(`${f}: <details> が無い`, !/<details\b/.test(s))
  check(`${f}: 12px 未満のクラスが無い`, !SMALL_CLASS.test(s))
  check(`${f}: 半透明の面（bg-surface・opacity）に載せない`, !/\bbg-surface\b|\bopacity-/.test(s))
}

console.log('(3) アンカー')
for (const id of ['operator', 'ai', 'requests']) {
  check(`/privacy に id="${id}"`, new RegExp(`id="${id}"`).test(src.privacy))
}
check('#operator は 1章・#ai は 6章・#requests は 10章の見出し', /id="operator">1\. 運営者</.test(src.privacy) && /id="ai">6\. AI/.test(src.privacy) && /id="requests">10\. /.test(src.privacy))

console.log('(4) 免責は部品で')
check('/terms が Disclaimer を import している', /import\s*\{\s*Disclaimer\s*\}\s*from\s*'@\/components\/ui\/Disclaimer'/.test(src.terms))
{
  const i2 = src.terms.indexOf('第2条（本サービスの内容）')
  const i3 = src.terms.indexOf('第3条（')
  const iD = src.terms.indexOf('<Disclaimer part="general"')
  check('<Disclaimer part="general" /> が第2条の末尾（第2条と第3条の間）にある', i2 >= 0 && iD > i2 && iD < i3)
}
check('/terms が DISCLAIMER_TEXT の本文を書き写していない', !src.terms.includes(DISCLAIMER_TEXT) && !src.terms.includes(DISCLAIMER_TEXT.slice(0, 20)) && !/DISCLAIMER_TEXT/.test(src.terms))

console.log('(5) フッター')
{
  const now = read('app/layout.tsx')
  const footer = /<footer[\s\S]*?<\/footer>/.exec(now)?.[0] ?? ''
  // 比べる相手は固定のコミット（HEAD だとコミットした後は自分自身と比べることになり、何も確かめなくなる）。
  // e6c666a は /privacy・/terms を足す直前の版（無料の1文と /watch の行の正）
  const BASE_COMMIT = 'e6c666a'
  const FREE = '現在は無料で公開しています。将来、有料の機能を作る可能性があります。'
  check('「現在は無料で公開しています。…」の1文がフッターに1回だけ', footer.split(FREE).length === 2 && footer.split('現在は無料で公開しています。').length === 2)
  const base = spawnSync('git', ['show', `${BASE_COMMIT}:app/layout.tsx`], { cwd: ROOT, encoding: 'utf8' })
  check(`${BASE_COMMIT} の app/layout.tsx を読めた`, base.status === 0, base.stderr)
  const watchBlock = /\{SHOW_AI_WATCH && \([\s\S]*?\)\}/.exec(base.stdout ?? '')?.[0] ?? ''
  check(`/watch の常設リンクの行が ${BASE_COMMIT} と同じ`, watchBlock.includes('href="/watch"') && footer.includes(watchBlock))
  check('フッターに <Link href="/privacy">プライバシーポリシー', /<Link href="\/privacy"[^>]*>プライバシーポリシー<\/Link>/.test(footer))
  check('フッターに <Link href="/terms">利用規約', /<Link href="\/terms"[^>]*>利用規約<\/Link>/.test(footer))
  check('フッターの3行目が「InvestSim ／ 運営者情報・お問い合わせ（準備中） ／ …」', footer.includes('InvestSim ／ 運営者情報・お問い合わせ（準備中） ／ <Link href="/privacy"'))
}

console.log('(6) ログイン画面')
{
  const login = read('app/auth/login/page.tsx')
  const m = /<p className="([^"]*)">\s*ログインすると、<Link href="\/terms"[^>]*>利用規約<\/Link>と<Link href="\/privacy"[^>]*>プライバシーポリシー<\/Link>に同意したものとします。\s*<\/p>/.exec(login)
  check('同意の1文と /terms・/privacy の2つのリンクがある', m !== null)
  check('同意の1文が 12px 以上（text-small／text-caption 以上・text-xs 等でない）', m !== null && !SMALL_CLASS.test(m[1]) && /\btext-(?:small|caption|body)\b/.test(m[1]))
  const iBtn = login.indexOf('Googleでログイン')
  const iAgree = login.indexOf('ログインすると、<Link')
  check('同意の1文はボタンの直下（ボタンの後）', iBtn >= 0 && iAgree > iBtn && login.slice(iBtn, iAgree).split('\n').length < 12)
  // 常時表示＝同意の <p> の直前が条件式（&& や ?）で始まっていない
  const before = iAgree >= 0 ? login.slice(Math.max(0, iAgree - 400), iAgree) : ''
  check('同意の1文を出し分けていない（&& / 三項の中に無い）', !/(&&|\?)\s*\(?\s*<p[^>]*>\s*$/.test(before))
}

console.log('(7) sitemap')
{
  const urls = sitemap().map(e => e.url)
  check('sitemap に /privacy', urls.some(u => u.endsWith('/privacy')))
  check('sitemap に /terms', urls.some(u => u.endsWith('/terms')))
}

console.log('(8) PP の要の文')
check('PP 3章2項「決まった規則で照らし合わせ」', src.privacy.includes('決まった規則で照らし合わせ'))
// 2026-11-08 legal-compliance（振り返りのレポート Phase 1・C1）: 3章2項に判断プロセス点と4マスの分け方を利用目的として足した。
// 点は書いた欄だけから付けて株価・損益を使わないこと、点も本人以外に出さないことを、文として固定する。
// 「料金や使える機能を点で変えない」はオーナー未決なので書かない（書いていないことも見る）
check('PP 3章2項の見出し「あなたの記録を照らし合わせ、点を付けて表示するため」', src.privacy.includes('<strong>あなたの記録を照らし合わせ、点を付けて表示するため</strong>'))
check('PP 3章2項に点の文（判断プロセス点・4マスの分け方・株価や損益を使わない・点も本人以外に出さない）',
  src.privacy.includes('書いた欄の内容だけから決まった規則で付けた点（判断プロセス点）、その点と結果の組み合わせによる分け方を、あなた自身の画面に表示するために利用します。') &&
    src.privacy.includes('点は株価や損益を使わずに付けます。照らし合わせた結果と点は、あなた以外の人には表示しません。'))
check('PP に「料金や使える機能を点で変えない」の文を書いていない（オーナー未決）', !/料金や使える機能/.test(src.privacy))
check('PP 6章「現在、外部の AI に送っていません」', src.privacy.includes('現在、外部の AI に送っていません'))
check('運営者の欄が「InvestSim 運営」（PP 1章・terms 第1条）', src.privacy.includes('運営者: InvestSim 運営') && src.terms.includes('本サービスを運営する InvestSim 運営'))

console.log('(9) 穴（【 】）の数')
{
  const count = (s: string) => (s.match(/【/g) ?? []).length
  const pp = count(src.privacy) + count(legalDateLine(PRIVACY_REVISED_AT, PRIVACY_ESTABLISHED_AT))
  const tm = count(src.terms) + count(legalDateLine(TERMS_REVISED_AT, TERMS_ESTABLISHED_AT))
  console.log(`  穴: /privacy ${pp} 件・/terms ${tm} 件・計 ${pp + tm} 件${SHIP ? '（--ship）' : '（数えるだけ。--ship で 1つでも残れば落とす）'}`)
  if (SHIP) check('穴が1つも残っていない（--ship）', pp + tm === 0, `${pp + tm} 件残っている`)
}

console.log('(10) 添削 AI の門')
check('lib/features.ts の LAB_CRITIQUE_AI が false のまま', LAB_CRITIQUE_AI === false)
check('lib/features.ts の宣言が `LAB_CRITIQUE_AI: boolean = false`', /export const LAB_CRITIQUE_AI: boolean = false\b/.test(read('lib/features.ts')))

console.log('(11) 日付の定数')
{
  const DATE_RE = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/
  const pairs = [
    ['PRIVACY', PRIVACY_REVISED_AT, PRIVACY_ESTABLISHED_AT],
    ['TERMS', TERMS_REVISED_AT, TERMS_ESTABLISHED_AT],
  ] as const
  for (const [k, rev, est] of pairs) {
    check(`${k}: REVISED_AT が入っているなら ESTABLISHED_AT も入っている`, rev === null || est !== null, `REVISED=${rev} ESTABLISHED=${est}`)
    check(`${k}: null でない値は 'YYYY-MM-DD'`, [rev, est].every(v => v === null || DATE_RE.test(v)), `REVISED=${rev} ESTABLISHED=${est}`)
    check(`${k}: ESTABLISHED_AT は REVISED_AT より後でない`, rev === null || est === null || est <= rev)
  }
}

console.log('(12) metadata')
{
  const SPEC = {
    privacy: { title: 'プライバシーポリシー — InvestSim', description: 'InvestSim が集める情報、使う目的、外部の事業者、開示などの求め方。' },
    terms: { title: '利用規約 — InvestSim', description: 'InvestSim を使うときの決まり。仮想資金の練習場で、売買の推奨や投資助言ではありません。' },
  } as const
  for (const k of ['privacy', 'terms'] as const) {
    const meta = /export const metadata: Metadata = \{([\s\S]*?)\n\}/.exec(src[k])?.[1] ?? ''
    check(`${PAGES[k]}: metadata を export している`, meta !== '')
    check(`${PAGES[k]}: title が仕様どおり`, meta.includes(`title: '${SPEC[k].title}'`))
    check(`${PAGES[k]}: description が仕様どおり`, meta.includes(`description: '${SPEC[k].description}'`))
    check(`${PAGES[k]}: robots を書いていない（検索に載ってよい）`, !/\brobots\b|noindex/.test(src[k]))
  }
}

console.log(`\nPASS ${passed} 件${failed ? `・FAIL ${failed} 件` : ''}`)
if (failed) process.exit(1)
