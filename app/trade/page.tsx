'use client'

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { LoginLink } from '@/components/LoginLink'
import type { StockQuote } from '@/types'
import { fetchPortfolio, submitTrade, type Portfolio } from '@/lib/portfolio'
import { composeReason, validateParts, fieldsFor, type ReasonParts, type TradeAction } from '@/lib/trade/reason'
import { ReasonFields } from '@/components/ReasonFields'

/**
 * 「書く」— 買う理由を書いて残す練習場（S1「3段の道」・2026-09-29。旧「03 やる」。段ラベルの番号は 2026-10-19 に全廃）。
 *
 * COMPANY.md 原則11（ゴールは人間の投資スキル向上）に対応する中核の面（原則12 の心臓）。
 * 「AIの判断」（/watch）「くらべる」（/learn）で得た材料をもとに、**自分が**判断する。
 *
 * 設計上の要（外さないこと）:
 *  - 売買のたびに理由を日本語で書かせる。理由のない取引は受け付けない。
 *    これが無いと「読み返す」で判断の質を見る材料が残らず、ただの売買ごっこになる。
 *  - 価格は実データのみ。取得に失敗したらモックで代替せず、その旨を表示して止める
 *    （原則9・過去に tick がモックで動いていた経緯があるため明示的に禁止する）。
 *  - ここに「おすすめ」「買い時」の類は一切出さない。判断するのは利用者であり、
 *    アプリが推奨すると投資助言に接近する。
 *
 * 2026-09-03: 理由の入力を «自由記述1つ» から «問いへの分解» に変えた
 * （JOURNEY.md 断絶2）。型を持っていない人に白紙を出すと書けずに離脱し、
 * 10文字の下限は「なんとなく上がりそう」を通してしまい、振り返る材料にならなかった。
 * 問いは買いと売りで違うので、先に売買を選んでから理由を書く順序にしている。
 */

/**
 * 最初に目に入る銘柄。ここを «選べる銘柄の全部» にはしない。
 *
 * 売買できるのは data/universe.json にある約5,500銘柄（公式の上場リストにあり、
 * かつ実価格が取れたもの）で、検索から全部に届く。それでも入口を数銘柄に絞るのは、
 * 初めて開いた人に5,500件を突きつけても «どれを見るか» を選べないため。
 * 原則11（ゴールは人間の投資スキル向上）に照らすと、選択肢の多さそのものは価値ではない。
 * 推奨ではなく «誰でも知っている会社» という基準で並べている。
 */
const PRESET = ['AAPL', 'NVDA', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'META', 'JPM']

interface SearchHit { symbol: string; name: string; market: 'US' | 'JP' | 'OTHER' }

const usd = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/**
 * useSearchParams はビルド時のプリレンダリングを止めるため Suspense で包む必要がある。
 * 外側をページ、内側を本体に分ける。
 */
export default function TradePage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto text-base text-muted">読み込み中…</div>}>
      <TradePageBody />
    </Suspense>
  )
}

const EMPTY: { buy: ReasonParts; sell: ReasonParts } = { buy: {}, sell: {} }

/* ── 見た目（S-D3・2026-11-17。正は docs/design/home-2026-11-14/SPEC.md §2-E「共通」「S-D3 /trade」）──
   黒の地では面と地の差が 1.10 しかないので、面は必ず縁の線と対にし、入力欄の輪郭は 3:1 以上の --border-input にする。
   文字列は Tailwind が拾えるよう、組み立てずにそのまま書く。値は scripts/check-theme.ts の「/trade」が固定している。 */

/** 面（カード）。角丸は 20px（rounded-card） */
const FACE = 'p-5 sm:p-6 rounded-card bg-card border border-border'

/** 入力欄の共通部分。輪郭の色（ふだん／誤り）は FIELD_OK・FIELD_ERROR のどちらかを足す */
const FIELD = 'px-3 py-2 rounded-field bg-background border text-base text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'
const FIELD_OK = 'border-border-input hover:border-ink focus:border-ink'
/** 赤は入力の誤り専用（DESIGN.md §5-1） */
const FIELD_ERROR = 'border-danger'

/** 副ボタン（ピル・輪郭だけ）。LoginLink と、選んでいない方の ▲買う／▼売る */
const SECONDARY = 'rounded-full border border-border-input bg-transparent text-ink hover:border-ink hover:bg-surface'

/** 選択中（銘柄チップと ▲買う／▼売る で共通）。白く塗らない＝白い塗りは主ボタン1つだけ */
const SELECTED = 'border border-brand ring-1 ring-inset ring-brand bg-brand-tint text-brand'

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'

