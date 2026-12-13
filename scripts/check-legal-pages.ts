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
//  (11) 日付: REVISED_AT が入っているのに ESTABLISHED_AT が null なら落とす・null でない値は 'YYYY-MM-DD'。
//       --ship のときだけ: TERMS_REVISED_AT と PRIVACY_REVISED_AT が今日（日本時間）以前（効力の日より前に本番へ出さないための守り。
//       2026-12-13 レビュー W2。規約の改定は 2026-12-18 なので、その日より前の --ship はここで落ちるのが正しい）
//  (12) metadata: 2ページの title・description が仕様の文字と一致・robots を書いていない
//  (13) 公開前の仕上げ（2026-11-24 legal-compliance 改訂案）の文を固定: PP 2章(4)・5章の表とリンク3本・6章の例外・
//       8章の Supabase／Google の2行・9章の IP の保存期間、terms 第17条2項。外部リンクに target を付けない。
//       同日の reviewer・legal-compliance の最終の文: 5章の見出しと前置き（「あなたを特定できる情報は送りません」が無い）・
//       5章の Google の箇条・6章の一緒に送るもの・7章の検索欄・8章の Cookie の用途と Supabase の行
//  (14) 規約の改定（出荷S1・効力の日 2026-12-18。文の正は docs/design/no-cash-jp-2026-12-10/LEGAL.md #2）:
//       第2条2項が新しい文（「売買の記録を残すだけ」）に一字違わずに替わり、古い文（「すべて仮想の資金によるもの」）が無い。
//       TERMS_REVISED_AT は '2026-12-18'（制定日は変えない）。日付の行の下に「改定の履歴: 2026年12月18日 第2条2項」の1行がある（出し分けない）。
//       2026-12-11〜17 に出していた告知（出荷N。/terms の引用とフッターの1行）は外してある。
//       ※ 出荷N の間は、この (14) は「告知がある・本文はまだ変えていない」ことを見ていた（fdcd523）

import fs from 'fs'
import path from 'path'
import { spawnSync } from 'child_process'
import { DISCLAIMER_TEXT } from '../components/ui/Disclaimer'
import { LAB_CRITIQUE_AI, SHOW_LAB_9983 } from '../lib/features'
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
  // 今日（日本時間）の 'YYYY-MM-DD'。en-CA は年-月-日の順で書く
  const todayJst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const future = pairs.filter(([, rev]) => rev !== null && rev > todayJst).map(([k, rev]) => `${k}_REVISED_AT=${rev}`)
  if (SHIP) {
    check(`最終改定日が今日（日本時間 ${todayJst}）以前（--ship。効力の日より前に本番へ出さない）`, DATE_RE.test(todayJst) && future.length === 0, `${future.join('・')} は今日より先`)
  } else {
    console.log(`  情報: 今日（日本時間）は ${todayJst}。${future.length ? `${future.join('・')} は今日より先（--ship では落とす）` : '最終改定日はどれも今日以前'}`)
  }
}

console.log('(12) metadata')
{
  const SPEC = {
    privacy: { title: 'プライバシーポリシー — InvestSim', description: 'InvestSim が集める情報、使う目的、外部の事業者、開示などの求め方。' },
    terms: { title: '利用規約 — InvestSim', description: 'InvestSim を使うときの決まり。実際のお金が動かない練習場で、売買の推奨や投資助言ではありません。' },
  } as const
  for (const k of ['privacy', 'terms'] as const) {
    const meta = /export const metadata: Metadata = \{([\s\S]*?)\n\}/.exec(src[k])?.[1] ?? ''
    check(`${PAGES[k]}: metadata を export している`, meta !== '')
    check(`${PAGES[k]}: title が仕様どおり`, meta.includes(`title: '${SPEC[k].title}'`))
    check(`${PAGES[k]}: description が仕様どおり`, meta.includes(`description: '${SPEC[k].description}'`))
    check(`${PAGES[k]}: robots を書いていない（検索に載ってよい）`, !/\brobots\b|noindex/.test(src[k]))
  }
}

