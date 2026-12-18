'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { LoginLink } from '@/components/LoginLink'
import type { StockQuote } from '@/types'
import { fetchPortfolio, submitTrade, type Portfolio } from '@/lib/portfolio'
import { composeReason, validateParts, fieldsFor, type ReasonParts, type TradeAction } from '@/lib/trade/reason'
import { tradeState } from '@/lib/trade/trade-state'
import {
  formatPrice, isUnsupportedMarket, lotOf, marketOfSymbol, normalizeSymbol, pickOnEnter, quoteSourceNote,
  recordBlock, recordBlockNote, recordBlockTitle,
} from '@/lib/market/universe-core'
import { ReasonFields } from '@/components/ReasonFields'
import { labelOf } from '@/components/SiteNav'
import { LOGIN_NOTE } from '@/lib/entry/home-text'
import s from './trade.module.css'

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
 *
 * 2026-12-04: 「必要な入力欄だけを上から下へ埋める1列の画面」に作り直した
 * （正は docs/design/trade-2026-12-04/SPEC.md）。
 *  - 最初は銘柄を選んでいない状態で始める（オーナー決定 D1）。入口に並べていた8銘柄のボタンは、
 *    推奨に見えるので消した。売買できる銘柄（data/universe.json）には検索から全部届く。
 *  - 説明文・注記は消し、法務の2文だけをページの一番下に残した。1文目は 2026-12-10 の出荷S1 で
 *    「実際のお金が動かない練習の記録で、実際の証券口座・決済とは一切連携しません。」に替えた（残高をなくしたため。
 *    文の正は docs/design/no-cash-jp-2026-12-10/LEGAL.md #1）。2文目は元の文から一字も変えていない。
 *  - 理由の欄のヒントは画面から隠し、読み上げには残した（書き方の手本は入力例が担う）。
 *  - 保有株数の判定は、保有の一覧が読めたときだけ行う（ログインしていない人に「保有は0株です」と出さない）。
 *  - 書体は /trade の中だけパソコンの標準書体（オーナー決定 D2）。見た目は trade.module.css。
 *
 * 2026-12-10（出荷S1「残高をなくす」・正は docs/design/no-cash-jp-2026-12-10/PLAN.md）:
 *  - お金の残高は無い。記録するのは銘柄・買うか売るか・株数・その時の株価・理由だけ。
 *  - 金額は formatPrice(symbol, …) で、その銘柄の通貨のまま出す（米国は $・東証は ¥。換算しない・足さない）。
 *  - 東証の銘柄（.T）は100株単位。株数欄の min・step・既定値を lotOf(symbol) にし、銘柄を選び直したとき
 *    株数欄がまだ触られていなければ既定値に入れ直す。判定は lib/trade/trade-state.ts。
 *  - 通貨・単元・「東証」の札は記号から決める（marketOfSymbol）。API が返す market の値は信じない。
 *  - 株価のすぐ下に、出どころと時点を出す（R8。quoteSourceNote）。
 *
 * 2026-12-10（出荷S2「日本株を検索と一覧に足す」）:
 *  - 検索の候補に東証の内国株式（プライム・スタンダード・グロース。data/universe-jp.json）が出る。名前は日本語。
 *    何も打っていないときは候補を出さない（今までどおり。日本株の一覧を並べると推奨に見える＝不変条件6）。
 *  - 記録する会社名と、株価の上の銘柄名は、一覧の名前（日本語）を優先する。無ければ株価の取得元の名前（quote.name）。
 *    一覧の名前は検索の候補から受け取る（/api/stocks は凍結中で名前を返さない）。?symbol= で引き継いだときや
 *    コードを直接打ったときは、同じ /api/search にその記号で問い合わせ、記号が一致した候補の名前だけを使う。
 *  - 東証の銘柄で一覧に無いもの（ETF・REIT・PRO Market・外国株など。listed === false）の **買い** は、株価が取れていても
 *    記録できない（needsListing）。株価の行の代わりに「…は記録できる一覧にありません」を出す。売りは止めない
 *    （一覧から消えた銘柄でも、記録上の持ち株があれば売りを記録できる。持ち株が無ければ今までどおり株数欄が赤くなる）。
 *    米国株の扱いは変えていない。最終の判定はサーバー（lib/portfolio/server.ts の not_listed）。
 *
 * 2026-12-16（出荷S2 のレビュー）:
 *  - 記録できるかの規則と文は lib/market/universe-core.ts の recordBlock・recordBlockTitle・recordBlockNote（銘柄詳細と同じ）。
 *    対象でない取引所の記号（「.」を含み「.T」で終わらない。0700.HK など）は、株価を取りに行かず、買いも売りも記録できない。
 *  - Enter は、候補が «いま打ってある文字に対する答え» のときだけ先頭を採る（pickOnEnter）。まだ届いていなければ届くのを待つ。
 *    候補が無く、打った文字が東証の証券コードの形（数字で始まる4桁）なら「.T」を付ける（米国株として扱わない）。
 *  - 銘柄を替えたら listed を null に戻す（前の銘柄の判定を持ち越さない）。記録できないときは「株価×株数」も出さない。
 */

