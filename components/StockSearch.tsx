'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import type { SearchResult } from '@/types'
import { marketOfSymbol } from '@/lib/market/universe-core'

export function StockSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      setOpen(false)
      return
    }

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        const data = await res.json()
        setResults(Array.isArray(data) ? data : [])
        setOpen(true)
      } finally {
        setLoading(false)
      }
    }, 300)
  }, [query])

  const select = (symbol: string) => {
    setQuery('')
    setOpen(false)
    router.push(`/stocks/${symbol}`)
  }

  // min-w-0 が無いと、input の既定の最小幅とプレースホルダの長さで幅が下限に張り付き、
  // 狭い画面でヘッダごと右にはみ出す（全ページに横スクロールが出る原因になる）。
  return (
    <div ref={wrapperRef} className="relative w-full min-w-0 max-w-lg">
      {/* 入力欄の外枠（S-D1・2026-11-16・SPEC §2-D 5）: 面 --card・輪郭は入力欄の線 --border-input（部品 3:1 以上。--border は 1.55 で
          入力欄の輪郭には足りない）・角丸は札と入力欄の 6px（rounded-field） */}
      <div className="flex min-w-0 items-center gap-2 bg-card border border-border-input rounded-field px-3 sm:px-4 py-2">
        <svg className="w-4 h-4 text-muted shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          className="w-full min-w-0 flex-1 bg-transparent text-ink placeholder-muted outline-none text-sm"
          placeholder="銘柄を検索... (例: Apple, NVIDIA, AAPL)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
        />
        {loading && (
          // 回る輪。旧 border-t-white は明るい地の白い面に溶けて、回っているのが見えなかった
          // （暗い地で初めて見えた）。面に依らず見えるよう、切れ目は --ink にする
          // （明るい地では墨色・暗い地ではほぼ白。読み込み表示なので回り続けてよい: DECISIONS R4）。
          <div className="w-4 h-4 border-2 border-muted border-t-ink rounded-full animate-spin" />
        )}
      </div>

      {open && results.length > 0 && (
        // 浮いているもの（検索候補。DESIGN.md §6-6 で囲いを許す3つのうちの1つ）。
        // S-D1（2026-11-16・SPEC §2-D 5）: 面は不透明な --card（#0F0F0F・透けない）＋1px --border＋shadow-float。
        // 黒の地では影がほとんど見えないので、浮いている印は縁の線が担う（SPEC §2-A）。行は透明で、ホバーだけ --surface
        // （カードの上 #222222・差 1.20。旧 hover:bg-border は線の色を面に流用していた）。影は Tailwind 既定の
        // shadow-xl ではなく shadow-float（DESIGN §5-5）。
        <ul className="absolute top-full mt-1 w-full bg-card border border-border rounded-field overflow-hidden z-50 shadow-float">
          {results.map((r) => (
            <li key={r.symbol}>
              <button
                className="w-full flex items-center justify-between px-4 py-3 bg-transparent hover:bg-surface transition-colors text-left"
                onClick={() => select(r.symbol)}
              >
                <div>
                  <span className="text-ink font-medium text-sm">{r.symbol}</span>
                  <span className="text-ink-2 text-sm ml-2">{r.name}</span>
                </div>
                {/* 市場の札は無彩色（DESIGN.md §6-5）。旧の既製色（東証＝赤・US＝青）は暗い地で明るく光るのでやめた。
                    東証／US の区別は文字で伝わる（色だけに頼らない）。S-D1: 塗り（bg-surface）をやめて 1px --border の輪郭だけ
                    （無彩色の札の形・SPEC §2-E。ホバー面 --surface と札の塗りが同じ色にならないように）。 */}
                <span className="text-xs px-2 py-0.5 rounded-field border border-border text-ink-2">
                  {/* 札は記号から決める（.T なら東証）。API が返す market は信じない（DECISIONS 2026-12-10 不変条件2） */}
                  {marketOfSymbol(r.symbol) === 'JP' ? '東証' : 'US'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
