// AI日次上限スモーク: lib/ai-usage/limit.ts を検証する。
// - 全体枠と個別枠が «両方» 消費される
// - 個別枠が上限に達したら拒否し、そのとき全体枠を消費しない（巻き戻しが効いている）
// - 全体枠が上限に達したら拒否し、個別枠に余りがあっても通さない
// - 上限0以下は fail-closed（'config'）で通さない
// - 日付が変わると枠がリセットされる
// - limitFromEnv が不正値を既定値（安全側）へ倒す
// - clientIp が x-forwarded-for の先頭を取り、無ければ 'unknown' に寄せる
// - 記録した日から30日たった行を、数えるたびに消す（/privacy 9章・2026-11-10）。29日目の行は残す
// - 掃除が失敗しても判定は通る（AIレポートを止めない）
// - 掃除は成否を問わず10分は再試行しない・同時の呼び出しは1回の掃除を共有する
// - 未来の day が渡っても、今日の行は消さない（基準日は req.day と今日の早いほう）
// - 1日1回動く cron（app/api/cron/learn・.github/workflows/learn.yml）が、認証の後で pruneOldUsage(nyDate()) を呼ぶ（静的・2026-11-24）
// - learn.yml は土日も発火し（掃除を毎日動かすため）、route は土日（NY の曜日・isNyWeekend）なら掃除だけして学習せずに返す
//
// ネットワーク・Supabase不要。SUPABASE_SERVICE_ROLE_KEY を明示的に外して、
// ファイルstore経路（ローカル開発と同じ経路）を検証する。
// 本番のSupabase経路の原子性は supabase/migrations/0004 のSQL側の責務で、ここでは見ない。
//
// 実行: npx tsx scripts/check-ai-usage-limit.ts

import fs from 'fs'
import path from 'path'
import os from 'os'
import {
  consumeAiQuota, limitFromEnv, clientIp, nyDate, retentionCutoff, RETENTION_DAYS,
  pruneOldUsage, PRUNE_RETRY_MS, __resetPruneStateForTest, isNyWeekend,
} from '../lib/ai-usage/limit'

// hasServiceRole() も storePath() も «呼び出し時» に読むので、import後に環境を整えてよい。
delete process.env.SUPABASE_SERVICE_ROLE_KEY
delete process.env.NEXT_PUBLIC_SUPABASE_URL

// ファイルstoreは process.cwd()/data に書く。実データを汚さないよう一時ディレクトリへ移す。
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'investsim-usage-'))
const originalCwd = process.cwd()
process.chdir(tmp)