interface SearchHit { symbol: string; name: string; market: 'US' | 'JP' | 'OTHER' }

/** 株数欄の既定値。東証は1単元（100株）、米国は今までどおり 10株 */
const defaultShares = (symbol: string) => (lotOf(symbol) > 1 ? String(lotOf(symbol)) : '10')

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
   文字列は Tailwind が拾えるよう、組み立てずにそのまま書く。値は scripts/check-theme.ts の「/trade」が固定している。
   面（カード）・見出し・株価の行・法務の1行は trade.module.css（2026-12-04）。下の定数は /review/backfill と
   照合しているので一字も変えない。 */

/** 入力欄の共通部分。輪郭の色（ふだん／誤り）は FIELD_OK・FIELD_ERROR のどちらかを足す */
const FIELD = 'px-3 py-2 rounded-field bg-background border text-base text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2'
const FIELD_OK = 'border-border-input hover:border-ink focus:border-ink'
/** 赤は入力の誤り専用（DESIGN.md §5-1） */
const FIELD_ERROR = 'border-danger'

/** 副ボタン（ピル・輪郭だけ）。LoginLink と、選んでいない方の ▲買う／▼売る */
const SECONDARY = 'rounded-full border border-border-input bg-transparent text-ink hover:border-ink hover:bg-surface'

