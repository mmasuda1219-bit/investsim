// 「振り返りのレポート」の計算の層（lib/review/report/**・Phase 1・2026-11-07・PLAN-phase1.md）の検査。
//   $env:PATH = "C:\Program Files\nodejs;$env:PATH"; npx tsx scripts/check-review-report.ts
//
// 見るもの（番号は PLAN-phase1.md「作るファイル」の検査項目のまま。(10)(11) は画面の部品と出荷の門・2026-11-08）:
//  (1) 点が価格に依存しない: ScoreInput の Pick に価格・株数が無い。score.ts・aggregate.ts・text.ts が price／pnl／bars を参照しない。
//      買値・売値を極端に変えても点と集計（点の平均・書けている割合・4マスの件数・レーダー）が同じ。配点の合計 100・線 60・文だけ 12
//  (2) 4マスの境目: 59 → 下の段（60点未満）、60 → 上の段（60点以上）、61 → 上の段。±0 は4マスに入れず件数だけ。点の無い記録は unscoredCount
//  (3) 書けている割合と100点換算: 練習の満点 100、過去の記録（【注目】の欄なし）は 85 → 100。past の 30+25 → 65。見出しの無い記録は null。
//      降りる条件の段階・具体性の段階（西暦は数字に数えない）。割合の文は「N件のうちM件（P%）」
//  (4) 結果の定義: 一部売り（株数で重み付け・まだ残っている記録は保有中として扱う）、期間の当日と前日、日足無し、買った日を覆わない足、
//      期間が過ぎた日の足がまだ無い、±0、期間なし、見出しなし。既定の期間を当てはめない
//  (5) 並べ替えても同じ答え（60通り）・同じ入力を100回で同一・入力を書き換えない・Date.now／Math.random／fetch／process.env が無い
//  (6) text.ts の全文に禁止語が無い: 推奨・買い時・目標株価・予想・上がる・儲かる・「あと◯件」＋ scripts/lib/habits-forbidden.ts の一覧。
//      例外は無い（2026-11-19: 4マスの旧ラベル4つを消したので、最後の例外も外した。05 の節名は「前回からの変化」に改名して 2026-11-08 に外してある）。固定文の一致。
//      2026-11-19 オーナー決定（4マスの言葉をホームにそろえる）: text.ts と components/review-report/** の画面に出る文字（注釈を除く）と、描いた結果（本文・aria-label）に
//      「判断の質」「良い判断」「雑な判断」「勝った」「負けた」「添削」「運と実力の切り分け」「切り分け」が無い（ホームの LEGAL §2-5 の7語＋「切り分け」）。
//      QUADRANT_LABEL が無い・マスの名前は QUADRANT_SUB・読み上げ名は 段・列：呼び名（quadrantCellName）・節名は「結果と、書いた過程を分けて見る」
//  (7) 見本（scripts/fixtures/review-report-seed.ts）: import するのは app/dev/** とこの検査だけ。見分け用の文字列・実在しない記号・取得元ラベル。
//      24件・降りる条件の記載 29%前後・材料がばらける・結果が出たもの 18件前後・レーダーの今回と前回がある
//  (8) 下限と、0件の月・10件未満
//  (9) scripts/check-review.ts (1) の除外は lib/review/report/ だけで、理由と日付（2026-11-07・PLAN-phase1.md）が書いてある
//  (10) 画面（2026-11-08・3つ目のスライス）: components/review-report/**・app/review/page.tsx・app/dev/review-report/page.tsx に
//      infinite・@keyframes・opacity-0・animate- が無い（/review の読み込み中の骨組み motion-safe:animate-pulse 1つだけは check-review.ts (9) が
//      残すと決めているので許す）／IntersectionObserver は useRevealOnce.ts だけ／requestAnimationFrame は charts/Radar.tsx だけ／
//      材料別の棒・4マス・書けている割合の図に緑・赤が無い／開発用ページは notFound・NODE_ENV・見本の import を持つ／sitemap に /dev が無い／
//      見本の集計で <ReviewReport> を実際に描いて、免責の1文が4つ以上・禁止語なし・見分け用の文字列が出ない。日付と状態の文・件数の文／
//      材料別の棒の列が全行で同じ（qa Q1）・図の fontSize が 390px で 12px 以上（qa Q2）・ドーナツの凡例が折れない（qa Q3）・中央と分母の1文（qa Q4）／
//      legal-compliance 2026-11-08 の不変条件: 4マスの丸にリンク・銘柄名・記録番号が無い・最近の記録の行に点と4マスの札が無い・材料別の棒は固定順・
//      課金の語が無い・呼び名の断りと材料別の断りと『外れるとしたら』の文が描いた結果に出る（今日の株価を入れないことは (4)）
//  (11) 出荷の門: 本番ビルド（.next/BUILD_ID）があるときだけ、.next 配下（node_modules・cache・dev を除く）に SEED-FIXTURE-DO-NOT-SHIP と「開発用の見本」が0件、見本のファイル名 review-report-seed がソースマップ（.map）以外で0件（qa Q6）。
//       2026-11-09 reviewer W1: 開発用ページの似た場面の区画の見分け用の文字列 DEV-SIMILAR-DO-NOT-SHIP も .map 以外で0件（その文字列が区画の中に1回だけあることは常に見る）。
//       2026-11-10 Phase 1b-2: 決算発表の届出の区画（earningsView）の DEV-EARNINGS-DO-NOT-SHIP も同じ扱い。
//      無ければ「SKIP」と出して通す。2026-11-10 reviewer W1: BUILD_ID が本番に入りうるソース（app/dev/review-report/page.tsx・components/review-report/**・
//      lib/review/report/**・app/review/**・見本）の最終更新より古いときも「SKIP（ビルドが古い）」（古い束を見て PASS にしない）。SKIP の件数は最後の集計に出す
//
// 実ネットワーク不要。合成の記録はこの検査の中と見本だけ（製品コードに入れない）。

import fs from 'fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import path from 'path'
import { aggregateReport as aggregateReportAt, MIN_RECORDS_FOR_TENDENCY, MIN_RECORDS_PER_MATERIAL, monthKey, pickAnalysis, quadrantOf, RADAR_WINDOW, weekIndex } from '../lib/review/report/aggregate'
import { dayKey, isClosed, outcomeOf, plannedDeadline, reportOutcomeOf } from '../lib/review/report/outcome'
import { entryFields, EXIT_RULE_TEXT_ONLY, exitRuleLevel, hasUnitNumber, PROCESS_THRESHOLD, SCORE_WEIGHTS, scoreRecord, SPECIFICITY_HALF } from '../lib/review/report/score'
import * as TEXT from '../lib/review/report/text'
import { COMPLETENESS_KEYS, MATERIAL_BUCKETS, QUADRANT_KEYS, RADAR_AXES, SCORE_KEYS, type Outcome, type OutcomeInput, type ReportItem, type ReportOutcome, type ScoreInput } from '../lib/review/report/types'
import { SEED_BARS, SEED_FIXTURE_DO_NOT_SHIP, SEED_NOW, SEED_RECORDS, SEED_SOURCE_LABEL } from './fixtures/review-report-seed'
import { HABITS_FORBIDDEN_ALL } from './lib/habits-forbidden'
import { ReviewReport, recentRecordsOf, reportItemsOf } from '../components/review-report/ReviewReport'
import { Accumulation } from '../components/review-report/Accumulation'
import type { HistoricalBar } from '../types'

let passed = 0
let failed = 0
/** 見られなかった検査（FAIL にはしないが、最後の集計に件数を出す。2026-11-10 reviewer W1） */
let skipped = 0
const skippedNames: string[] = []
function skip(name: string) {
  skipped++
  skippedNames.push(name)
  console.log(`  SKIP ${name}`)
}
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
/** 開発用ページの「過去の似た場面では」の区画（similarView）に直書きした見分け用の文字列（(11) が本番の束で探す） */
const DEV_SIMILAR_DO_NOT_SHIP = 'DEV-SIMILAR-DO-NOT-SHIP'
/** 開発用ページの「過去の決算発表の届出では」の区画（earningsView・1b-2）に直書きした見分け用の文字列（(11) が本番の束で探す） */
const DEV_EARNINGS_DO_NOT_SHIP = 'DEV-EARNINGS-DO-NOT-SHIP'
const exists = (rel: string) => fs.existsSync(path.join(ROOT, rel))
/** 注釈を落とす。文字列の中の // は残す（check-review.ts と同じ） */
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
function walk(rel: string): string[] {
  const abs = path.join(ROOT, rel)
  if (!fs.existsSync(abs)) return []
  const out: string[] = []
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.next') continue
    const r = `${rel}/${e.name}`
    if (e.isDirectory()) out.push(...walk(r))
    else if (/\.(ts|tsx|mts|js|mjs)$/.test(e.name)) out.push(r)
  }
  return out
}
/** 文字列リテラル（'…' "…" `…`）の中身 */
function literals(code: string): string[] {
  const out: string[] = []
  for (const m of code.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) out.push(m[1] ?? m[2] ?? m[3] ?? '')
  return out
}
const j = (v: unknown) => JSON.stringify(v)

const REPORT_LIB = walk('lib/review/report')
/**
 * 2026-11-19 オーナー決定（4マスの言葉をホームにそろえる）: レポートの画面に出さない語。ホームの LEGAL §2-5（docs/design/home-2026-11-14/LEGAL.md・
 * scripts/check-entry.ts の LEGAL_2_5）の7語すべてと、旧い節名の言い換えで戻りやすい「切り分け」（「実力と運を切り分ける」の類。LEGAL §1 の出せない言い方）。
 * 一覧はホームの検査と別々に持っている（共有の置き場所は作っていない。語を足すときは両方を見る）。
 * 点は「書いた中身」の点（SCOPE_NOTE）なので、「良い判断／雑な判断」と呼ぶと言い過ぎになる。「実力」は呼び名（QUADRANT_SUB）と断り（QUADRANT_NAME_NOTE）に出るので入れない
 */
const HOME_ALIGNED_WORDS = ['判断の質', '良い判断', '雑な判断', '勝った', '負けた', '添削', '運と実力の切り分け', '切り分け'] as const
const code = (f: string) => stripComments(read(f))

// ── 合成の記録（この検査の中だけ） ─────────────────────────────────────────────
const DAY = 86_400_000
const T0 = Date.UTC(2026, 0, 12, 1, 0, 0) // 2026-01-12（月）01:00 UTC
type Fields = Record<string, string>
const compose = (f: Fields | string | null) =>
  f === null ? null : typeof f === 'string' ? f : Object.entries(f).filter(([, v]) => v).map(([k, v]) => `【${k}】${v}`).join('\n')
let seqN = 0
type Rec = ScoreInput & OutcomeInput & { symbol: string }
function R(o: { id?: string; source?: 'practice' | 'past'; day: number; entry: Fields | string | null; price?: number; shares?: number; sells?: { day: number; price: number; shares?: number }[] }): Rec {
  seqN++
  const shares = o.shares ?? 10
  return {
    id: o.id ?? `r${String(seqN).padStart(3, '0')}`,
    seq: seqN,
    source: o.source ?? 'practice',
    entryAt: T0 + o.day * DAY,
    entryReason: compose(o.entry),
    entryPrice: o.price ?? 100,
    shares,
    sells: (o.sells ?? []).map(s => ({ exitAt: T0 + s.day * DAY + 3_600_000, exitPrice: s.price, shares: s.shares ?? shares })),
    symbol: 'TEST',
  }
}
/** 平日だけの日足。終値は step(i) */
function mkBars(startDay: number, n: number, step: (i: number) => number): HistoricalBar[] {
  const out: HistoricalBar[] = []
  for (let i = 0, d = startDay; out.length < n; d++) {
    const ms = T0 - 3_600_000 + d * DAY // 00:00 UTC
    const dow = new Date(ms).getUTCDay()
    if (dow === 0 || dow === 6) continue
    const c = step(i++)
    out.push({ time: Math.floor(ms / 1000), open: c, high: c + 1, low: c - 1, close: c, volume: 1000 })
  }
  return out
}
/** 集計は now を引数で受ける（2026-11-08 reviewer W4）。この検査では既定を見本の「いま」にする（月の並びを見る検査は now を明示する） */
const aggregateReport = (xs: readonly ReportItem[], now: number = SEED_NOW) => aggregateReportAt(xs, now)
const outcomeOnly = (kind: Outcome['kind'], pct: number | null, reason: ReportOutcome['reason'] = null): ReportOutcome =>
  kind === 'pending' || kind === 'unpriced'
    ? { kind, returnPct: null, reason: reason ?? (kind === 'pending' ? 'noPlan' : 'noBars') }
    : { kind, returnPct: pct, reason: null }
const item = (r: ScoreInput, kind: Outcome['kind'], pct: number | null = null, reason: ReportOutcome['reason'] = null): ReportItem => ({ id: r.id, seq: r.seq, source: r.source, entryAt: r.entryAt, entryReason: r.entryReason, outcome: outcomeOnly(kind, pct, reason) })

const SEED_ITEMS: ReportItem[] = SEED_RECORDS.map(r => ({ ...r, outcome: reportOutcomeOf(outcomeOf(r, SEED_BARS[r.symbol] ?? null, SEED_NOW)) }))