console.log('(13) 公開前の仕上げの文（2026-11-24）')
{
  const pp = src.privacy
  const tm = src.terms

  // 2章(4): 「集めていないもの」から 3章の見出しまで
  const s24 = pp.slice(pp.indexOf('(4) 集めていないもの'), pp.indexOf('3. 何に使うか'))
  const STUDY_LINE = '「学ぶ」の画面のメモ欄に書いた文は、<strong>保存も送信もしません</strong>（その画面を閉じると消えます）。'
  check('PP に「トップページの入力欄」が無い', !pp.includes('トップページの入力欄'))
  // 「学ぶ」を戻す日（SHOW_LAB_9983=true）は、同じコミットで STUDY_LINE を戻す取り決め（app/privacy/page.tsx の先頭の注釈）
  check(
    `PP 2章(4): 「学ぶ」のメモ欄の1行は SHOW_LAB_9983（いま ${SHOW_LAB_9983}）と同じ向き（見せていない間は書かない・戻す日に戻す）`,
    s24.includes(STUDY_LINE) === SHOW_LAB_9983 && s24.includes('「学ぶ」') === SHOW_LAB_9983,
  )
  check(`PP 2章(4): 箇条は ${SHOW_LAB_9983 ? 3 : 2} つ`, (s24.match(/<li>/g) ?? []).length === (SHOW_LAB_9983 ? 3 : 2))

  // 5章の表
  check('PP 5章の表: 見出しの4つ目が「関係する国・地域」', pp.includes("'任せている事業者', '任せていること', '扱う情報', '関係する国・地域'") && !pp.includes('情報がある国・地域'))
  check("PP 5章の表: Supabase の名が 'Supabase Pte. Ltd.'", pp.includes("name: 'Supabase Pte. Ltd.'") && !pp.includes('Supabase, Inc.'))
  check('PP 5章の表: Supabase の国・地域（シンガポール・ドイツ・アメリカ）',
    pp.includes("'シンガポール共和国（事業者の所在地）・ドイツ連邦共和国（情報を保存するサーバー。フランクフルト）・アメリカ合衆国（事業者がさらに任せている先の一部）'"))
  check('PP 5章の表: Vercel の国・地域',
    pp.includes("'アメリカ合衆国（事業者の所在地。サーバーでの処理は、初期設定ではワシントン D.C.。配信は世界各地の拠点を通ります）'"))
  check('PP 5章: 取得先に送るもの（検索欄に入力した語）',
    pp.includes('本サービスのサーバーから、銘柄コードと日付（銘柄を検索したときは、検索欄に入力した語）だけを送って取得します。'))

  // 5章の見出し・前置き・Google の箇条（reviewer・legal-compliance の最終の文）
  check('PP 5章の見出し: 「…（委託）と、関係する国」', pp.includes('>5. 外部の事業者に任せていること（委託）と、関係する国</H2>') && !pp.includes('情報がある国'))
  check('PP 5章の前置き: 「次の相手とも通信します。送るものは、それぞれの項目に書いたものだけです。」',
    pp.includes('このほか、本サービスは次の相手とも通信します。送るものは、それぞれの項目に書いたものだけです。'))
  // 検索欄の語や IP が送られるので、「特定できる情報は送らない」とは言い切らない（3章3項の「探すときに…送りません」は別の文で、残す）
  {
    const s5 = pp.slice(pp.indexOf('>5. 外部の事業者に任せていること'), pp.indexOf('6. AI（人工知能）への送信について'))
    check('PP 5章に「あなたを特定できる情報は送りません」が無い', s5.length > 0 && !s5.includes('あなたを特定できる情報は送りません') && !s5.includes('特定できる情報は送'))
  }
  check('PP 5章の Google の箇条: 末尾に8章への案内',
    pp.includes('<strong>Google</strong>: ログインの手続きは、あなたと Google との間で行われます。画面右上のプロフィール画像は、あなたのブラウザが Google から直接読み込みます。このときにあなたのブラウザから送られる情報は、8章のとおりです。'))

  // 5章「外国での取扱いについて」とリンク3本
  check('PP 5章「外国での取扱いについて」の書き出し',
    pp.includes('<strong>外国での取扱いについて</strong>: 上の表の国は、すべて日本の外にあります。それぞれの国の個人情報の保護に関する制度を把握したうえで、11章の安全管理の措置をとっています。表の事業者は、それぞれが公表している規約とデータの保護の方針にもとづいて情報を扱っています。ドイツ連邦共和国は EU（欧州連合）の加盟国で、EU は、個人情報保護委員会が日本と同等の水準の制度を持つ地域として指定しています（<a '))
  const LINKS = [
    ['https://www.ppc.go.jp/enforcement/cooperation/cooperation/310123/', '日EU間の相互の円滑な個人データ移転を図る枠組み発効'],
    ['https://www.ppc.go.jp/enforcement/infoprovision/laws/offshore_report_singapore/', '外国制度（シンガポール共和国）'],
    ['https://www.ppc.go.jp/enforcement/infoprovision/laws/offshore_report_america/', '外国制度（アメリカ合衆国）'],
  ] as const
  // 正規表現を使わず、<a href="URL" の後ろ（属性は何でもよい）に >ラベル</a> が続くことを文字列で見る
  for (const [url, label] of LINKS) {
    const i = pp.indexOf(`<a href="${url}"`)
    const close = i >= 0 ? pp.indexOf('>', i) : -1
    check(`PP 5章のリンク: ${url}（「${label}」）`, i >= 0 && pp.startsWith(`>${label}</a>`, close))
  }
  check('PP 5章: リンクの後ろの文（「）で確認できます。」で終わる）',
    pp.includes('シンガポール共和国とアメリカ合衆国の制度の概要は、個人情報保護委員会が公表している外国の制度の調査結果（<a ') && pp.includes('外国制度（アメリカ合衆国）</a>）で確認できます。'))
  {
    const anchors = pp.match(/<a\b[^>]*>/g) ?? []
    check('PP の <a> は3本だけで、どれも www.ppc.go.jp（個人情報保護委員会）', anchors.length === 3 && anchors.every(a => a.includes('href="https://www.ppc.go.jp/')), `${anchors.length} 本`)
    check('2ページとも外部リンクに target を付けない（同じタブ）', !/\btarget=/.test(pp) && !/\btarget=/.test(tm))
    check('PP の外部リンクの色は既存のトークン（text-brand）', anchors.every(a => /\btext-brand\b/.test(a)))
  }

  // 6章の例外
  check('PP 6章の例外: 送るものの全部（初期資金の額・株価／決算／ニュースの見出し・市場全体の指標・計算の結果・AI の売買の記録と教訓）',
    pp.includes('「くらべる」で「AIレポート生成」を押したときは、レポートを作るために、<strong>選んだ銘柄・選んだ条件・入力した仮想の初期資金の額と、任意の4つの質問（投資期間など）で選んだ答え</strong>を、次の情報と一緒に、外部の AI（Anthropic, PBC・アメリカ合衆国）に送ります: その銘柄の公開されている株価・決算・ニュースの見出し、市場全体の指標（S&P500・VIX・米国の金利など）、選んだ条件を過去の株価に当てた計算の結果、このサイトの AI の売買の記録と、そこから AI がまとめた教訓。これらは、あなたについての情報ではありません。お名前・メールアドレス・アカウントの番号・IP アドレス・あなたが書いた文は送りません。'))

  // 7章
  check('PP 7章: お願いの対象に銘柄の検索欄を含む',
    pp.includes('理由などを書く欄や、銘柄の検索欄には、<strong>ご自身や他人のお名前・住所・電話番号・口座番号など、人を特定できることを書かないでください。</strong>'))

  // 8章の Cookie の用途（ログインの手続きにも使う。@supabase/ssr の PKCE が sb-…-code-verifier を置くため）
  check('PP 8章の Cookie: 「ログインの手続きと、ログインした状態を保つためのものだけ」',
    pp.includes('は、<strong>ログインの手続きと、ログインした状態を保つためのものだけ</strong>を使っています（名前が <code className="font-mono">sb-</code> で始まるもの）。'))

  // 8章の2行
  check('PP 8章「ブラウザから外部に送られる情報」の前置き',
    pp.includes('<strong>ブラウザから外部に送られる情報</strong>: 本サービスの画面では、あなたのブラウザが次の相手と直接通信します。どちらも本サービスを提供するために使っているもので、広告や解析のための送信はありません。'))
  check('PP 8章: Supabase の行',
    pp.includes('<strong>Supabase</strong>（5章の表の事業者）: ログインを始めるとき、ログインした状態を確かめるとき、ログアウトするとき。送られるのは、ログインのための情報（ログインの Cookie に入っている番号など）と、通信に必ず伴う情報（IP アドレス・ブラウザの種類など）です。'))
  check('PP 8章: Google の行',
    pp.includes('<strong>Google</strong>（Google LLC・アメリカ合衆国）: ログインしているとき、画面右上にプロフィール画像を表示するため。送られるのは、画像の URL と、通信に必ず伴う情報（IP アドレス・ブラウザの種類など）です。どの画面から読み込んだか（参照元）は送らない設定にしています。'))
  {
    const s8 = pp.slice(pp.indexOf('<strong>ブラウザから外部に送られる情報</strong>'), pp.indexOf('9. どのくらい保存するか'))
    check('PP 8章: 2行は入れ子の <ul className="list-disc pl-6 mt-1 space-y-1"> の中（6章の入れ子と同じ見た目）',
      /広告や解析のための送信はありません。\s*<ul className="list-disc pl-6 mt-1 space-y-1">\s*<li>\s*<strong>Supabase<\/strong>[\s\S]*?<\/li>\s*<li>\s*<strong>Google<\/strong>[\s\S]*?<\/li>\s*<\/ul>/.test(s8))
  }

  // 9章
  check('PP 9章: IP の保存期間（委託先の控え）',
    pp.includes('<strong>AIレポートの回数の記録（IP アドレス）</strong>: 記録した日から30日で消します（委託先の控え（バックアップ）に残った分は、委託先が定める期間で消えます）。'))

  // terms 第17条2項
  check('terms 第17条2項: 「法令で定める管轄裁判所のほか、横浜地方裁判所も」',
    tm.includes('<li>本サービスについて争いが生じたときは、法令で定める管轄裁判所のほか、横浜地方裁判所も第一審の管轄裁判所とします。</li>'))
  check('terms 第17条: 専属にしない（「専属」「横浜地方裁判所を第一審」が無い）', !tm.includes('専属') && !tm.includes('横浜地方裁判所を第一審'))

  // 本文そのものには穴が無い（残ってよいのは lib/legal/dates.ts の公開日だけ）
  check('2ページの本文に【 】が無い（残る穴は公開日だけ）', !pp.includes('【') && !tm.includes('【'))
}

