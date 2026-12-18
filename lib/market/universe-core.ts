// ユニバースの純ロジック。データ源（data/universe.json）にもNext.jsにも依存しない。
//
// lib/screen/refresh.ts と同じ方針で «純ロジックを分離» している。理由:
// 実体の lib/market/universe.ts は `import 'server-only'` を持つため tsx から import できず、
// そのままではスモークテスト（scripts/check-universe.ts）が書けない。
// 検索や絞り込みの規約はここに置き、データの読み込みだけを server-only 側に残す。

export interface UniverseStock {
  symbol: string
  /** 表示する名前。米国は Yahoo の英語名、東証は JPX の銘柄名（日本語・全角英数字は半角にそろえてある）。 */
  name: string
  /** 東証の銘柄だけが持つ、Yahoo の英語名。検索の対象にするためのもので、表示は name。 */
  nameEn?: string
  /** 'Nasdaq Global Select' | 'NYSE' など、公式リストの上場区分。東証は「東証プライム」「東証スタンダード」「東証グロース」。 */
  exchange: string
  sector?: string
  industry?: string
  marketCap?: number
  currency: string
  /** 上場維持基準への抵触が公式リストに表示されている銘柄（Financial Status ≠ N）。 */
  deficient?: boolean
}

export interface UniverseFile {
  source: string
  listedFileCreatedAt: string
  builtAt: string
  priceVerifiedBy: string
  count: number
  stocks: UniverseStock[]
}

/** data/universe-jp.json の形（scripts/build-universe-jp.ts が作る。東証の内国株式だけ）。 */
export interface UniverseJpFile {
  source: string
  /** JPX の一覧の日付（YYYY-MM-DD。一覧の「日付」列）。 */
  listDate: string
  builtAt: string
  priceVerifiedBy: string
  count: number
  stocks: UniverseStock[]
}

export interface UniverseFilter {
  /** 時価総額の下限（USD）。 */
  minMarketCap?: number
  /** 上場維持基準に抵触している銘柄を除くか。 */
  excludeDeficient?: boolean
  sector?: string
}

export interface Universe {
  readonly stocks: readonly UniverseStock[]
  readonly size: number
  find(symbol: string): UniverseStock | undefined
  isTradeable(symbol: string): boolean
  topByMarketCap(n: number): UniverseStock[]
  search(query: string, limit?: number): UniverseStock[]
  /** search と同じ並びを、一致の強さ（rank。小さいほど強い）つきで返す。searchMarkets が合流に使う。 */
  searchRanked(query: string, limit?: number): RankedStock[]
  filter(f?: UniverseFilter): UniverseStock[]
}

export interface RankedStock { stock: UniverseStock; rank: number }

/**
 * 検索の前ならし（2026-12-10 出荷S2）。問い合わせと名前の **両方** に同じものをかける。
 *  - NFKC: 全角の英数字 → 半角（「７２０３」→「7203」「ＳＯＮＹ」→「SONY」）、半角カタカナ → 全角カタカナ
 *  - ひらがな → カタカナ（「とよた」→「トヨタ」。くり返しの「ゝ」「ゞ」も。JPX の銘柄名はカタカナが多い）
 *  - 英字は大文字にそろえる
 */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u3041-\u3096\u309D\u309E]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .trim()
    .toUpperCase()
}

/** 表記ゆれを1本に寄せる。'brk-b' も ' BRK-B ' も同じ銘柄として引ける。 */
export function normalizeSymbol(symbol: string): string {
  return symbol.trim().toUpperCase()
}