/**
 * 理由の入力欄（textarea）を、外側の包みから上の入力欄と同じ形にする。
 *
 * 本来は components/ReasonFields.tsx の中の className を直すのが素直だが、その部品はいま凍結中
 * （scripts/check-lab-9983.ts (f) が HEAD と無変更であることを見ている。/study・TradeModal・/review/backfill と共有）。
 * 凍結が解けたら、この定数と包みの div を消して ReasonFields 側へ移す。
 *  - 部品は focus:outline-none を持つので、枠を出すには outline-solid まで上書きする
 *  - 誤り（aria-invalid）は hover・focus のときも赤のままにする（同じ強さの規則どうしで順序に頼らない）
 */
const REASON_SKIN = [
  '[&_textarea]:rounded-field [&_textarea]:bg-background [&_textarea]:border-border-input',
  '[&_textarea]:hover:border-ink [&_textarea]:focus:border-ink',
  '[&_textarea]:focus-visible:outline-2 [&_textarea]:focus-visible:outline-solid [&_textarea]:focus-visible:outline-focus [&_textarea]:focus-visible:outline-offset-2',
  '[&_textarea[aria-invalid=true]]:border-danger [&_textarea[aria-invalid=true]]:hover:border-danger [&_textarea[aria-invalid=true]]:focus:border-danger',
].join(' ')

