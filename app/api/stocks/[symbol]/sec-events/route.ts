import { NextResponse } from 'next/server'
import { getSecEarningsEvents, isBeforeInRange } from '@/lib/review/scenes/sec-events-fetch'

// /api/stocks/[symbol]/sec-events?before=YYYY-MM-DD — 「過去の似た場面では」1b-2（2026-11-10・docs/review-redesign/PLAN-phase1b.md）が読むデータ。
// 呼ぶのは 1件のページ（/review/[recordId]）だけ（2026-11-10 後半・components/review-report/EarningsScenes.tsx の earningsEventsUrl）。
// lib/features.ts の SHOW_SIMILAR_SCENES と SHOW_EARNINGS_SCENES の両方が on・売り終えた米国株の記録のときだけ呼ばれる。
//
// 画面（earningsEventsUrl）は before に**買った日の翌日**を渡す（2026-11-10 オーナー決定: 寄り前に発表する会社の当日買い。
// 買った日の届出も返し、買った時刻より前かどうかは純関数 earningsFilingsBeforeAt が時刻で切る。URL には日付だけ＝時刻を載せない）。
// 受けるのは before だけ（ほかのクエリは読まない）。before より前（受付の UTC の暦日）に受け付けた、区分 2.02 を含む 8-K の
// {acceptanceDateTime, items} だけを返す（2.02 以外と 8-K/A は返さない＝v0 の計算が使わない。lib/review/scenes/sec-events-fetch.ts）。
//   成功                         → 200 { status:'ok', events, coveredFrom, fetchedAt }
//   米国株でない・SEC の表に無い → 200 { status:'empty', events: [], coveredFrom: null, fetchedAt: null, reason }
//   銘柄・日付の形が違う         → 400 { error: 'bad_symbol' | 'bad_before' }
//   before が今日の5年前より前か、今日の翌日より後 → 400 { error: 'before_out_of_range' }（2026-11-10 reviewer S1。日足が取れない昔・まだ来ていない日は取りに行かない。
//                                  今日は route の中で時計から取る＝純関数 isBeforeInRange には時計を入れない）
//   連絡先（SEC_CONTACT_EMAIL）が無い・通信に失敗・応答が壊れている → 502 { events: null, error: 'fetch_failed' }（取得しない／取れない）
// 取得元のエラー本文は応答に載せない（サーバーのログにだけ残す。statements ルートと同じ流儀）。
// 形は既存の history ルートと同じ（runtime='nodejs'・params は Promise。node_modules/next/dist/docs の route.md で確認）。
export const runtime = 'nodejs'
// 表・submissions・分割ファイル最大4本 × やり直し 2 回 × 15 秒。取得口は全体を FETCH_DEADLINE_MS（45 秒）で打ち切るので、その後に失敗の返事を返す余裕を残す
export const maxDuration = 60

// 2026-11-10 reviewer S3: 利用者の買った日が URL（?before=）に載るので、共有の配信網（CDN）に置かない。本人のブラウザにだけ 6 時間
const CACHE_OK = 'private, max-age=21600'
const NO_STORE = 'no-store'
const SYMBOL_RE = /^[A-Z0-9.^=-]{1,15}$/
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

function json(body: unknown, status: number, cacheControl: string) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': cacheControl } })
}

/** 'YYYY-MM-DD' が実在の日か（2026-02-30 などを落とす） */
function isRealDay(s: string): boolean {
  if (!DAY_RE.test(s)) return false
  const ms = Date.parse(`${s}T00:00:00Z`)
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === s
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ symbol: string }> },
) {
  const { symbol: raw } = await params
  const symbol = raw.trim().toUpperCase()
  if (!SYMBOL_RE.test(symbol)) return json({ error: 'bad_symbol' }, 400, NO_STORE)

  const before = new URL(req.url).searchParams.get('before') ?? ''
  if (!isRealDay(before)) return json({ error: 'bad_before' }, 400, NO_STORE)
  const today = new Date().toISOString().slice(0, 10)
  if (!isBeforeInRange(before, today)) return json({ error: 'before_out_of_range' }, 400, NO_STORE)

  const body = await getSecEarningsEvents(symbol, before, { contactEmail: process.env.SEC_CONTACT_EMAIL || undefined })
  if (body.status === 'failed') {
    console.error(`[stocks/sec-events] ${symbol} の 8-K を取得できませんでした: ${body.error}`)
    return json({ events: null, error: 'fetch_failed' }, 502, NO_STORE)
  }
  return json(body, 200, CACHE_OK)
}
