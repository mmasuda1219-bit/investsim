'use client'

import { useState, useEffect } from 'react'
import type { StockQuote } from '@/types'
import { marketOfSymbol } from '@/lib/market/universe-core'

interface Props {
  symbol: string
  initialQuote: StockQuote
}

export function RealtimeQuote({ symbol, initialQuote }: Props) {
  const [quote, setQuote] = useState(initialQuote)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(`/api/stocks/${symbol}`)
        if (res.ok) {
          const data = await res.json()
          setQuote(data)
          setLastUpdated(new Date())
        }
      } catch {}
    }

    const interval = setInterval(poll, 60_000)
    return () => clearInterval(interval)
  }, [symbol])

  // Update relative time display every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 10_000)
    return () => clearInterval(interval)
  }, [])

  const secondsAgo = Math.floor((Date.now() - lastUpdated.getTime()) / 1000)
  const timeLabel = secondsAgo < 60 ? `${secondsAgo}秒前` : `${Math.floor(secondsAgo / 60)}分前`

  // 損益から色を外す（DECISIONS.md 2026-09-24「損益から色を外す」）。緑/赤ではなく
  // --ink＋符号（+/−）で伝える。ゼロ（変化なし）だけ text-muted のまま。
  // ▲/▼ は買い/売りの札に使う記号なので、ここでは +/− にする。
  // 前日の終値が決められない・取得元に無いときは null。0 や ± で埋めず「—」（text-muted）にする（原則9）。
  const basis = quote.change ?? quote.changePercent
  const isPositive = basis != null && basis > 0
  const isFlat = basis === 0
  const changeColor = basis == null || isFlat ? 'text-muted' : 'text-ink'
  const changeSign = isFlat ? '±' : isPositive ? '+' : '−'
  // 通貨の記号は銘柄の記号から決める（.T なら円。取得元が返す currency の値に頼らない。DECISIONS 2026-12-10 不変条件2）
  const currency = marketOfSymbol(symbol) === 'JP' ? '¥' : '$'

  return (
    <div className="text-right">
      <div className="text-3xl font-bold text-ink font-mono">
        {currency}{quote.price.toLocaleString('ja-JP', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </div>
      <div className={`text-sm font-medium tabular-nums ${changeColor}`}>
        {basis == null ? '—' : (
          <>
            {quote.change != null && <>{changeSign}{Math.abs(quote.change).toFixed(2)} </>}
            ({quote.changePercent != null ? <>{changeSign}{Math.abs(quote.changePercent).toFixed(2)}%</> : '—'})
          </>
        )}
      </div>
      <div className="text-muted text-sm mt-1 tabular-nums">更新: {timeLabel} • 60秒ごとに自動更新</div>
    </div>
  )
}
