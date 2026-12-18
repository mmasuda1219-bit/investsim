'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { LoginLink } from '@/components/LoginLink'
import { fetchPortfolio, submitTrade, type Portfolio } from '@/lib/portfolio'
import { composeReason, validateParts, fieldsFor, type ReasonParts } from '@/lib/trade/reason'
import { BLOCK_BAD_LOT, lotAllows } from '@/lib/trade/trade-state'
import { formatPrice, lotOf } from '@/lib/market/universe-core'
import { ReasonFields } from './ReasonFields'

/**
 * 銘柄詳細から直接売買を記録するモーダル。
 *
 * 「やる」(/trade) と同じく**理由の記入を必須**にする。入口が違っても規律を
 * 変えない。ここだけ理由なしで通せると「振り返る」の材料に穴が空き、
 * 判断の質を見返すという面の前提が崩れる。
 *
 * 2026-09-03: 保存先がブラウザからDBへ移り、保有株数の判定もサーバーに移った。
 * ここでの事前チェックは «入力ミスをその場で気づかせる»
 * ための表示上のものに留め、成否の権威はサーバーの応答とする。
 *
 * 2026-09-03(2): 理由の入力を /trade と同時に «問いへの分解» へ変更（JOURNEY.md 断絶2）。
 * 問いの定義と検証は lib/trade/reason.ts に1か所化し、UIは ReasonFields を共有する。
 * ここに独自の問いを書かないこと（入口ごとに規律が変わるのを防ぐ）。
 *
 * 2026-12-10（出荷S1「残高をなくす」・文の正は docs/design/no-cash-jp-2026-12-10/LEGAL.md #9）:
 *  - お金の残高は無い。「残高」「手数料」の行を消し、言い方を「購入／売却」から「買い／売りを記録」に変えた。
 *  - 金額は formatPrice(symbol, …) で、その銘柄の通貨のまま出す（米国は $・東証は ¥）。
 *  - 東証の銘柄（.T）は100株単位（lotOf）。株数欄の min・step・既定値を 100 にし、欄の下に案内を先に出す。
 *    例外: 記録上の持ち株を全部売るときは100の倍数でなくても通す（lib/trade/trade-state.ts・サーバーと同じ規則）。
 *  - 窓のいちばん下に、/trade と同じ法務の2文を置く（12px・--ink-2。弱めない・畳まない）。
 *
 * 2026-12-16（出荷S2 のレビュー W1）: actions を受ける。銘柄詳細が「この銘柄の買いは記録できない」と判定したとき
 * （東証の銘柄で記録できる一覧に無い）は ['sell'] だけが渡り、窓の中の「▲ 買う」への切り替えも出さない。
 */

interface TradeModalProps {
  symbol: string
  name: string
  price: number
  defaultAction?: 'buy' | 'sell'
  /** 窓の中で選べる売買。既定は両方。記録できない方は渡さない（切り替えのボタンを出さない） */
  actions?: readonly ('buy' | 'sell')[]
  onClose: () => void
  onSuccess?: () => void
}

const BOTH = ['buy', 'sell'] as const

