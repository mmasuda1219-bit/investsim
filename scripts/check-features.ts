// 投資家モデル（名人）を画面から隠す仕掛け（S1b・2026-09-25）の検査。
//   $env:PATH = "C:\Program Files\nodejs;$env:PATH"; npx tsx scripts/check-features.ts
//
// 正は DECISIONS.md 2026-09-24「サイトの目的を『再現性の追求』に格上げし、投資家モデルを画面から外し…」の決定(2):
// ファイルは消さず lib/features.ts の SHOW_INVESTOR_MODELS 1つで隠す。検査も同じ定数を読み、期待値をベタ書きしない。
//
// 見るもの:
//  - lib/features.ts が SHOW_INVESTOR_MODELS（boolean）を export している
//  - 画面の3か所がその定数で出し分けている（値に依らず「参照していること」を見る）:
//      /watch の <MasterSignals ×2（app/watch/client.tsx）／/stocks/[symbol] の <InvestorPanel／/learn の ANALYZE_MODE_TABS
//    値ごとの期待（true なら見える・false なら無い）は check-signals-undecidable.ts / check-analyze-s1.ts が同じ定数から導く。
//    ここでは /learn のタブだけ実際に import して「investor の有無 === 定数」を確かめる
//  - 名人の本体（lib/investors/・components/investors/・MasterSignals.tsx・InvestorPanel.tsx・/api/signals の route）が
//    HEAD と比べて無変更（git diff --quiet HEAD -- <path>。未追跡ファイルも無い）＝隠しただけで壊していない
//  - NAV の href・label・順序が不変（原則12。2026-09-29 S1「3段の道」以降は 書く→くらべる→読み返す の3段。
//    hint の文言は変えてよいが、隠している間は「名人」「投資家」を出さない）

import fs from 'fs'
import path from 'path'
import { spawnSync } from 'child_process'
import { SHOW_INVESTOR_MODELS, SHOW_LAB_9983, LAB_CRITIQUE_AI, LAB_SIGN_COLOR } from '../lib/features'
import { ANALYZE_MODE_TABS } from '../app/learn/page'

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
/** 注釈を落とす（注釈に書いた名前を「参照している」と誤検知しないため）。文字列の中の // は残す */
const stripTsComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
/** 配下の .ts / .tsx を集める（node_modules・.next は見ない）。NAV の添字参照を探すのに使う */
function walkTs(rel: string): string[] {
  const abs = path.join(ROOT, rel)
  if (!fs.existsSync(abs)) return []
  const out: string[] = []
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const r = `${rel}/${e.name}`
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.next') out.push(...walkTs(r)) }
    else if (/\.tsx?$/.test(e.name)) out.push(r)
  }
  return out
}
const FEATURES_IMPORT = /import \{ SHOW_INVESTOR_MODELS \} from '@\/lib\/features'/

console.log('■ lib/features.ts')
const features = stripTsComments(read('lib/features.ts'))
check('lib/features.ts: SHOW_INVESTOR_MODELS を export している（boolean）', /export const SHOW_INVESTOR_MODELS\b/.test(features) && typeof SHOW_INVESTOR_MODELS === 'boolean')
console.log(`  情報: SHOW_INVESTOR_MODELS = ${SHOW_INVESTOR_MODELS}（${SHOW_INVESTOR_MODELS ? '名人を出している' : '名人を隠している'}）`)

