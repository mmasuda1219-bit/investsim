import type { TradeAction } from '@/lib/trade/reason'

/**
 * 「書く」（/trade）の記録ボタンまわりの判定（2026-12-04）。
 *
 * 画面（app/trade/page.tsx）から切り出した純粋な関数。状態の組み合わせ（ログインの有無・銘柄を選んだか・
 * 株価が取れたか・買う／売る・株数・理由が埋まったか・成否が出ているか）が多く、画面の中に式を並べると
 * 「ログインしていない人に『保有は0株です』と出す」「銘柄を選ぶ前に赤くなる」のような取りこぼしが起きた。
 * 組み合わせの表は scripts/check-trade-state.ts が持つ。
 *
 * ここで決めるのは «画面に何を出すか» だけ。残高・保有株数の最終の判定はサーバー（execute_trade）が行う。
 */

export const BLOCK_NO_SYMBOL = '銘柄を選ぶと記録できます。'
export const BLOCK_NO_SHARES = '株数を1以上にすると記録できます。'
export const BLOCK_NO_REASON = '必須の問いを埋めると記録できます。理由のない取引は記録しません。'

export interface TradeStateInput {
  action: TradeAction
  /** 銘柄を選んだか（株価が取れたかとは別） */
  hasSymbol: boolean
  /** 株価が取れているか。取得中・取得の失敗は false */
  hasQuote: boolean
  /** その銘柄の保有株数。**保有の一覧が読めていない（ログインしていない等）ときは null** */
  held: number | null
  /** 株数欄の値を数にしたもの（空・文字は NaN） */
  shares: number
  /** 必須の問いが埋まっているか（validateParts の ok） */
  reasonOk: boolean
  /** 記録の成否の文が出ている間 */
  resultShown: boolean
}

export interface TradeState {
  validShares: boolean
  /** 保有が足りているか。買う・保有が分からない（held === null）ときは足りている扱い */
  enoughShares: boolean
  /** 株数欄を赤くして「保有はN株です」を出すか */
  sharesShort: boolean
  /** 記録できる状態か（送信中かどうかは画面が別に見る） */
  ready: boolean
  /** ボタンの下に出す「押せない理由」。出さないときは null */
  blockReason: string | null
}

export function tradeState(i: TradeStateInput): TradeState {
  const validShares = Number.isFinite(i.shares) && i.shares > 0

  // 保有株数の判定は、保有の一覧が読めたときだけ行う。読めていないときは保有が分からないので
  // 足りている扱いにし、判定はサーバーに任せる。
  const enoughShares = i.action === 'buy' || i.held === null || i.held >= i.shares

  // 赤くするのは「保有が読めた・株価が取れた銘柄を・売ろうとして・株数が保有を超えた」ときだけ。
  //  - 銘柄を選ぶ前や取得中は、どの銘柄の保有と比べるのかがまだ決まっていない
  //  - 売りの記録が成功した直後は保有が減るので、成否が出ている間は赤を出さない（成否を消せば戻る）
  const sharesShort = i.held !== null && i.hasQuote && i.action === 'sell' && validShares && !enoughShares && !i.resultShown

  const ready = i.hasQuote && validShares && i.reasonOk && enoughShares

  // 押せない理由は、先に当てはまるものを1つだけ。
  //  - 銘柄を選んだのに株価が無い（取得中・取得の失敗）ときは出さない＝理由は銘柄の面が出している
  //  - 保有を超える売りだけが理由のときは出さない＝理由は株数欄の直下の文
  //  - 成否が出ている間は成否を優先する
  let blockReason: string | null = null
  if (!i.resultShown) {
    if (!i.hasSymbol) blockReason = BLOCK_NO_SYMBOL
    else if (!i.hasQuote) blockReason = null
    else if (!validShares) blockReason = BLOCK_NO_SHARES
    else if (!i.reasonOk) blockReason = BLOCK_NO_REASON
  }

  return { validShares, enoughShares, sharesShort, ready, blockReason }
}
