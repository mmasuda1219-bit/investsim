import 'server-only'
// 取引可能ユニバース（サーバー専用）。データの読み込みだけを担い、規約は universe-core.ts に置く。
//
// data/universe.json は scripts/build-universe.ts がオーナーの手元で生成し、gitにコミットする成果物。
// 中身は「Nasdaq Trader の公式上場リストに存在し」かつ「Yahoo が実際に価格を返した」銘柄だけ
// （原則9）。ここに手打ちの銘柄・推測の値は1件も入らない。
//
// なぜ server-only か:
//   数千件の配列をクライアントバンドルに載せると全ページのJSが1MB近く膨らむ。
//   画面に出す一覧は /api/universe と /api/search 経由で必要な件数だけ渡す。
//   クライアントが直接 import してよい小さな厳選リストは lib/market/us-universe.ts のほう。
//
// 2026-12-10（出荷S2）: 東証の内国株式（プライム・スタンダード・グロース）を data/universe-jp.json に **分けて** 持つ
// （scripts/build-universe-jp.ts が JPX の一覧から作る）。米国の一覧に混ぜないのは、円とドルの時価総額が
// 1つの並びに混ざるため（DECISIONS 2026-12-10 不変条件1）。
//  - 両方を見るもの: findStock・isTradeable・searchUniverse（銘柄を名指しで引く・打った文字で探す）
//  - 米国だけのままのもの: UNIVERSE・topByMarketCap・filterUniverse・UNIVERSE_META（時価総額で並べる・絞る一覧。
//    /api/universe・AI の候補が使う。ここに日本株を入れると「何も打っていないのに日本株の一覧が出る」ことになる＝不変条件6）
import raw from '@/data/universe.json'
import rawJp from '@/data/universe-jp.json'
import { createUniverse, searchMarkets, type UniverseFile, type UniverseJpFile } from './universe-core'

export type { UniverseStock, UniverseFilter } from './universe-core'

const file = raw as UniverseFile
const fileJp = rawJp as UniverseJpFile

const universe = createUniverse(file.stocks)
const universeJp = createUniverse(fileJp.stocks)

export const UNIVERSE = universe.stocks

/** 出典と鮮度。UIで「いつ時点の一覧か」を正直に出すために使う。 */
export const UNIVERSE_META = {
  source: file.source,
  listedFileCreatedAt: file.listedFileCreatedAt,
  builtAt: file.builtAt,
  priceVerifiedBy: file.priceVerifiedBy,
  count: universe.size,
} as const

/** 東証の一覧の出典と鮮度（JPX の一覧の日付・作った時刻・件数）。 */
export const UNIVERSE_JP_META = {
  source: fileJp.source,
  listDate: fileJp.listDate,
  builtAt: fileJp.builtAt,
  priceVerifiedBy: fileJp.priceVerifiedBy,
  count: universeJp.size,
} as const

/** 銘柄を名指しで引く。米国 → 東証の順に見る（記号の形が違うので重ならない。東証は必ず「.T」で終わる）。 */
export const findStock = (symbol: string) => universe.find(symbol) ?? universeJp.find(symbol)
export const isTradeable = (symbol: string) => universe.isTradeable(symbol) || universeJp.isTradeable(symbol)
/** 打った文字で探す。米国と東証の両方。並びは universe-core.ts の searchMarkets（一致の強さ → 米国 → 東証）。 */
export const searchUniverse = (query: string, limit = 20) => searchMarkets([universe, universeJp], query, limit)
// ここから下は米国だけ（時価総額で並べる・絞る。日本株を混ぜない）
export const topByMarketCap = universe.topByMarketCap
export const filterUniverse = universe.filter