// 2026-10-09 S-A「添削プロトタイプ」（DECISIONS 同日）→ 2026-10-19 S-L1a で `/study`「学ぶ」として公開（DECISIONS 同日）。
// 3フラグは SHOW_AI_WATCH のすぐ下に同じ作法で置く。
//  - SHOW_LAB_9983 … 「学ぶ」の公開スイッチ。**公開か全面非表示かの二択**で、値は情報として出す
//    （ここでは真偽を固定しない。true の期待は scripts/check-lab-9983.ts (g) が見る）
//  - LAB_CRITIQUE_AI … /privacy・/terms が無い間は false でなければならない（個人情報保護法28条・不変条件）
//  - LAB_SIGN_COLOR … 色は既定「切」（DESIGN.md §4 P8）。true にする決定は DECISIONS に残してから
console.log('■ lib/lab の3フラグ（/study・2026-10-09 → 2026-10-19 公開）')
check('lib/features.ts: SHOW_LAB_9983・LAB_CRITIQUE_AI・LAB_SIGN_COLOR を export している（boolean・`: boolean = true|false` の形）',
  typeof SHOW_LAB_9983 === 'boolean' && typeof LAB_CRITIQUE_AI === 'boolean' && typeof LAB_SIGN_COLOR === 'boolean'
    && /export const SHOW_LAB_9983: boolean = (?:true|false)/.test(features) && /export const LAB_CRITIQUE_AI: boolean = (?:true|false)/.test(features) && /export const LAB_SIGN_COLOR: boolean = (?:true|false)/.test(features))
{
  const order = ['SHOW_INVESTOR_MODELS', 'SHOW_AI_WATCH', 'SHOW_LAB_9983', 'LAB_CRITIQUE_AI', 'LAB_SIGN_COLOR'].map(n => features.indexOf(`export const ${n}`))
  check('lib/features.ts: 並びは SHOW_INVESTOR_MODELS → SHOW_AI_WATCH → SHOW_LAB_9983 → LAB_CRITIQUE_AI → LAB_SIGN_COLOR', order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1])), order.join(','))
  check('lib/features.ts: 3フラグの右辺と注釈以外の行に session / user / cookies / headers / auth が無い（ログイン状態で出し分けない）', !/\b(session|cookies|headers|auth|signedIn)\b/.test(features))
  const legalPagesExist = fs.existsSync(path.join(ROOT, 'app/privacy/page.tsx')) && fs.existsSync(path.join(ROOT, 'app/terms/page.tsx'))
  check(`LAB_CRITIQUE_AI は /privacy・/terms が${legalPagesExist ? 'ある' : '無い'}ので ${legalPagesExist ? 'true でもよい' : 'false でなければならない'}`, legalPagesExist || LAB_CRITIQUE_AI === false)
  // 2026-10-09 オーナーの2度目の要望: /study でのみ色を使う（既定 true）。他の画面には広げない（DESIGN.md §4 P8 はそのまま）
  check('LAB_SIGN_COLOR は boolean（true ＝ /study だけ色を使う。false にすれば無彩色に戻る）', typeof LAB_SIGN_COLOR === 'boolean')
  console.log(`  情報: SHOW_LAB_9983 = ${SHOW_LAB_9983}（${SHOW_LAB_9983 ? '/study を公開している（検索に載せる・sitemap にある・ナビの段から入る）' : '/study は 404（全面非表示）'}）／LAB_CRITIQUE_AI = ${LAB_CRITIQUE_AI}／LAB_SIGN_COLOR = ${LAB_SIGN_COLOR}`)
}