export function createUniverse(stocks: readonly UniverseStock[]): Universe {
  // 時価総額の降順を «既定の並び» として固定する。検索結果の同ランク内の順序が
  // これに従うので、呼ぶ側が毎回ソートし直さなくても «大きい会社が上» になる。
  // 時価総額が無い銘柄（screener/Yahooどちらにも無かったもの）は末尾に置く。
  // 0 を代入して «時価総額ゼロの会社» を作らない（原則9: 欠損は欠損のまま）。
  const ordered = [...stocks].sort((a, b) => {
    const av = a.marketCap, bv = b.marketCap
    if (av == null && bv == null) return a.symbol.localeCompare(b.symbol)
    if (av == null) return 1
    if (bv == null) return -1
    return bv - av || a.symbol.localeCompare(b.symbol)
  })

  const bySymbol = new Map(ordered.map(s => [s.symbol, s]))

  const find = (symbol: string) => bySymbol.get(normalizeSymbol(symbol))

  // 検索用にならした文字列を先に作っておく（1回の検索で全件に NFKC をかけ直さない）。
  //  - code: 東証の銘柄は「.T」を外した証券コード（「7203」と打って 7203.T に完全一致させるため）
  //  - nameEn: 東証の銘柄だけが持つ英語名（「toyota」で 7203.T を引くため）
  const index = ordered.map(s => ({
    s,
    code: s.symbol.endsWith('.T') ? s.symbol.slice(0, -2) : s.symbol,
    name: normalizeForSearch(s.name),
    nameEn: s.nameEn ? normalizeForSearch(s.nameEn) : '',
  }))

  /**
   * ティッカー（証券コード）完全一致 → 前方一致 → 社名前方一致 → 社名部分一致 の順に強い。
   * 同ランク内は既定の並び（時価総額降順）のまま。よく知られた会社が上に来るための
   * 並びであって «おすすめ» ではない（アプリは推奨しない）。
   * 問い合わせが空のときは **何も返さない**（何も打っていないときに候補の一覧を出さない。DECISIONS 2026-12-10 不変条件6）。
   */
  const searchRanked = (query: string, limit = 20): RankedStock[] => {
    const q = normalizeForSearch(query)
    if (!q) return []

    const scored: RankedStock[] = []
    for (const x of index) {
      let rank: number
      if (x.s.symbol === q || x.code === q) rank = 0
      else if (x.s.symbol.startsWith(q)) rank = 1
      else if (x.name.startsWith(q) || (x.nameEn && x.nameEn.startsWith(q))) rank = 2
      else if (x.name.includes(q) || (x.nameEn && x.nameEn.includes(q))) rank = 3
      else continue
      scored.push({ stock: x.s, rank })
    }
    // Array.prototype.sort は安定なので、rank だけで並べれば同ランク内は元の並び順が残る。
    scored.sort((a, b) => a.rank - b.rank)
    return scored.slice(0, Math.max(0, limit))
  }

  return {
    stocks: ordered,
    size: ordered.length,
    find,
    /**
     * 「このアプリで売買してよい銘柄か」の判定。
     * 載っている ＝ 一覧の生成時点で公式リストに存在し実価格が取れた、という意味。
     * 載っていない銘柄が «存在しない» とは限らない（新規上場・生成後の変更）ので、
     * 呼び出し側は «知らない銘柄» として扱い «無効» と断定しないこと。
     */
    isTradeable: (symbol: string) => bySymbol.has(normalizeSymbol(symbol)),

    topByMarketCap: (n: number) => ordered.slice(0, Math.max(0, n)),

    search: (query: string, limit = 20) => searchRanked(query, limit).map(x => x.stock),
    searchRanked,

    filter(f: UniverseFilter = {}): UniverseStock[] {
      return ordered.filter(s => {
        // 時価総額が欠損している銘柄は «下限を満たすか判らない» ので通さない
        // （lib/screen/rank.ts の fail-closed と同じ扱い）。
        if (f.minMarketCap != null && !(typeof s.marketCap === 'number' && s.marketCap >= f.minMarketCap)) return false
        if (f.excludeDeficient && s.deficient) return false
        if (f.sector && s.sector !== f.sector) return false
        return true
      })
    },
  }
}

/**
 * いくつかの市場の一覧（米国・東証）をまたいで検索し、1本の並びにする（2026-12-10 出荷S2）。
 *
 * 並びは **一致の強さ（rank）が先**。同じ強さの中は、渡した一覧の順（米国 → 東証）で、それぞれの中は時価総額の大きい順。
 * **円とドルの時価総額を比べない**（DECISIONS 2026-12-10 不変条件1）ので、米国と東証を時価総額で混ぜて並べ直さない。
 * 並びは見つけやすさのためで «おすすめ» ではない。問い合わせが空なら何も返さない（不変条件6）。
 */
export function searchMarkets(universes: readonly Universe[], query: string, limit = 20): UniverseStock[] {
  const merged: RankedStock[] = []
  // 各市場から limit 件ずつ取れば足りる（合流後の上位 limit 件は、必ず各市場の上位 limit 件の中にある）
  for (const u of universes) merged.push(...u.searchRanked(query, limit))
  // 安定な並べ替え。rank だけを比べるので、同じ rank の中は「渡した一覧の順 → その一覧の中の順」が残る
  merged.sort((a, b) => a.rank - b.rank)
  const seen = new Set<string>()
  const out: UniverseStock[] = []
  for (const { stock } of merged) {
    if (seen.has(stock.symbol)) continue
    seen.add(stock.symbol)
    out.push(stock)
    if (out.length >= Math.max(0, limit)) break
  }
  return out.slice(0, Math.max(0, limit))
}

