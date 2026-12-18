// ポートフォリオのサーバー側I/O。アカウント化の第2段。
//
// これまで lib/portfolio.ts がブラウザの localStorage で «判定も保存も» 行っていた。
// 判定をサーバーへ移す（オーナー決定・2026-09-03）。ブラウザ側で計算した結果を受け取る
// 作りにすると、送信内容を書き換えるだけで保有株数を好きな数字にできてしまい、
// 「自分の判断の質を振り返る」という製品の芯（原則11）が意味を失うため。
//
// 2026-12-10（出荷S1）: お金の残高をなくした。売買の実体は supabase/migrations/0011 の
// record_practice_trade 関数（残高を見ない。持ち株と取引記録を1トランザクションで更新する）。
// 0006 の関数と portfolios.cash の列は DB に残してあるが、ここからは呼ばない・読まない（消すのは S3）。
// 保有を超える売りの判定は SQL 関数が持つ。ここが持つ判定は「東証の銘柄は100株単位」と、
// 「東証の銘柄の買いは、記録できる一覧にあるものだけ・対象でない取引所の記号は記録しない」（2026-12-10 出荷S2）の2つ
// （市場の判定を TypeScript と SQL の2か所に持たない。lib/market/universe-core.ts の lotOf が唯一の出所）。
//
// 保存先の分岐（Supabase / ローカルJSON）は持たない。ポートフォリオは auth.users に
// 紐づくデータで、認証が無いローカルではそもそも持ち主が決まらないため。
import 'server-only'
import { getAdminClient } from '@/lib/supabase/admin'
import type { Portfolio, Position, Trade } from '@/lib/portfolio'
import { lotOf } from '@/lib/market/universe-core'
import { marketOfSymbol, recordBlock } from '@/lib/market/universe-core'
import { findStock } from '@/lib/market/universe'
import { lotAllows } from '@/lib/trade/trade-state'

export type TradeErrorCode =
  /**
   * **もう返さない**（2026-12-10 に残高をなくした）。型から消さないのは、凍結中の
   * app/api/portfolio/trade/route.ts がこの値と比べていて、消すと型の誤り（TS2367）になるため。
   * 凍結が解けたら route の分岐と一緒に消す（S3）。
   */
  | 'insufficient_cash'
  | 'insufficient_shares'
  | 'bad_input'
  /** 東証の銘柄（.T）で、株数が100の倍数でない（記録上の持ち株を全部売るときを除く） */
  | 'bad_lot'
  /**
   * 東証の銘柄（.T）の買いで、記録できる一覧（data/universe-jp.json＝東証の内国株式）に無い（2026-12-10 出荷S2）。
   * ETF・REIT・PRO Market・外国株など。凍結中の app/api/portfolio/trade/route.ts では「入力を確認してください」になる
   * （専用の文は凍結が解けたら＝S3）。
   */
  | 'not_listed'
  /** 記録の対象でない取引所の記号（「.」を含み「.T」で終わらない。0700.HK など）。買いも売りも。route では「入力を確認してください」 */
  | 'unsupported_market'

export type ExecuteResult =
  | { ok: true; portfolio: Portfolio; tradeId: string }
  | { ok: false; code: TradeErrorCode }

type TradeRow = {
  id: string
  executed_at: string
  symbol: string
  name: string
  action: 'buy' | 'sell'
  shares: number | string
  price: number | string
  reason: string | null
  /** migration 0007 以前の行には無い。null は練習場の売買とみなす。 */
  source: 'practice' | 'past' | null
}

/**
 * numeric は桁落ちを避けるため PostgREST から文字列で返ることがある。
 * 画面と既存の型（number）に合わせてここで一度だけ数値へ寄せる。
 */
function num(v: number | string | null | undefined): number {
  if (typeof v === 'number') return v
  const n = Number(v ?? 0)
  return Number.isFinite(n) ? n : 0
}

function tradeFromRow(r: TradeRow): Trade {
  return {
    id: r.id,
    timestamp: Date.parse(r.executed_at),
    symbol: r.symbol,
    name: r.name,
    action: r.action,
    shares: num(r.shares),
    price: num(r.price),
    ...(r.reason ? { reason: r.reason } : {}),
    source: r.source ?? 'practice',
  }
}

