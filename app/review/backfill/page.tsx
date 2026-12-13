'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { LoginLink } from '@/components/LoginLink'
import { ReasonFields } from '@/components/ReasonFields'
import { composeFrom, validateFrom, pastFieldsFor, type ReasonParts } from '@/lib/trade/reason'
import {
  fetchPortfolio,
  submitPastTrade,
  deletePastTrade,
  type Portfolio,
  type Trade,
} from '@/lib/portfolio'
import { formatPrice } from '@/lib/market/universe-core'

/**
 * 「振り返る」の材料を、過去にさかのぼって入れる面（JOURNEY.md 断絶3・案C）。
 *
 * なぜ要るか: 突き合わせは «買い→売りの往復» が閉じてはじめて材料になるので、
 * 今日はじめた人は数週間なにも見られない。一方で主ペルソナ P1 は、来た時点で
 * すでに実口座の取引履歴を持っている。それを入れれば初日から振り返りが始まる。
 *
 * 外さないこと:
 *  - **「書く」の記録上の持ち株は動かさない。** ここは «実際にやったことの記録» であって
 *    練習場の売買ではない（migration 0007 の record_past_trade）。株数・単元は自由（100株単位を課さない）。
 *  - 値段は formatPrice(symbol, …) で、その銘柄の通貨のまま出す（米国は $・東証は ¥。2026-12-10 出荷S1）。
 *  - 価格・日付は本人の自己申告をそのまま受ける。こちらで «正しい実勢価格» に
 *    書き換えない（本人の記録でなくなる）。
 *  - 「降りる条件」を必須にしない。決めていなかった人に書かせると、その場で作った
 *    条件が記録に残って嘘になる。決めていなかったと気づくこと自体が振り返りの中身。
 *  - ここでも「おすすめ」「買い時」の類は出さない。
 */

/* ── 見た目（S-D5・2026-11-17。正は docs/design/home-2026-11-14/SPEC.md §2-E「共通」「S-D5 /review」）──
   /trade（app/trade/page.tsx の FACE・FIELD・SELECTED・REASON_SKIN）と同じ形。黒の地では面と地の差が 1.10 しかないので、
   面は必ず縁の線と対にし、入力欄の輪郭は 3:1 以上の --border-input にする。
   文字列は Tailwind が拾えるよう、組み立てずにそのまま書く。値は scripts/check-theme.ts の「/review の見た目」が固定している。 */

/** 面（カード）。角丸は 20px（rounded-card） */
const FACE = 'p-5 sm:p-6 rounded-card bg-card border border-border'

/** 入力欄の共通部分（字の大きさは欄ごとに足す＝S-D5 で変えていない）。輪郭の色は FIELD_OK・FIELD_ERROR のどちらかを足す */
const FIELD = 'w-full px-3 py-2 rounded-field bg-background border text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'
const FIELD_OK = 'border-border-input hover:border-ink focus:border-ink'
/** 赤は入力の誤り専用（DESIGN.md §5-1） */
const FIELD_ERROR = 'border-danger'

/** 選択中（「まだ持っている／もう売った」）。白く塗らない＝白い塗りは送るボタン1つだけ */
const SELECTED = 'border border-brand ring-1 ring-inset ring-brand bg-brand-tint text-brand'
/** 選んでいない方（/trade の銘柄チップと同じ形） */
const IDLE = 'border border-border-input text-ink-2 hover:text-ink hover:border-ink'

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'

/**
 * 理由の入力欄（textarea）を、外側の包みから上の入力欄と同じ形にする（app/trade/page.tsx の REASON_SKIN と同じ中身）。
 * components/ReasonFields.tsx は凍結中（scripts/check-lab-9983.ts (f) が HEAD と無変更であることを見ている）なので部品は直さない。
 * 凍結が解けたら、この定数と包みの div を消して ReasonFields 側へ移す（DECISIONS.md 2026-11-16 の S-D3 の行）。
 *  - 部品は focus:outline-none を持つので、枠を出すには outline-solid まで上書きする
 *  - 誤り（aria-invalid）は hover・focus のときも赤のままにする
 */
const REASON_SKIN = [
  '[&_textarea]:rounded-field [&_textarea]:bg-background [&_textarea]:border-border-input',
  '[&_textarea]:hover:border-ink [&_textarea]:focus:border-ink',
  '[&_textarea]:focus-visible:outline-2 [&_textarea]:focus-visible:outline-solid [&_textarea]:focus-visible:outline-focus [&_textarea]:focus-visible:outline-offset-2',
  '[&_textarea[aria-invalid=true]]:border-danger [&_textarea[aria-invalid=true]]:hover:border-danger [&_textarea[aria-invalid=true]]:focus:border-danger',
].join(' ')

