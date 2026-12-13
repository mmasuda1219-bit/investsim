// ユニバースの純ロジック。データ源（data/universe.json）にもNext.jsにも依存しない。
//
// lib/screen/refresh.ts と同じ方針で «純ロジックを分離» している。理由:
// 実体の lib/market/universe.ts は `import 'server-only'` を持つため tsx から import できず、
// そのままではスモークテスト（scripts/check-universe.ts）が書けない。
// 検索や絞り込みの規約はここに置き、データの読み込みだけを server-only 側に残す。

export interface UniverseStock {
  symbol: string
  name: string
  /** 'Nasdaq Global Select' | 'NYSE' など、公式リストの上場区分。 */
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
  filter(f?: UniverseFilter): UniverseStock[]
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

    /**
     * ティッカー完全一致 → 前方一致 → 社名前方一致 → 社名部分一致 の順に強い。
     * 同ランク内は既定の並び（時価総額降順）のまま。よく知られた会社が上に来るための
     * 並びであって «おすすめ» ではない（アプリは推奨しない）。
     */
    search(query: string, limit = 20): UniverseStock[] {
      const q = normalizeSymbol(query)
      if (!q) return []
      const qLower = q.toLowerCase()

      const scored: { s: UniverseStock; rank: number }[] = []
      for (const s of ordered) {
        let rank: number
        if (s.symbol === q) rank = 0
        else if (s.symbol.startsWith(q)) rank = 1
        else if (s.name.toLowerCase().startsWith(qLower)) rank = 2
        else if (s.name.toLowerCase().includes(qLower)) rank = 3
        else continue
        scored.push({ s, rank })
      }
      // Array.prototype.sort は安定なので、rank だけで並べれば同ランク内は元の並び順が残る。
      scored.sort((a, b) => a.rank - b.rank)
      return scored.slice(0, Math.max(0, limit)).map(x => x.s)
    },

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