/** 選択中（▲買う／▼売る）。白く塗らない＝白い塗りは主ボタン1つだけ */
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
  // 引き継ぎが無ければ空で始める（オーナー決定 D1。最初の1銘柄を決め打ちすると推奨に見える）
  const [symbol, setSymbol] = useState(handedOver || '')
  const [input, setInput] = useState('')
  const [quote, setQuote] = useState<StockQuote | null>(null)
  const [quoteError, setQuoteError] = useState<string | null>(null)
  const [loading, setLoading] = useState(!!handedOver)
  /** 公式の上場リスト由来の一覧に載っている銘柄か。null は判定前。 */
  const [listed, setListed] = useState<boolean | null>(null)
  /** 一覧の名前（東証は日本語）。検索の候補から受け取る。symbol が今の銘柄と同じときだけ使う */
  const [listName, setListName] = useState<{ symbol: string; name: string } | null>(null)
  const [matches, setMatches] = useState<SearchHit[]>([])
  /** matches が、どの問い合わせ（input.trim()）に対する答えか。まだ答えが無ければ null */
  const [matchesFor, setMatchesFor] = useState<string | null>(null)
  /** Enter を押したが候補がまだ届いていない問い合わせ。届いたら選ぶ。打ち直したら捨てる */
  const pendingEnter = useRef<string | null>(null)
  const [searching, setSearching] = useState(false)

  const [action, setAction] = useState<TradeAction>('buy')
  const [shares, setShares] = useState(defaultShares(handedOver || ''))
  // 株数欄を利用者が触ったか。触っていない間だけ、銘柄を選び直したときに既定値へ入れ直す
  const [sharesTouched, setSharesTouched] = useState(false)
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
    // 銘柄をまだ選んでいない: 取りに行かず、株価の状態を空に戻すだけ
    if (!symbol) {
      setLoading(false); setQuote(null); setQuoteError(null); setListed(null)
      return
    }
    // 対象でない取引所の記号（0700.HK など）: 株価を取りに行かない（記録できない理由は銘柄の面が出す）
    if (isUnsupportedMarket(symbol)) {
      setLoading(false); setQuote(null); setQuoteError(null); setListed(null)
      return
    }
    let alive = true
    // listed も戻す（前の銘柄の「一覧に無い」を、次の銘柄の取得中に持ち越さない）
    setLoading(true); setQuote(null); setQuoteError(null); setListed(null)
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
    if (q.length < 1) { setMatches([]); setMatchesFor(null); return }
    let alive = true
    setSearching(true)
    // 答えが届いたら、どの問い合わせの答えかと一緒に覚える。Enter が先に押されていたら、ここで選ぶ
    const settle = (hits: SearchHit[]) => {
      if (!alive) return
      setMatches(hits); setMatchesFor(q)
      if (pendingEnter.current === q) {
        pendingEnter.current = null
        const chosen = pickOnEnter(q, q, hits)
        if (chosen && chosen !== 'wait') pickRef.current(chosen.symbol, chosen.name)
      }
    }
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`)
        .then(r => (r.ok ? r.json() : []))
        .then((hits: SearchHit[]) => settle(Array.isArray(hits) ? hits : []))
        .catch(() => settle([]))
        .finally(() => { if (alive) setSearching(false) })
    }, 250)
    return () => { alive = false; clearTimeout(timer) }
  }, [input])

  // 東証の銘柄を、候補を経ずに選んだとき（?symbol= の引き継ぎ・コードの直接入力）: 一覧の名前（日本語）を検索から受け取る。
  // 記号が一致した候補の名前だけを使う（似た別の銘柄の名前を付けない）。取れなければ何もしない＝取得元の名前のまま。
  useEffect(() => {
    if (!symbol || marketOfSymbol(symbol) !== 'JP' || listName?.symbol === symbol) return
    let alive = true
    fetch(`/api/search?q=${encodeURIComponent(symbol)}`)
      .then(r => (r.ok ? r.json() : []))
      .then((hits: SearchHit[]) => {
        if (!alive || !Array.isArray(hits)) return
        const hit = hits.find(h => normalizeSymbol(h.symbol) === symbol)
        if (hit?.name) setListName({ symbol, name: hit.name })
      })
      .catch(() => {})
    return () => { alive = false }
  }, [symbol, listName])

  const pick = useCallback((s: string, name?: string) => {
    const next = s.trim().toUpperCase()
    setSymbol(next)
    // 候補から選んだときは、その名前（一覧の名前）を覚える。米国株は取得元の名前と同じ出どころなので覚えない
    setListName(name && marketOfSymbol(next) === 'JP' ? { symbol: next, name } : null)
    if (!sharesTouched) setShares(defaultShares(next))
    pendingEnter.current = null
    setInput(''); setMatches([]); setMatchesFor(null); setResult(null)
  }, [sharesTouched])
  // 検索の答えを待っている間に pick が作り直されても、最新のものを呼ぶ
  const pickRef = useRef(pick)
  useEffect(() => { pickRef.current = pick }, [pick])

  /** 売買単位（東証は 100・米国は 1）。銘柄を選ぶ前は 1 */
  const lot = lotOf(symbol)

  const sharesNum = Number(shares)

  /** 画面に出す・記録する会社名。東証は一覧の名前（日本語）を優先し、無ければ取得元の名前 */
  const displayName = (listName?.symbol === symbol ? listName.name : null) ?? quote?.name ?? ''

  // 記録できない銘柄か（規則は recordBlock の1か所。サーバー・銘柄詳細と同じ関数）。
  //  - 'not_listed': 東証の銘柄の買いで、記録できる一覧に無い（ETF・REIT など）。株価が取れていても記録できない。
  //    listed が null（判定前・判定できない）のときは止めない＝最終の判定はサーバー
  //  - 'unsupported_market': 対象でない取引所の記号（買いも売りも）
  const block = symbol ? recordBlock(symbol, action, listed) : null
  const notListed = block !== null
  /** 米国株で、一覧に無く株価も取れなかった（今までどおりの「一覧にありません」。綴りの誤りが多い） */
  const usUnknown = listed === false && marketOfSymbol(symbol) === 'US'

  const current = parts[action]
  const errors = useMemo(() => validateParts(action, current), [action, current])

  const held = portfolio?.positions.find(p => p.symbol === symbol)?.shares ?? 0

  // 記録ボタンまわりの判定は lib/trade/trade-state.ts の純粋な関数が持つ（組み合わせの表は scripts/check-trade-state.ts）。
  //  - 保有株数の判定は、保有の一覧が読めたときだけ。ログインしていない（portfolio === null）ときは保有が分からないので
  //    null で渡す（0 で渡すと「記録上の持ち株は0株です」と出てしまう）。最終の判定はサーバー（record_practice_trade）が行う
  //  - sharesShort: 売ろうとした株数が保有を超えている（入力の誤り＝株数欄の輪郭と直下の文を赤にする）
  //  - blockReason: ボタンが押せない理由。先に当てはまるものを1つだけ。成否が出ている間は出さない
  const { validShares, sharesShort, ready, blockReason } = tradeState({
    action,
    hasSymbol: !!symbol,
    // 一覧に無い東証の銘柄の買いは「株価が無い」のと同じ扱い（押せない理由は銘柄の面が出す）
    hasQuote: !!quote && !notListed,
    held: portfolio === null ? null : held,
    shares: sharesNum,
    lot,
    reasonOk: errors.ok,
    resultShown: !!result,
  })

  // 未ログイン（signedIn === false）でもボタンは押せるままにする。押した結果として
  // ログインを促すほうが、最初から押せない画面より «何をすれば使えるか» が伝わる。
  const canTrade = ready && !submitting

  /** ボタンの下の1行は「記録の成否」か「押せない理由」のどちらか1つ */
  const showBlock = blockReason !== null

  const setPart = useCallback((key: string, value: string) => {
    setParts(p => ({ ...p, [action]: { ...p[action], [key]: value } }))
    // 書き直し始めたら、前の記録の成否は消す（下の1行を「押せない理由」に戻す）
    setResult(null)
  }, [action])

  const markTouched = useCallback((key: string) => {
    setTouched(t => ({ ...t, [action]: { ...t[action], [key]: true } }))
  }, [action])

  // 保有株数・100株単位の最終の判定はサーバー（lib/portfolio/server.ts・record_practice_trade）が行う。
  // 画面の側の判定は tradeState() の1か所だけ（ここに式を足さない）。
  const submit = useCallback(async () => {
    if (!quote || submitting || notListed) return
    setSubmitting(true)
    try {
      const r = await submitTrade({
        symbol: quote.symbol, name: displayName || quote.name, action,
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
  }, [quote, sharesNum, action, parts, submitting, notListed, displayName])

  // 株数欄の下の補助の1行。売るときの「記録上の持ち株 N株」は、保有の一覧が読めて銘柄を選んでいるときだけ出す
  const estimate = quote && validShares && !notListed ? `株価×株数 ${formatPrice(quote.symbol, sharesNum * quote.price)}` : null
  const heldNote = action === 'sell' && portfolio !== null && symbol ? `記録上の持ち株 ${held}株` : null
  const sharesAux = [heldNote, estimate].filter(Boolean).join('・')

  return (
    <div className={s.page}>

      <header className={s.head}>
        {/* 光の玉は見出しを包む要素の疑似要素。この中に h1 以外を入れない（注記・ボタンを玉の上に置かない） */}
        <div className={s.titleGlow}>
          <h1 className={s.title}><span className={s.phrase}>買う理由を書いて、</span><span className={s.phrase}>残す</span></h1>
        </div>

        {/* 未ログインの案内。判定が済むまで（signedIn === null）は出さない。
            先に出すとログイン済みの人にも一瞬ちらつく。注意色は使わず、地の上の静かな1行にする。 */}
        {signedIn === false && (
          <div className={s.login}>
            <p>{LOGIN_NOTE}</p>
            <LoginLink className={`shrink-0 whitespace-nowrap inline-flex min-h-11 items-center px-4 text-sm font-semibold transition-colors ${SECONDARY} ${FOCUS_RING}`} />
          </div>
        )}
      </header>

      <div className={s.grid}>

        {/* ── 銘柄を選ぶ ─────────────────────────────────────────── */}
        <section aria-label="銘柄" className={`${s.face} ${s.pick}`}>
          <label htmlFor="trade-symbol" className={s.label}>銘柄</label>
          <form
            className="relative"
            onSubmit={e => {
              e.preventDefault()
              // 候補が «いま打ってある文字に対する答え» なら先頭を採る。候補が無ければ打った文字を銘柄として扱う
              // （新規上場などユニバース生成後の銘柄に手で到達できる余地を残す）。まだ答えが届いていなければ、届いたら選ぶ
              // （前の文字に対する候補の先頭＝別の銘柄を選ばない）。規則は pickOnEnter
              const chosen = pickOnEnter(input, matchesFor, matches)
              if (chosen === 'wait') pendingEnter.current = input.trim()
              else if (chosen) pick(chosen.symbol, chosen.name)
            }}
          >
            <input
              id="trade-symbol"
              value={input}
              onChange={e => { pendingEnter.current = null; setInput(e.target.value) }}
              placeholder="銘柄名かティッカーで検索"
              autoComplete="off"
              className={`w-full min-w-0 h-12 ${FIELD} ${FIELD_OK}`}
            />

            {input.trim() && (
              <ul className="absolute z-20 mt-1 w-full max-h-72 overflow-y-auto rounded-field border border-border bg-card shadow-float">
                {matches.map(m => (
                  <li key={m.symbol}>
                    <button
                      type="button"
                      onClick={() => pick(m.symbol, m.name)}
                      className="w-full flex items-baseline gap-2 px-3 py-2 text-left bg-transparent hover:bg-surface transition-colors"
                    >
                      <span className="text-base font-semibold text-ink shrink-0">{m.symbol}</span>
                      <span className="text-sm text-ink-2 truncate">{m.name}</span>
                      {marketOfSymbol(m.symbol) === 'JP' && <span className="ml-auto shrink-0 text-xs text-muted">東証</span>}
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

          {/* ── 現在値（銘柄を選ぶまでは出さない）。変わったことを読み上げに伝える ── */}
          <div aria-live="polite">
            {symbol && (
              <div className={s.quote}>
                {loading && <p className={s.aux}>価格を取得中…</p>}

                {/* 「その銘柄を知らない」と「データ源が落ちている」は原因も対処も違うので分けて出す。
                    listed は /api/stocks/:symbol が返す «公式リスト由来の一覧にあるか»。 */}
                {/* 2026-12-10（出荷S2）: 記録できない銘柄（東証で一覧に無いものの買い・対象でない取引所の記号）は、株価が
                    取れていても同じ枠で理由を出す（株価の行は出さない）。何が対象かを言うだけで、銘柄を勧めない。
                    売りで株価が取れなかった一覧外の東証の銘柄は、一覧外の文ではなく「価格を取得できませんでした」。 */}
                {!loading && (quoteError || block) && (
                  <div className="space-y-1">
                    {/* listed===false（一覧に無いティッカー）は入力の誤り＝danger。それ以外はデータ取得の失敗
                        （--warning-ink の定義「注意（データが古い・取得できなかった等）」に一致）＝warning-ink。 */}
                    <p className={`text-base font-semibold ${block || usUnknown ? 'text-danger' : 'text-warning-ink'}`}>
                      {block ? recordBlockTitle(symbol, block) : usUnknown ? `${symbol} は一覧にありません` : '価格を取得できませんでした'}
                    </p>
                    <p className="text-sm text-ink-2 leading-normal">
                      {block ? (
                        recordBlockNote(block)
                      ) : usUnknown ? (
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

                {!loading && quote && !notListed && (
                  <>
                  <div className={s.quoteRow}>
                    <div className={s.quoteId}>
                      <span className={s.ticker}>{quote.symbol}</span>
                      <span className={s.company}>{displayName}</span>
                    </div>
                    <div className={s.quoteNums}>
                      <span className={s.price}>{formatPrice(quote.symbol, quote.price)}</span>
                      {/* 損益から色を外す（DECISIONS.md 2026-09-24「損益から色を外す」）。
                          正＝+／負＝−／ゼロ＝± を必ず付け、色は --ink に統一（ゼロだけ --muted）。
                          前日比が取れない（null）ときは 0 や ± で埋めず「—」 */}
                      {quote.changePercent == null ? (
                        <span className={s.change} data-flat>—</span>
                      ) : (
                        <span className={s.change} data-flat={quote.changePercent === 0 || undefined}>
                          {quote.changePercent === 0 ? '±' : quote.changePercent > 0 ? '+' : '−'}{Math.abs(quote.changePercent).toFixed(2)}%
                        </span>
                      )}
                      <span className={s.session}>{quote.isMarketOpen ? '取引時間中' : '時間外'}</span>
                    </div>
                  </div>
                  {/* 株価の出どころと時点（R8）。取得元が答えた時刻を日本時間で。東証は遅れの断りを足す。
                      12px・--ink-2（s.source）。取得元が分からなければ名前を出さず、時刻が読めなければそう書く */}
                  <p className={s.source}>{quoteSourceNote(quote)}</p>
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ── 判断を記録する ─────────────────────────────────────── */}
        <section aria-label="あなたの判断" className={`${s.face} ${s.decide}`}>
          <div className={s.stack}>

            {/* 買いと売りで «問うこと» が違うので、先にどちらかを選ぶ。
                2つは同じ重さの副ボタン（DESIGN.md §6-1）。緑/赤で塗らない＝買いにも売りにも
                誘導しない（DECISIONS 2026-09-10）。選択中は --brand-tint の下地＋--brand の輪郭 2px
                （1px の枠＋内側 1px のリング。枠の太さを変えないので高さがぶれない）＋文字「選択中」。 */}
            <div role="group" aria-label="買うか売るか" className="flex gap-2">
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

            <div>
              <label htmlFor="shares" className={s.label}>株数</label>
              <input
                id="shares"
                type="number"
                min={lot}
                step={lot}
                value={shares}
                onChange={e => { setShares(e.target.value); setSharesTouched(true); setResult(null) }}
                aria-invalid={sharesShort || undefined}
                aria-describedby={sharesShort ? 'shares-err' : undefined}
                className={`w-32 h-12 tabular-nums ${FIELD} ${sharesShort ? FIELD_ERROR : FIELD_OK}`}
              />
              {/* 記録上の持ち株を超える売りは入力の誤り。補助の行を誤りの文に替える（2行を重ねない） */}
              {sharesShort ? (
                <p id="shares-err" className="mt-2 text-sm leading-normal text-danger tabular-nums">記録上の持ち株は{held}株です</p>
              ) : sharesAux && (
                <p className={s.aux}>{sharesAux}</p>
              )}
            </div>

            {/* 理由の欄。部品は凍結中なので、外の包み（s.reason）から字の大きさ・欄の間・ヒントの隠し方を当てる */}
            <div className={s.reason}>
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
            </div>

            <div className={s.submit}>
              {/* 記録の確定は主ボタン1つ（--brand の塗り＝白いピル・高さ 56px）。買い/売りで色を変えない。
                  押せないときは --surface の面＋--muted の文字にし、理由は下の文で示す。 */}
              <button
                type="button"
                aria-describedby={[showBlock && 'trade-block', sharesShort && 'shares-err'].filter(Boolean).join(' ') || undefined}
                disabled={!canTrade}
                onClick={submit}
                className={`w-full h-14 rounded-full text-body font-semibold transition-colors bg-brand text-on-brand enabled:hover:bg-brand-strong enabled:active:translate-y-px disabled:border disabled:border-border disabled:bg-surface disabled:text-muted disabled:cursor-not-allowed ${FOCUS_RING}`}
              >
                {action === 'buy' ? '買いを記録する' : '売りを記録する'}
              </button>

              {showBlock && <p id="trade-block" className={s.note}>{blockReason}</p>}

              {/* 記録の成否。--success は「記録した・保存できた」の完了だけに使う（DECISIONS.md 2026-09-24
                  「損益から色を外す」の定義）ので、成功＝--success・失敗（サーバーの拒否理由＝入力の誤り）＝--danger。
                  components/TradeModal.tsx と同じ規則（SV1b レビュー W2）。文言は「記録しました」であって
                  良い判断だったという意味ではない（DESIGN.md §1-4: おすすめを出さない）。 */}
              {result && (
                <p role="status" className={`text-sm leading-normal text-center ${result.ok ? 'text-success' : 'text-danger'}`}>
                  {result.msg}
                  {/* リンクは --brand の文字（下線は app/globals.css の @layer base が引く） */}
                  {result.ok && <Link href="/review" className="text-brand hover:text-brand-strong ml-2">{labelOf('/review')} →</Link>}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* 法務の1行（弱めない: 12px・--ink-2・地の上）。1文目は 2026-12-10 の出荷S1 の文（LEGAL.md #1）、2文目は元の文のまま。
          どちらも一字も変えない（scripts/check-theme.ts が照らす）。同じ2文を components/TradeModal.tsx の窓の下にも置いている。
          1文ずつ折り返す */}
      <p className={s.legal}>
        <span>実際のお金が動かない練習の記録で、実際の証券口座・決済とは一切連携しません。</span>
        <span>このページは特定の銘柄の売買を推奨するものではありません。</span>
      </p>
    </div>
  )
}
