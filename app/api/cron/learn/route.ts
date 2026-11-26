import { NextRequest, NextResponse } from 'next/server'
import { listLearnTargets, runLearnTick } from '@/lib/ai-trader/learn'
import { pruneOldUsage, nyDate, isNyWeekend } from '@/lib/ai-usage/limit'

// Claude呼び出し（@anthropic-ai/sdk）を行うため Node.js ランタイムを明示（cron/tickと同様）。
export const runtime = 'nodejs'
// Vercel Hobby は関数上限60秒。宣言値はそれを超えられないため 60 に合わせる。
// 学習はClaude 1呼び出し（engine.tsのCLAUDE_LEARN_TIMEOUT_MS=40秒で上限済み）＋DB I/O のみで、
// tickのようにデータ取得を伴わないため、この枠を1セッションが単独で使える。
export const maxDuration = 60

// CRON_SECRET を Bearer で検証する（cron/tickと同じ強度）。未設定 or 不一致は 401。
function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  return req.headers.get('authorization') === `Bearer ${secret}`
}

async function handle(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  // 毎日の掃除（2026-11-24・/privacy 9章「記録した日から30日で消します」の裏付け）。
  // AIレポートの回数の記録（IP アドレス入り）は、これまで «AIレポートを数えたとき» にしか消えなかった
  // （30日以上だれも使わないと残る）。1日1回動くこの cron からも消しに行く。
  //   - 認証の後で呼ぶ（外から掃除を起こせない）。
  //   - 日付の基準は consumeAiQuota と同じ nyDate()。
  //   - 失敗しても学習を止めない: pruneOldUsage は投げない作り（失敗は握ってログ・DELETE の通信は1.5秒で打ち切り）で、
  //     念のためここでも握る。学習の時間枠（TIME_BUDGET_MS）の外で先に済ませる。
  try {
    await pruneOldUsage(nyDate())
  } catch (err) {
    console.error('[cron/learn] prune old ai-usage rows failed (ignored):', err)
  }

  // 土日（NY の曜日）は掃除だけして返す（2026-11-24・MC 決定）。
  // learn.yml の土日の発火は、上の掃除を毎日動かすためだけのもの。shouldLearnNow は曜日を見ないので、
  // ここで返さないと «金曜に学習し残した分» を土日に学習して Claude を呼んでしまう（土日の AI 費用をゼロに保つ）。
  // 平日の動きは変えない（学習し残した分は、これまでどおり次の平日に拾う）。
  if (isNyWeekend()) {
    return NextResponse.json({ processed: 0, results: [], skipped: 'weekend' })
  }

  const results: Array<{ id: string; learned: boolean; reason?: string; lockDegraded?: boolean }> = []
  const startedAt = Date.now()
  const TIME_BUDGET_MS = 50_000
  try {
    // 1回のcronで最大1件。学習はtickと同じロックを奪うため、複数件を欲張ると
    // ロック保持時間が伸びてtickを不必要にブロックする。遅れている順に少しずつ前進させる。
    const targets = await listLearnTargets(1)
    for (const t of targets) {
      if (Date.now() - startedAt > TIME_BUDGET_MS) {
        results.push({ id: t.id, learned: false, reason: 'time_budget' })
        continue
      }
      try {
        const r = await runLearnTick(t.id)
        results.push({ id: t.id, learned: r.learned, reason: r.reason, lockDegraded: r.lockDegraded })
      } catch (err) {
        // 学習の失敗はtickを壊さない（tickは別エンドポイントで独立して回る）。
        console.error(`[cron/learn] session ${t.id} failed:`, err)
        results.push({ id: t.id, learned: false, reason: 'error' })
      }
    }
  } catch (err) {
    console.error('[cron/learn] failed:', err)
    const msg = err instanceof Error ? err.message : 'cron learn failed'
    return NextResponse.json({ error: msg }, { status: 500 })
  }

  return NextResponse.json({ processed: results.length, results })
}

export async function POST(req: NextRequest) {
  return handle(req)
}

// GH Actions/手動確認どちらでも叩けるよう GET でも受ける（cron/tickと同様）。
export async function GET(req: NextRequest) {
  return handle(req)
}