export function TradeModal({ symbol, name, price, defaultAction = 'buy', actions = BOTH, onClose, onSuccess }: TradeModalProps) {
  /** 売買単位（東証は 100・米国は 1） */
  const lot = lotOf(symbol)
  const [action, setAction] = useState<'buy' | 'sell'>(defaultAction)
  const [shares, setShares] = useState<number>(lot)
  // 買いと売りで問いが違うので入力も別に持つ。切り替えで書いたものが消えない。
  const [parts, setParts] = useState<{ buy: ReasonParts; sell: ReasonParts }>({ buy: {}, sell: {} })
  const [touched, setTouched] = useState<{ buy: Record<string, boolean>; sell: Record<string, boolean> }>({ buy: {}, sell: {} })
  const [error, setError] = useState<string>('')
  const [success, setSuccess] = useState(false)
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let alive = true
    fetchPortfolio().then(r => {
      if (!alive) return
      setSignedIn(r.status === 'ok')
      if (r.status === 'ok') setPortfolio(r.portfolio)
    })
    return () => { alive = false }
  }, [])

  const total = shares * price

  const heldPosition = portfolio?.positions.find((p) => p.symbol === symbol)
  const heldShares = heldPosition?.shares ?? 0

  const current = parts[action]
  const errors = useMemo(() => validateParts(action, current), [action, current])

  const setPart = useCallback((key: string, value: string) => {
    setParts(p => ({ ...p, [action]: { ...p[action], [key]: value } }))
    setError('')
  }, [action])

  const markTouched = useCallback((key: string) => {
    setTouched(t => ({ ...t, [action]: { ...t[action], [key]: true } }))
  }, [action])

  const handleClose = useCallback(() => {
    setShares(lot)
    setParts({ buy: {}, sell: {} })
    setTouched({ buy: {}, sell: {} })
    setError('')
    setSuccess(false)
    onClose()
  }, [onClose, lot])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleClose])

  const handleExecute = async () => {
    setError('')
    if (submitting || !actions.includes(action)) return

    if (!Number.isInteger(shares) || shares < 1) {
      setError('株数は1以上の整数を入力してください')
      return
    }

    // 東証の銘柄は100株単位。記録上の持ち株を全部売るときだけは端数でも通す（規則は lotAllows の1か所。最終の判定はサーバー）。
    // 保有が読めていない（未ログイン等）ときは null で渡す＝全部売るときの例外にしない
    if (!lotAllows(lot, action, shares, portfolio !== null ? heldShares : null)) {
      setError(BLOCK_BAD_LOT)
      return
    }

    if (!errors.ok) {
      // どの問いが足りないかは各入力の下に出る。ここでは «触っていない» 項目にも
      // 印を出せるよう、全項目を touched にしてから止める。
      setTouched(t => ({ ...t, [action]: Object.fromEntries(Object.keys(errors.byKey).map(k => [k, true])) }))
      setError('必須の問いを埋めてください')
      return
    }

    setSubmitting(true)
    try {
      const result = await submitTrade({
        symbol, name, action, shares, price,
        reason: composeReason(action, current),
      })
      if (!result.ok) {
        if (result.unauthenticated) setSignedIn(false)
        setError(result.message)
        return
      }
      setPortfolio(result.portfolio)
      setSuccess(true)
      setTimeout(() => {
        onSuccess?.()
        onClose()
      }, 2000)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 bg-scrim flex items-center justify-center z-50"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}
    >
      {/* 面・線はトークン（card / surface / border）に揃える。以前の暗色UI時代の紺色の生値は撤去済み。
          浮いているものの形は §6-13（--card＋--border＋shadow-float）。影は Tailwind 既定の shadow-2xl ではなく
          トークンの shadow-float（L1 レビュー S4・2026-10-13）。 */}
      <div className="bg-card border border-border rounded-2xl w-full max-w-sm mx-4 shadow-float">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2 className="text-ink font-bold text-lg">
              {symbol} の{action === 'buy' ? '買い' : '売り'}を記録
            </h2>
            <p className="text-sm text-ink-2">現在値: {formatPrice(symbol, price)}</p>
          </div>
          <button
            onClick={handleClose}
            className="text-ink-2 hover:text-ink transition-colors text-xl leading-none"
            aria-label="閉じる"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          {/* 未ログインの案内。判定中（null）は出さない＝ログイン済みの人にちらつかせない。 */}
          {signedIn === false && (
            <div className="rounded-lg bg-warning-tint px-3 py-2.5 text-sm leading-relaxed text-warning-ink flex items-center justify-between gap-2 flex-wrap">
              <span>記録を残すにはログインが必要です</span>
              <LoginLink className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-md bg-brand text-on-brand hover:bg-brand-strong font-medium transition-colors" />
            </div>
          )}

          {/* 買う/売る: /trade と同じ規律。同じ重さの副ボタン、選択中は --brand-tint ＋ --brand の輪郭 2px
              ＋「選択中」。緑/赤で塗らない（DESIGN.md §6-1・DECISIONS 2026-09-10）。 */}
          <div className="flex gap-2">
            {actions.map(a => (
              <button
                key={a}
                type="button"
                aria-pressed={action === a}
                onClick={() => { setAction(a); setError('') }}
                className={`flex-1 h-12 rounded-card inline-flex items-center justify-center gap-2 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 ${
                  action === a
                    ? 'bg-brand-tint text-brand border border-brand ring-1 ring-inset ring-brand'
                    : 'bg-card text-ink border border-border-input hover:bg-surface'
                }`}
              >
                <span>{a === 'buy' ? '▲ 買う' : '▼ 売る'}</span>
                {action === a && <span className="text-caption font-normal">選択中</span>}
              </button>
            ))}
          </div>

          {/* Shares input */}
          <div>
            <label className="text-sm text-ink-2 mb-1 block">株数</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={lot}
                step={lot}
                value={shares}
                onChange={(e) => {
                  const v = Math.floor(Number(e.target.value))
                  setShares(v > 0 ? v : lot)
                  setError('')
                }}
                className="flex-1 bg-card border border-border-input rounded-lg px-3 py-2 text-ink text-sm focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
              />
              <span className="text-ink-2 text-sm">株</span>
            </div>
            {/* 東証の銘柄だけ、100株単位であることを先に案内する（押してから知らせない） */}
            {lot > 1 && <p className="mt-1 text-sm text-ink-2 leading-relaxed">{BLOCK_BAD_LOT}</p>}
          </div>

          {/* 理由（必須）— /trade と同じ規律・同じ問い。入口が違っても変えない */}
          <div className="space-y-2">
            <ReasonFields
              fields={fieldsFor(action)}
              parts={current}
              onChange={setPart}
              errors={errors.byKey}
              touched={touched[action]}
              onBlur={markTouched}
              compact
              idPrefix={`modal-${action}`}
            />
            <p className="text-sm text-muted leading-relaxed">
              あとで「振り返り」で、書いたことと、その後の株価を並べられます。
            </p>
          </div>

          {/* Summary */}
          <div className="bg-surface rounded-lg px-4 py-3 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-2">株価×株数</span>
              <span className="text-ink font-medium tabular-nums">{formatPrice(symbol, total)}</span>
            </div>
            {/* 記録上の持ち株は «自分の記録» なので、ログインして取得できたときだけ数を出す。
                未ログインで 0 と表示すると、持ち株が無いと誤解させる。 */}
            {action === 'sell' && (
              <div className="flex justify-between">
                <span className="text-ink-2">記録上の持ち株</span>
                {portfolio ? (
                  <span className="text-ink tabular-nums">{heldShares}株</span>
                ) : (
                  <span className="text-muted">{signedIn === false ? '—（未ログイン）' : '…'}</span>
                )}
              </div>
            )}
          </div>

          {/* Error — 入力の誤り・サーバーからの拒否理由 */}
          {error && (
            <p className="text-danger text-sm text-center">{error}</p>
          )}

          {/* Success — 「記録した」の完了そのもの（--success の定義に一致） */}
          {success && (
            <p className="text-success text-sm text-center font-medium">
              記録しました。書いた理由も一緒に残っています。
            </p>
          )}

          {/* Execute button — 確定は主ボタン1つ（--brand の塗り）。買い/売りで色を変えない。 */}
          {!success && (
            <button
              type="button"
              onClick={handleExecute}
              disabled={submitting}
              className="w-full h-12 rounded-card font-bold text-base transition-colors bg-brand text-on-brand enabled:hover:bg-brand-strong disabled:border disabled:border-border disabled:bg-surface disabled:text-muted focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
            >
              {action === 'buy' ? '買いを記録する' : '売りを記録する'}
            </button>
          )}

          {/* 法務の2文（/trade のいちばん下と同じ文。一字も変えない・12px（text-caption）・--ink-2・畳まない）。
              scripts/check-no-cash.ts が app/trade/page.tsx の2文と照らす */}
          <p className="text-caption text-ink-2">
            <span className="inline-block">実際のお金が動かない練習の記録で、実際の証券口座・決済とは一切連携しません。</span>
            <span className="inline-block">このページは特定の銘柄の売買を推奨するものではありません。</span>
          </p>
        </div>
      </div>
    </div>
  )
}
