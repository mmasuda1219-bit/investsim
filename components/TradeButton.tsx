'use client'

import { useState } from 'react'
import { TradeModal } from './TradeModal'
import { recordBlockNote, recordBlockTitle } from '@/lib/market/universe-core'

type Block = 'unsupported_market' | 'not_listed' | null

interface TradeButtonProps {
  symbol: string
  name: string
  price: number
  /**
   * 買い・売りが記録できない理由（lib/market/universe-core.ts の recordBlock の答え。2026-12-16 出荷S2 のレビュー W1）。
   * 銘柄詳細のページ（サーバー部品）が一覧を引いて渡す。記録できない方のボタンは出さず、理由の文を出す
   * （/trade と同じ文）。渡さなければ今までどおり両方出す。
   */
  buyBlock?: Block
  sellBlock?: Block
}

export function TradeButton({ symbol, name, price, buyBlock = null, sellBlock = null }: TradeButtonProps) {
  const [modalAction, setModalAction] = useState<'buy' | 'sell' | null>(null)
  const actions = (['buy', 'sell'] as const).filter(a => !(a === 'buy' ? buyBlock : sellBlock))
  const block = buyBlock ?? sellBlock

  return (
    <div className="flex flex-col items-end gap-2">
      {/* 買いを記録/売りを記録は同じ重さの副ボタン（DESIGN.md §6-1）。緑/赤で塗らない＝どちらにも
          誘導しない（DECISIONS 2026-09-10）。方向は記号 ▲/▼ と文字で伝える。 */}
      <div className="flex items-center gap-2">
        {actions.map(a => (
          <button
            key={a}
            type="button"
            onClick={() => setModalAction(a)}
            className="h-12 px-4 rounded-card bg-card text-ink border border-border-input hover:bg-surface text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
          >
            {a === 'buy' ? '▲ 買いを記録' : '▼ 売りを記録'}
          </button>
        ))}
      </div>

      {/* 記録できない理由。枠で囲わず、静かな文で（入力の誤りではないので赤にしない）。何が対象かを言うだけ */}
      {block && (
        <p className="max-w-xs text-sm leading-relaxed text-ink-2 text-left">
          <span className="block text-ink">{recordBlockTitle(symbol, block)}</span>
          {recordBlockNote(block)}
        </p>
      )}

      {modalAction && (
        <TradeModal
          symbol={symbol}
          name={name}
          price={price}
          defaultAction={modalAction}
          actions={actions}
          onClose={() => setModalAction(null)}
        />
      )}
    </div>
  )
}
