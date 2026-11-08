// SEED-FIXTURE-DO-NOT-SHIP
//
// 「振り返りのレポート」の開発専用の見本データ（Phase 1・2026-11-07・PLAN-phase1.md）。
//
// **本番の束に入れない。** 読むのは app/dev/review-report/page.tsx（NODE_ENV !== 'production' の中の await import()）と
// scripts/check-review-report.ts だけ（検査 (7) が import 先を grep で見る）。見分け用の文字列 SEED_FIXTURE_DO_NOT_SHIP を
// 先頭コメントと定数の両方に入れてあり、ビルド後の .next をこの文字列で検索して混入を見る（出荷の門）。
//
// 中身は架空（原則9の「過去データは実データ」は本番の記録と株価の話で、これは画面を組み立てるための見本）:
//  - 銘柄は実在しない記号「見本A」〜「見本H」。日足も式で作った合成値で、取得元ラベルは「開発用の見本」
//  - 24件。買う前に書いた文は lib/review/habits/catalogue.ts の検出器（materialsOf・exitRuleKind）と
//    lib/review/planned-hold.ts に当たる形で書いてあり、見本の数値（24件・降りる条件の記載 7件＝29%前後・
//    材料の内訳がばらける・結果が出たもの 19件＝18件前後・4マス 3/5/4/6）がおおよそ出る
//  - 乱数を使わない（同じ見本は常に同じ）。時刻は SEED_NOW に固定（2026-10-31 09:00 UTC）
//
// 記録の設計（番号は seq）:
//   #  日付   帳簿     銘柄  材料            見立ての数字  降りる条件           予定の期間  注目  点   結果
//   1  04/06  past     A     company         あり          （空欄）             —           —     35   売り 上（雑・勝った）
//   2  04/15  past     B     なし            あり          株価が-15%           —           —     47   売り 下（雑・負けた）
//   3  05/05  practice C     opinion         なし          決めていなかった     —           あり  15   売り 上
//   4  05/14  past     A     company+momentum あり         （空欄）             半年        —     71   保有・期間がまだ（結果待ち）
//   5  05/26  practice B     momentum        あり          買値から10%          —           あり  55   売り 下
//   6  06/02  past     D     forecast        なし          （空欄）             —           —     0    売り 上
//   7  06/11  past     A     company         あり          （空欄）             3か月       —     53   保有・期間が過ぎた → 上
//   8  06/18  practice E     fame            なし          決めていなかった     —           なし  0    売り ±0
//   9  06/30  practice C     company         あり          次の決算が悪かったら 1年ほど     あり  72   売り 下（良い・負けた）
//  10  07/07  past     B     momentum        なし          （空欄）             —           —     0    売り 上
//  11  07/16  practice D     company+momentum あり         決めていなかった     —           あり  60   売り 上（良い・勝った。線の上）
//  12  07/28  past     F     なし            あり          $95を割ったら        —           —     47   保有・期間なし（結果待ち）
//  13  08/04  past     A     opinion         なし          （空欄）             2か月       —     18   保有・期間が過ぎた → 上
//  14  08/11  practice B     company         あり          決めていなかった     2か月       あり  60   保有・期間が過ぎた → 下
//  15  08/18  past     G     （見出しの無い旧形式）                                                    点なし 保有（結果待ち）
//  16  08/25  practice C     momentum        あり          株価が-15%           半年        あり  70   売り 上
//  17  08/30  past     D     opinion         なし          （空欄）             1か月       —     18   保有・期間が過ぎた → 下
//  18  09/03  past     H     なし            なし          （空欄）             1か月       —     18   保有・日足なし（出せなかった）
//  19  09/10  practice E     forecast        なし          なんとなく怖くなったら —         あり  27   売り 下
//  20  09/17  practice F     forecast+company あり         決めていなかった     1か月       あり  75   保有・期間が過ぎた → 上
//  21  09/24  past     A     opinion+company あり          （空欄）             半年        —     71   売り 上
//  22  10/03  practice B     momentum        あり          成長率が15%          3か月       あり  70   売り 上
//  23  10/10  past     D     company+fame    あり          （空欄）             2週間       —     71   保有・期間が過ぎた → 下
//  24  10/19  practice G     なし            なし          決めていなかった     —           なし  0    保有・期間なし（結果待ち）

import type { ReviewRecord } from '../../lib/review/record'
import type { HistoricalBar } from '../../types'

/** 見分け用。ビルド後の .next にこの文字列があれば見本が本番に混入している */
export const SEED_FIXTURE_DO_NOT_SHIP = 'SEED-FIXTURE-DO-NOT-SHIP'