console.log('(14) 規約の改定（出荷S1・効力の日 2026-12-18）と、改定の履歴')
{
  const tm = src.terms
  // 文の正は docs/design/no-cash-jp-2026-12-10/LEGAL.md #2（一字も変えない）
  const NEW_CLAUSE = '本サービスは、売買の記録を残すだけで、売買そのものは行いません。<strong>実際のお金は1円も動きません。</strong> 銀行口座や証券口座とつなぐ仕組みはなく、運営者が利用者のお金を預かることもありません。資産の運用もしません。「くらべる」などの試算で使う初期資金は、計算のための仮の金額です。'
  const HISTORY = '改定の履歴: 2026年12月18日 第2条2項'
  const i2 = tm.indexOf('第2条（本サービスの内容）')
  const i3 = tm.indexOf('第3条（')
  const clause2 = i2 >= 0 && i3 > i2 ? tm.slice(i2, i3) : ''
  check('/terms 第2条2項: 新しい文が一字違わずに1回ある（第2条の中）', clause2.split(NEW_CLAUSE).length === 2 && tm.split(NEW_CLAUSE).length === 2)
  check('/terms 第2条2項: 「本サービスは、売買の記録を残すだけで、売買そのものは行いません。」と「計算のための仮の金額です。」がある',
    clause2.includes('本サービスは、売買の記録を残すだけで、売買そのものは行いません。') && clause2.includes('計算のための仮の金額です。'))
  check('/terms: 古い文「すべて仮想の資金によるもの」がどこにも無い', !tm.includes('すべて仮想の資金によるもの'))
  check('/terms 第2条2項: 「実際のお金は1円も動きません。」は太字のまま（弱めない）', clause2.includes('<strong>実際のお金は1円も動きません。</strong>'))
  check("lib/legal/dates.ts: TERMS_REVISED_AT は '2026-12-18'・TERMS_ESTABLISHED_AT は '2026-12-04' のまま（制定日は変えない）",
    TERMS_REVISED_AT === '2026-12-18' && TERMS_ESTABLISHED_AT === '2026-12-04', `REVISED=${TERMS_REVISED_AT} ESTABLISHED=${TERMS_ESTABLISHED_AT}`)
  check('日付の行に「最終改定日: 2026年12月18日」が出る', legalDateLine(TERMS_REVISED_AT, TERMS_ESTABLISHED_AT) === '制定日: 2026年12月4日　最終改定日: 2026年12月18日')

  // 改定の履歴: 日付の行の下・前文より上に1行。出し分けない
  const iDate = tm.indexOf('{legalDateLine(TERMS_REVISED_AT, TERMS_ESTABLISHED_AT)}')
  const iHist = tm.indexOf(HISTORY)
  const iIntro = tm.indexOf('この規約は、InvestSim（以下「本サービス」）を使うときの決まりです。')
  check('/terms: 「改定の履歴: 2026年12月18日 第2条2項」が一字違わずに1回ある', iHist >= 0 && tm.split(HISTORY).length === 2 && tm.split('改定の履歴').length === 2)
  check('/terms: 改定の履歴は日付の行の下・前文より上', iDate >= 0 && iDate < iHist && iHist < iIntro)
  {
    const pOpen = tm.lastIndexOf('<p className="', iHist)
    const cls = /^<p className="([^"]*)">/.exec(tm.slice(pOpen))?.[1] ?? ''
    check('/terms: 改定の履歴の行は 12px 以上・--ink-2（日付の行と同じ text-small text-ink-2。薄めない）',
      iHist >= 0 && cls.split(' ').includes('text-small') && cls.split(' ').includes('text-ink-2') && !SMALL_CLASS.test(cls) && !/opacity/.test(cls), cls)
    check('/terms: 改定の履歴を出し分けていない（日付の行から前文までに && ・三項が無い）', iDate >= 0 && iIntro > iDate && !/&&|\?\s*\(|\?\s*</.test(tm.slice(iDate + 60, iIntro)))
  }

  // 告知（出荷N・2026-12-11〜17）は外した: /terms の日付の下の「お知らせ」と引用、フッターの1行
  check('/terms: 告知（「お知らせ: 2026年12月18日から、…」と <blockquote>）は外した', !tm.includes('お知らせ:') && !tm.includes('に改めます') && !/<blockquote\b/.test(tm))
  const footer = /<footer[\s\S]*?<\/footer>/.exec(strip(read('app/layout.tsx')))?.[0] ?? ''
  check('フッター: 告知の1行（「2026年12月18日に利用規約の第2条を改めます。」「お知らせを読む」）は外した', footer.length > 0 && !footer.includes('利用規約の第2条を改めます') && !footer.includes('お知らせを読む'))
  check('フッター: /terms へのリンクは運営者の行の1本だけに戻った', (footer.match(/<Link href="\/terms"/g) ?? []).length === 1)
  check('改定の履歴・新しい文に【 】を使っていない', !HISTORY.includes('【') && !NEW_CLAUSE.includes('【'))
}

console.log(`\nPASS ${passed} 件${failed ? `・FAIL ${failed} 件` : ''}`)
if (failed) process.exit(1)