function normalizePositions(raw: unknown): Position[] {
  if (!Array.isArray(raw)) return []
  return raw.map((p) => {
    const o = p as Record<string, unknown>
    return {
      symbol: String(o.symbol ?? ''),
      name: String(o.name ?? ''),
      shares: num(o.shares as number | string),
      avgCost: num(o.avgCost as number | string),
    }
  })
}

/** その利用者の持ち株・取引記録を返す。まだ1度も売買していなければ空。 */
export async function getPortfolio(userId: string): Promise<Portfolio> {
  const client = getAdminClient()

  const [{ data: pf, error: pfErr }, { data: rows, error: trErr }] = await Promise.all([
    client.from('portfolios').select('positions').eq('user_id', userId).maybeSingle(),
    client
      .from('trades')
      .select('id, executed_at, symbol, name, action, shares, price, reason, source')
      .eq('user_id', userId)
      .order('executed_at', { ascending: false })
      // 「振り返る」は直近を見る面。全件を無制限に返すと件数が増えたとき応答が重くなる。
      .limit(500),
  ])
  if (pfErr) throw new Error(`portfolios read failed: ${pfErr.message}`)
  if (trErr) throw new Error(`trades read failed: ${trErr.message}`)

  return {
    positions: pf ? normalizePositions(pf.positions) : [],
    trades: (rows ?? []).map((r) => tradeFromRow(r as TradeRow)),
  }
}

/**
 * 100株単位の判定（東証の銘柄だけ。米国株は lot が 1 なので常に通る）。
 * 例外: 売りで «記録上の持ち株を全部売る» ときは、100の倍数でなくても通す。
 * 100株単位にする前に銘柄詳細の窓から入った端数の持ち株（例: 150株）を、売れないままにしないため
 * （MC 決定 2026-12-11）。規則そのものは lib/trade/trade-state.ts の lotAllows の1か所（画面と同じ関数）。
 * ここがするのは、例外を見るのに要るときだけ記録上の持ち株を読むこと。
 */
async function lotOk(
  userId: string,
  input: { symbol: string; action: 'buy' | 'sell'; shares: number },
): Promise<boolean> {
  const lot = lotOf(input.symbol)
  // 持ち株を知らなくても決まる場合（米国株・100の倍数・買い）は、読みに行かない
  if (lotAllows(lot, input.action, input.shares, null)) return true
  if (input.action !== 'sell') return false
  const { data, error } = await getAdminClient()
    .from('portfolios').select('positions').eq('user_id', userId).maybeSingle()
  if (error) throw new Error(`portfolios read failed: ${error.message}`)
  const held = normalizePositions(data?.positions).find(p => p.symbol === input.symbol)?.shares
  // ここで読んだ持ち株がこの直後に変わっても、保有を超える売りは SQL 関数（行ロックの中）が止める。
  return lotAllows(lot, input.action, input.shares, held ?? null)
}

/**
 * 売買を1回記録する。持ち株が足りるかの判定はSQL関数側が行うので、ここでは判定しない。
 * ここで見るのは、東証の銘柄の買いが一覧にあるかと、100株単位だけ。成立した場合は更新後のポートフォリオを返す（画面が再取得しなくて済むように）。
 */