function TradePageBody() {
  // 「AIの判断」（/watch）「くらべる」（/learn）から ?symbol=XXX で銘柄を引き継げる（画面を繋ぐ受け口）
  const params = useSearchParams()
  const handedOver = params.get('symbol')?.trim().toUpperCase()
  const [symbol, setSymbol] = useState(handedOver || 'AAPL')
  const [input, setInput] = useState('')
  const [quote, setQuote] = useState<StockQuote | null>(null)
  const [quoteError, setQuoteError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  /** 公式の上場リスト由来の一覧に載っている銘柄か。null は判定前。 */
  const [listed, setListed] = useState<boolean | null>(null)
  const [matches, setMatches] = useState<SearchHit[]>([])
  const [searching, setSearching] = useState(false)

  const [action, setAction] = useState<TradeAction>('buy')
  const [shares, setShares] = useState('10')
  // 買いと売りで問いが違うので入力も別に持つ。切り替えで書いたものが消えない。
  const [parts, setParts] = useState(EMPTY)
  const [touched, setTouched] = useState<{ buy: Record<string, boolean>; sell: Record<string, boolean> }>({ buy: {}, sell: {} })
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null)
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null)
  // 未ログインでも «画面は見せる»（見るのは自由）。売買しようとした時点でログインを促す。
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

  useEffect(() => {
    let alive = true
    setLoading(true); setQuote(null); setQuoteError(null)
    // 失敗時もAPIは理由をJSONで返す（listed: 一覧に載っている銘柄か）。
    // r.ok だけ見て捨てると「知らない銘柄」と「データ源の障害」を画面で区別できない。
    fetch(`/api/stocks/${encodeURIComponent(symbol)}`)
      .then(async r => ({ ok: r.ok, body: await r.json().catch(() => ({})) }))
      .then(({ ok, body }: { ok: boolean; body: StockQuote & { error?: string; listed?: boolean } }) => {
        if (!alive) return
        if (!ok || body.error || typeof body.price !== 'number') {
          setListed(body.listed ?? null)
          throw new Error(body.error ?? '価格が取得できませんでした')
        }
        setListed(body.listed ?? null)
        setQuote(body)
      })
      .catch((e: Error) => { if (alive) setQuoteError(e.message) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [symbol])

  // 入力に対する候補出し。/api/search はローカルのユニバースを一次ソースにしているので
  // ネットワーク往復なしで返り、Yahoo が 429 の間も候補は出続ける。
  useEffect(() => {
    const q = input.trim()
    if (q.length < 1) { setMatches([]); return }
    let alive = true
    setSearching(true)
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`)
        .then(r => (r.ok ? r.json() : []))
        .then((hits: SearchHit[]) => { if (alive) setMatches(Array.isArray(hits) ? hits : []) })
        .catch(() => { if (alive) setMatches([]) })
        .finally(() => { if (alive) setSearching(false) })
    }, 250)
    return () => { alive = false; clearTimeout(timer) }
  }, [input])

  const pick = useCallback((s: string) => {
    setSymbol(s.trim().toUpperCase())
    setInput(''); setMatches([]); setResult(null)
  }, [])

  const sharesNum = Number(shares)
  const validShares = Number.isFinite(sharesNum) && sharesNum > 0

  const current = parts[action]
  const errors = useMemo(() => validateParts(action, current), [action, current])

  const held = portfolio?.positions.find(p => p.symbol === symbol)?.shares ?? 0
  const enoughShares = action === 'buy' || held >= sharesNum
  /** 売ろうとした株数が保有を超えている（入力の誤り＝株数欄の輪郭と直下の文を --danger にする） */
  const sharesShort = action === 'sell' && validShares && !enoughShares

  // 未ログイン（signedIn === false）でもボタンは押せるままにする。押した結果として
  // ログインを促すほうが、最初から押せない画面より «何をすれば使えるか» が伝わる。
  const canTrade = !!quote && validShares && errors.ok && enoughShares && !submitting

  const setPart = useCallback((key: string, value: string) => {
    setParts(p => ({ ...p, [action]: { ...p[action], [key]: value } }))
  }, [action])

  const markTouched = useCallback((key: string) => {
    setTouched(t => ({ ...t, [action]: { ...t[action], [key]: true } }))
  }, [action])

  // 残高・保有株数の判定はサーバー（execute_trade）が行う。ここで先に判定して
  // 出し分けると、判定が2か所に増えていつか食い違う。
  const submit = useCallback(async () => {
    if (!quote || submitting) return
    setSubmitting(true)
    try {
      const r = await submitTrade({
        symbol: quote.symbol, name: quote.name, action,
        shares: sharesNum, price: quote.price,
        reason: composeReason(action, parts[action]),
      })
      if (r.ok) {
        setResult({ ok: true, msg: `${action === 'buy' ? '買い' : '売り'} ${sharesNum}株を記録しました。書いた理由も一緒に残っています。` })
        setParts(p => ({ ...p, [action]: {} }))
        setTouched(t => ({ ...t, [action]: {} }))
        setPortfolio(r.portfolio)
        setSignedIn(true)
      } else {
        if (r.unauthenticated) setSignedIn(false)
        setResult({ ok: false, msg: r.message })
      }
    } finally {
      setSubmitting(false)
    }
  }, [quote, sharesNum, action, parts, submitting])

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      <header className="space-y-2">
        {/* 段ラベルは /watch・/review・/learn と同じ small/muted の日本語（字間を広げた大文字風は DESIGN.md §2 の禁止形） */}
        <p className="text-caption text-muted">書く</p>
        <h1 className="text-h1 text-ink">買う理由を書いて、残す</h1>
        <p className="text-base text-ink-2 leading-relaxed max-w-[42rem]">
          仮想の資金で売買します。<strong className="text-ink">なぜそう判断したかを必ず書いてください。</strong>
          あとで「読み返す」を開いたとき、儲けた額ではなく判断の中身を見返せるようになります。
        </p>
      </header>

      {/* 未ログインの案内。判定が済むまで（signedIn === null）は出さない。
          先に出すとログイン済みの人にも一瞬ちらつく。 */}
      {signedIn === false && (
        <div className="rounded-field bg-warning-tint px-4 py-3 text-sm text-warning-ink flex items-center justify-between gap-3 flex-wrap">
          <span>売買の記録を残すにはログインが必要です。読むだけならログインは要りません。</span>
          <LoginLink className={`shrink-0 whitespace-nowrap inline-flex min-h-11 items-center px-4 text-sm font-medium transition-colors ${SECONDARY} ${FOCUS_RING}`} />
        </div>
      )}

      {/* ── 銘柄を選ぶ ─────────────────────────────────────────── */}
      <section className={`${FACE} space-y-3`}>
        <h2 className="text-h2 text-ink">銘柄</h2>
        <div className="flex flex-wrap gap-1.5">
          {PRESET.map(s => (
            <button
              key={s}
              type="button"
              aria-pressed={symbol === s}
              onClick={() => { setSymbol(s); setResult(null) }}
              className={`px-3 py-1.5 rounded-field text-sm font-medium transition-colors ${FOCUS_RING} ${
                symbol === s ? SELECTED : 'border border-border-input text-ink-2 hover:text-ink hover:border-ink'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <form
          className="relative"
          onSubmit={e => {
            e.preventDefault()
            // 候補が出ているなら先頭を採る。出ていなければ打った文字をそのまま銘柄として扱う
            // （新規上場などユニバース生成後の銘柄に手で到達できる余地を残す）。
            const v = matches[0]?.symbol ?? input.trim().toUpperCase()
            if (v) pick(v)
          }}
        >
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="銘柄名かティッカーで検索（例: Ford, BRK-B, 半導体銘柄のティッカー）"
            aria-label="銘柄を検索"
            autoComplete="off"
            className={`w-full min-w-0 ${FIELD} ${FIELD_OK}`}
          />

          {input.trim() && (
            <ul className="absolute z-20 mt-1 w-full max-h-72 overflow-y-auto rounded-field border border-border bg-card shadow-float">
              {matches.map(m => (
                <li key={m.symbol}>
                  <button
                    type="button"
                    onClick={() => pick(m.symbol)}
                    className="w-full flex items-baseline gap-2 px-3 py-2 text-left bg-transparent hover:bg-surface transition-colors"
                  >
                    <span className="text-base font-semibold text-ink shrink-0">{m.symbol}</span>
                    <span className="text-sm text-ink-2 truncate">{m.name}</span>
                    {m.market === 'JP' && <span className="ml-auto shrink-0 text-xs text-muted">東証</span>}
                  </button>
                </li>
              ))}
              {matches.length === 0 && (
                <li className="px-3 py-2 text-sm text-muted leading-relaxed">
                  {searching ? '検索中…' : '一覧に見つかりませんでした。ティッカーを直接入力して Enter でも表示できます。'}
                </li>
              )}
            </ul>
          )}
        </form>

        <p className="text-sm text-muted leading-relaxed max-w-[42rem]">
          米国の主要取引所（NYSE・NYSE American・Nasdaq）に上場している普通株から検索できます。
          一覧は取引所の公式リストをもとに作り、実際に値が付くことを確認した銘柄だけを載せています。
        </p>
      </section>

      {/* ── 現在値 ───────────────────────────────────────────── */}
      <section className={FACE}>
        {loading && <p className="text-base text-muted">価格を取得中…</p>}

        {/* 「その銘柄を知らない」と「データ源が落ちている」は原因も対処も違うので分けて出す。
            listed は /api/stocks/:symbol が返す «公式リスト由来の一覧にあるか»。 */}
        {!loading && quoteError && (
          <div className="space-y-1">
            {/* listed===false（一覧に無いティッカー）は入力の誤り＝danger。それ以外はデータ取得の失敗
                （--warning-ink の定義「注意（データが古い・取得できなかった等）」に一致）＝warning-ink。 */}
            <p className={`text-base font-medium ${listed === false ? 'text-danger' : 'text-warning-ink'}`}>
              {listed === false ? `${symbol} は一覧にありません` : '価格を取得できませんでした'}
            </p>
            <p className="text-base text-ink-2 leading-relaxed max-w-[42rem]">
              {listed === false ? (
                <>
                  米国の主要取引所に上場する普通株の一覧に、このティッカーが見当たりません。
                  綴りを確かめるか、上の検索から会社名で探してください
                  （ETF・優先株・新規上場直後の銘柄は一覧に入っていません）。
                </>
              ) : (
                <>
                  {quoteError} — 実データが取れないときは、代わりの数字を作らずここで止めます。
                  時間をおいて試すか、別の銘柄を選んでください。
                </>
              )}
            </p>
          </div>
        )}

        {!loading && quote && (
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="text-lg font-semibold text-ink">{quote.symbol}</span>
            <span className="text-sm text-muted truncate">{quote.name}</span>
            <span className="text-2xl font-semibold text-ink tabular-nums">{usd(quote.price)}</span>
            {/* 損益から色を外す（DECISIONS.md 2026-09-24「損益から色を外す」）。
                正＝+／負＝−／ゼロ＝± を必ず付け、色は --ink に統一（ゼロだけ text-muted）。
                前日比が取れない（null）ときは 0 や ± で埋めず「—」 */}
            {quote.changePercent == null ? (
              <span className="text-sm font-semibold tabular-nums text-muted">—</span>
            ) : (
              <span className={`text-sm font-semibold tabular-nums ${
                quote.changePercent === 0 ? 'text-muted' : 'text-ink'
              }`}>
                {quote.changePercent === 0 ? '±' : quote.changePercent > 0 ? '+' : '−'}{Math.abs(quote.changePercent).toFixed(2)}%
              </span>
            )}
            <span className="text-sm text-muted ml-auto tabular-nums">
              {quote.isMarketOpen ? '取引時間中' : '時間外'}・保有 {held}株
            </span>
          </div>
        )}
      </section>

      {/* ── 判断を記録する ─────────────────────────────────────── */}
      <section className={`${FACE} space-y-4`}>
        <h2 className="text-h2 text-ink">あなたの判断</h2>

        {/* 買いと売りで «問うこと» が違うので、先にどちらかを選ぶ。
            2つは同じ重さの副ボタン（DESIGN.md §6-1）。緑/赤で塗らない＝買いにも売りにも
            誘導しない（DECISIONS 2026-09-10）。選択中は --brand-tint の下地＋--brand の輪郭 2px
            （1px の枠＋内側 1px のリング。枠の太さを変えないので高さがぶれない）＋文字「選択中」。 */}
        <div className="flex gap-2">
          {(['buy', 'sell'] as const).map(a => (
            <button
              key={a}
              type="button"
              aria-pressed={action === a}
              onClick={() => { setAction(a); setResult(null) }}
              className={`flex-1 h-12 rounded-full inline-flex items-center justify-center gap-2 text-base font-semibold transition-colors ${FOCUS_RING} ${
                action === a ? SELECTED : SECONDARY
              }`}
            >
              <span>{a === 'buy' ? '▲ 買う' : '▼ 売る'}</span>
              {action === a && <span className="text-caption font-normal">選択中</span>}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="shares" className="block text-sm text-ink-2">株数</label>
          <input
            id="shares"
            type="number"
            min={1}
            value={shares}
            onChange={e => setShares(e.target.value)}
            aria-invalid={sharesShort || undefined}
            aria-describedby={sharesShort ? 'shares-err' : undefined}
            className={`w-32 tabular-nums ${FIELD} ${sharesShort ? FIELD_ERROR : FIELD_OK}`}
          />
          {quote && validShares && (
            <p className="text-sm text-muted tabular-nums">概算 {usd(sharesNum * quote.price)}</p>
          )}
          {sharesShort && (
            <p id="shares-err" className="text-sm text-danger tabular-nums">保有は{held}株です</p>
          )}
        </div>

        <div className={REASON_SKIN}>
          <ReasonFields
            fields={fieldsFor(action)}
            parts={current}
            onChange={setPart}
            errors={errors.byKey}
            touched={touched[action]}
            onBlur={markTouched}
            idPrefix={`trade-${action}`}
          />
        </div>

        {/* 記録の確定は主ボタン1つ（--brand の塗り＝白いピル・高さ 56px）。買い/売りで色を変えない。
            押せないときは --surface の面＋--muted の文字にし、理由は下の文で示す。 */}
        <button
          type="button"
          disabled={!canTrade}
          onClick={submit}
          className={`w-full h-14 rounded-full text-body font-semibold transition-colors bg-brand text-on-brand enabled:hover:bg-brand-strong enabled:active:translate-y-px disabled:border disabled:border-border disabled:bg-surface disabled:text-muted disabled:cursor-not-allowed ${FOCUS_RING}`}
        >
          {action === 'buy' ? '買いを記録する' : '売りを記録する'}
        </button>

        {!errors.ok && (
          <p className="text-sm text-muted text-center leading-relaxed">
            必須の問いを埋めると記録できます。理由のない取引は記録しません。
          </p>
        )}

        {/* 記録の成否。--success は「記録した・保存できた」の完了だけに使う（DECISIONS.md 2026-09-24
            「損益から色を外す」の定義）ので、成功＝--success・失敗（サーバーの拒否理由＝入力の誤り）＝--danger。
            components/TradeModal.tsx と同じ規則（SV1b レビュー W2）。文言は「記録しました」であって
            良い判断だったという意味ではない（DESIGN.md §1-4: おすすめを出さない）。 */}
        {result && (
          <p role="status" className={`text-sm leading-relaxed ${result.ok ? 'text-success' : 'text-danger'}`}>
            {result.msg}
          </p>
        )}

        {portfolio && (
          <p className="text-sm text-muted tabular-nums pt-2 border-t border-border">
            仮想の残高 {usd(portfolio.cash)}・保有 {portfolio.positions.length}銘柄
            {/* リンクは --brand の文字（下線は app/globals.css の @layer base が引く） */}
            <Link href="/review" className="text-brand hover:text-brand-strong ml-2">振り返る →</Link>
          </p>
        )}
      </section>

      <p className="text-sm text-ink-2 leading-relaxed max-w-[42rem]">
        仮想資金による練習です。実際の証券口座・決済とは一切連携しません。
        このページは特定の銘柄の売買を推奨するものではありません。
      </p>
    </div>
  )
}