// ── 通貨・単元・株価の表示（2026-12-10「残高をなくす」S1）─────────────────────
// 通貨と単元の判定は **ここだけ** に置く（DECISIONS 2026-12-10 不変条件2）。画面は API が返す market の値を信じない
// （凍結中の /api/search は日本株にも 'US' と付ける）。ドルと円の金額は足さない・比べない（不変条件1）ので、
// 金額は必ず「その銘柄の記号」と一緒に formatPrice で出す。検査: scripts/check-no-cash.ts

/** 銘柄の市場。記号が `.T` で終われば東証（JP）、それ以外は米国（US）として扱う。 */
export function marketOfSymbol(symbol: string): 'US' | 'JP' {
  return normalizeSymbol(symbol).endsWith('.T') ? 'JP' : 'US'
}

/**
 * 練習の売買（/trade・TradeModal）の売買単位。東証は100株、米国は1株。
 * 過去の取引の記録（/review/backfill・record_past_trade）には課さない（不変条件4）。
 */
export function lotOf(symbol: string): number {
  return marketOfSymbol(symbol) === 'JP' ? 100 : 1
}

/**
 * 練習の売買を記録する前に「記録できる一覧（data/universe-jp.json）にあるか」を確かめる取引か（2026-12-10 出荷S2）。
 * 東証の銘柄の **買い** だけ。東証には ETF・REIT・PRO Market・外国株もあり、Yahoo は値を返すが、
 * 記録の対象は内国株式（プライム・スタンダード・グロース）だけ（オーナー決定1）。
 *  - 売りは確かめない: 一覧から消えた銘柄（上場廃止・区分の変更）でも、記録上の持ち株があれば売りを記録できる
 *  - 米国株は確かめない: 今までどおり（一覧を作ったあとに上場した銘柄を、ティッカーの直接入力で記録できる）
 * 画面（app/trade/page.tsx）とサーバー（lib/portfolio/server.ts）が同じ関数を呼ぶ。
 */
export function needsListing(symbol: string, action: 'buy' | 'sell'): boolean {
  return action === 'buy' && marketOfSymbol(symbol) === 'JP'
}

/**
 * 記録の対象でない取引所の記号か（2026-12-16 レビュー S10）。「.」を含み「.T」で終わらない記号
 * （0700.HK・VOD.L など。Yahoo は値を返す）。marketOfSymbol は「.T 以外は米国」と答えるので、そのままだと
 * 香港ドルやポンドの値に $ が付いて記録されてしまう。対象は米国株と東証の日本株だけなので、**買いも売りも記録できない**。
 * 米国の一覧（data/universe.json）の記号に「.」は1件も無い（クラス株は BRK-B のように「-」。scripts/check-universe.ts が見ている）。
 */
export function isUnsupportedMarket(symbol: string): boolean {
  const s = normalizeSymbol(symbol)
  return s.includes('.') && !s.endsWith('.T')
}

/**
 * 練習の売買を記録してよいか（画面とサーバーが同じ関数を呼ぶ。規則はここ1か所）。
 *  - 'unsupported_market': 対象でない取引所の記号（買いも売りも）
 *  - 'not_listed': 東証の銘柄の買いで、記録できる一覧に無い（listed === false のときだけ。null＝まだ分からない、は止めない）
 *  - null: 記録してよい
 */
export function recordBlock(symbol: string, action: 'buy' | 'sell', listed: boolean | null): 'unsupported_market' | 'not_listed' | null {
  if (isUnsupportedMarket(symbol)) return 'unsupported_market'
  if (listed === false && needsListing(symbol, action)) return 'not_listed'
  return null
}