export async function executeTrade(
  userId: string,
  input: {
    symbol: string
    name: string
    action: 'buy' | 'sell'
    shares: number
    price: number
    reason?: string
  },
): Promise<ExecuteResult> {
  // 記録してよいか（規則は lib/market/universe-core.ts の recordBlock の1か所。画面と同じ関数）。
  //  - 東証の銘柄の買いは、記録できる一覧にあるものだけ（画面を通らず API を直接呼んでも ETF などを記録できないように）。
  //    売りは見ない＝一覧から消えた銘柄でも、記録上の持ち株があれば売りを記録できる。米国株は今までどおり見ない。
  //  - 対象でない取引所の記号（0700.HK など）は、買いも売りも記録しない。
  const listedStock = findStock(input.symbol)
  const block = recordBlock(input.symbol, input.action, listedStock !== undefined)
  if (block) return { ok: false, code: block }
  if (!(await lotOk(userId, input))) return { ok: false, code: 'bad_lot' }
  // 東証の銘柄は、一覧の名前（日本語）を記録する名前にする。画面が送ってきた名前（取得元の英語名のことがある）より優先。
  // 一覧に無い（売り）ときは、送られた名前のまま。米国株は今までどおり送られた名前。
  const name = (marketOfSymbol(input.symbol) === 'JP' ? listedStock?.name : undefined) ?? input.name

  const client = getAdminClient()
  const { data, error } = await client.rpc('record_practice_trade', {
    p_user_id: userId,
    p_symbol:  input.symbol,
    p_name:    name,
    p_action:  input.action,
    p_shares:  input.shares,
    p_price:   input.price,
    p_reason:  input.reason ?? null,
  })
  if (error) throw new Error(`record_practice_trade failed: ${error.message}`)

  const row = Array.isArray(data) ? data[0] : data
  if (!row || typeof row.ok !== 'boolean') {
    throw new Error('record_practice_trade returned an unexpected shape')
  }
  if (!row.ok) {
    return { ok: false, code: (row.error_code ?? 'bad_input') as TradeErrorCode }
  }

  // 取引記録だけは関数の戻り値に含まれないので読み直す。
  const trades = (await getPortfolio(userId)).trades
  return {
    ok: true,
    tradeId: String(row.trade_id),
    portfolio: {
      positions: normalizePositions(row.positions),
      trades,
    },
  }
}

export type PastTradeErrorCode = 'bad_input' | 'future_date'

export type RecordPastResult =
  | { ok: true; portfolio: Portfolio; tradeId: string }
  | { ok: false; code: PastTradeErrorCode }

/**
 * 過去にやった取引を1件記録する（migration 0007 の record_past_trade）。
 *
 * **記録上の持ち株は動かさない。** 練習場の売買ではなく «本人が実際にやったことの記録» で、
 * 今の持ち株で過去の取引の可否を判定するのは筋が通らないため（0007 のコメント参照）。
 * 株数・単元は自由（100株単位を課さない。DECISIONS 2026-12-10 不変条件4）。
 */
export async function recordPastTrade(
  userId: string,
  input: {
    symbol: string
    name: string
    action: 'buy' | 'sell'
    shares: number
    price: number
    reason?: string
    /** ISO文字列。画面から来た YYYY-MM-DD をAPIルートで正午UTCに寄せてから渡す */
    executedAt: string
  },
): Promise<RecordPastResult> {
  const client = getAdminClient()
  const { data, error } = await client.rpc('record_past_trade', {
    p_user_id:     userId,
    p_symbol:      input.symbol,
    p_name:        input.name,
    p_action:      input.action,
    p_shares:      input.shares,
    p_price:       input.price,
    p_reason:      input.reason ?? null,
    p_executed_at: input.executedAt,
  })
  if (error) throw new Error(`record_past_trade failed: ${error.message}`)

  const row = Array.isArray(data) ? data[0] : data
  if (!row || typeof row.ok !== 'boolean') {
    throw new Error('record_past_trade returned an unexpected shape')
  }
  if (!row.ok) return { ok: false, code: (row.error_code ?? 'bad_input') as PastTradeErrorCode }

  return { ok: true, tradeId: String(row.trade_id), portfolio: await getPortfolio(userId) }
}

/** 記録した過去の取引を1件消す。練習場の売買は消えない（SQL側で source='past' に限定）。 */
export async function removePastTrade(userId: string, tradeId: string): Promise<boolean> {
  const client = getAdminClient()
  const { data, error } = await client.rpc('delete_past_trade', {
    p_user_id: userId,
    p_trade_id: tradeId,
  })
  if (error) throw new Error(`delete_past_trade failed: ${error.message}`)
  return data === true
}

/**
 * 初期状態に戻す（持ち株・練習場の取引記録）。過去の取引の記録は 0007 以降は消えない。
 * 消えない記録があるので、空の形を作って返さず読み直して返す。
 */
export async function resetPortfolio(userId: string): Promise<Portfolio> {
  const client = getAdminClient()
  const { error } = await client.rpc('reset_portfolio', { p_user_id: userId })
  if (error) throw new Error(`reset_portfolio failed: ${error.message}`)
  return getPortfolio(userId)
}