/** 日足の取得元ラベル（画面の「時点」の行に出す。実データの取得元と見分けるため） */
export const SEED_SOURCE_LABEL = '開発用の見本'

const DAY_MS = 86_400_000
/** 見本の起点: 2026-04-06（月） */
const T0 = Date.UTC(2026, 3, 6)
/**
 * 見本の「いま」: 2026-10-31 09:00 UTC（起点から 208 日・最後の記録 #24 と同じ10月の末）。
 * 2026-11-08 qa Q5: 以前は 2026-11-07 で、今月（11月）の記録が0件のため「今月の判断プロセス点」が「点なし」になっていた。
 * 記録の日付は動かさず「いま」だけを10月末へ。予定の期間が過ぎる日はどれも 10/24 以前（#23 の2週間＝day 201）で、
 * 最後の売り（#22・day 205）より後なので、結果 19件・4マス 3/5/4/6・24件・29% は変わらない（変わるのは月の並びが10月までになることだけ）。
 */
export const SEED_NOW = Date.UTC(2026, 9, 31, 9, 0, 0)
/** 「いま」の日（起点からの日数）。合成の日足はこの日までしか作らない（「いま」より後の足を持たない） */
const NOW_DAY = 208

const SYMBOLS = ['見本A', '見本B', '見本C', '見本D', '見本E', '見本F', '見本G', '見本H'] as const
type Sym = (typeof SYMBOLS)[number]

const compose = (fields: Record<string, string>) =>
  Object.entries(fields)
    .filter(([, v]) => v.length > 0)
    .map(([k, v]) => `【${k}】${v}`)
    .join('\n')

/** 架空の uuid（/review/[recordId] が uuid の形を求めるため。末尾が通し番号） */
const fakeId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

interface Spec {
  day: number
  source: 'practice' | 'past'
  symbol: Sym
  price: number
  shares: number
  /** 見出し付きの欄。文字列なら旧形式（見出しの無い自由記述） */
  entry: Record<string, string> | string
  sells?: { day: number; price: number; shares: number; reason: string }[]
}