/** 記録できないときの見出し（/trade と銘柄詳細で同じ文。何が対象かを言うだけで、銘柄を勧めない）。 */
export function recordBlockTitle(symbol: string, block: 'unsupported_market' | 'not_listed'): string {
  return block === 'not_listed' ? `${symbol} は記録できる一覧にありません` : `${symbol} は記録できません`
}
/** 東証の銘柄が、記録できる一覧に無いときの説明 */
export const JP_NOT_LISTED = '東証のプライム・スタンダード・グロースの日本企業の株が対象です。ETF・REIT・外国株などや、上場して間もない銘柄は一覧に入っていません。コードを確かめるか、上の検索から会社名で探してください。'
/** 対象でない取引所の記号のときの説明 */
export const UNSUPPORTED_MARKET_NOTE = 'この取引所の銘柄は記録できません。米国株と東証の日本株が対象です。'
export function recordBlockNote(block: 'unsupported_market' | 'not_listed'): string {
  return block === 'not_listed' ? JP_NOT_LISTED : UNSUPPORTED_MARKET_NOTE
}

/**
 * 検索欄に打った文字を、そのまま記号として扱うときの形（候補が1件も無いとき）。
 * NFKC・大文字にそろえ、**東証の証券コードの形（数字で始まる4桁）なら「.T」を付ける**
 * （米国のティッカーは数字で始まらない。付けないと「7203」が米国株として扱われ、$ と1株単位になる）。
 */
export function symbolFromInput(text: string): string {
  const s = text.normalize('NFKC').trim().toUpperCase()
  return /^[0-9][0-9A-Z]{3}$/.test(s) ? `${s}.T` : s
}

/**
 * 検索欄で Enter を押したとき、どの銘柄を選ぶか（2026-12-16 レビュー W2）。
 *  - 候補が **いま打ってある文字に対する答え** のときだけ、先頭の候補を採る。候補が無ければ打った文字を記号として扱う
 *  - 候補がまだ前の文字に対する答え（answeredFor !== 打ってある文字）なら 'wait'＝届くのを待つ
 *    （待たずに先頭を採ると、前の文字の候補＝別の銘柄を選んでしまう。打った文字を採ると、候補に出るはずの銘柄を素通りする）
 *  - 何も打っていなければ null
 */
export function pickOnEnter(
  input: string,
  answeredFor: string | null,
  hits: readonly { symbol: string; name: string }[],
): { symbol: string; name?: string } | 'wait' | null {
  const q = input.trim()
  if (!q) return null
  if (answeredFor !== q) return 'wait'
  if (hits.length > 0) return { symbol: hits[0].symbol, name: hits[0].name }
  const symbol = symbolFromInput(q)
  return symbol ? { symbol } : null
}

/**
 * 金額をその銘柄の通貨で書く。米国は `$` と小数2桁、東証は `¥` と小数0〜1桁
 * （東証には0.1円刻みの銘柄があるので整数に丸めない）。換算はしない。
 * 負の数は U+2212 を記号の前に付ける（損益の書き方に合わせる）。
 */
export function formatPrice(symbol: string, n: number): string {
  const jp = marketOfSymbol(symbol) === 'JP'
  const body = Math.abs(n).toLocaleString('en-US', jp
    ? { minimumFractionDigits: 0, maximumFractionDigits: 1 }
    : { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${n < 0 ? '−' : ''}${jp ? '¥' : '$'}${body}`
}

/** 東証の株価に添える遅れの断り（Yahoo Finance 経由の東証の値は約20分遅れ）。 */
export const JP_DELAY_NOTE = '東証の値は約20分遅れです'
/** 株価の時点が読めないときの文（時刻を作らない・原則9） */
export const QUOTE_TIME_UNKNOWN = '時点が分かりません'

/**
 * 株価のすぐ下に出す「出どころと時点」の1行（R8）。
 *   例: 「Yahoo Finance・12/10 14:32 時点（日本時間）」／東証は末尾に「・東証の値は約20分遅れです」
 *  - 時刻は取得元が返した時点（StockQuote.lastUpdated）を日本時間で書く。読めなければ「時点が分かりません」（時刻を作らない）
 *  - 取得元が分からない（source が空）ときは、取得元の名前を出さない（推測で書かない）
 */
export function quoteSourceNote(q: { symbol: string; source?: string | null; lastUpdated?: string | null }): string {
  const at = q.lastUpdated ? Date.parse(q.lastUpdated) : NaN
  let when = QUOTE_TIME_UNKNOWN
  if (Number.isFinite(at)) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(at))
    const get = (t: string) => parts.find(p => p.type === t)?.value ?? ''
    when = `${get('month')}/${get('day')} ${get('hour')}:${get('minute')} 時点（日本時間）`
  }
  const source = q.source?.trim()
  return [source || null, when, marketOfSymbol(q.symbol) === 'JP' ? JP_DELAY_NOTE : null].filter(Boolean).join('・')
}