// ═════════════════════════════════════════════════════════════════════════════
console.log('■ (1) 点が価格に依存しない')
{
  const types = code('lib/review/report/types.ts')
  const pick = /export type ScoreInput = Pick<ReviewRecord,([^>]+)>/.exec(types)?.[1] ?? ''
  check(`ScoreInput は ReviewRecord から id・seq・source・entryAt・entryReason だけ（Pick: ${pick.trim()}）`,
    pick.length > 0 && !/Price|shares|sells|symbol|name/.test(pick) && ['id', 'seq', 'source', 'entryAt', 'entryReason'].every(k => pick.includes(`'${k}'`)))
  check('ReportItem（集計の入力）は ScoreInput ＋ outcome（ReportOutcome）だけ', /export type ReportItem = ScoreInput & \{ outcome: ReportOutcome \}/.test(types))
  // 2026-11-08 reviewer S1: 集計の結果の札は kind・returnPct・reason だけ（買値・売値・終値を持つ basis を型から外す）
  check("ReportOutcome は Pick<Outcome, 'kind' | 'returnPct'> ＋ reason だけ（basis を持たない）",
    /export type ReportOutcome = Pick<Outcome, 'kind' \| 'returnPct'> & \{ reason: PendingReason \| UnpricedReason \| null \}/.test(types))
  for (const f of ['lib/review/report/score.ts', 'lib/review/report/aggregate.ts', 'lib/review/report/text.ts']) {
    const c = code(f)
    const hit = /entryPrice|exitPrice|averageExitPrice|currentPrice|\bprice\b|\bpnl|\bbars\b|\.close\b/.exec(c)?.[0]
    check(`${f}: 価格・損益・日足の参照が無い`, !hit, hit)
  }
  check('価格を読むのは outcome.ts だけ（entryPrice・exitPrice・close を参照する）', /entryPrice/.test(code('lib/review/report/outcome.ts')) && /\.close\b/.test(code('lib/review/report/outcome.ts')))
  const base = SEED_RECORDS.map(r => j(scoreRecord(r)))
  const priced = SEED_RECORDS.map((r, i) => ({ ...r, entryPrice: 1 + i * 997, shares: 1, sells: r.sells.map(s => ({ ...s, exitPrice: 5000 - i })) }))
  check('買値・売値・株数を変えても、24件の点がすべて同じ', priced.every((r, i) => j(scoreRecord(r)) === base[i]))
  // 集計: 結果の札の向きを保ったまま騰落率の大きさを変えても、点の平均・書けている割合・4マスの件数・レーダーは同じ（根拠別の平均だけが動く）
  const scaled = SEED_ITEMS.map(it => ({ ...it, outcome: { ...it.outcome, returnPct: it.outcome.returnPct === null ? null : it.outcome.returnPct * 37 } }))
  const a = aggregateReport(SEED_ITEMS)
  const b = aggregateReport(scaled)
  check('騰落率の大きさを変えても、点の月平均・書けている割合・4マス・レーダー・材料の内訳が同じ',
    j(a.months) === j(b.months) && j(a.completeness) === j(b.completeness) && j(a.quadrants) === j(b.quadrants) && j(a.radar) === j(b.radar) && j(a.materials) === j(b.materials))
  check('配点の合計は 100（30／25／15／15／15）・線は 60・文だけは 12・片方は 15',
    Object.values(SCORE_WEIGHTS).reduce((s, x) => s + x, 0) === 100 && SCORE_WEIGHTS.specificity === 30 && SCORE_WEIGHTS.exitRule === 25 && SCORE_WEIGHTS.plannedHold === 15 && SCORE_WEIGHTS.materialBreadth === 15 && SCORE_WEIGHTS.catalyst === 15 && PROCESS_THRESHOLD === 60 && EXIT_RULE_TEXT_ONLY === 12 && SPECIFICITY_HALF === 15)
  check('配点の項目は SCORE_KEYS の5つ・SCORE_WEIGHTS の定義は score.ts の1か所だけ',
    SCORE_KEYS.length === 5 && walk('lib').filter(f => /\bSCORE_WEIGHTS\s*[:=]/.test(code(f))).join(',') === 'lib/review/report/score.ts')
  check('PROCESS_THRESHOLD の定義も score.ts の1か所だけ', walk('lib').filter(f => /\bPROCESS_THRESHOLD\s*=/.test(code(f))).join(',') === 'lib/review/report/score.ts')
  // 2026-11-08 reviewer W7: 画面の側（部品・/review・開発用ページ）にも重複の定義と 60 の直書きが無いことを見る
  {
    const SCREEN_SIDE = [...walk('components/review-report'), ...walk('app/review'), ...walk('app/dev'), ...REPORT_LIB]
    const dup = SCREEN_SIDE.filter(f => f !== 'lib/review/report/score.ts' && /\b(?:SCORE_WEIGHTS|PROCESS_THRESHOLD)\s*[:=](?!=)/.test(code(f)))
    check(`SCORE_WEIGHTS・PROCESS_THRESHOLD の定義は components/review-report・app/review・app/dev にも無い（実測: ${dup.join(', ') || 'なし'}）`, dup.length === 0)
    const lit = SCREEN_SIDE.filter(f => />=\s*60\b|<\s*60\b|>\s*59\b|<=\s*59\b/.test(code(f)))
    check(`「>= 60」「< 60」など線の値の直書きが lib/review/report・components/review-report・app/review・app/dev に無い（PROCESS_THRESHOLD を使う。実測: ${lit.join(', ') || 'なし'}）`, lit.length === 0)
  }
}

console.log('■ (2) 4マスの境目')
{
  check('59・上で終えた → 60点未満の段（roughWin）', quadrantOf(59, 'win') === 'roughWin')
  check('60・上で終えた → 60点以上の段（goodWin。線の上は「以上」の側）', quadrantOf(60, 'win') === 'goodWin')
  check('61・上で終えた → 60点以上の段（goodWin）', quadrantOf(61, 'win') === 'goodWin')
  check('59・下で終えた → 60点未満の段（roughLoss）／60・下で終えた → 60点以上の段（goodLoss）', quadrantOf(59, 'loss') === 'roughLoss' && quadrantOf(60, 'loss') === 'goodLoss')
  const full: Fields = { 見立て: '売上が前年比+18%と伸びているので買う。株価も下がっているから入りやすい。半年は持つ。', 注目: '次の決算', 降りる条件: '株価が-15%になったら売る' }
  const items: ReportItem[] = [
    item(R({ day: 0, entry: full }), 'win', 5), // 100点・上
    item(R({ day: 1, entry: full }), 'loss', -5), // 100点・下
    item(R({ day: 2, entry: { 見立て: 'なんとなく' } }), 'win', 5), // 0点・上
    item(R({ day: 3, entry: { 見立て: 'なんとなく' } }), 'loss', -5), // 0点・下
    item(R({ day: 4, entry: full }), 'flat', 0), // ±0 → 4マスに入れない
    item(R({ day: 5, entry: '見出しの無い旧形式' }), 'win', 5), // 点なし・結果あり
    item(R({ day: 6, entry: full }), 'pending'),
    item(R({ day: 7, entry: full }), 'unpriced'),
  ]
  const q = aggregateReport(items).quadrants
  const by = Object.fromEntries(q.cells.map(c => [c.key, c.count]))
  check('4マス: 良い・上 1／良い・下 1／雑・上 1／雑・下 1（placed 4）', q.placed === 4 && by.goodWin === 1 && by.goodLoss === 1 && by.roughWin === 1 && by.roughLoss === 1, j(q))
  check('±0 は flatCount 1（4マスに入れない）・点の無い記録は unscoredCount 1・結果待ち 1・出せなかった 1', q.flatCount === 1 && q.unscoredCount === 1 && q.pendingCount === 1 && q.unpricedCount === 1, j(q))
  check('結果が出た件数 decidedCount は 上・下・±0 の合計（6）', aggregateReport(items).decidedCount === 6)
  check('4マスの区分は固定順（goodLoss → goodWin → roughLoss → roughWin）・0件でも全部', q.cells.map(c => c.key).join(',') === QUADRANT_KEYS.join(',') && aggregateReport([]).quadrants.cells.length === 4)
}

console.log('■ (3) 書けている割合と100点換算')
{
  const full: Fields = { 見立て: '売上が前年比+18%と伸びているので買う。株価も下がっているから入りやすい。半年は持つ。', 注目: '次の決算', 降りる条件: '株価が-15%になったら売る' }
  const pr = scoreRecord(R({ day: 0, entry: full }))
  check('練習の満点 → 100・5項目すべて対象', pr.total === 100 && pr.items.length === 5 && pr.items.every(i => i.applicable && i.earned === i.max), j(pr))
  const { 注目: _omit, ...pastFull } = full
  const pa = scoreRecord(R({ day: 0, source: 'past', entry: pastFull }))
  check('過去の記録の満点（【注目】の欄なし）→ 85 を 100 に換算・【注目】は applicable: false・earned 0',
    pa.total === 100 && pa.items.find(i => i.key === 'catalyst')?.applicable === false && pa.items.find(i => i.key === 'catalyst')?.earned === 0, j(pa))
  const half = scoreRecord(R({ day: 0, source: 'past', entry: { 見立て: '売上が前年比+18%と伸びているので買う。', 降りる条件: '株価が-15%になったら売る' } }))
  check('過去の記録: 具体性 30 ＋ 降りる条件 25 ＝ 55/85 → 65', half.total === 65, j(half))
  const samePractice = scoreRecord(R({ day: 0, entry: { 見立て: '売上が前年比+18%と伸びているので買う。', 注目: '', 降りる条件: '株価が-15%になったら売る' } }))
  check('同じ文でも練習の記録（【注目】が空）なら 55/100 → 55（欄があるのに書いていない）', samePractice.total === 55, j(samePractice))
  const old = scoreRecord(R({ day: 0, entry: 'なんとなく上がりそうだったので' }))
  check('見出しの無い旧形式 → total null・項目はすべて対象外', old.total === null && old.items.length === 5 && old.items.every(i => !i.applicable && i.earned === 0))
  check('理由なし（null）→ total null', scoreRecord(R({ day: 0, entry: null })).total === null)
  const exits: [string, number][] = [
    ['株価が-15%になったら売る', 25], ['買値から10%下がったら売る', 25], ['$95を割ったら', 25], ['1,200円を割ったら', 25],
    ['成長率が15%を割ったら', 25], ['成長率が15%を割ったら / 株価が-20%になったら売る', 25],
    ['次の決算が悪かったら', 12], ['なんとなく怖くなったら', 12], ['3年は持つ', 12], ['金利が上がったら', 12],
    ['決めていなかった', 0], ['なし', 0], ['', 0],
  ]
  for (const [t, pts] of exits) {
    const r = scoreRecord(R({ day: 0, entry: { 見立て: 'なんとなく', 降りる条件: t } }))
    check(`降りる条件「${t}」→ ${pts}点（${exitRuleLevel(t)}）`, r.items.find(i => i.key === 'exitRule')?.earned === pts, j(r.items.find(i => i.key === 'exitRule')))
  }
  const spec: [string, number][] = [
    ['売上が前年比+18%と伸びているので買う。', 30],
    ['売上が伸びているので買う。', 15],
    ['直近の四半期で売上は前年比+18%、営業利益率は12%で前年並み。', 15],
    ['$150を割っていたので買った。', 15],
    ['2026年に新工場が動く予定。', 0],
    ['なんとなく良さそう。', 0],
  ]
  for (const [t, pts] of spec) {
    const r = scoreRecord(R({ day: 0, entry: { 見立て: t } }))
    check(`具体性「${t}」→ ${pts}点`, r.items.find(i => i.key === 'specificity')?.earned === pts, j(r.items.find(i => i.key === 'specificity')))
  }
  check('単位つきの数字: 「+18%」「1,200円」「3期」「2割」「300億円」は数える・「2026年」「150」は数えない',
    ['前年比+18%', '1,200円', '3期続けて', '2割ほど', '300億円', '１５％'].every(hasUnitNumber) && !['2026年に', '150を割ったら', '数字なし'].some(hasUnitNumber))
  const hold = scoreRecord(R({ day: 0, entry: { 見立て: '半年は持つ。', 降りる条件: '' } }))
  const holdExit = scoreRecord(R({ day: 0, entry: { 見立て: 'なんとなく', 降りる条件: '3か月は持つ' } }))
  const noHold = scoreRecord(R({ day: 0, entry: { 見立て: '3日連続で下げた。決算は3か月ごと。' } }))
  check('予定の期間: 【見立て】「半年は持つ」→ 15・【降りる条件】「3か月は持つ」→ 15・「3日連続」「3か月ごと」→ 0',
    hold.items.find(i => i.key === 'plannedHold')?.earned === 15 && holdExit.items.find(i => i.key === 'plannedHold')?.earned === 15 && noHold.items.find(i => i.key === 'plannedHold')?.earned === 0)
  const breadth = scoreRecord(R({ day: 0, entry: { 見立て: '売上が伸びているので買う。株価が下がっているから、いまのうちに買う。' } }))
  const one = scoreRecord(R({ day: 0, entry: { 見立て: '売上が伸びているので買う。' } }))
  check('材料が2種類以上（会社の数字＋値動き）→ 15・1種類 → 0', breadth.items.find(i => i.key === 'materialBreadth')?.earned === 15 && one.items.find(i => i.key === 'materialBreadth')?.earned === 0)

  // 書けている割合（見本 24 件）
  const c = Object.fromEntries(aggregateReport(SEED_ITEMS).completeness.map(x => [x.key, x]))
  check('見本: 見立て 23/23・予定の期間 12/23・降りる条件 7/23・注目 9/11（分母は練習の記録だけ）',
    c.thesis.total === 23 && c.thesis.written === 23 && c.plannedHold.written === 12 && c.exitRule.total === 23 && c.exitRule.written === 7 && c.catalyst.total === 11 && c.catalyst.written === 9, j(c))
  check('書けている割合の項目は固定順（thesis → plannedHold → exitRule → catalyst）', aggregateReport(SEED_ITEMS).completeness.map(x => x.key).join(',') === COMPLETENESS_KEYS.join(','))
  check('ofText(24, 7) → 「24件のうち7件（29%）」・分母0 → 「0件のうち0件」', TEXT.ofText(24, 7) === '24件のうち7件（29%）' && TEXT.ofText(0, 0) === '0件のうち0件')
  check('02① の見出し: いちばん書けていない「降りる条件」から「…23件のうち16件（70%）で空欄でした。」',
    TEXT.tendencyHeading(aggregateReport(SEED_ITEMS).completeness) === 'いちばん書けていないのは「降りる条件」です。23件のうち16件（70%）で空欄でした。', TEXT.tendencyHeading(aggregateReport(SEED_ITEMS).completeness))
  check('02① の見出し: 全部書けていれば「4つの項目は、どの記録にも書けていました。」', TEXT.tendencyHeading(COMPLETENESS_KEYS.map(key => ({ key, total: 5, written: 5 }))).includes('どの記録にも書けていました'))
  check('scoreText: 72 → 「72点」・null → 「点なし」', TEXT.scoreText(72) === '72点' && TEXT.scoreText(null) === '点なし')
  check('returnText: +3.2% ／ −1% ／ ±0%（マイナスは U+2212）', TEXT.returnText(3.21) === '+3.2%' && TEXT.returnText(-1) === '−1%' && TEXT.returnText(0) === '±0%' && TEXT.returnText(-0.04) === '±0%')
}