const todayISO = () => new Date().toISOString().slice(0, 10)

function fmtDay(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function BackfillPage() {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [signedIn, setSignedIn] = useState<boolean | null>(null)

  const [symbol, setSymbol] = useState('')
  const [shares, setShares] = useState('10')
  const [buyDay, setBuyDay] = useState('')
  const [buyPrice, setBuyPrice] = useState('')
  const [sold, setSold] = useState(false)
  const [sellDay, setSellDay] = useState('')
  const [sellPrice, setSellPrice] = useState('')

  const [entryParts, setEntryParts] = useState<ReasonParts>({})
  const [exitParts, setExitParts] = useState<ReasonParts>({})
  const [entryTouched, setEntryTouched] = useState<Record<string, boolean>>({})
  const [exitTouched, setExitTouched] = useState<Record<string, boolean>>({})

  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const entryFields = pastFieldsFor('entry')
  const exitFields = pastFieldsFor('exit')
  const entryErrors = useMemo(() => validateFrom(entryFields, entryParts), [entryFields, entryParts])
  const exitErrors = useMemo(() => validateFrom(exitFields, exitParts), [exitFields, exitParts])

  useEffect(() => {
    let alive = true
    fetchPortfolio().then(r => {
      if (!alive) return
      setSignedIn(r.status === 'ok')
      if (r.status === 'ok') setPortfolio(r.portfolio)
    })
    return () => { alive = false }
  }, [])

  const recorded: Trade[] = useMemo(
    () => (portfolio?.trades ?? []).filter(t => t.source === 'past'),
    [portfolio],
  )

  const sharesNum = Number(shares)
  const buyPriceNum = Number(buyPrice)
  const sellPriceNum = Number(sellPrice)

  const dateOrder = !sold || !buyDay || !sellDay || sellDay >= buyDay
  const baseOk =
    symbol.trim().length > 0 &&
    Number.isFinite(sharesNum) && sharesNum > 0 &&
    Number.isFinite(buyPriceNum) && buyPriceNum > 0 &&
    !!buyDay && buyDay <= todayISO() &&
    entryErrors.ok
  const sellOk =
    !sold || (
      Number.isFinite(sellPriceNum) && sellPriceNum > 0 &&
      !!sellDay && sellDay <= todayISO() &&
      exitErrors.ok
    )
  const canSubmit = baseOk && sellOk && dateOrder && !submitting

  const reset = () => {
    setSymbol(''); setShares('10'); setBuyDay(''); setBuyPrice('')
    setSold(false); setSellDay(''); setSellPrice('')
    setEntryParts({}); setExitParts({})
    setEntryTouched({}); setExitTouched({})
  }

  const submit = useCallback(async () => {
    if (submitting) return
    setSubmitting(true)
    setResult(null)
    const sym = symbol.trim().toUpperCase()
    try {
      const buy = await submitPastTrade({
        symbol: sym, name: sym, action: 'buy',
        shares: sharesNum, price: buyPriceNum,
        reason: composeFrom(entryFields, entryParts),
        executedOn: buyDay,
      })
      if (!buy.ok) {
        if (buy.unauthenticated) setSignedIn(false)
        setResult({ ok: false, msg: buy.message })
        return
      }
      setPortfolio(buy.portfolio)

      if (!sold) {
        setResult({ ok: true, msg: `${sym} の買いを記録しました。売ったときに、また戻ってきて売りを足せます。` })
        reset()
        return
      }

      const sell = await submitPastTrade({
        symbol: sym, name: sym, action: 'sell',
        shares: sharesNum, price: sellPriceNum,
        reason: composeFrom(exitFields, exitParts),
        executedOn: sellDay,
      })
      if (!sell.ok) {
        // 買いだけ残る。取り消せる場所を伝える（黙って «成功» にしない）。
        setResult({ ok: false, msg: `買いは記録できましたが、売りが記録できませんでした（${sell.message}）。下の一覧から買いを消してやり直せます。` })
        return
      }
      setPortfolio(sell.portfolio)
      setResult({ ok: true, msg: `${sym} の往復を記録しました。「振り返り」で、書いたことと株価を並べられます。` })
      reset()
    } finally {
      setSubmitting(false)
    }
  }, [submitting, symbol, sharesNum, buyPriceNum, buyDay, sold, sellPriceNum, sellDay,
      entryFields, entryParts, exitFields, exitParts])

  const remove = useCallback(async (id: string) => {
    if (!confirm('この記録を消しますか？')) return
    const r = await deletePastTrade(id)
    if (r.ok) setPortfolio(r.portfolio)
    else setResult({ ok: false, msg: r.message })
  }, [])

  if (signedIn === false) {
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <div>
          <p className="text-caption text-muted">振り返り</p>
          <h1 className="text-h1 text-ink mt-1">過去の取引を記録する</h1>
        </div>
        <div className="rounded-card bg-card border border-border p-8 text-center space-y-4">
          <p className="text-base text-ink-2 leading-relaxed">記録はアカウントに保存されるので、ログインが必要です。</p>
          <LoginLink className={`inline-flex h-12 items-center justify-center rounded-full bg-brand px-5 text-sm font-medium text-on-brand transition-colors hover:bg-brand-strong active:translate-y-px ${FOCUS_RING}`} />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      <header className="space-y-2">
        {/* 段ラベルは /review と同じ small/muted の日本語（字間を広げた大文字風は DESIGN.md §2 の禁止形） */}
        <p className="text-caption text-muted">振り返り</p>
        <h1 className="text-h1 text-ink">過去の取引を記録する</h1>
        <p className="text-base text-ink-2 leading-relaxed max-w-[42rem]">
          すでに実際にやった売買を入れると、<strong className="text-ink">今日から振り返りを始められます。</strong>
          結果が出るまで数週間待つ必要がありません。
        </p>
        <p className="text-sm text-muted leading-relaxed max-w-[42rem]">
          ここで入れた記録は<strong className="text-ink-2">「書く」の記録上の持ち株を動かしません</strong>。
          実際にやった取引の記録としてだけ残ります。
        </p>
      </header>

      {/* ── 取引の中身 ─────────────────────────────────────────── */}
      <section className={`${FACE} space-y-4`}>
        <h2 className="text-h2 text-ink">何を、いくらで</h2>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="bf-symbol" className="block text-sm text-ink-2">銘柄</label>
            <input
              id="bf-symbol"
              value={symbol}
              onChange={e => setSymbol(e.target.value)}
              placeholder="AAPL"
              className={`${FIELD} ${FIELD_OK} text-base`}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bf-shares" className="block text-sm text-ink-2">株数</label>
            <input
              id="bf-shares"
              type="number"
              min={0}
              step="any"
              value={shares}
              onChange={e => setShares(e.target.value)}
              className={`${FIELD} ${FIELD_OK} text-sm tabular-nums`}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bf-buyday" className="block text-sm text-ink-2">買った日</label>
            <input
              id="bf-buyday"
              type="date"
              max={todayISO()}
              value={buyDay}
              onChange={e => setBuyDay(e.target.value)}
              className={`${FIELD} ${FIELD_OK} text-sm tabular-nums`}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="bf-buyprice" className="block text-sm text-ink-2">買値（1株あたり）</label>
            <input
              id="bf-buyprice"
              type="number"
              min={0}
              step="any"
              value={buyPrice}
              onChange={e => setBuyPrice(e.target.value)}
              placeholder="180.50"
              className={`${FIELD} ${FIELD_OK} text-base tabular-nums`}
            />
          </div>
        </div>
      </section>

      {/* ── 買ったときの理由 ───────────────────────────────────── */}
      <section className={`${FACE} space-y-4`}>
        <h2 className="text-h2 text-ink">買ったときのこと</h2>
        <div className={REASON_SKIN}>
          <ReasonFields
            fields={entryFields}
            parts={entryParts}
            onChange={(k, v) => setEntryParts(p => ({ ...p, [k]: v }))}
            errors={entryErrors.byKey}
            touched={entryTouched}
            onBlur={k => setEntryTouched(t => ({ ...t, [k]: true }))}
            idPrefix="bf-entry"
          />
        </div>
      </section>

      {/* ── 売ったか ───────────────────────────────────────────── */}
      <section className={`${FACE} space-y-4`}>
        <h2 className="text-h2 text-ink">その後</h2>

        <div className="flex gap-2">
          {([false, true] as const).map(v => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={sold === v}
              onClick={() => { setSold(v); setResult(null) }}
              className={`flex-1 min-h-11 px-3 py-2 rounded-field text-sm font-semibold transition-colors ${FOCUS_RING} ${
                sold === v ? SELECTED : IDLE
              }`}
            >
              {v ? 'もう売った' : 'まだ持っている'}
            </button>
          ))}
        </div>

        {!sold && (
          <p className="text-sm text-muted leading-relaxed max-w-[42rem]">
            まだ持っている取引も記録できます。結果はまだ出ていないものとして「読み返す」に並びます。
            売ったあとに、また戻ってきて売りを足してください。
          </p>
        )}

        {sold && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="bf-sellday" className="block text-sm text-ink-2">売った日</label>
                <input
                  id="bf-sellday"
                  type="date"
                  max={todayISO()}
                  min={buyDay || undefined}
                  value={sellDay}
                  onChange={e => setSellDay(e.target.value)}
                  aria-invalid={!dateOrder || undefined}
                  aria-describedby={!dateOrder ? 'bf-sellday-err' : undefined}
                  className={`${FIELD} ${dateOrder ? FIELD_OK : FIELD_ERROR} text-base tabular-nums`}
                />
                {!dateOrder && (
                  <p id="bf-sellday-err" className="text-sm text-danger">売った日は買った日より後にしてください</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label htmlFor="bf-sellprice" className="block text-sm text-ink-2">売値（1株あたり）</label>
                <input
                  id="bf-sellprice"
                  type="number"
                  min={0}
                  step="any"
                  value={sellPrice}
                  onChange={e => setSellPrice(e.target.value)}
                  placeholder="162.00"
                  className={`${FIELD} ${FIELD_OK} text-base tabular-nums`}
                />
              </div>
            </div>

            <div className="pt-1">
              <h3 className="text-h3 text-ink mb-3">売ったときのこと</h3>
              <div className={REASON_SKIN}>
                <ReasonFields
                  fields={exitFields}
                  parts={exitParts}
                  onChange={(k, v) => setExitParts(p => ({ ...p, [k]: v }))}
                  errors={exitErrors.byKey}
                  touched={exitTouched}
                  onBlur={k => setExitTouched(t => ({ ...t, [k]: true }))}
                  idPrefix="bf-exit"
                />
              </div>
            </div>
          </>
        )}
      </section>

      <div className="space-y-2">
        <button
          type="button"
          disabled={!canSubmit}
          onClick={submit}
          className={`w-full h-12 rounded-full text-sm font-semibold transition-colors bg-brand text-on-brand enabled:hover:bg-brand-strong enabled:active:translate-y-px disabled:border disabled:border-border disabled:bg-surface disabled:text-muted disabled:cursor-not-allowed ${FOCUS_RING}`}
        >
          {submitting ? '記録しています…' : 'この取引を記録する'}
        </button>
        {!canSubmit && !submitting && (
          <p className="text-sm text-muted text-center leading-relaxed">
            銘柄・株数・買った日・買値と、買ったときに考えていたことを埋めてください。
          </p>
        )}
        {/* 記録の成否: 成功＝--success（「記録した」の完了）・失敗＝--danger。app/trade/page.tsx の result 表示・
            components/TradeModal.tsx と同じ規則（DECISIONS.md 2026-09-24「損益から色を外す」の --success の定義） */}
        {result && (
          <p role="status" className={`text-sm text-center leading-relaxed ${result.ok ? 'text-success' : 'text-danger'}`}>
            {result.msg}
          </p>
        )}
      </div>

      {/* ── 記録済み ───────────────────────────────────────────── */}
      <section className={`${FACE} space-y-3`}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-h2 text-ink">記録した過去の取引（<span className="tabular-nums">{recorded.length}</span>件）</h2>
          <Link href="/review" className="text-sm text-brand hover:text-brand-strong">振り返り →</Link>
        </div>

        {recorded.length === 0 ? (
          <p className="text-base text-muted">まだありません。</p>
        ) : (
          <ul className="space-y-1.5">
            {recorded.map(t => (
              <li key={t.id} className="flex items-center gap-3 text-sm border border-border rounded-field px-3 py-2">
                <span className="font-semibold text-ink tabular-nums">{t.symbol}</span>
                {/* 買い/売りは色を変えない（DESIGN.md §5-1「やらないこと: 買い/売りを緑/赤で塗る」）。文字で区別する */}
                <span className="text-ink">
                  {t.action === 'buy' ? '買' : '売'}
                </span>
                <span className="text-ink-2 tabular-nums">{t.shares}株 @ {formatPrice(t.symbol, t.price)}</span>
                <span className="text-muted tabular-nums ml-auto">{fmtDay(t.timestamp)}</span>
                <button
                  type="button"
                  onClick={() => remove(t.id)}
                  className="shrink-0 text-muted hover:text-danger transition-colors"
                  aria-label={`${t.symbol} の記録を消す`}
                >
                  消す
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-sm text-ink-2 leading-relaxed max-w-[42rem]">
        入力された価格・日付は本人の申告をそのまま保存します（こちらで実勢価格に書き換えません）。
        実際の証券口座・決済とは一切連携しません。このページは特定の銘柄の売買を推奨するものではありません。
      </p>
    </div>
  )
}