const SPECS: Spec[] = [
  { day: 0, source: 'past', symbol: '見本A', price: 100, shares: 10,
    entry: { 見立て: '直近の決算で売上が前年比+18%と伸びているので、買うことにした。営業利益率は12%で前年並み。', 降りる条件: '' },
    sells: [{ day: 45, price: 108, shares: 10, reason: '【売る理由】手元の現金を別の用途に回したくなり、手放した。' }] },
  { day: 9, source: 'past', symbol: '見本B', price: 80, shares: 10,
    entry: { 見立て: '直近の四半期で売上は前年比+18%、営業利益率は12%で前年並み。在庫の回転も前の期と同じくらい。', 降りる条件: '株価が-15%になったら売る' },
    sells: [{ day: 30, price: 74, shares: 10, reason: '【売る理由】決めた条件に当たったので売る。' }] },
  { day: 29, source: 'practice', symbol: '見本C', price: 150, shares: 5,
    entry: { 見立て: 'SNSで話題になっていたので買った。事業の中身はあまり見ていない。', 注目: '次の決算で売上の伸びが続くか', 降りる条件: '決めていなかった' },
    sells: [{ day: 60, price: 165, shares: 5, reason: '【売る理由】少し上がったところで手放した。' }] },
  { day: 38, source: 'past', symbol: '見本A', price: 104, shares: 10,
    entry: { 見立て: '売上が3期続けて伸びているので買う。株価が年初から下がっているから、いまが入りやすい。半年は持つ。', 降りる条件: '' } },
  { day: 50, source: 'practice', symbol: '見本B', price: 76, shares: 10,
    entry: { 見立て: '株価が2週間で15%下がったから、反発を取りに買う。', 注目: '次の四半期の数字', 降りる条件: '買値から10%下がったら売る' },
    sells: [{ day: 70, price: 70, shares: 10, reason: '【売る理由】買値から10%下がったので、決めたとおりに売った。' }] },
  { day: 57, source: 'past', symbol: '見本D', price: 60, shares: 20,
    entry: { 見立て: 'ここから株価は上がりそうだから買う。', 降りる条件: '' },
    sells: [{ day: 80, price: 66, shares: 20, reason: '【売る理由】まとまった出費があり、現金に替えた。' }] },
  { day: 66, source: 'past', symbol: '見本A', price: 110, shares: 10,
    entry: { 見立て: '会員数が四半期ごとに5%ずつ増えているので買う。解約の数も同じ表に並ぶ。3か月は持つ。', 降りる条件: '' } },
  { day: 73, source: 'practice', symbol: '見本E', price: 40, shares: 30,
    entry: { 見立て: '誰もが知る大手なので、潰れないだろうから安心して持てる。', 注目: '', 降りる条件: '決めていなかった' },
    sells: [{ day: 100, price: 40, shares: 30, reason: '【売る理由】銘柄を入れ替えるために手放した。' }] },
  { day: 85, source: 'practice', symbol: '見本C', price: 158, shares: 5,
    entry: { 見立て: '配当が5期続けて増えているため、持つことにした。利回りは3.2%。1年ほど持つつもり。', 注目: '次の配当の発表', 降りる条件: '次の決算が悪かったら' },
    sells: [{ day: 110, price: 150, shares: 5, reason: '【売る理由】決算の数字が弱く、決めた条件に当たったので売る。\n【変化】配当は続いたが、本業の数字が思ったより弱かった。' }] },
  { day: 92, source: 'past', symbol: '見本B', price: 70, shares: 10,
    entry: { 見立て: 'チャートが上向きに転じて上がっているので、流れに乗って買う。', 降りる条件: '' },
    sells: [{ day: 120, price: 75, shares: 10, reason: '【売る理由】持ち分を整理して、銘柄の数を絞った。' }] },
  { day: 101, source: 'practice', symbol: '見本D', price: 64, shares: 20,
    entry: { 見立て: '営業利益が2期連続で増えているので買う。株価も底を打って上がっているから、流れもよい。', 注目: '次の決算の営業利益', 降りる条件: '決めていなかった' },
    sells: [{ day: 130, price: 70, shares: 20, reason: '【売る理由】同じ業種に偏っていたので、持ち分を手放した。' }] },
  { day: 113, source: 'past', symbol: '見本F', price: 120, shares: 10,
    entry: { 見立て: '自社株買いの枠を設定したと開示があった。実施の期間は1年。', 降りる条件: '$95を割ったら' } },
  { day: 120, source: 'past', symbol: '見本A', price: 118, shares: 10,
    entry: { 見立て: 'アナリストが強気だと聞いたので買う。2か月は持つ。', 降りる条件: '' } },
  { day: 127, source: 'practice', symbol: '見本B', price: 66, shares: 10,
    entry: { 見立て: '出荷台数が前年比で2割増えているので買う。納期は2年先まで埋まっている。2か月は持つ。', 注目: '出荷台数の次の公表', 降りる条件: '決めていなかった' } },
  { day: 134, source: 'past', symbol: '見本G', price: 55, shares: 20,
    entry: 'なんとなく上がりそうだったので買った' },
  { day: 141, source: 'practice', symbol: '見本C', price: 162, shares: 5,
    entry: { 見立て: '株価が高値から3割下げているので、安いところを買う。半年は持つ。', 注目: '次の四半期の数字', 降りる条件: '株価が-15%になったら売る' },
    sells: [{ day: 170, price: 175, shares: 5, reason: '【売る理由】口座の中身を見直して、一部を現金に戻した。' }] },
  { day: 146, source: 'past', symbol: '見本D', price: 70, shares: 20,
    entry: { 見立て: '友人に勧められたので、少しだけ買ってみた。1か月は持つ。', 降りる条件: '' } },
  { day: 150, source: 'past', symbol: '見本H', price: 33, shares: 30,
    entry: { 見立て: '新しい工場が来年に動き出す予定。設備投資の額は会社の説明資料に載っている。1か月は持つ。', 降りる条件: '' } },
  { day: 157, source: 'practice', symbol: '見本E', price: 42, shares: 30,
    entry: { 見立て: '新製品が出るので株価は伸びそうなので買う。', 注目: '新製品の発売日', 降りる条件: 'なんとなく怖くなったら' },
    sells: [{ day: 175, price: 39, shares: 30, reason: '【売る理由】発売が延びたと聞いて、怖くなって売った。' }] },
  { day: 164, source: 'practice', symbol: '見本F', price: 125, shares: 10,
    entry: { 見立て: 'ここから株価は上がりそうだから買う。売上も前年比+9%と伸びているので、裏付けがある。1か月は持つ。', 注目: '次の決算', 降りる条件: '決めていなかった' } },
  { day: 171, source: 'past', symbol: '見本A', price: 130, shares: 10,
    entry: { 見立て: 'ニュースで新工場の記事を読んだので買った。投資額は300億円で、営業利益が3期続けて増えているため、回収できると見ている。半年は持つ。', 降りる条件: '' },
    sells: [{ day: 195, price: 138, shares: 10, reason: '【売る理由】年末に口座をまとめるときに手放した。' }] },
  { day: 180, source: 'practice', symbol: '見本B', price: 60, shares: 10,
    entry: { 見立て: '値動きが先週から上げ続けているから買った。出来高も平均の2倍。3か月は持つ。', 注目: '次の四半期の数字', 降りる条件: '成長率が15%を割ったら' },
    sells: [{ day: 205, price: 63, shares: 10, reason: '【売る理由】持ちすぎていると感じ、全部を手放した。' }] },
  { day: 187, source: 'past', symbol: '見本D', price: 58, shares: 20,
    entry: { 見立て: '海外の店舗数が国内を上回り、売上が前年比+12%と伸びているので買う。誰もが知る大手なので、潰れないだろうから安心して持てる。2週間は持つ。', 降りる条件: '' } },
  { day: 196, source: 'practice', symbol: '見本G', price: 52, shares: 20,
    entry: { 見立て: '海外の店舗数が国内を上回った。地域ごとの売上の内訳は決算資料で読める。', 注目: '', 降りる条件: '決めていなかった' } },
]