console.log('■ (4) 結果の定義（outcomeOf を実際に呼ぶ）')
{
  const plan: Fields = { 見立て: '20日は持つ。', 降りる条件: '' }
  const NOW = T0 + 400 * DAY
  // 一部売り（2回に分けて売り切った）: 4株@110 ＋ 6株@90 → 平均 98 → 下（単純平均なら 100 で ±0 になる）
  const split = R({ day: 0, entry: plan, price: 100, shares: 10, sells: [{ day: 5, price: 110, shares: 4 }, { day: 9, price: 90, shares: 6 }] })
  const o1 = outcomeOf(split, null, NOW)
  check('売り終えた（2回に分けて）: 株数で重み付けした売値の平均 98 vs 買値 100 → 下 −2%', o1.kind === 'loss' && o1.returnPct !== null && Math.abs(o1.returnPct + 2) < 1e-9 && o1.basis.kind === 'sold' && o1.basis.soldShares === 10 && Math.abs(o1.basis.averageExitPrice - 98) < 1e-9, j(o1))
  // 一部だけ売ってまだ残っている → 保有中として扱う（日足で見る）
  const partial = R({ day: 0, entry: plan, price: 100, shares: 10, sells: [{ day: 5, price: 150, shares: 4 }] })
  const bars = mkBars(-5, 60, i => 100 + i) // 上向き
  const o2 = outcomeOf(partial, bars, NOW)
  check('一部だけ売って残っている記録は保有中: 売値（150）を使わず、日足の終値どうしで決める（basis held）', o2.kind === 'win' && o2.basis.kind === 'held' && !isClosed(partial), j(o2))
  // 期間の当日と前日
  const held = R({ day: 0, entry: plan, price: 100 })
  const deadline = plannedDeadline(held) as number
  check('plannedDeadline = entryAt ＋ 20日', deadline === held.entryAt + 20 * DAY)
  const onDay = outcomeOf(held, bars, deadline)
  const dayBefore = outcomeOf(held, bars, deadline - 1)
  check('期間の当日（now = 期限）→ 結果が出る・期限の日以降の最初の足 vs 買った日の足', onDay.kind === 'win' && onDay.basis.kind === 'held' && onDay.basis.from.day === dayKey(held.entryAt) && onDay.basis.to.day >= dayKey(deadline) && onDay.basis.plannedDays === 20, j(onDay))
  check('期間の前日（now = 期限 − 1ms）→ 結果待ち（planNotYet）', dayBefore.kind === 'pending' && dayBefore.basis.kind === 'none' && dayBefore.basis.reason === 'planNotYet', j(dayBefore))
  check('期限の日に足が無ければ（週末）、その後の最初の足を使う', (() => {
    // 期限を土曜にする: 買いが月曜（T0）＋ 19日 → 土曜 … 「19日は持つ」
    const sat = R({ day: 0, entry: { 見立て: '19日は持つ。' }, price: 100 })
    const o = outcomeOf(sat, bars, NOW)
    const dl = dayKey(sat.entryAt + 19 * DAY)
    return o.basis.kind === 'held' && new Date(`${dl}T00:00:00Z`).getUTCDay() === 6 && o.basis.to.day > dl && new Date(`${o.basis.to.day}T00:00:00Z`).getUTCDay() === 1
  })())
  // 日足無し
  check('日足が null → 出せなかった（noBars）', outcomeOf(held, null, NOW).kind === 'unpriced' && (outcomeOf(held, null, NOW).basis as { reason: string }).reason === 'noBars')
  check('日足が [] → 出せなかった（noBars）', (outcomeOf(held, [], NOW).basis as { reason: string }).reason === 'noBars')
  check('買った日より後から始まる足（買った日を覆っていない）→ 出せなかった（noEntryBar）', (outcomeOf(held, mkBars(10, 30, i => 100 + i), NOW).basis as { reason: string }).reason === 'noEntryBar')
  check('期限の日の足がまだ無い（足が期限の前で終わる）→ 出せなかった（noAfterBar）', (outcomeOf(held, mkBars(-5, 10, i => 100 + i), NOW).basis as { reason: string }).reason === 'noAfterBar')
  // ±0
  const flatSold = R({ day: 0, entry: plan, price: 100, sells: [{ day: 3, price: 100 }] })
  check('売値 ＝ 買値 → ±0（flat・returnPct 0）', outcomeOf(flatSold, null, NOW).kind === 'flat' && outcomeOf(flatSold, null, NOW).returnPct === 0)
  const flatHeld = outcomeOf(held, mkBars(-5, 60, () => 100), NOW)
  check('保有中で終値が同じ → ±0', flatHeld.kind === 'flat' && flatHeld.returnPct === 0)
  // 期間なし・見出しなし → 結果待ち（既定の期間を当てはめない）
  const noPlan = R({ day: 0, entry: { 見立て: '決算が良かった', 降りる条件: '株価が-10%になったら売る' } })
  const o5 = outcomeOf(noPlan, bars, NOW)
  check('予定の期間が無い保有中 → 結果待ち（noPlan）。日足があっても既定の期間を当てはめない', o5.kind === 'pending' && (o5.basis as { reason: string }).reason === 'noPlan' && plannedDeadline(noPlan) === null, j(o5))
  const oldOpen = outcomeOf(R({ day: 0, entry: '見出しの無い旧形式' }), bars, NOW)
  check('見出しの無い保有中 → 結果待ち（noPlan）', oldOpen.kind === 'pending' && (oldOpen.basis as { reason: string }).reason === 'noPlan')
  const oldSold = outcomeOf(R({ day: 0, entry: '見出しの無い旧形式', price: 100, sells: [{ day: 3, price: 103 }] }), null, NOW)
  check('見出しの無い売り終えた記録でも、結果は出る（上 +3%）', oldSold.kind === 'win' && oldSold.returnPct !== null && Math.abs(oldSold.returnPct - 3) < 1e-9)
  check('降りる条件に書いた期間（「3か月は持つ」）も予定の期間として読む', plannedDeadline(R({ day: 0, entry: { 見立て: 'x', 降りる条件: '3か月は持つ' } })) === T0 + 90 * DAY)
  const src = code('lib/review/report/outcome.ts')
  check('outcome.ts: 20営業日・既定の期間の定数が無い（DEFAULT／20 の当てはめ無し）', !/DEFAULT_|FALLBACK|\b20\s*\*|businessDays/.test(src))
  check('outcome.ts: 入力の日足を書き換えない（並べ替えは複製の上で）', src.includes('bars.filter(') && src.includes('.sort((a, b) => a.time - b.time)') && !/\bbars\.sort\(/.test(src))
  // 2026-11-08 reviewer W5: 買った日の足は「買った日以前の最後の足（その日を含む）」。週末に買ったなら直前の金曜の足
  {
    const satBuy = R({ day: 5, entry: plan, price: 100 }) // T0（月）＋5日＝土曜
    const o = outcomeOf(satBuy, bars, NOW)
    const fri = dayKey(T0 + 4 * DAY)
    check('週末（土曜）に買った記録: 買った日の足は直前の金曜の足（翌営業日の足を拾わない）',
      o.basis.kind === 'held' && o.basis.from.day === fri && new Date(`${fri}T00:00:00Z`).getUTCDay() === 5, j(o))
    const monStart = mkBars(7, 40, i => 100 + i) // 翌月曜（day 7）から始まる列
    const o2 = outcomeOf(satBuy, monStart, NOW)
    check('週末に買って、列が翌営業日から始まる → 出せなかった（noEntryBar・翌営業日の足を拾わない）', o2.kind === 'unpriced' && (o2.basis as { reason: string }).reason === 'noEntryBar', j(o2))
    check('OUTCOME_DEFINITION は「買った日（休みの日なら、その直前の営業日）の終値」', TEXT.OUTCOME_DEFINITION.includes('買った日（休みの日なら、その直前の営業日）の終値'))
  }
  // 2026-11-08 reviewer S3: 終値が 0 以下 → badBar（買値が無い noPrice と分ける）
  {
    const zero = outcomeOf(held, mkBars(-5, 60, i => (i < 5 ? 0 : 100 + i)), NOW)
    check('買った日の終値が 0 → 出せなかった（badBar・noPrice と別の理由）', zero.kind === 'unpriced' && (zero.basis as { reason: string }).reason === 'badBar', j(zero))
    check('badBar・notFetched に理由の文がある', TEXT.UNPRICED_REASON_LABEL.badBar.length > 0 && TEXT.UNPRICED_REASON_LABEL.notFetched.length > 0)
  }
  // 2026-11-08 reviewer W1: 取りに行っていない（'notFetched'）は取れなかった（null）と分ける
  {
    const nf = outcomeOf(held, 'notFetched', NOW)
    check("日足を取りに行っていない（'notFetched'）→ unpriced・reason notFetched（noBars と分ける）", nf.kind === 'unpriced' && (nf.basis as { reason: string }).reason === 'notFetched')
    check("売り終えた記録は 'notFetched' でも売値で結果が出る（日足を読まない）", outcomeOf(flatSold, 'notFetched', NOW).kind === 'flat')
    check('reportOutcomeOf は basis を落とし、kind・returnPct・reason だけ', j(reportOutcomeOf(o1)) === j({ kind: 'loss', returnPct: o1.returnPct, reason: null }) && j(reportOutcomeOf(nf)) === j({ kind: 'unpriced', returnPct: null, reason: 'notFetched' }))
  }
  // 2026-11-08 legal-compliance（不変条件 4）: 点と4マスに「今日の株価」を入れない。
  // 保有中の結果は「買った日以前の最後の足」と「期限の日以降の最初の足」の2本だけで決まり、それより後の足（今日に近い足）を読まない。
  // now は期限が過ぎたかの判定だけに使う（期限を過ぎていれば、now をどれだけ先にしても答えは同じ）
  {
    const dl = plannedDeadline(held) as number
    const toIdx = bars.findIndex(b => dayKey(b.time * 1000) >= dayKey(dl))
    const cut = bars.slice(0, toIdx + 1)
    const lastDay = Math.round((cut[cut.length - 1].time * 1000 - (T0 - 3_600_000)) / DAY)
    const wild = [...cut, ...mkBars(lastDay + 1, 40, i => (i % 2 === 0 ? 1 : 100_000))] // 期限より後に極端な足を足す
    const base = j(outcomeOf(held, cut, NOW))
    check('期限の日以降の最初の足より後の足（今日に近い足）を変えても結果が同じ（終値は期限までの2本だけ）', toIdx > 0 && j(outcomeOf(held, wild, NOW)) === base && j(outcomeOf(held, bars, NOW)) === base, base)
    check('期限を過ぎていれば now を1000日先にしても結果が同じ（now は期限の判定だけ）', j(outcomeOf(held, bars, dl)) === j(outcomeOf(held, bars, dl + 1000 * DAY)))
    const nowUses = src.match(/\bnow\b/g) ?? []
    check(`outcome.ts: now を使うのは引数の宣言と「now < deadline」の判定だけ（実測 ${nowUses.length} か所）`, nowUses.length === 2 && src.includes('now: number): Outcome') && src.includes('if (now < deadline)'))
  }
  // 見本の結果
  const kinds = SEED_ITEMS.map(it => it.outcome.kind)
  const n = (k: string) => kinds.filter(x => x === k).length
  check(`見本: 上 11・下 7・±0 1・結果待ち 4・出せなかった 1（実測 ${n('win')}/${n('loss')}/${n('flat')}/${n('pending')}/${n('unpriced')}）`, n('win') === 11 && n('loss') === 7 && n('flat') === 1 && n('pending') === 4 && n('unpriced') === 1)
}

console.log('■ (5) 決定的（並べ替え・反復・書き換え・時計）')
{
  let seed = 20261107
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
  const shuffle = <T,>(xs: readonly T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [a[i], a[k]] = [a[k], a[i]] } return a }
  const base = j(aggregateReport(SEED_ITEMS))
  let same = true
  for (let i = 0; i < 60; i++) if (j(aggregateReport(shuffle(SEED_ITEMS))) !== base) { same = false; break }
  check('入力を 60 回並べ替えても集計が同じ', same)
  check('同じ入力を 100 回で同一', Array.from({ length: 100 }, () => j(aggregateReport(SEED_ITEMS))).every(x => x === base))
  const copy = j(SEED_ITEMS)
  aggregateReport(SEED_ITEMS)
  SEED_RECORDS.forEach(r => scoreRecord(r))
  SEED_RECORDS.forEach(r => outcomeOf(r, SEED_BARS[r.symbol] ?? null, SEED_NOW))
  check('入力の配列・記録・日足を書き換えない', j(SEED_ITEMS) === copy && SEED_RECORDS[0].seq === 1 && SEED_RECORDS[23].seq === 24)
  check('日足の並び順を逆にしても結果が同じ', SEED_RECORDS.every(r => { const b = SEED_BARS[r.symbol] ?? null; return j(outcomeOf(r, b ? [...b].reverse() : null, SEED_NOW)) === j(outcomeOf(r, b, SEED_NOW)) }))
  for (const f of REPORT_LIB) {
    const c = code(f)
    const hit = /Date\.now|Math\.random|new Date\(\s*\)|\bfetch\s*\(|process\.env|localStorage|supabase|getAdminClient|next\/headers|userId|from ['"]@\/lib\/lab|from ['"]react/.exec(c)?.[0]
    check(`${f}: Date.now・Math.random・引数なしの new Date()・fetch・process.env・supabase・lib/lab・react が無い`, !hit, hit)
  }
  check('aggregate.ts: entryAt → id で並べ替えてから見る', code('lib/review/report/aggregate.ts').includes('a.entryAt - b.entryAt'))
  check('outcomeOf は now を引数で受ける（時計を持たない）', outcomeOf.length === 3)
  check('aggregateReport も now を引数で受ける（items, now の2つ・2026-11-08 reviewer W4）', aggregateReportAt.length === 2)
  // 月・週の鍵は日本時間（UTC+9 の固定オフセット。recentDateText と同じ方式・端末の時間帯に依らない。2026-11-08 reviewer W6 で UTC から変えた）
  check('monthKey は日本時間（2026-07-31 14:59 UTC → 2026-07・15:00 UTC → 2026-08）',
    monthKey(Date.UTC(2026, 6, 31, 14, 59)) === '2026-07' && monthKey(Date.UTC(2026, 6, 31, 15, 0)) === '2026-08' && monthKey(Date.UTC(2026, 6, 31, 23, 30)) === '2026-08')
  check('weekIndex は日本時間の月曜はじまり（日本時間の月 00:00〜日 23:59 が同じ番号・日曜 15:00 UTC で次の週）',
    weekIndex(Date.UTC(2026, 0, 11, 15, 0)) === weekIndex(Date.UTC(2026, 0, 18, 14, 59)) && weekIndex(Date.UTC(2026, 0, 11, 14, 59)) + 1 === weekIndex(Date.UTC(2026, 0, 11, 15, 0)) && weekIndex(Date.UTC(2026, 0, 18, 14, 59)) + 1 === weekIndex(Date.UTC(2026, 0, 18, 15, 0)))
  check('月の鍵と最近の記録の日付は同じ暦（日本時間）: 2026-07-31 15:30 UTC は 2026-08-01・2026-08', TEXT.recentDateText(Date.UTC(2026, 6, 31, 15, 30)) === '2026-08-01' && monthKey(Date.UTC(2026, 6, 31, 15, 30)) === '2026-08')
}

console.log('■ (6) 禁止語（text.ts の全文）')
{
  const EXTRA = ['推奨', '買い時', '目標株価', '予想', '上がる', '儲かる']
  const ALL = [...new Set([...EXTRA, ...HABITS_FORBIDDEN_ALL])]
  // 例外は無い。2026-11-19（オーナー決定: 4マスの言葉をホームにそろえる）に、見本どおりの4マスのラベル（QUADRANT_LABEL）を消したので、最後の例外も外した。
  // 2026-11-08: 05 の節名は「今回の分析」から「前回からの変化」に改名済み（「分析」が禁止語に当たるため・MC 決定 2026-11-07）。例外を増やさない。
  // 例外の一覧そのものを持たない（空の配列と、それを引くループも消した＝例外を足す場所が無い）
  check('QUADRANT_LABEL（旧: 禁止語の例外だった4マスのラベル4つ）は text.ts に無い・05 の節名は「前回からの変化」（禁止語の検査に例外は無い）',
    !('QUADRANT_LABEL' in TEXT) && !/\bQUADRANT_LABEL\b/.test(code('lib/review/report/text.ts')) && TEXT.SECTION_TITLE.analysis === '前回からの変化')
  const forbiddenIn = (s: string) => {
    const t = s
    const hits = ALL.filter(w => t.includes(w))
    if (/あと\d+件|あと\$\{|あと◯件|残り\d+件/.test(t)) hits.push('あと◯件')
    return hits
  }
  const textSrc = code('lib/review/report/text.ts')
  const bad: string[] = []
  for (const s of literals(textSrc)) for (const w of forbiddenIn(s)) bad.push(`「${s.slice(0, 24)}…」: ${w}`)
  check('text.ts の固定の文字列に禁止語が無い（推奨・買い時・目標株価・予想・上がる・儲かる・あと◯件 ＋ habits-forbidden）', bad.length === 0, bad.join(' / '))
  const agg = aggregateReport(SEED_ITEMS)
  const built = [
    TEXT.ofText(24, 7), TEXT.scoreText(72), TEXT.scoreText(null), TEXT.returnText(3.2), TEXT.returnText(-1.5), TEXT.monthText('2026-07'), TEXT.monthShortText('2026-07'),
    TEXT.monthDeltaText(72, 65), TEXT.monthDeltaText(60, 65), TEXT.monthDeltaText(60, 60), TEXT.monthDeltaText(null, 65), TEXT.monthDeltaText(60, null),
    ...QUADRANT_KEYS.map(k => TEXT.quadrantCellName(k)),
    TEXT.unscoredNote(1), TEXT.tendencyHeading(agg.completeness), TEXT.tendencyHeading([]), TEXT.tendencyHeading(COMPLETENESS_KEYS.map(key => ({ key, total: 3, written: 3 }))),
    TEXT.quadrantLead(18), TEXT.flatText(1), TEXT.unscoredDecidedText(2), TEXT.pendingText(4), TEXT.unpricedText(1), TEXT.notFetchedText(2), TEXT.clockText(SEED_NOW), TEXT.OUTCOME_LOADING_VALUE, TEXT.OUTCOME_LOADING_NOTE,
    ...[{ kind: 'yahoo', at: SEED_NOW }, { kind: 'yahoo', at: null }, { kind: 'failed' }, { kind: 'none' }, { kind: 'label', label: '取得元' }].flatMap(src => TEXT.materialReturnSourceText(src as Parameters<typeof TEXT.materialReturnSourceText>[0]).map(l => l.text)),
    TEXT.QUADRANT_NAME_NOTE, TEXT.MATERIAL_RETURN_NOTE, TEXT.NO_CONTRA_FIELD_NOTE, TEXT.SCOPE_NOTE, // 2026-11-08 legal の3文（＋組の SCOPE_NOTE）も明示して見る
    TEXT.materialReturnCountText(5), TEXT.countText(24), TEXT.materialCountsText(23, 28), TEXT.recentDateText(SEED_NOW), ...Object.values(TEXT.RECENT_SIDE_LABEL),
    ...Object.values(TEXT.SECTION_TITLE), ...Object.values(TEXT.SCORE_ITEM_LABEL), ...Object.values(TEXT.SCORE_ITEM_RULE), ...Object.values(TEXT.COMPLETENESS_LABEL),
    ...Object.values(TEXT.MATERIAL_BUCKET_LABEL), ...Object.values(TEXT.QUADRANT_SUB), ...Object.values(TEXT.QUADRANT_AXIS_LABEL), ...Object.values(TEXT.OUTCOME_LABEL),
    ...Object.values(TEXT.PENDING_REASON_LABEL), ...Object.values(TEXT.UNPRICED_REASON_LABEL), ...Object.values(TEXT.RADAR_AXIS_LABEL), ...Object.values(TEXT.RADAR_AXIS_RULE),
    ...Object.values(TEXT.ANALYSIS_GOOD), ...Object.values(TEXT.ANALYSIS_ISSUE), ...Object.values(TEXT.ANALYSIS_NEXT), ...Object.values(TEXT.ANALYSIS_HEAD), ...Object.values(TEXT.KPI_LABEL), ...Object.values(TEXT.RADAR_LEGEND),
  ]
  const bad2 = built.flatMap(s => forbiddenIn(s).map(w => `「${s}」: ${w}`))
  check('text.ts の関数が作る文・一覧の値に禁止語が無い', bad2.length === 0, bad2.join(' / '))
  check('「あと◯件」のカウントダウンを作る文が無い（text.ts 全体）', !/あと\$\{|あと\d+件|残り\$\{|残り\d+件/.test(textSrc))
  // 固定文の一致
  check('10件未満の断り「記録が10件に満たないため、件数だけを並べています。」・MIN_RECORDS_FOR_TENDENCY＝10・RADAR_WINDOW＝10・材料の下限 3',
    TEXT.TENDENCY_MIN_NOTE === '記録が10件に満たないため、件数だけを並べています。' && MIN_RECORDS_FOR_TENDENCY === 10 && RADAR_WINDOW === 10 && MIN_RECORDS_PER_MATERIAL === 3 && TEXT.MATERIAL_RETURN_MIN_NOTE.startsWith('3件に満たない'))
  check('点と4マスの1文「この点は、書いた材料と過程についての点で、銘柄や売買の良し悪しではありません。」', TEXT.SCOPE_NOTE === 'この点は、書いた材料と過程についての点で、銘柄や売買の良し悪しではありません。')
  // 2026-11-08 legal-compliance: 「まだありません」→「いまの『書く』画面にはありません」（作る約束に読ませない）。4マスの軸と、新しい2文も法務の文のまま固定
  check('「『外れるとしたら』を書く欄は、いまの「書く」画面にはありません。」', TEXT.NO_CONTRA_FIELD_NOTE === '『外れるとしたら』を書く欄は、いまの「書く」画面にはありません。')
  check('4マスの段の軸「判断プロセス点 60点以上」「判断プロセス点 60点未満」（60 は PROCESS_THRESHOLD から・text.ts に 60 を直書きしない）',
    TEXT.QUADRANT_AXIS_LABEL.good === '判断プロセス点 60点以上' && TEXT.QUADRANT_AXIS_LABEL.rough === '判断プロセス点 60点未満' &&
      textSrc.includes('good: `判断プロセス点 ${PROCESS_THRESHOLD}点以上`') && textSrc.includes('rough: `判断プロセス点 ${PROCESS_THRESHOLD}点未満`') && !/\b60\b/.test(textSrc))
  check('4マスの呼び名の断り「「実力」「運」などは、点と結果の組み合わせに付けた呼び名で、次の売買の結果を示すものではありません。」',
    TEXT.QUADRANT_NAME_NOTE === '「実力」「運」などは、点と結果の組み合わせに付けた呼び名で、次の売買の結果を示すものではありません。')
  check('材料別の棒の断り「数件ずつの平均で、どの材料で買うと上がりやすいかを示すものではありません。」',
    TEXT.MATERIAL_RETURN_NOTE === '数件ずつの平均で、どの材料で買うと上がりやすいかを示すものではありません。')
  // 2026-11-19 オーナー決定: 4マスの言葉をホームにそろえる。マスの名前は呼び名（QUADRANT_SUB）だけで、段と列は軸で言う
  check('4マスの名前（呼び名だけ）: 60点以上・下で終えた＝不運／60点以上・上で終えた＝実力／60点未満・下で終えた＝学びの宝庫／60点未満・上で終えた＝運（強調は roughWin）。キーは4つだけ',
    TEXT.QUADRANT_SUB.goodLoss === '不運' && TEXT.QUADRANT_SUB.goodWin === '実力' && TEXT.QUADRANT_SUB.roughLoss === '学びの宝庫' && TEXT.QUADRANT_SUB.roughWin === '運' && TEXT.QUADRANT_EMPHASIS === 'roughWin' &&
      j(Object.keys(TEXT.QUADRANT_SUB)) === j(QUADRANT_KEYS))
  check('4マスの読み上げ名は 段・列：呼び名（「判断プロセス点 60点以上・下で終えた：不運」など4つ。ホームの4マスの aria-label と同じ組み方・軸は QUADRANT_AXIS_LABEL から）',
    TEXT.quadrantCellName('goodLoss') === '判断プロセス点 60点以上・下で終えた：不運' && TEXT.quadrantCellName('goodWin') === '判断プロセス点 60点以上・上で終えた：実力' &&
      TEXT.quadrantCellName('roughLoss') === '判断プロセス点 60点未満・下で終えた：学びの宝庫' && TEXT.quadrantCellName('roughWin') === '判断プロセス点 60点未満・上で終えた：運' &&
      QUADRANT_KEYS.every(k => TEXT.quadrantCellName(k) === `${k.startsWith('good') ? TEXT.QUADRANT_AXIS_LABEL.good : TEXT.QUADRANT_AXIS_LABEL.rough}・${k.endsWith('Win') ? TEXT.QUADRANT_AXIS_LABEL.win : TEXT.QUADRANT_AXIS_LABEL.loss}：${TEXT.QUADRANT_SUB[k]}`) &&
      QUADRANT_KEYS.every(k => quadrantOf(k.startsWith('good') ? PROCESS_THRESHOLD : PROCESS_THRESHOLD - 1, k.endsWith('Win') ? 'win' : 'loss') === k))
  check('02② の節名は「結果と、書いた過程を分けて見る」（旧「運と実力の切り分け」。ホームの h2「結果と、／書いた過程は別もの。」にそろえる）・節の並びは変えない',
    TEXT.SECTION_TITLE.luck === '結果と、書いた過程を分けて見る' && j(TEXT.SECTION_IDS) === j(['accumulation', 'tendency', 'luck', 'analysis']))
  {
    // 画面に出る文字（注釈を落としたソース）に、ホームで使わないと決めた語（LEGAL §2-5）が無い。text.ts と部品の全ファイルを見る
    const compFiles = walk('components/review-report')
    const srcHits = ['lib/review/report/text.ts', ...compFiles].flatMap(f => HOME_ALIGNED_WORDS.filter(w => code(f).includes(w)).map(w => `${f}: ${w}`))
    check(`text.ts と components/review-report/**（${compFiles.length} ファイル）の画面に出る文字に「${HOME_ALIGNED_WORDS.join('」「')}」が無い（注釈は除く）`,
      compFiles.length >= 15 && compFiles.includes('components/review-report/LuckQuadrant.tsx') && srcHits.length === 0, srcHits.join(' / '))
    const exported = Object.entries(TEXT).flatMap(([name, v]) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v as Record<string, unknown>).filter((x): x is string => typeof x === 'string') : []).map(s => [name, s] as const))
    const valHits = [...exported, ...built.map(s => ['作る文', s] as const)].flatMap(([name, s]) => HOME_ALIGNED_WORDS.filter(w => s.includes(w)).map(w => `${name}「${s.slice(0, 20)}」: ${w}`))
    check(`text.ts が外に出す定数（文字列 ${exported.length} 個）と関数が作る文に、その語が無い`, exported.length >= 100 && valHits.length === 0, valHits.join(' / '))
  }
  check('05 の「次に活かす」は5軸すべて /trade の欄名から始まる（行き先は /trade の欄だけ）', RADAR_AXES.every(a => /^\/trade (?:の【(?:見立て|注目|降りる条件)】|で)/.test(TEXT.ANALYSIS_NEXT[a])) && RADAR_AXES.every(a => !/\/stocks|\/learn|銘柄を|買う|売る/.test(TEXT.ANALYSIS_NEXT[a])))
  {
    // % を持つ文字列は、割合を作る ofText・騰落率の returnText・配点の規則の「買値からの%」（降りる条件の書き方の説明）だけ。
    // 割合だけの文（「29%」単独）を他の場所で組み立てていないことを見る
    const pctLits = literals(textSrc).filter(s => /[%％]/.test(s))
    // 2026-11-09: 過去の似た場面（Phase 1b-1・PLAN-phase1b.md）の規則の全文の2つ（区分の境目「−5%以下／…」と前日比「±3% 以上」）を足した。
    // どちらも規則そのものの説明で割合を出す文ではない（scripts/check-review-similar.ts (6) も同じ2か所だけを例外にしている）
    const allowed = (s: string) => s.includes('（${Math.round((count / total) * 100)}%）') || s.startsWith('${sign}${a % 1') || s.includes('買値からの%') ||
      s.startsWith('(1) その日までの${TREND_BARS}営業日で、終値が「−${t}%以下／−${t}%〜+${t}%／+${t}%以上」') || s.startsWith('(2) その日の終値が前日の終値から ±${BIG_MOVE_PCT}% 以上動いたかどうか')
    check(`割合を出す文は ofText 経由だけ（% を持つ文字列は ofText・returnText・「買値からの%」の説明の ${pctLits.length} 個）`, pctLits.length === 6 && pctLits.every(allowed), pctLits.filter(s => !allowed(s)).join(' / '))
  }
  check('レーダーの軸のラベル: 具体性／注目を書いた割合／出口の計画／材料の幅／記録の継続（「リスク想定」と呼ばない）',
    RADAR_AXES.map(a => TEXT.RADAR_AXIS_LABEL[a]).join('／') === '具体性／注目を書いた割合／出口の計画／材料の幅／記録の継続' && !textSrc.includes('リスク想定'))
}

console.log('■ (7) 見本（scripts/fixtures/review-report-seed.ts）')
{
  const importers = [...walk('app'), ...walk('components'), ...walk('lib'), ...walk('scripts'), ...walk('types')].filter(f => read(f).includes('fixtures/review-report-seed'))
  const allowed = (f: string) => f.startsWith('app/dev/') || f === 'scripts/check-review-report.ts'
  check(`見本を import するのは app/dev/** とこの検査だけ（実測: ${importers.join(', ') || 'なし'}）`, importers.length > 0 && importers.every(allowed), importers.filter(f => !allowed(f)).join(', '))
  check('lib/review/report/** は見本を import しない', REPORT_LIB.every(f => !read(f).includes('fixtures')))
  const seedSrc = read('scripts/fixtures/review-report-seed.ts')
  check('先頭コメントと定数に SEED-FIXTURE-DO-NOT-SHIP', seedSrc.startsWith('// SEED-FIXTURE-DO-NOT-SHIP') && SEED_FIXTURE_DO_NOT_SHIP === 'SEED-FIXTURE-DO-NOT-SHIP')
  check('取得元ラベルは「開発用の見本」', SEED_SOURCE_LABEL === '開発用の見本')
  check('24件・seq は 1〜24・銘柄はすべて「見本◯」（実在しない記号）・名前にも「開発用の見本」と見分け用の印（2026-11-08 reviewer S5）', SEED_RECORDS.length === 24 && SEED_RECORDS.every((r, i) => r.seq === i + 1 && /^見本[A-H]$/.test(r.symbol) && r.name.includes('開発用の見本') && r.name.includes(SEED_FIXTURE_DO_NOT_SHIP)))
  check('実在の銘柄コードの形（英大文字だけ・数字4桁＋.T）が見本に無い', !SEED_RECORDS.some(r => /^[A-Z]{1,5}$|^\d{4}\.T$/.test(r.symbol)) && !/['"](?:AAPL|MSFT|NVDA|TSLA|7203\.T|9983\.T)['"]/.test(seedSrc))
  check('見本の日足は合成（式）で、乱数を使わない', !/Math\.random/.test(seedSrc) && Object.keys(SEED_BARS).length === 8 && SEED_BARS['見本H'] === null)
  // 見本H はキーがあって null＝取りに行ったが取れなかった（キーが無いと「取りに行っていない」になる。2026-11-08 reviewer W1）
  const agg = aggregateReport(SEED_ITEMS)
  const exit = agg.completeness.find(c => c.key === 'exitRule') as { total: number; written: number }
  const exitPct = Math.round((exit.written / 24) * 100)
  check(`降りる条件の記載は 24件のうち ${exit.written}件（${exitPct}%）＝ 29%前後（25〜33）`, exitPct >= 25 && exitPct <= 33)
  check(`結果が出たもの ${agg.decidedCount}件（18件前後＝17〜20）`, agg.decidedCount >= 17 && agg.decidedCount <= 20)
  check('材料の内訳がばらける（6区分のうち5つ以上が1件以上・1つの区分が半分を超えない）',
    agg.materials.shares.filter(s => s.count > 0).length >= 5 && agg.materials.shares.every(s => s.count * 2 <= agg.materials.mentions), j(agg.materials))
  check('材料の区分は固定順（company → momentum → fame → forecast → opinion → none）', agg.materials.shares.map(s => s.key).join(',') === MATERIAL_BUCKETS.join(','))
  check('4マスは 3／5／4／6（見本の数値）', agg.quadrants.cells.map(c => c.count).join('/') === '3/5/4/6', j(agg.quadrants))
  check('レーダー: 今回と前回の両方がある（点のある記録 23件）・軸は5つ・値は 0〜100 か null', agg.radar.current !== null && agg.radar.previous !== null && [agg.radar.current, agg.radar.previous].every(s => s!.axes.length === 5 && s!.axes.every(a => a.value === null || (a.value >= 0 && a.value <= 100))))
  // 2026-11-08 reviewer W4: 月は今月（SEED_NOW の月）まで並ぶ。
  // 2026-11-08 qa Q5: 見本の「いま」を 11/7 → 10/31（最後の記録 #24 と同じ月の末）へ動かしたので、期待を 8か月（11月は0件・点 null）から
  // 7か月（今月＝10月に点がある）へ更新。見本の「今月の判断プロセス点」が「点なし」にならないようにするため。記録の日付は動かしていないので件数は同じ。
  // 今月に記録が無いときの扱い（今月の行を持ち、点は null）は (8) の合成の記録で見ている。
  check('月ごと: 2026-04〜2026-10（今月）の7か月が途切れなく並ぶ・件数 2/3/4/3/5/4/3・すべての月に点がある（今月の点が「点なし」にならない）', agg.months.map(m => m.month).join(',') === '2026-04,2026-05,2026-06,2026-07,2026-08,2026-09,2026-10' && agg.months.map(m => m.count).join('/') === '2/3/4/3/5/4/3' && agg.months.every(m => m.averageTotal !== null), j(agg.months))
  check('見本の「いま」（SEED_NOW）は最後の記録と同じ月（qa Q5）', new Date(SEED_NOW).getUTCMonth() === new Date(SEED_RECORDS[SEED_RECORDS.length - 1].entryAt).getUTCMonth() && new Date(SEED_NOW).getUTCFullYear() === new Date(SEED_RECORDS[SEED_RECORDS.length - 1].entryAt).getUTCFullYear())
  check('見出しの無い1件は点なし（unscoredCount 1・scoredCount 23）', agg.unscoredCount === 1 && agg.scoredCount === 23 && agg.enoughForTendency)
  check('根拠別の平均: 3件未満（fame 2・none 1）は null、3件以上は数値', agg.materialReturns.every(m => (m.count < 3) === (m.averageReturnPct === null)) && agg.materialReturns.find(m => m.key === 'fame')?.averageReturnPct === null, j(agg.materialReturns))
  check('見本の記録に SEED_NOW より後の売買が無い・買う前の文はすべて 10 文字以上', SEED_RECORDS.every(r => r.entryAt < SEED_NOW && r.sells.every(s => s.exitAt < SEED_NOW && s.exitAt > r.entryAt) && (r.entryReason ?? '').length >= 10))
}

console.log('■ (8) 下限と、0件の月・10件未満')
{
  const few = aggregateReport(SEED_ITEMS.slice(0, 9))
  check('点のある記録が 9件 → enoughForTendency false・レーダーは今回も null・analysis null', !few.enoughForTendency && few.radar.current === null && few.radar.previous === null && few.analysis === null)
  const fifteen = aggregateReport(SEED_ITEMS.slice(0, 16)) // 16件のうち見出し無し1件 → 点のある記録 15
  check('点のある記録が 15件 → 今回あり・前回 null', fifteen.scoredCount === 15 && fifteen.radar.current !== null && fifteen.radar.previous === null)
  check('レーダーの今回は新しい順に10件（from が 11件目以降の買いの日より後）', (() => {
    const cur = aggregateReport(SEED_ITEMS).radar.current!
    const scoredSorted = SEED_ITEMS.filter(it => scoreRecord(it).total !== null).sort((a, b) => a.entryAt - b.entryAt)
    return cur.count === 10 && cur.from === scoredSorted[scoredSorted.length - 10].entryAt && cur.to === scoredSorted[scoredSorted.length - 1].entryAt
  })())
  // 0件の月
  const gap = aggregateReport([item(R({ day: 0, entry: { 見立て: '売上が伸びているので買う。' } }), 'win', 1), item(R({ day: 70, entry: { 見立て: '売上が伸びているので買う。' } }), 'win', 1)], T0 + 70 * DAY)
  check('間の月（0件）も行として並び、点は null', gap.months.length === 3 && gap.months[1].count === 0 && gap.months[1].averageTotal === null && gap.months[0].averageTotal !== null, j(gap.months))
  {
    // 2026-11-08 reviewer W4: 今月に記録が無くても今月の行があり、01 は「今月は、点のある記録がありません。」
    const two = [item(R({ day: 0, entry: { 見立て: '売上が伸びているので買う。' } }), 'win', 1)]
    const later = aggregateReport(two, T0 + 60 * DAY) // 1月の記録・いまは3月
    check('今月（now の月）まで月が並ぶ: 1月の記録・いま3月 → 1月・2月・3月、3月は0件・点 null', later.months.map(m => m.month).join(',') === '2026-01,2026-02,2026-03' && later.months[2].count === 0 && later.months[2].averageTotal === null, j(later.months))
    const h = renderToStaticMarkup(React.createElement(Accumulation, { aggregate: later, recent: [] }))
    check('今月が0件なら 01 に「今月は、点のある記録がありません。」（記録のある最後の月を今月と呼ばない）', h.includes('今月は、点のある記録がありません。'))
    check('now が最後の買いより前の月でも、最後の買いの月までは並ぶ', aggregateReport(two, T0 - 40 * DAY).months.map(m => m.month).join(',') === '2026-01')
  }
  check('記録 0件 → 空の集計（月なし・レーダー null・4マス 0）', (() => { const z = aggregateReport([]); return z.total === 0 && z.months.length === 0 && z.radar.current === null && z.quadrants.placed === 0 && z.materials.mentions === 0 })())
  // レーダーの軸: 過去の記録だけなら「注目」は null
  const pastOnly = aggregateReport(Array.from({ length: 10 }, (_, i) => item(R({ day: i * 3, source: 'past', entry: { 見立て: '売上が伸びているので買う。', 降りる条件: '' } }), 'win', 1)))
  check('過去の記録だけ → 「注目を書いた割合」の軸は null（作った値で埋めない）・他の軸は数値', pastOnly.radar.current?.axes.find(a => a.key === 'catalyst')?.value === null && pastOnly.radar.current?.axes.filter(a => a.key !== 'catalyst').every(a => a.value !== null) === true)
  check('軸の値がすべて同じなら good・issue は null', j(pickAnalysis({ count: 10, from: 0, to: 0, axes: RADAR_AXES.map(key => ({ key, value: 50 })) })) === j({ good: null, issue: null }))
  check('出口の計画の軸: 数値 1.0・文だけ 0.5・無し 0 の平均（数値5件＋文だけ5件 → 75）', (() => {
    const xs = Array.from({ length: 10 }, (_, i) => item(R({ day: i, entry: { 見立て: 'x', 降りる条件: i < 5 ? '株価が-10%になったら売る' : '次の決算が悪かったら' } }), 'win', 1))
    return aggregateReport(xs).radar.current?.axes.find(a => a.key === 'exitPlan')?.value === 75
  })())
  check('記録の継続の軸: 10件を10週に1件ずつ → 100・10件を同じ週に → 100・5週おき（10週の期間で6週書いた）→ 60', (() => {
    const weekly = Array.from({ length: 10 }, (_, i) => item(R({ day: i * 7, entry: { 見立て: 'x' } }), 'win', 1))
    const same = Array.from({ length: 10 }, (_, i) => item(R({ day: i % 3, entry: { 見立て: 'x' } }), 'win', 1))
    const gaps = Array.from({ length: 10 }, (_, i) => item(R({ day: i < 5 ? i * 14 : 63, entry: { 見立て: 'x' } }), 'win', 1))
    const v = (xs: ReportItem[]) => aggregateReport(xs).radar.current?.axes.find(a => a.key === 'continuity')?.value
    return v(weekly) === 100 && v(same) === 100 && v(gaps) === 60
  })())
}

console.log('■ (9) scripts/check-review.ts (1) の除外は lib/review/report/ だけ')
{
  const src = read('scripts/check-review.ts')
  const i = src.indexOf("console.log('■ 1.")
  const block = src.slice(i, src.indexOf("console.log('■ 2.", i))
  check('check-review.ts (1): lib/review/report/ を除外し、理由と日付（2026-11-07・PLAN-phase1.md）が注釈にある',
    block.includes("!f.startsWith('lib/review/report/')") && block.includes('2026-11-07') && block.includes('PLAN-phase1.md'))
  check('check-review.ts (1): 除外はこの1フォルダだけ（他の lib/review・app/review は対象のまま）', (block.match(/startsWith\('lib\/review\//g) ?? []).length === 1 && block.includes('APP_REVIEW'))
  check('check-review.ts (1): lib/review/report/score.ts の存在を見る', block.includes("exists('lib/review/report/score.ts')"))
  // 2026-11-09: Phase 1b-1 の similar.ts（過去の似た場面・PLAN-phase1b.md）を足して6つ
  // 2026-11-10: Phase 1b-2 の sec-events.ts（決算発表の届出・純関数。取得は lib/review/scenes/ に置き、ここには fetch を入れない）を足して7つ
  check('lib/review/report に7つのファイル（types・score・outcome・aggregate・text・similar・sec-events）', ['types', 'score', 'outcome', 'aggregate', 'text', 'similar', 'sec-events'].every(n => exists(`lib/review/report/${n}.ts`)) && REPORT_LIB.length === 7)
}

console.log('■ (10) 画面（components/review-report/**・app/review/page.tsx・app/dev/review-report/page.tsx）')
{
  const COMP = walk('components/review-report')
  const REVIEW_PAGE = 'app/review/page.tsx'
  const DEV_PAGE = 'app/dev/review-report/page.tsx'
  check('部品が揃っている（ReviewReport・ReportToc・Section・Accumulation・Tendency・LuckQuadrant・Analysis・useRevealOnce・palette・charts 6つ）',
    ['ReviewReport.tsx', 'ReportToc.tsx', 'Section.tsx', 'Accumulation.tsx', 'Tendency.tsx', 'LuckQuadrant.tsx', 'Analysis.tsx', 'useRevealOnce.ts', 'palette.ts'].every(n => COMP.includes(`components/review-report/${n}`)) &&
      ['MonthBars', 'ScoreLine', 'Donut', 'CompletenessBars', 'DivergingBars', 'Radar'].every(n => COMP.includes(`components/review-report/charts/${n}.tsx`)))
  check('開発用の確認ページがある', exists(DEV_PAGE))
  const SCREEN = [...COMP, REVIEW_PAGE, ...(exists(DEV_PAGE) ? [DEV_PAGE] : [])]

  // 動き: 回り続ける・入場で透明にする・CSS アニメの既製クラスを使わない（§5-6 の例外は形の変化だけ）
  for (const f of SCREEN) {
    const c = code(f)
    const hits = [/\binfinite\b/, /@keyframes/, /\bopacity-0\b/].map(re => re.exec(c)?.[0]).filter(Boolean) as string[]
    const anim = c.match(/animate-[\w-]+/g) ?? []
    // /review の読み込み中の骨組み（SkeletonBand）の motion-safe:animate-pulse 1つだけは残す（check-review.ts (9)・check-theme の許可リスト）
    const allowedAnim = f === REVIEW_PAGE ? anim.length === 1 && c.includes('motion-safe:animate-pulse') && c.indexOf('motion-safe:animate-pulse') > c.indexOf('function SkeletonBand') && c.indexOf('motion-safe:animate-pulse') < c.indexOf('const NO_REASON') : anim.length === 0
    if (!allowedAnim) hits.push(...anim)
    check(`${f}: infinite・@keyframes・opacity-0・animate- が無い${f === REVIEW_PAGE ? '（読み込み中の骨組みの animate-pulse 1つを除く）' : ''}`, hits.length === 0, hits.join(' / '))
  }
  {
    const all = [...walk('app'), ...walk('components'), ...walk('lib')]
    const io = all.filter(f => code(f).includes('IntersectionObserver'))
    check(`IntersectionObserver は components/review-report/useRevealOnce.ts だけ（実測: ${io.join(', ') || 'なし'}）`, io.length === 1 && io[0] === 'components/review-report/useRevealOnce.ts')
    const raf = SCREEN.filter(f => code(f).includes('requestAnimationFrame'))
    check(`requestAnimationFrame はレポートの中で charts/Radar.tsx だけ（実測: ${raf.join(', ') || 'なし'}）`, raf.length === 1 && raf[0] === 'components/review-report/charts/Radar.tsx')
    const reveal = code('components/review-report/useRevealOnce.ts')
    check('useRevealOnce.ts: 1回発火で監視をやめる（disconnect）・reduced-motion を見る', reveal.includes('disconnect') && reveal.includes('prefers-reduced-motion'))
  }
  // 色: 材料別の棒・4マス・書けている割合の図に緑・赤（成否・損益の色）を使わない（§6-4）
  // 2026-11-08 reviewer S6: 点の線・01・レーダーも対象に足した
  for (const n of ['charts/DivergingBars.tsx', 'LuckQuadrant.tsx', 'charts/CompletenessBars.tsx', 'charts/ScoreLine.tsx', 'Accumulation.tsx', 'charts/Radar.tsx']) {
    const c = code(`components/review-report/${n}`)
    const hits = [/--success/, /--danger/, /success/i, /danger/i, /\bgreen\b/i, /\bred\b/i, /#2F8A57/i, /#D2502C/i].map(re => re.exec(c)?.[0]).filter(Boolean)
    check(`components/review-report/${n}: 緑・赤（--success・--danger・success・danger・green・red・#2F8A57・#D2502C）が無い`, hits.length === 0, hits.join(' / '))
  }
  // 2026-11-08 qa Q1: 材料別の棒の「0 の線」が行ごとにずれない。列の定義は ROW_GRID の1つだけで、全行（<li> は1つの map の中）がそれを使い、
  // どの grid-cols の最後（値の列）も固定幅（rem）で auto を含まない（auto だと値の文字の幅で列が変わり、0 の線が行ごとに動く）
  {
    const c = code('components/review-report/charts/DivergingBars.tsx')
    const defs = [...c.matchAll(/grid-cols-\[([^\]]+)\]/g)].map(m => m[1])
    const rowGrid = /const ROW_GRID = '([^']+)'/.exec(c)?.[1] ?? ''
    const inRowGrid = [...rowGrid.matchAll(/grid-cols-\[([^\]]+)\]/g)].map(m => m[1])
    const lis = c.match(/<li\b[^>]*>/g) ?? []
    check(`DivergingBars: 列の定義（grid-cols-[…]）は ROW_GRID の中だけ（実測 ${defs.length} 個・うち ROW_GRID ${inRowGrid.length} 個）・<li> は1つで className に \${ROW_GRID}`,
      defs.length > 0 && defs.length === inRowGrid.length && lis.length === 1 && lis[0].includes('${ROW_GRID}'), lis.join(' / '))
    check(`DivergingBars: どの列定義も最後の列（値）が固定幅の rem・auto を含まない（${defs.join(' ／ ')}）`,
      defs.every(d => /(?:^|_)\d+(?:\.\d+)?rem$/.test(d) && !/\bauto\b/.test(d)))
  }
  // 2026-11-08 qa Q2: 図の中の文字は 390px の画面で実寸 12px 以上（DESIGN.md §8 の最小 12px）。SVG は viewBox の倍率で縮むので、
  // 図ごとに「390px での描画幅」を定数 WIDTH_AT_390 で持たせ、fontSize × WIDTH_AT_390 ÷ viewBox の幅 を計算する。
  // fontSize は数の直書きか、同じファイルの const の数だけを許す（式だと検査が計算できないので落とす）
  for (const f of COMP.filter(x => /^components\/review-report\/charts\/[^/]+\.tsx$/.test(x))) {
    const c = code(f)
    const sizes = [...c.matchAll(/fontSize=\{([^}]+)\}/g)].map(m => m[1].trim())
    if (sizes.length === 0) continue
    const constOf = (id: string): number | null => {
      const m = new RegExp(`const ${id} = (\\d+(?:\\.\\d+)?)\\b`).exec(c)
      return m ? Number(m[1]) : null
    }
    const w390 = /export const WIDTH_AT_390 = (\d+(?:\.\d+)?)\b/.exec(c)
    const vbId = /viewBox=\{`0 0 \$\{(\w+)\}/.exec(c)
    const vb = vbId ? constOf(vbId[1]) : null
    const name = f.replace('components/review-report/charts/', '')
    if (!w390 || vb === null) {
      check(`${name}: WIDTH_AT_390 と viewBox の幅（const）がある（fontSize を使う図）`, false, `WIDTH_AT_390=${w390?.[1] ?? 'なし'} viewBox=${vbId?.[1] ?? 'なし'}`)
      continue
    }
    const scale = Number(w390[1]) / vb
    const px = sizes.map(s => {
      const n = /^\d+(?:\.\d+)?$/.test(s) ? Number(s) : /^\w+$/.test(s) ? constOf(s) : null
      return { s, px: n === null ? null : n * scale }
    })
    const small = px.filter(p => p.px === null || p.px < 12)
    check(`${name}: fontSize（${sizes.join('・')}）× ${w390[1]}/${vb} が 390px で 12px 以上（最小 ${Math.min(...px.map(p => p.px ?? 0)).toFixed(1)}px）`,
      small.length === 0, small.map(p => `${p.s} → ${p.px === null ? '計算できない' : p.px.toFixed(1) + 'px'}`).join(' / '))
  }
  // 2026-11-08 qa Q3: ドーナツの凡例は、列が 24rem 取れなければ図の下に落ち（flex-wrap）、材料名と割合が並びきらなければ割合の方が次の行へ回る
  {
    const c = code('components/review-report/charts/Donut.tsx')
    check('Donut: 凡例の外枠は flex-wrap・凡例の列は flex-[1_1_24rem]・行は flex-wrap で割合は ml-auto（材料名を細い列で折らない）',
      c.includes('flex flex-wrap items-center gap-4') && c.includes('flex-[1_1_24rem]') && /<li[^>]*flex flex-wrap/.test(c) && c.includes('ml-auto shrink-0'))
  }
  // 開発用ページ: 本番では 404・見本は NODE_ENV の分岐の中の import でだけ・noindex
  if (exists(DEV_PAGE)) {
    const raw = read(DEV_PAGE)
    const c = stripComments(raw)
    check(`${DEV_PAGE}: notFound・NODE_ENV・fixtures/review-report-seed を持つ`, c.includes('notFound()') && c.includes('NODE_ENV') && c.includes('fixtures/review-report-seed'))
    check(`${DEV_PAGE}: 本番なら notFound() が、見本の import より前にある`, c.indexOf("process.env.NODE_ENV === 'production') notFound()") >= 0 && c.indexOf("process.env.NODE_ENV === 'production') notFound()") < c.indexOf('fixtures/review-report-seed'))
    check(`${DEV_PAGE}: 見本は NODE_ENV !== 'production' の分岐の中の await import() だけ（静的な import をしない）`,
      /if \(process\.env\.NODE_ENV !== 'production'\) \{\s*const seed = await import\('@\/scripts\/fixtures\/review-report-seed'\)/.test(c) && !/^import[^\n]*fixtures/m.test(c))
    check(`${DEV_PAGE}: robots は index: false・follow: false`, c.includes('robots: { index: false, follow: false }'))
    check(`${DEV_PAGE}: 見分け用の文字列を直書きしない（見本の定数から読む＝本番の束に残さない）`, !raw.includes(SEED_FIXTURE_DO_NOT_SHIP) && c.includes('seed.SEED_FIXTURE_DO_NOT_SHIP'))
    // 2026-11-08 reviewer S5: 「開発用の見本」も直書きせず SEED_SOURCE_LABEL から読む（(11) の検索語に足したため）
    check(`${DEV_PAGE}: 最上部に「開発用の見本（…）。実在の銘柄・実データではありません。」（ラベルは定数から）`, c.includes('{seed.SEED_SOURCE_LABEL}（{seed.SEED_FIXTURE_DO_NOT_SHIP}）。実在の銘柄・実データではありません。') && !raw.includes(SEED_SOURCE_LABEL) && c.indexOf('data-dev-seed-banner') < c.indexOf('<ReviewReport'))
    check(`${DEV_PAGE}: 出所は見本の取得元ラベル（priceSource kind label・SEED_SOURCE_LABEL）・aggregateReport に SEED_NOW`, c.includes("priceSource={{ kind: 'label', label: seed.SEED_SOURCE_LABEL }}") && c.includes('aggregateReport(items, seed.SEED_NOW)'))
  }
  check('app/sitemap.ts に /dev が無い', !/\/dev\b/.test(code('app/sitemap.ts')))
  check('proxy.ts・middleware.ts が無い（開発用ページにログインの関門が掛からない）', !exists('proxy.ts') && !exists('middleware.ts') && !exists('src/proxy.ts') && !exists('src/middleware.ts'))

  // /review の差し込み: 主ボタンの直下にレポート、その下に HabitSummary。見本を読まない。日足は予定の期間が過ぎた保有中だけ・最大6銘柄・直列
  {
    const p = code(REVIEW_PAGE)
    check('/review: <BackfillLead /> → <ReviewReport → <HabitSummary の順', p.indexOf('<BackfillLead />') > 0 && p.indexOf('<BackfillLead />') < p.indexOf('<ReviewReport') && p.indexOf('<ReviewReport') < p.indexOf('<HabitSummary '))
    check('/review: 見本を読まない（fixtures・SEED を含まない）', !/fixtures|SEED/.test(p))
    check('/review: 日足は保有中（!isClosed）で予定の期間が過ぎた記録の銘柄だけ・最大6銘柄・直列（for … await）',
      p.includes('const MAX_REPORT_SYMBOLS = 6') && p.includes('if (isClosed(r)) return false') && p.includes('deadline !== null && deadline <= now') && p.includes('.slice(0, MAX_REPORT_SYMBOLS)') && /for \(const symbol of fetchSymbols\)[\s\S]{0,400}await fetch\(/.test(p))
    // 2026-11-08 reviewer W8・S10: 1銘柄ごとに 10 秒の時間切れ（AbortController）・銘柄は encodeURIComponent
    check('/review: 1銘柄ごとに AbortController で 10 秒の時間切れ・finally で clearTimeout・記号は encodeURIComponent',
      p.includes('const REPORT_FETCH_TIMEOUT_MS = 10_000') && p.includes('new AbortController()') && p.includes('setTimeout(() => ac.abort(), REPORT_FETCH_TIMEOUT_MS)') && p.includes('{ signal: ac.signal }') && /finally \{\s*clearTimeout\(timer\)/.test(p) && p.includes('/api/stocks/${encodeURIComponent(symbol)}/history'))
    check('/review: 取得中も価格に関係ない部分を先に出す（outcomesLoading・骨組みで全部を隠さない）', p.includes('outcomesLoading={reportPrices === null}') && !p.includes('label="振り返りのレポートを組み立てています"'))
    // 2026-11-08 reviewer W3: 出所と時点は応答の Date ヘッダ
    check("/review: レポートの日足の時点は応答の Date ヘッダ（r.headers.get('date')）・1つも取れなければ failed", (p.match(/r\.headers\.get\('date'\)/g) ?? []).length >= 2 && p.includes("{ kind: 'failed' }") && p.includes("kind: 'yahoo'"))
    check('/review: 取りに行かなかった件数は集計の notFetchedCount から notFetchedText で notes に・取得失敗は null（値で埋めない）・try/catch',
      p.includes('aggregate.quadrants.notFetchedCount') && p.includes('notFetchedText(notFetched)') && p.includes('bars[symbol] = null') && /try \{[\s\S]{0,1200}\} catch \{/.test(p))
    check('/review: 時刻は useState の now 1つ（レポートの側で Date.now を呼ばない）', p.includes('reportItemsOf(records, reportPrices?.bars ?? {}, now), now)') && p.includes('periodFor(oldestDue.get(symbol)!, now)'))
    check('/review: レポートの部分だけ広げる（md 以上・min(1104px, 100vw-3rem)）・Ground の 760px は変えない',
      p.includes('md:w-[min(1104px,calc(100vw-3rem))]') && p.includes('max-w-[760px] mx-auto space-y-8'))
  }

  // 2026-11-08 legal-compliance の不変条件（点と4マスを「1件の採点」や「どの材料で買うとよいか」に見せない・課金と結び付けない）
  {
    // 1. 4マスの丸は件数の飾りだけ: リンク・銘柄名・記録番号を付けない（1件を特定させない）
    const lq = code('components/review-report/LuckQuadrant.tsx')
    const lqHits = [/<a\b/, /\bhref\b/, /\bLink\b/, /\bsymbol\b/, /\bseq\b/, /\bid\b/, /\.id\b/].map(re => re.exec(lq)?.[0]).filter(Boolean)
    check('LuckQuadrant: 4マスの丸にリンク・銘柄名・記録番号を付けない（<a・href・Link・symbol・seq・id が無い）', lqHits.length === 0, lqHits.join(' / '))
    const cell = /function Cell\(\{ k, count, placed \}: \{ k: QuadrantKey; count: number; placed: number \}\)/.test(lq)
    check('LuckQuadrant: マスの部品（Cell）が受け取るのは k・count・placed だけ（1件ごとの記録を受け取らない）', cell)
    // 2. 最近の記録の行に、1件ごとの点や4マスの札を出さない
    const acc = code('components/review-report/Accumulation.tsx')
    const rs = acc.indexOf('recent.map(')
    const recentRow = rs >= 0 ? acc.slice(rs, acc.indexOf('</ul>', rs)) : ''
    const iface = /export interface RecentRecord \{[\s\S]*?\n\}/.exec(acc)?.[0] ?? ''
    const rowHits = [/\btotal\b/, /quadrant/i, /\bscoreText\b/, /averageTotal/, /\bscore\b/i].map(re => re.exec(recentRow)?.[0] ?? re.exec(iface)?.[0]).filter(Boolean)
    check('Accumulation: 最近の記録の行（recent.map）と RecentRecord に点・4マスの札が無い（total・quadrant・scoreText・averageTotal・score）', recentRow !== '' && iface !== '' && rowHits.length === 0, rowHits.join(' / '))
    // 3. 材料別の棒は固定順（MATERIAL_BUCKETS の順）。並べ替えない＝「上位の材料」を作らない
    const db = code('components/review-report/charts/DivergingBars.tsx')
    const ag = code('lib/review/report/aggregate.ts')
    const ms = ag.indexOf('const materialReturns')
    const mrSeg = ms >= 0 ? ag.slice(ms, ag.indexOf('\n\n', ms)) : ''
    check('材料別の棒: DivergingBars に sort( が無い・aggregate.ts の materialReturns は MATERIAL_BUCKETS.map で sort( を使わない',
      !/\bsort\(|toSorted\(/.test(db) && mrSeg.includes('MATERIAL_BUCKETS.map(') && !/sort\(/.test(mrSeg), mrSeg.slice(0, 80))
    // 5. 課金・有料の語が無い（点で料金や機能を分けると読ませない）
    const paidHits = SCREEN.flatMap(f => [/\bpaid\b/i, /premium/i, /\bplans?\b/i, /有料/, /プラン/].map(re => re.exec(code(f))?.[0]).filter(Boolean).map(w => `${f}: ${w}`))
    check('レポートの部品と /review に課金・有料の語（paid・premium・plan・有料・プラン）が無い', paidHits.length === 0, paidHits.join(' / '))
  }

  // 見本の集計で実際に描く
  const agg = aggregateReport(reportItemsOf(SEED_RECORDS, SEED_BARS, SEED_NOW))
  check('材料別の棒の並び（集計の結果）は MATERIAL_BUCKETS の順のまま', j(agg.materialReturns.map(r => r.key)) === j(MATERIAL_BUCKETS))
  check('reportItemsOf（画面の入力）は検査の SEED_ITEMS と同じ集計になる（画面の側で別の規則を作っていない）', j(agg) === j(aggregateReport(SEED_ITEMS)))
  check('reportItemsOf は買値・売値・株数・売りを点の側に渡さない', reportItemsOf(SEED_RECORDS, SEED_BARS, SEED_NOW).every(it => !('entryPrice' in it) && !('shares' in it) && !('sells' in it) && !('symbol' in it)))
  const recent = recentRecordsOf(SEED_RECORDS)
  check('recentRecordsOf: 新しい順に4件・価格を持たない・見出しの無い記録は材料 []、それ以外は1つ以上', recent.length === 4 && recent.every((r, i) => i === 0 || recent[i - 1].entryAt >= r.entryAt) &&
    recent.every(r => !('entryPrice' in r)) && recent.every(r => { const src = SEED_RECORDS.find(x => x.id === r.id)!; return entryFields(src.entryReason) ? r.materials.length >= 1 : r.materials.length === 0 }))
  const html = renderToStaticMarkup(React.createElement(ReviewReport, { aggregate: agg, notes: [TEXT.notFetchedText(2)], recent, priceSource: { kind: 'label', label: SEED_SOURCE_LABEL } }))
  const scopeNotes = (html.match(/data-report-scope-note=""/g) ?? []).length
  check(`描いた結果: data-report-scope-note が4つ以上（実測 ${scopeNotes}）・data-review-report がある`, scopeNotes >= 4 && html.includes('data-review-report=""'))
  // 2026-11-08 qa Q4: ドーナツの中央（見立てを書いた記録の数）と割合の分母（材料の延べ数）が違うことを、図のすぐ上で言う
  check(`描いた結果: ドーナツの上に「${TEXT.materialCountsText(agg.materials.thesisCount, agg.materials.mentions)}」（中央 ${agg.materials.thesisCount}・延べ ${agg.materials.mentions}）`,
    html.includes(`data-report-material-counts="">${TEXT.materialCountsText(agg.materials.thesisCount, agg.materials.mentions)}<`) && agg.materials.thesisCount !== agg.materials.mentions)
  // 2026-11-08 legal-compliance（不変条件 6）: 新しい3文が描いた結果に、SCOPE_NOTE と同じ扱い（12px 以上・--muted 以上・畳まない）で出ている
  {
    const iq = html.indexOf('data-report-quadrant=')
    const iName = html.indexOf(`data-report-quadrant-name-note="">${TEXT.QUADRANT_NAME_NOTE}</p>`)
    const iScopeAfter = html.indexOf('data-report-scope-note=""', iName)
    const lastCell = html.lastIndexOf('data-report-quadrant=')
    check('描いた結果: 4マスの直下・SCOPE_NOTE の前に QUADRANT_NAME_NOTE（text-caption text-muted）',
      iq >= 0 && iName > lastCell && iScopeAfter > iName && html.includes(`<p class="text-caption text-muted max-w-[42rem]" data-report-quadrant-name-note="">${TEXT.QUADRANT_NAME_NOTE}</p>`))
    const iMat = html.indexOf(`data-report-material-return-note="">${TEXT.MATERIAL_RETURN_NOTE}</p>`)
    const iSrc = html.indexOf('data-report-price-source')
    const lastBar = html.lastIndexOf('</ul>', iSrc)
    check('描いた結果: 材料別の棒の直下・出所の行の前に MATERIAL_RETURN_NOTE（text-caption text-muted）',
      iMat > 0 && iMat < iSrc && iMat > lastBar && html.includes(`<p class="text-caption text-muted max-w-[42rem]" data-report-material-return-note="">${TEXT.MATERIAL_RETURN_NOTE}</p>`))
    check('描いた結果: NO_CONTRA_FIELD_NOTE（text-small text-ink-2）が出ている', html.includes(`<p class="text-small text-ink-2 max-w-[42rem]">${TEXT.NO_CONTRA_FIELD_NOTE}</p>`))
    check('描いた結果: <details> が無い（断りを畳まない）', !html.includes('<details'))
  }
  check('描いた結果: 4マス・いちばん書けていない項目の見出しがある（10件以上なので傾向の節が出る）・10件未満の断りは無い',
    html.includes('data-report-quadrant') && html.includes('data-report-tendency-heading') && !html.includes('data-report-min-note'))
  check('描いた結果: 見分け用の文字列「SEED」が出ない（見本の銘柄名「見本A」は出てよい）', !html.includes('SEED') && !html.includes(SEED_FIXTURE_DO_NOT_SHIP) && /見本[A-H]/.test(html))
  check('描いた結果: 日付は日本時間の YYYY-MM-DD・状態は RECENT_SIDE_LABEL・件数の注記が出る',
    recent.every(r => html.includes(TEXT.recentDateText(r.entryAt))) && (html.includes(TEXT.RECENT_SIDE_LABEL.open) || html.includes(TEXT.RECENT_SIDE_LABEL.closed)) && html.includes(TEXT.notFetchedText(2)))
  check('recentDateText は日本時間（UTC 15:00 は翌日・14:59 は当日）・countText は「N件」',
    TEXT.recentDateText(Date.UTC(2026, 6, 6, 15, 0)) === '2026-07-07' && TEXT.recentDateText(Date.UTC(2026, 6, 6, 14, 59)) === '2026-07-06' && TEXT.countText(24) === '24件' && TEXT.materialReturnCountText(3) === TEXT.countText(3))
  {
    const EXTRA = ['推奨', '買い時', '目標株価', '予想', '上がる', '儲かる']
    const ALL = [...new Set([...EXTRA, ...HABITS_FORBIDDEN_ALL])]
    // 例外: 見本の銘柄名だけ（「見本」が check-review.ts (8) の語に当たるが、開発用の記号なので除く）。4マスのラベルの例外は 2026-11-19 に外した（(6) と同じ）
    let t = html.replace(/<[^>]+>/g, ' ')
    t = t.replace(/見本[A-H]/g, '').split(SEED_SOURCE_LABEL).join('') // 見本の取得元ラベル（出所の行・開発用）も除く
    // aria-label の中身（図の文）も見る
    const aria = [...html.matchAll(/aria-label="([^"]*)"/g)].map(m => m[1]).join(' ')
    let a = aria
    a = a.replace(/見本[A-H]/g, '').split(SEED_SOURCE_LABEL).join('')
    const hits = ALL.filter(w => t.includes(w) || a.includes(w))
    if (/あと\d+件|残り\d+件/.test(t)) hits.push('あと◯件')
    check('描いた結果（本文と aria-label）に禁止語が無い（見本の銘柄名を除く。4マスのラベルの例外は無い）', hits.length === 0, hits.join(' / '))
    // 2026-11-19: ホームで使わない語が、描いた結果のどこにも無い（タグの中の属性も含めて html 全体を見る）
    const homeHits = HOME_ALIGNED_WORDS.filter(w => html.includes(w))
    check(`描いた結果（html 全体）に「${HOME_ALIGNED_WORDS.join('」「')}」が無い`, homeHits.length === 0, homeHits.join(' / '))
    // マス: 名前は呼び名（主の文字）だけ。読み上げには 段・列：呼び名 を sr-only で添え、見える呼び名は aria-hidden（二度読ませない）。件数と割合の行は残る
    const cellOf = (k: string) => { const i = html.indexOf(`data-report-quadrant="${k}"`); return i < 0 ? '' : html.slice(i, html.indexOf('</div>', i)) }
    check('描いた結果: 4マスの名前の行は <p class="text-body font-semibold text-ink">（件数の行 text-small より1段大きい）に sr-only の読み上げ名（quadrantCellName）＋ aria-hidden の呼び名（QUADRANT_SUB）。旧ラベルの行（text-caption text-ink-2 の呼び名）は無い',
      QUADRANT_KEYS.every(k => cellOf(k).includes(`<p class="text-body font-semibold text-ink"><span class="sr-only">${TEXT.quadrantCellName(k)}</span><span aria-hidden="true">${TEXT.QUADRANT_SUB[k]}</span></p>`) && !cellOf(k).includes('text-caption text-ink-2') && (cellOf(k).match(/<p /g) ?? []).length === 2))
    const placedN = agg.quadrants.placed
    check(`描いた結果: 4マスの件数と割合の行（ofText）・並び（QUADRANT_KEYS の順）・軸の見出し4つ・「運」だけ border-2 border-ink は変わらない（4マスの合計 ${placedN}件）`,
      QUADRANT_KEYS.every(k => cellOf(k).includes(`<p class="text-small text-ink tabular-nums">${TEXT.ofText(placedN, agg.quadrants.cells.find(c => c.key === k)?.count ?? 0)}</p>`)) &&
        j([...html.matchAll(/data-report-quadrant="(\w+)"/g)].map(m => m[1])) === j(QUADRANT_KEYS) &&
        Object.values(TEXT.QUADRANT_AXIS_LABEL).every(v => html.includes(`<p class="text-caption text-muted">${v}</p>`) || html.includes(`<p class="text-caption text-muted self-center">${v}</p>`)) &&
        (html.match(/border-2 border-ink/g) ?? []).length === 1 && html.includes(`<div class="rounded-card bg-card border-2 border-ink p-3 space-y-2 min-w-0" data-report-quadrant="${TEXT.QUADRANT_EMPHASIS}">`) &&
        agg.quadrants.cells.reduce((s, c) => s + c.count, 0) === placedN && placedN > 0)
    check('描いた結果: 節名「結果と、書いた過程を分けて見る」が目次と節の見出しに出る', (html.split(TEXT.SECTION_TITLE.luck).length - 1) >= 2 && TEXT.SECTION_TITLE.luck === '結果と、書いた過程を分けて見る')
  }
  {
    const few = aggregateReport(reportItemsOf(SEED_RECORDS.slice(0, 9), SEED_BARS, SEED_NOW))
    const h = renderToStaticMarkup(React.createElement(ReviewReport, { aggregate: few, notes: [], priceSource: { kind: 'none' } }))
    check('点のある記録が10件未満: 断り（data-report-min-note）が出て、4マス・傾向・目次は出ない・免責は出る',
      h.includes('data-report-min-note') && h.includes(TEXT.TENDENCY_MIN_NOTE) && !h.includes('data-report-quadrant') && !h.includes('data-report-tendency-heading') && h.includes('data-report-scope-note'))
    const empty = renderToStaticMarkup(React.createElement(ReviewReport, { aggregate: aggregateReport([]), notes: [], priceSource: { kind: 'none' } }))
    check('記録0件でも壊れずに描ける（見出しと免責）', empty.includes(TEXT.REPORT_HEADING) && empty.includes('data-report-scope-note'))
  }
  // 2026-11-08 reviewer W1: 取りに行っていない記録を「取れず、出せなかった」に二重に数えない
  {
    const plan = { 見立て: '売上が伸びているので買う。20日は持つ。' }
    const recs = ['AAA', 'BBB', 'CCC'].map((sym, i) => ({ ...R({ day: i, entry: plan }), symbol: sym, name: sym, sells: [] as never[] }))
    // AAA: 取れた（上向き）／BBB: 取りに行ったが null／CCC: キーが無い＝取りに行っていない
    const its = reportItemsOf(recs as unknown as Parameters<typeof reportItemsOf>[0], { AAA: mkBars(-5, 60, i => 100 + i), BBB: null }, T0 + 400 * DAY)
    const q = aggregateReport(its).quadrants
    check('二重に数えない: 取れなかった（null）1件は unpricedCount、キーの無い1件は notFetchedCount だけ', q.unpricedCount === 1 && q.notFetchedCount === 1 && q.unpricedCount + q.notFetchedCount + aggregateReport(its).decidedCount === 3, j(q))
    check('reportItemsOf の結果の札に basis（価格）が無い', its.every(it => !('basis' in it.outcome)) && reportItemsOf(SEED_RECORDS, SEED_BARS, SEED_NOW).every(it => !('basis' in it.outcome)))
    const hq = renderToStaticMarkup(React.createElement(ReviewReport, { aggregate: aggregateReport(its), notes: [TEXT.notFetchedText(q.notFetchedCount)], recent: [], priceSource: { kind: 'none' } }))
    check('描いた結果: 「まだ取りに行っていません 1件」は1回だけ・「取れず、出せなかった」は 2件にならない（同じ記録を両方に入れない）',
      hq.split(TEXT.notFetchedText(1)).length - 1 === 1 && !hq.includes(TEXT.unpricedText(2)))
  }
  // 2026-11-08 reviewer W3: 材料別の棒の直下に出所と時点（12px・--muted・取得できなかったときだけ --warning-ink）
  {
    const at = Date.UTC(2026, 10, 7, 6, 5) // 日本時間 11/7 15:05
    const hy = renderToStaticMarkup(React.createElement(ReviewReport, { aggregate: agg, notes: [], recent, priceSource: { kind: 'yahoo', at } }))
    check('出所: 「保有中の記録は Yahoo Finance の日足の終値・11/7 15:05 時点。売り終えた記録はあなたの記録の売値。」が棒の直下（text-caption text-muted）',
      hy.includes('<p class="text-caption text-muted">保有中の記録は Yahoo Finance の日足の終値・11/7 15:05 時点。売り終えた記録はあなたの記録の売値。</p>') && hy.indexOf('data-report-price-source') > hy.indexOf('data-report-quadrant'))
    const hf = renderToStaticMarkup(React.createElement(ReviewReport, { aggregate: agg, notes: [], recent, priceSource: { kind: 'failed' } }))
    check('出所: 取れなかったときは --warning-ink で「取得できませんでした」', /<p class="text-caption text-warning-ink">[^<]*取得できませんでした[^<]*<\/p>/.test(hf))
    check('出所: 開発用の見本では取得元ラベル「開発用の見本」を出す', html.includes(`保有中の記録は${SEED_SOURCE_LABEL}の日足の終値。`))
    check('出所: 時点が読めなければ「取得時点が分かりません」（時刻を作らない）', TEXT.materialReturnSourceText({ kind: 'yahoo', at: null })[0].text.includes('取得時点が分かりません'))
  }
  // 2026-11-08 reviewer W8: 日足の取得中は 01 の件数・点と 02① を先に出し、結果の数と 02② は取得中の文
  {
    const hl = renderToStaticMarkup(React.createElement(ReviewReport, { aggregate: agg, notes: [], recent, priceSource: { kind: 'none' }, outcomesLoading: true }))
    check('取得中: 4マス・材料別の棒を出さず、取得中の文・「株価を取得中」。01 の点・02① の見出しは出る',
      !hl.includes('data-report-quadrant') && !hl.includes('data-report-price-source') && hl.includes(TEXT.OUTCOME_LOADING_NOTE) && hl.includes(TEXT.OUTCOME_LOADING_VALUE) && hl.includes('data-report-tendency-heading') && hl.includes(TEXT.KPI_LABEL.monthScore) && !hl.includes(TEXT.unpricedText(1)))
  }
}

console.log('■ (11) 出荷の門: 本番ビルドに見本が無い')
{
  // 探す文字列が開発用ページの似た場面の区画（similarView の NODE_ENV の分岐の中）に実際にある（空振りの検索にしない）
  const dev = stripComments(read('app/dev/review-report/page.tsx'))
  const sv = dev.slice(dev.indexOf('async function similarView'))
  const branch = sv.indexOf("if (process.env.NODE_ENV !== 'production') {")
  check(`(11) の前提: ${DEV_SIMILAR_DO_NOT_SHIP} が開発用ページの similarView の NODE_ENV の分岐の中に1回だけある`,
    (dev.match(new RegExp(DEV_SIMILAR_DO_NOT_SHIP, 'g')) ?? []).length === 1 && branch >= 0 && sv.indexOf(DEV_SIMILAR_DO_NOT_SHIP) > branch)
  // 1b-2: 決算発表の届出の区画（earningsView）も同じ形。similarView の文字列を使い回さない（使い回すと上の「1回だけ」が崩れる）
  const ev = dev.slice(dev.indexOf('async function earningsView'))
  const evBranch = ev.indexOf("if (process.env.NODE_ENV !== 'production') {")
  check(`(11) の前提: ${DEV_EARNINGS_DO_NOT_SHIP} が開発用ページの earningsView の NODE_ENV の分岐の中に1回だけある`,
    dev.indexOf('async function earningsView') > 0 && (dev.match(new RegExp(DEV_EARNINGS_DO_NOT_SHIP, 'g')) ?? []).length === 1 && evBranch >= 0 && ev.indexOf(DEV_EARNINGS_DO_NOT_SHIP) > evBranch)
}
{
  const NEXT = path.join(ROOT, '.next')
  // 2026-11-10 reviewer W1: 古いビルドを見て PASS にしない（空振り）。本番に入りうるソースの最終更新より BUILD_ID が古ければ SKIP。
  // FAIL にしないのは、ビルドしないで回す日常の検査を壊さないため。.next が無いときと同じく SKIP の件数を最後の集計に出す
  const FRESH_SOURCES = [
    'app/dev/review-report/page.tsx',
    ...walk('components/review-report'),
    ...walk('lib/review/report'),
    ...walk('app/review'),
    'scripts/fixtures/review-report-seed.ts',
  ].filter(exists)
  check(`(11) の前提: 鮮度を見るソースが見つかる（${FRESH_SOURCES.length} ファイル）`, FRESH_SOURCES.length >= 10 && FRESH_SOURCES.includes('app/dev/review-report/page.tsx'))
  const newest = FRESH_SOURCES.reduce<{ rel: string; ms: number }>((m, rel) => {
    const ms = fs.statSync(path.join(ROOT, rel)).mtimeMs
    return ms > m.ms ? { rel, ms } : m
  }, { rel: '', ms: 0 })
  const buildMs = fs.existsSync(path.join(NEXT, 'BUILD_ID')) ? fs.statSync(path.join(NEXT, 'BUILD_ID')).mtimeMs : null
  if (buildMs === null) {
    skip('(11) .next がありません（本番ビルドの .next/BUILD_ID が無い。next build のあとに実行すると見ます）')
  } else if (buildMs < newest.ms) {
    skip(`(11) ビルドが古い。next build の後に再実行（.next/BUILD_ID ${new Date(buildMs).toISOString()} ＜ ${newest.rel} ${new Date(newest.ms).toISOString()}・対象 ${FRESH_SOURCES.length} ファイル）`)
  } else {
    const SKIP = new Set(['node_modules', 'cache', 'dev'])
    // 2026-11-08 reviewer S5: 取得元ラベル「開発用の見本」も探す（見本の名前・ラベルが漏れたときにも掛かる）
    const needles = [Buffer.from(SEED_FIXTURE_DO_NOT_SHIP), Buffer.from(SEED_SOURCE_LABEL, 'utf8')]
    // 2026-11-08 qa Q6: 見本のファイル名 review-report-seed も探す（見本が import ごと束に入ったときに掛かる）。
    // ただしソースマップ（.map）は除く: 開発用ページ app/dev/review-report/page.tsx 自身のソース（`await import('@/scripts/fixtures/review-report-seed')`
    // の行）が .next/server/**/*.js.map の sourcesContent に入るため、見本が束に無くても当たってしまう。
    // SEED-FIXTURE-DO-NOT-SHIP と「開発用の見本」は開発用ページのソースに直書きしていない（(10) が見ている）ので、.map も含めて 0 件のまま見る。
    // 2026-11-09 reviewer W1: 開発用ページの「過去の似た場面では」の区画（similarView・NODE_ENV の分岐の中）に直書きした
    // 見分け用の文字列も探す。開発用ページのソースに直書きしているので、review-report-seed と同じく .map は除く。
    const fileNeedles = [Buffer.from('review-report-seed'), Buffer.from(DEV_SIMILAR_DO_NOT_SHIP), Buffer.from(DEV_EARNINGS_DO_NOT_SHIP)]
    const hits: string[] = []
    let scanned = 0
    const scan = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (SKIP.has(e.name) && dir === NEXT) continue
        if (e.name === 'node_modules') continue
        const abs = path.join(dir, e.name)
        if (e.isDirectory()) scan(abs)
        else if (e.isFile()) {
          scanned++
          const buf = fs.readFileSync(abs)
          const isMap = e.name.endsWith('.map')
          if (needles.some(n => buf.indexOf(n) >= 0) || (!isMap && fileNeedles.some(n => buf.indexOf(n) >= 0))) hits.push(path.relative(ROOT, abs).replace(/\\/g, '/'))
        }
      }
    }
    scan(NEXT)
    check(`.next 配下（node_modules・cache・dev を除く ${scanned} ファイル）に SEED-FIXTURE-DO-NOT-SHIP・「開発用の見本」が0件・review-report-seed と ${DEV_SIMILAR_DO_NOT_SHIP} と ${DEV_EARNINGS_DO_NOT_SHIP} が .map 以外で0件`, scanned > 0 && hits.length === 0, hits.slice(0, 10).join(', '))
  }
}

console.log(`\n${passed} passed, ${failed} failed, ${skipped} skipped`)
if (skipped > 0) console.log(`  !! SKIP ${skipped} 件（FAIL ではないが見ていない）: ${skippedNames.join(' / ')}`)
if (failed > 0) process.exit(1)