let failures = 0
function check(name: string, ok: boolean, detail = '') {
  if (ok) console.log(`  PASS ${name}`)
  else { failures++; console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`) }
}

/** 毎ケース独立させるため、バケット名にケース固有の接頭辞を付ける。 */
let caseNo = 0
function buckets() {
  caseNo++
  return { g: `t${caseNo}:global`, s: `t${caseNo}:scoped` }
}

async function main() {
  console.log('consumeAiQuota — 全体枠と個別枠を両方消費する')
  {
    const { g, s } = buckets()
    const r1 = await consumeAiQuota({ globalBucket: g, globalLimit: 5, scopedBucket: s, scopedLimit: 3 })
    check('1回目は通る', r1.allowed === true)
    check('全体カウントが1', r1.globalCount === 1, `actual=${r1.globalCount}`)
    check('個別カウントが1', r1.scopedCount === 1, `actual=${r1.scopedCount}`)

    const r2 = await consumeAiQuota({ globalBucket: g, globalLimit: 5, scopedBucket: s, scopedLimit: 3 })
    check('2回目も通り、両方2に増える', r2.allowed === true && r2.globalCount === 2 && r2.scopedCount === 2,
      `g=${r2.globalCount} s=${r2.scopedCount}`)
  }

  console.log('consumeAiQuota — 個別枠が上限なら拒否し、全体枠を消費しない')
  {
    const { g, s } = buckets()
    for (let i = 0; i < 2; i++) {
      await consumeAiQuota({ globalBucket: g, globalLimit: 10, scopedBucket: s, scopedLimit: 2 })
    }
    const denied = await consumeAiQuota({ globalBucket: g, globalLimit: 10, scopedBucket: s, scopedLimit: 2 })
    check('個別上限で拒否される', denied.allowed === false && denied.deniedBy === 'scoped', `deniedBy=${denied.deniedBy}`)
    check('拒否時に全体枠が増えていない（巻き戻し）', denied.globalCount === 2, `actual=${denied.globalCount}`)

    // 別の個別枠なら、全体枠の残りを使って通るはず（全体が無駄に減っていない証拠）
    const other = await consumeAiQuota({ globalBucket: g, globalLimit: 10, scopedBucket: `${s}-other`, scopedLimit: 2 })
    check('別の個別枠は通り、全体は3になる', other.allowed === true && other.globalCount === 3,
      `allowed=${other.allowed} g=${other.globalCount}`)
  }

  console.log('consumeAiQuota — 全体枠が上限なら、個別枠に余りがあっても通さない')
  {
    const { g } = buckets()
    for (let i = 0; i < 2; i++) {
      await consumeAiQuota({ globalBucket: g, globalLimit: 2, scopedBucket: `s-${i}`, scopedLimit: 99 })
    }
    const denied = await consumeAiQuota({ globalBucket: g, globalLimit: 2, scopedBucket: 's-fresh', scopedLimit: 99 })
    check('全体上限で拒否される', denied.allowed === false && denied.deniedBy === 'global', `deniedBy=${denied.deniedBy}`)
  }

  console.log('consumeAiQuota — 上限0以下は fail-closed')
  {
    const { g, s } = buckets()
    const zero = await consumeAiQuota({ globalBucket: g, globalLimit: 0, scopedBucket: s, scopedLimit: 5 })
    check('全体上限0で拒否（config）', zero.allowed === false && zero.deniedBy === 'config', `deniedBy=${zero.deniedBy}`)
    const neg = await consumeAiQuota({ globalBucket: g, globalLimit: 5, scopedBucket: s, scopedLimit: -1 })
    check('個別上限が負で拒否（config）', neg.allowed === false && neg.deniedBy === 'config', `deniedBy=${neg.deniedBy}`)
  }

  console.log('consumeAiQuota — 日付が変わると枠がリセットされる')
  {
    const { g, s } = buckets()
    await consumeAiQuota({ day: '2026-09-01', globalBucket: g, globalLimit: 1, scopedBucket: s, scopedLimit: 1 })
    const sameDay = await consumeAiQuota({ day: '2026-09-01', globalBucket: g, globalLimit: 1, scopedBucket: s, scopedLimit: 1 })
    check('同じ日の2回目は拒否', sameDay.allowed === false)
    const nextDay = await consumeAiQuota({ day: '2026-09-02', globalBucket: g, globalLimit: 1, scopedBucket: s, scopedLimit: 1 })
    check('翌日は通る', nextDay.allowed === true && nextDay.globalCount === 1, `g=${nextDay.globalCount}`)
  }

  console.log('nyDate — NY市場日付をYYYY-MM-DDで返す')
  {
    // 取引日の境界がUTCではないことを確かめる。冬(EST=UTC-5): 03:00Z は前日22:00。
    const winter = nyDate(new Date('2026-01-01T03:00:00Z'))
    check('冬時間: UTC未明はNYの前日になる', winter === '2025-12-31', `actual=${winter}`)
    // ちょうど境界: 05:00Z = EST 00:00 なので当日に切り替わっている。
    const boundary = nyDate(new Date('2026-01-01T05:00:00Z'))
    check('冬時間: 05:00Zで当日に切り替わる', boundary === '2026-01-01', `actual=${boundary}`)
    // 夏(EDT=UTC-4): 03:00Z は前日23:00。オフセット固定ではなく夏時間に追随している。
    const summer = nyDate(new Date('2026-07-01T03:00:00Z'))
    check('夏時間にも追随する', summer === '2026-06-30', `actual=${summer}`)
    check('YYYY-MM-DD形式', /^\d{4}-\d{2}-\d{2}$/.test(nyDate()))
  }

  console.log('limitFromEnv — 不正値は既定値（安全側）へ倒す')
  {
    delete process.env.X_LIMIT
    check('未設定なら既定値', limitFromEnv('X_LIMIT', 50) === 50)
    process.env.X_LIMIT = '7'
    check('正の整数はそのまま', limitFromEnv('X_LIMIT', 50) === 7)
    process.env.X_LIMIT = '0'
    check('0は既定値へ（全開放を作らない）', limitFromEnv('X_LIMIT', 50) === 50)
    process.env.X_LIMIT = '-3'
    check('負値は既定値へ', limitFromEnv('X_LIMIT', 50) === 50)
    process.env.X_LIMIT = 'abc'
    check('非数値は既定値へ', limitFromEnv('X_LIMIT', 50) === 50)
    process.env.X_LIMIT = '1.5'
    check('小数は既定値へ', limitFromEnv('X_LIMIT', 50) === 50)
    delete process.env.X_LIMIT
  }

  console.log('clientIp — x-forwarded-for の先頭を取る')
  {
    const req = (h: Record<string, string>) => new Request('http://localhost/x', { headers: h })
    check('複数連なる場合は先頭', clientIp(req({ 'x-forwarded-for': '1.2.3.4, 5.6.7.8' })) === '1.2.3.4')
    check('前後の空白を落とす', clientIp(req({ 'x-forwarded-for': '  9.9.9.9  ' })) === '9.9.9.9')
    check('x-real-ip にフォールバック', clientIp(req({ 'x-real-ip': '4.4.4.4' })) === '4.4.4.4')
    check('どちらも無ければ unknown', clientIp(req({})) === 'unknown')
  }

  console.log('retentionCutoff — 30日前の日付（この日以前の行を消す）')
  {
    check('RETENTION_DAYS が 30（/privacy 9章の「30日」と同じ）', RETENTION_DAYS === 30, `actual=${RETENTION_DAYS}`)
    check('2026-10-31 → 2026-10-01', retentionCutoff('2026-10-31') === '2026-10-01', `actual=${retentionCutoff('2026-10-31')}`)
    check('月をまたぐ: 2026-03-01 → 2026-01-30', retentionCutoff('2026-03-01') === '2026-01-30', `actual=${retentionCutoff('2026-03-01')}`)
    check('うるう年: 2024-03-30 → 2024-02-29', retentionCutoff('2024-03-30') === '2024-02-29', `actual=${retentionCutoff('2024-03-30')}`)
  }

  console.log('consumeAiQuota — 記録した日から30日たった行を消し、29日目の行は残す')
  {
    const storeFile = path.join(tmp, 'data', 'ai-usage-counters.json')
    const readKeys = () => Object.keys(JSON.parse(fs.readFileSync(storeFile, 'utf8')) as Record<string, number>)
    const has = (day: string, bucket: string) => readKeys().includes(`${day}\u0000${bucket}`)

    await consumeAiQuota({ day: '2026-10-01', globalBucket: 'p:global', globalLimit: 9, scopedBucket: 'report:ip:1.1.1.1', scopedLimit: 9 })
    await consumeAiQuota({ day: '2026-10-02', globalBucket: 'p:global', globalLimit: 9, scopedBucket: 'report:ip:2.2.2.2', scopedLimit: 9 })
    check('前提: 2026-10-01 と 2026-10-02 の行がある', has('2026-10-01', 'report:ip:1.1.1.1') && has('2026-10-02', 'report:ip:2.2.2.2'))

    // 直前の呼び出しで «10分は再試行しない» が効いているので、記憶を消してから30日後を呼ぶ。
    __resetPruneStateForTest()
    const r = await consumeAiQuota({ day: '2026-10-31', globalBucket: 'p:global', globalLimit: 9, scopedBucket: 'report:ip:3.3.3.3', scopedLimit: 9 })
    check('30日後の呼び出しは通常どおり通る', r.allowed === true && r.globalCount === 1, `allowed=${r.allowed} g=${r.globalCount}`)
    check('30日たった 2026-10-01 の IP の行が消えている', !has('2026-10-01', 'report:ip:1.1.1.1'))
    check('30日たった 2026-10-01 の全体の行も消えている', !has('2026-10-01', 'p:global'))
    check('29日目の 2026-10-02 の行は残っている', has('2026-10-02', 'report:ip:2.2.2.2') && has('2026-10-02', 'p:global'))
    check('今日の行は残っている', has('2026-10-31', 'report:ip:3.3.3.3'))
    check('もっと古い行（2026-09-01 の検査ぶん）も残っていない', !readKeys().some(k => k.split('\u0000')[0] <= '2026-10-01'))
  }

  console.log('consumeAiQuota — 掃除が失敗しても判定は止まらない')
  {
    // 日付として読めない day は retentionCutoff が投げる（＝掃除の失敗）。判定はそのまま返ること。
    const origError = console.error
    let logged = ''
    console.error = (...a: unknown[]) => { logged += a.map(String).join(' ') }
    let r: Awaited<ReturnType<typeof consumeAiQuota>> | null = null
    let threw = false
    __resetPruneStateForTest()
    try {
      r = await consumeAiQuota({ day: 'not-a-day', globalBucket: 'f:global', globalLimit: 3, scopedBucket: 'f:scoped', scopedLimit: 3 })
    } catch {
      threw = true
    } finally {
      console.error = origError
    }
    check('例外を外へ投げない', threw === false)
    check('判定は通る（allowed=true）', r?.allowed === true, `allowed=${r?.allowed}`)
    check('掃除の失敗はログに残す', logged.includes('prune old rows failed'), logged.slice(0, 120))
  }

  console.log('pruneOldUsage — 失敗しても10分は再試行しない（Supabase が落ち続けても待たせない）')
  {
    __resetPruneStateForTest()
    let t = 1_000_000
    const now = () => t
    let calls = 0
    const failing = async () => { calls++; throw new Error('supabase down') }
    const origError = console.error
    let logged = ''
    console.error = (...a: unknown[]) => { logged += a.map(String).join(' ') }
    let threw = false
    try {
      await pruneOldUsage('2026-10-31', { deleter: failing, now })
      check('失敗する消し役は1回呼ばれる', calls === 1, `calls=${calls}`)
      t += 60_000
      await pruneOldUsage('2026-10-31', { deleter: failing, now })
      t += PRUNE_RETRY_MS - 60_000 - 1
      await pruneOldUsage('2026-10-31', { deleter: failing, now })
      check('10分の窓の中では二度と呼ばれない', calls === 1, `calls=${calls}`)
      t += 1
      await pruneOldUsage('2026-10-31', { deleter: failing, now })
      check('10分たてば1回だけ試し直す', calls === 2, `calls=${calls}`)
    } catch {
      threw = true
    } finally {
      console.error = origError
    }
    check('失敗しても例外を外へ投げない', threw === false)
    check('失敗はログに残す', logged.includes('supabase down'), logged.slice(0, 120))
  }

  console.log('pruneOldUsage — 成功した日は二度と行かず、成功のあとも10分は試さない')
  {
    __resetPruneStateForTest()
    let t = 5_000_000
    const now = () => t
    let calls = 0
    const ok = async () => { calls++ }
    await pruneOldUsage('2026-10-31', { deleter: ok, now })
    t += PRUNE_RETRY_MS * 3
    await pruneOldUsage('2026-10-31', { deleter: ok, now })
    check('成功した日は窓が過ぎても呼ばれない', calls === 1, `calls=${calls}`)
    // 最後に試したのは t − 3窓 なので、翌日はすぐ試す。そのあと窓の中の別の日は試さない。
    await pruneOldUsage('2026-11-01', { deleter: ok, now })
    check('翌日は試す', calls === 2, `calls=${calls}`)
    t += 1000
    await pruneOldUsage('2026-11-02', { deleter: ok, now })
    check('成功のあとも10分は別の日でも試さない', calls === 2, `calls=${calls}`)
  }

  console.log('pruneOldUsage — 同時に来た呼び出しは1回の掃除を共有する')
  {
    __resetPruneStateForTest()
    let calls = 0
    let release: () => void = () => {}
    const gate = new Promise<void>(res => { release = res })
    const slow = async () => { calls++; await gate }
    const ps = [
      pruneOldUsage('2026-10-31', { deleter: slow }),
      pruneOldUsage('2026-10-31', { deleter: slow }),
      pruneOldUsage('2026-11-01', { deleter: slow }),
    ]
    check('同時の呼び出しは同じ Promise を受け取る', ps[0] === ps[1] && ps[1] === ps[2])
    release()
    await Promise.all(ps)
    check('消し役（DELETE）は1回しか呼ばれない', calls === 1, `calls=${calls}`)
    // 走り終えたら共有は解ける（窓の中なので試さないが、同じ Promise を握りっぱなしにしない）
    const after = pruneOldUsage('2026-11-03', { deleter: slow })
    check('走り終えたあとは別の Promise になる', after !== ps[0])
    await after
    check('窓の中なので終わったあとも呼ばれない', calls === 1, `calls=${calls}`)
  }

  console.log('pruneOldUsage — 基準日は req.day と今日の早いほう（未来の day で今日の行を消さない）')
  {
    const today = nyDate()
    __resetPruneStateForTest()
    let got = ''
    await pruneOldUsage('2999-12-31', { deleter: c => { got = c } })
    check('未来の day でも基準日は今日の30日前', got === retentionCutoff(today), `got=${got} expected=${retentionCutoff(today)}`)
    check('基準日は今日より前', got !== '' && got < today, `got=${got} today=${today}`)

    __resetPruneStateForTest()
    got = ''
    await pruneOldUsage('2026-10-31', { deleter: c => { got = c } })
    check('過去の day なら基準日は req.day の30日前', got === '2026-10-01', `got=${got}`)

    // ファイルstoreで実際に: 今日の行を書いたあと、未来の day で数えても今日の行が残る
    const storeFile = path.join(tmp, 'data', 'ai-usage-counters.json')
    const has = (day: string, bucket: string) =>
      Object.keys(JSON.parse(fs.readFileSync(storeFile, 'utf8')) as Record<string, number>).includes(`${day}\u0000${bucket}`)
    __resetPruneStateForTest()
    await consumeAiQuota({ day: today, globalBucket: 'fut:global', globalLimit: 9, scopedBucket: 'report:ip:7.7.7.7', scopedLimit: 9 })
    __resetPruneStateForTest()
    const fut = await consumeAiQuota({ day: '2999-12-31', globalBucket: 'fut:global', globalLimit: 9, scopedBucket: 'report:ip:8.8.8.8', scopedLimit: 9 })
    check('未来の day の呼び出しも判定は通常どおり', fut.allowed === true && fut.globalCount === 1, `allowed=${fut.allowed} g=${fut.globalCount}`)
    check('未来の day で数えても今日の行は残っている', has(today, 'report:ip:7.7.7.7') && has(today, 'fut:global'))
  }

  console.log('Supabase 経路 — day の索引で古い行を消している（静的）')
  {
    const src = fs.readFileSync(path.join(originalCwd, 'lib', 'ai-usage', 'limit.ts'), 'utf8')
    check("from('ai_usage_counters').delete().lte('day', cutoff) で消す",
      /\.from\('ai_usage_counters'\)\s*\.delete\(\)\s*\.lte\('day', cutoff\)/.test(src))
    check('打ち切り（abortSignal）を付けている', /\.abortSignal\(ctrl\.signal\)/.test(src))
  }

  console.log('毎日の掃除 — 1日1回動く cron（/api/cron/learn）が pruneOldUsage を呼ぶ（静的・/privacy 9章の「30日」の裏付け）')
  {
    // AIレポートが30日以上1回も使われなくても IP の行が残らないよう、毎日の cron からも消す（2026-11-24）。
    // 注釈を落としてから見る（注釈に書いた語を「呼んでいる」と誤検知しないため）。
    const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1')
    const route = strip(fs.readFileSync(path.join(originalCwd, 'app', 'api', 'cron', 'learn', 'route.ts'), 'utf8'))
    const yml = fs.readFileSync(path.join(originalCwd, '.github', 'workflows', 'learn.yml'), 'utf8')
    const imp = /import\s*\{([^}]*)\}\s*from\s*'@\/lib\/ai-usage\/limit'/.exec(route)?.[1] ?? ''
    check("route が '@/lib/ai-usage/limit' から pruneOldUsage と nyDate を import している",
      /\bpruneOldUsage\b/.test(imp) && /\bnyDate\b/.test(imp), `import={${imp}}`)
    const calls = route.match(/\bpruneOldUsage\s*\(/g) ?? []
    check('pruneOldUsage(nyDate()) を1回だけ呼ぶ（日付の基準は consumeAiQuota と同じ nyDate）',
      calls.length === 1 && /await pruneOldUsage\(nyDate\(\)\)/.test(route), `calls=${calls.length}`)
    const iAuth = route.indexOf('if (!authorized(req))')
    const iPrune = route.indexOf('pruneOldUsage(nyDate())')
    const iWork = route.indexOf('listLearnTargets(')
    check('認証（CRON_SECRET の確認）の後・本来の仕事（学習）の前に呼ぶ', iAuth >= 0 && iPrune > iAuth && iWork > iPrune,
      `auth=${iAuth} prune=${iPrune} work=${iWork}`)
    check('掃除の失敗を握る（try/catch の中で呼び、catch は記録だけで return も throw もしない）',
      /try\s*\{\s*await pruneOldUsage\(nyDate\(\)\)\s*\}\s*catch\s*\(err\)\s*\{\s*console\.error\([^\n]*\)\s*\}/.test(route))
    // schedule の行（注釈の行は「#」で始まるので拾わない）。5つ目の欄が曜日
    const crons = [...yml.matchAll(/^\s*-\s*cron:\s*'([^']+)'/gm)].map(m => m[1])
    const dowOf = (c: string) => c.trim().split(/\s+/)[4] ?? ''
    const coversWeekend = (dow: string) => {
      if (dow === '*') return true
      const days = new Set<number>()
      for (const part of dow.split(',')) {
        const m = /^(\d)(?:-(\d))?$/.exec(part)
        if (!m) continue
        for (let i = Number(m[1]); i <= Number(m[2] ?? m[1]); i++) days.add(i % 7)
      }
      return days.has(0) && days.has(6)
    }
    check('learn.yml が /api/cron/learn を叩き、平日の行（5 21 * * 1-5）はそのまま',
      yml.includes('/api/cron/learn"') && crons.includes('5 21 * * 1-5'), `crons=${JSON.stringify(crons)}`)
    check('learn.yml の schedule に土日も動く行がある（0,6 または毎日）＝掃除が毎日動く',
      crons.some(c => coversWeekend(dowOf(c))), `crons=${JSON.stringify(crons)}`)
    check('learn.yml の発火は1日1回（どの行も同じ時刻・曜日が重ならず7日ぶん）', (() => {
      const all: number[] = []
      for (const c of crons) {
        if (!c.startsWith('5 21 * * ')) return false
        const dow = dowOf(c)
        for (const part of dow === '*' ? ['0-6'] : dow.split(',')) {
          const m = /^(\d)(?:-(\d))?$/.exec(part)
          if (!m) return false
          for (let i = Number(m[1]); i <= Number(m[2] ?? m[1]); i++) all.push(i % 7)
        }
      }
      return all.length === 7 && new Set(all).size === 7
    })(), `crons=${JSON.stringify(crons)}`)

    // 土日は掃除だけして返す（学習＝Claude の呼び出しをしない）
    // 21:05 UTC は NY の同じ日の夕方（EDT 17:05 / EST 16:05）。2026-11-21 は土曜。
    check('isNyWeekend: 土曜（2026-11-21 21:05Z）は true', isNyWeekend(new Date('2026-11-21T21:05:00Z')) === true)
    check('isNyWeekend: 日曜（2026-11-22 21:05Z）は true', isNyWeekend(new Date('2026-11-22T21:05:00Z')) === true)
    check('isNyWeekend: 月曜（2026-11-23 21:05Z）は false', isNyWeekend(new Date('2026-11-23T21:05:00Z')) === false)
    check('isNyWeekend: 金曜（2026-11-20 21:05Z）は false', isNyWeekend(new Date('2026-11-20T21:05:00Z')) === false)
    check('isNyWeekend: 夏時間の土曜（2026-07-04 21:05Z）も true・金曜（07-03）は false',
      isNyWeekend(new Date('2026-07-04T21:05:00Z')) === true && isNyWeekend(new Date('2026-07-03T21:05:00Z')) === false)
    check('isNyWeekend: UTC でなく NY の曜日で見る（UTC 土曜 03:00 は NY の金曜の夜＝false）',
      isNyWeekend(new Date('2026-11-21T03:00:00Z')) === false)
    // 夏時間の切り替わりの日（どちらも日曜）と、UTC では日付が変わっている土曜の深夜
    check('isNyWeekend: 夏時間が始まる日曜（2026-03-08 21:05Z）は true', isNyWeekend(new Date('2026-03-08T21:05:00Z')) === true)
    check('isNyWeekend: 夏時間が終わる日曜（2026-11-01 21:05Z）は true', isNyWeekend(new Date('2026-11-01T21:05:00Z')) === true)
    check('isNyWeekend: NY の土曜 23:30（2026-11-22 04:30Z）は true', isNyWeekend(new Date('2026-11-22T04:30:00Z')) === true)
    check("route が isNyWeekend を '@/lib/ai-usage/limit' から import している", /\bisNyWeekend\b/.test(imp), `import={${imp}}`)
    const iWeekend = route.indexOf('if (isNyWeekend())')
    check('route は 認証 → 掃除 → 土日の判定 → 学習 の順（土日も掃除はする・学習の前に返す）',
      iAuth >= 0 && iPrune > iAuth && iWeekend > iPrune && iWork > iWeekend,
      `auth=${iAuth} prune=${iPrune} weekend=${iWeekend} work=${iWork}`)
    check("土日は学習せずに { processed: 0, results: [], skipped: 'weekend' } を返す",
      /if \(isNyWeekend\(\)\)\s*\{\s*return NextResponse\.json\(\{ processed: 0, results: \[\], skipped: 'weekend' \}\)\s*\}/.test(route))
    check('学習（listLearnTargets・runLearnTick）の呼び出しは土日の判定より後にしか無い',
      iWeekend >= 0 && !/\b(?:listLearnTargets|runLearnTick)\s*\(/.test(route.slice(route.indexOf('async function handle'), iWeekend)))
  }
}

main().then(() => {
  // 後片付け（cwdを戻してから消す。消せなくてもテスト結果には影響しない）
  process.chdir(originalCwd)
  try { fs.rmSync(tmp, { recursive: true, force: true }) } catch { /* 一時ディレクトリ */ }
  console.log(`\n${failures === 0 ? '全PASS' : `NG: ${failures}件のチェックが失敗しました`}`)
  process.exit(failures === 0 ? 0 : 1)
})