console.log('■ 画面の3か所が同じ定数で出し分けている')
const watch = stripTsComments(read('app/watch/client.tsx'))
const msTotal = watch.split('<MasterSignals').length - 1
const msGuarded = (watch.match(/\{SHOW_INVESTOR_MODELS && \(\s*<MasterSignals\b/g) ?? []).length
check('/watch: <MasterSignals は2か所とも {SHOW_INVESTOR_MODELS && ( … )} の内側（定数を import している）', FEATURES_IMPORT.test(watch) && msTotal === 2 && msGuarded === 2, `total=${msTotal} guarded=${msGuarded}`)
check('/watch: MasterSignals の import は残っている', watch.includes("import { MasterSignals } from '@/components/MasterSignals'"))
const stock = stripTsComments(read('app/stocks/[symbol]/page.tsx'))
check('/stocks/[symbol]: <InvestorPanel は1か所で {SHOW_INVESTOR_MODELS && ( … )} の内側（定数を import している）',
  FEATURES_IMPORT.test(stock) && stock.split('<InvestorPanel').length - 1 === 1 && /\{SHOW_INVESTOR_MODELS && \(\s*<InvestorPanel symbol=\{symbol\} \/>/.test(stock))
check('/stocks/[symbol]: InvestorPanel の import は残っている', stock.includes("import { InvestorPanel } from '@/components/InvestorPanel'"))
const learn = stripTsComments(read('app/learn/page.tsx'))
check('/learn: ANALYZE_MODE_TABS は配列の書き換えではなく SHOW_INVESTOR_MODELS から導く（3タブの元の配列は残る）',
  FEATURES_IMPORT.test(learn)
    && /export const ANALYZE_MODE_TABS = SHOW_INVESTOR_MODELS\s*\?\s*ALL_ANALYZE_MODE_TABS\s*:\s*ALL_ANALYZE_MODE_TABS\.filter\(t => t\.id !== 'investor'\)/.test(learn)
    && learn.includes("{ id: 'investor', label: '投資家モデル' }"))
check(`/learn: 実際のタブに investor が${SHOW_INVESTOR_MODELS ? 'ある' : '無い'}（定数と一致）`, ANALYZE_MODE_TABS.some(t => t.id === 'investor') === SHOW_INVESTOR_MODELS, ANALYZE_MODE_TABS.map(t => t.id).join(','))
check("/learn: 投資家モデルのパネル（mode === 'investor' の hidden 切替）と InvestorModelPicker は残っている", learn.includes("mode === 'investor' ? 'space-y-6' : 'hidden'") && learn.includes('<InvestorModelPicker'))
// 2026-09-25: hidden（display:none）だけだと DOM とソースに「投資家モデル（1つ選択）」と投資家名が残る。
// 出荷後に本番 /learn の HTML で実際に見つかったので、他の3か所と同じ {SHOW_INVESTOR_MODELS && ( … )} に揃えた。
check('/learn: InvestorModelPicker のパネルも {SHOW_INVESTOR_MODELS && ( … )} の内側（隠している間は DOM に出さない）',
  /\{SHOW_INVESTOR_MODELS && \(\s*<div className=\{mode === 'investor' \? 'space-y-6' : 'hidden'\}>/.test(learn))

console.log('■ 名人の本体は HEAD と比べて無変更')
// `[symbol]` を git の pathspec が文字クラスと読まないよう :(literal) を付ける
const FROZEN = ['lib/investors', 'components/investors', 'components/MasterSignals.tsx', 'components/InvestorPanel.tsx', 'app/api/signals/[symbol]/route.ts']
// 2026-09-25 S1c（S1b レビュー S1）: 存在しないパスは git diff --quiet が 0 で返り、黙って PASS になる。
// 先に git ls-files で「追跡されているファイルが1件以上ある」ことを確かめる（消えた・移動した凍結物を見逃さない）
const untracked = FROZEN.filter(p => {
  const ls = spawnSync('git', ['ls-files', '--', `:(literal)${p}`], { cwd: ROOT, encoding: 'utf8' })
  return ls.status !== 0 || (ls.stdout ?? '').trim() === ''
})
check(`凍結パス ${FROZEN.length} 件はすべて git ls-files に1件以上ある（存在しないパスが黙って PASS しない）`, untracked.length === 0, untracked.join(', '))
for (const p of FROZEN) {
  const diff = spawnSync('git', ['diff', '--quiet', 'HEAD', '--', `:(literal)${p}`], { cwd: ROOT })
  const status = spawnSync('git', ['status', '--porcelain', '--untracked-files=all', '--', `:(literal)${p}`], { cwd: ROOT, encoding: 'utf8' })
  const dirty = (status.stdout ?? '').trim()
  check(`${p}: git diff --quiet HEAD で無変更・未追跡ファイルも無い`,
    diff.status === 0 && status.status === 0 && dirty === '',
    diff.error ? String(diff.error) : diff.status !== 0 ? `差分あり（exit ${diff.status}）` : dirty.replace(/\n/g, ' | '))
}

console.log('■ MasterSignals / InvestorPanel を読み込むファイルは3つだけ（フラグが唯一の門）')
// 2026-09-25 S1c（S1b レビュー S2）: 名人の部品を新しい場所から読み込むと、フラグの外で名人が画面に戻りうる。
// app / components / lib の .ts/.tsx を走査し、import 元が決まった3ファイルだけであることを見る（注釈は落とす）
const IMPORT_RE = /from\s+['"](?:@\/components\/|\.{1,2}\/(?:[^'"]*\/)?)(MasterSignals|InvestorPanel)['"]/g
const importers = new Map<string, string[]>()
const walk = (dir: string) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.next') walk(p) }
    else if (/\.tsx?$/.test(e.name)) {
      const src = stripTsComments(fs.readFileSync(p, 'utf8'))
      for (const m of src.matchAll(IMPORT_RE)) {
        const rel = path.relative(ROOT, p).replace(/\\/g, '/')
        importers.set(m[1], [...(importers.get(m[1]) ?? []), rel])
      }
    }
  }
}
for (const d of ['app', 'components', 'lib']) walk(path.join(ROOT, d))
const sortedImporters = (name: string) => [...new Set(importers.get(name) ?? [])].sort()
check('MasterSignals を import するのは app/watch/client.tsx と components/InvestorPanel.tsx だけ',
  JSON.stringify(sortedImporters('MasterSignals')) === JSON.stringify(['app/watch/client.tsx', 'components/InvestorPanel.tsx']), sortedImporters('MasterSignals').join(', '))
check('InvestorPanel を import するのは app/stocks/[symbol]/page.tsx だけ',
  JSON.stringify(sortedImporters('InvestorPanel')) === JSON.stringify(['app/stocks/[symbol]/page.tsx']), sortedImporters('InvestorPanel').join(', '))

console.log('■ NAV（components/SiteNav.tsx）')
const nav = stripTsComments(read('components/SiteNav.tsx'))
const navBody = nav.slice(nav.indexOf('export const NAV = ['), nav.indexOf('] as const'))
const entries = [...navBody.matchAll(/\{ href: '([^']+)',\s+label: '([^']+)',\s+hint: '([^']*)' \}/g)].map(m => ({ href: m[1], label: m[2], hint: m[3] }))
// 2026-10-19 オーナー決定（S-L1b・DECISIONS 同日）: 3段「書く→くらべる→読み返す」から**4段**へ。
// 1段目に「学ぶ」（/study）が入り、「読み返す」の段の呼び名を「振り返り」に変えた（画面の中の動詞「読み返す」は残す）。
// 2026-11-07 オーナー決定（DECISIONS 同日 D5・S-L2 を 2026-11-12 に実施）: 「学ぶ」を段から外し**3段**「書く→くらべる→振り返り」へ。
// 作ったものは消さず見せないだけ（SHOW_LAB_9983=false・段の定義は SiteNav の STUDY_STAGE に退避）。呼び名「振り返り」はそのまま。
// /watch は段に置かない（フッターの常設リンクから到達。そちらは scripts/check-watch-reachable.ts が見る）
const NAV_FIXED = [['/trade', '書く'], ['/learn', 'くらべる'], ['/review', '振り返り']]
check('NAV: href・label・順序が不変（原則12・3段: 書く→くらべる→振り返り）', JSON.stringify(entries.map(e => [e.href, e.label])) === JSON.stringify(NAV_FIXED), JSON.stringify(entries.map(e => [e.href, e.label])))
check(SHOW_INVESTOR_MODELS ? 'NAV: hint は3本とも空でない' : 'NAV: 隠している間は hint に「名人」「投資家」を出さない（無いものを約束しない）',
  entries.length === 3 && entries.every(e => e.hint.length > 0) && (SHOW_INVESTOR_MODELS || entries.every(e => !/名人|投資家/.test(e.hint))),
  entries.map(e => e.hint).join(' / '))
// 2026-10-19: 呼び名・説明文は**路で引く**（labelOf / hintOf）。添字（NAV[0] など）で読むと並びを変えた日に文が黙って嘘になる
check('SiteNav: labelOf(href)・hintOf(href) を export していて、見つからない路では投げる（綴り間違いを空文字にしない）',
  /export function labelOf\(/.test(nav) && /export function hintOf\(/.test(nav) && (nav.match(/throw new Error\(/g) ?? []).length >= 2)
{
  // 2026-10-20 レビュー S1: 添字だけでなく `NAV.at(0)`・`const x = NAV` のような持ち出しも拾う。lib/ も見る
  const INDEXED = /NAV\s*\[|NAV\.at\(|=\s*NAV\b/
  const indexUsers: string[] = []
  for (const f of [...walkTs('app'), ...walkTs('components'), ...walkTs('lib')]) {
    if (f === 'components/SiteNav.tsx') continue
    if (INDEXED.test(stripTsComments(read(f)))) indexUsers.push(f)
  }
  check('app/・components/・lib/ に NAV の添字参照・持ち出し（NAV[0]／NAV.at()／= NAV）が無い（路で引く＝labelOf / hintOf）', indexUsers.length === 0, indexUsers.join(', '))
  // 2026-10-20 レビュー W2: この定数と NAV の1段目は**必ず一緒に倒す**（片方だけだと 404 を指す段が残る）
  check('SHOW_LAB_9983 と NAV の /study が一致（フラグを倒すときはナビの段も外す。3点セットは lib/features.ts の注釈）',
    SHOW_LAB_9983 === entries.some(e => e.href === '/study'), `SHOW_LAB_9983=${SHOW_LAB_9983} / NAV に /study=${entries.some(e => e.href === '/study')}`)
  // 2026-11-12 S-L2: 段から外した「学ぶ」の定義は消さずに STUDY_STAGE へ退避した（戻す日に呼び名と説明文を作り直さない）。
  // NAV の外にあること・ホーム以外が読まないこと・ホームでも {SHOW_LAB_9983 && ( の内側だけで読むことを見る
  {
    const study = /export const STUDY_STAGE = \{ href: '([^']+)', label: '([^']+)', hint: '([^']+)' \} as const/.exec(nav)
    check("SiteNav: 段から外した「学ぶ」は STUDY_STAGE（href '/study'・label '学ぶ'・hint あり）として NAV の外に残っている",
      study != null && study[1] === '/study' && study[2] === '学ぶ' && study[3].length > 0 && nav.indexOf('export const STUDY_STAGE') > nav.indexOf('] as const'), study ? study.slice(1).join(' / ') : '見つからない')
    const studyUsers = [...walkTs('app'), ...walkTs('components'), ...walkTs('lib')]
      .filter(f => f !== 'components/SiteNav.tsx' && /\bSTUDY_STAGE\b/.test(stripTsComments(read(f))))
    check('STUDY_STAGE を読むのはホーム（app/(night)/page.tsx）だけ', JSON.stringify(studyUsers) === JSON.stringify(['app/(night)/page.tsx']), studyUsers.join(', '))
    const home = stripTsComments(read('app/(night)/page.tsx'))
    const gated = /\{SHOW_LAB_9983 && \(([\s\S]*?)<\/li>\s*\)\}/.exec(home)
    const outside = gated ? home.replace(gated[0], '') : home
    check('ホーム: STUDY_STAGE の呼び名・説明文は {SHOW_LAB_9983 && ( の内側だけで読む（import の行を除いて外側に出てこない）',
      gated != null && /STUDY_STAGE\.label/.test(gated[1]) && /STUDY_STAGE\.hint/.test(gated[1]) && !/STUDY_STAGE\./.test(outside))
  }
  // 2026-10-20 レビュー W5 の暫定措置: labelOf / hintOf は 'use client' の SiteNav から export されている。
  // サーバ側（'use client' の無いファイル）から呼ぶとクライアント境界を跨ぐので、当面は禁じて気づけるようにする。
  // 恒久解は lib/nav.ts への切り出し（NEXT-STEPS.md）
  const serverImporters: string[] = []
  for (const f of [...walkTs('app'), ...walkTs('components'), ...walkTs('lib')]) {
    const raw = read(f)
    if (!/\b(?:labelOf|hintOf)\b/.test(stripTsComments(raw))) continue
    if (!/from ['"](?:@\/components\/SiteNav|\.\.?\/[^'"]*SiteNav)['"]/.test(raw)) continue
    if (!/^\s*['"]use client['"]/m.test(raw)) serverImporters.push(f)
  }
  check("labelOf / hintOf を import しているのは 'use client' のファイルだけ（SiteNav が 'use client' のため。恒久解は lib/nav.ts への切り出し＝NEXT-STEPS.md）",
    serverImporters.length === 0, serverImporters.join(', '))
}

console.log('')
console.log(`PASS ${passed} 件 / FAIL ${failed} 件`)
if (failed) process.exit(1)
console.log('すべてPASS')