/** 見本の記録 24件（買った順・seq は 1 から） */
export const SEED_RECORDS: ReviewRecord[] = SPECS.map((s, i) => ({
  id: fakeId(i + 1),
  symbol: s.symbol,
  // 名前にも見分け用の印を入れる（どこかへ漏れたら .next の検索に掛かる。2026-11-08 reviewer S5）
  name: `開発用の見本 ${s.symbol.slice(-1)}（${SEED_FIXTURE_DO_NOT_SHIP}）`,
  source: s.source,
  entryAt: T0 + s.day * DAY_MS + 60 * 60 * 1000,
  entryPrice: s.price,
  shares: s.shares,
  entryReason: typeof s.entry === 'string' ? s.entry : compose(s.entry),
  sells: (s.sells ?? []).map((x, k) => ({
    id: `${fakeId(i + 1)}-s${k + 1}`,
    exitAt: T0 + x.day * DAY_MS + 2 * 60 * 60 * 1000,
    exitPrice: x.price,
    shares: x.shares,
    exitReason: x.reason,
  })),
  seq: i + 1,
}))

/**
 * 合成の日足。銘柄ごとに決めた点（日・終値）を直線でつないだだけの値で、平日だけ。
 * 見本A・F は上向き、B・D は下向き（保有中の見本の結果がこの向きで決まる）。見本H は日足が null（取りに行ったが取れなかった＝「出せなかった」の見本）。
 */
const ANCHORS: Record<Exclude<Sym, '見本H'>, [number, number][]> = {
  見本A: [[-30, 96], [215, 140]],
  見本B: [[-30, 84], [215, 55]],
  見本C: [[-30, 148], [100, 170], [215, 160]],
  見本D: [[-30, 66], [215, 50]],
  見本E: [[-30, 40], [215, 44]],
  見本F: [[-30, 118], [215, 140]],
  見本G: [[-30, 55], [215, 50]],
}

function closeAt(anchors: [number, number][], day: number): number {
  if (day <= anchors[0][0]) return anchors[0][1]
  for (let i = 1; i < anchors.length; i++) {
    const [d0, c0] = anchors[i - 1]
    const [d1, c1] = anchors[i]
    if (day <= d1) return c0 + ((c1 - c0) * (day - d0)) / (d1 - d0)
  }
  return anchors[anchors.length - 1][1]
}

function syntheticBars(anchors: [number, number][]): HistoricalBar[] {
  const out: HistoricalBar[] = []
  for (let day = -30; day <= NOW_DAY; day++) {
    const ms = T0 + day * DAY_MS
    const dow = new Date(ms).getUTCDay()
    if (dow === 0 || dow === 6) continue
    const close = Math.round(closeAt(anchors, day) * 100) / 100
    // 高値・安値・始値は終値のまわりに決めた幅で置くだけ（図の形のため。結果の計算は終値しか読まない）
    const wiggle = ((day % 5) - 2) * 0.004
    const open = Math.round(close * (1 - wiggle) * 100) / 100
    out.push({
      time: Math.floor(ms / 1000),
      open,
      high: Math.round(Math.max(open, close) * 1.006 * 100) / 100,
      low: Math.round(Math.min(open, close) * 0.994 * 100) / 100,
      close,
      volume: 100_000 + (day % 7) * 1_000,
    })
  }
  return out
}

/**
 * 銘柄 → 日足。見本H は null（取りに行ったが取得できなかった銘柄の見本）。
 * キーが無い銘柄は「取りに行っていない」の意味になるので（reportItemsOf・2026-11-08 reviewer W1）、見本H はキーを持たせて null にする。
 */
export const SEED_BARS: Readonly<Record<string, HistoricalBar[] | null>> = {
  ...Object.fromEntries((Object.keys(ANCHORS) as Exclude<Sym, '見本H'>[]).map(sym => [sym, syntheticBars(ANCHORS[sym])])),
  見本H: null,
}
