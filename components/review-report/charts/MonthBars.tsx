'use client'

import type { MonthBucket } from '@/lib/review/report/types'
import { MONTH_COUNT_TITLE, countText, monthShortText, monthText } from '@/lib/review/report/text'
import { SHAPE_TRANSITION, useRevealOnce } from '../useRevealOnce'

/**
 * 月ごとに書いた記録の数（01 これまでの蓄積）。inline SVG の縦棒。
 * 動きは棒の scaleY だけ（画面に入ったら1回）。件数の数字は棒の上に最初から出す（待たせない）。
 * 棒は無彩色（--ink-2）。色は材料と「今回／前回」にしか使わない。
 * reduced-motion は motion-reduce: のクラスで最初から最終形（JS を待たない）。
 * 文字の大きさは viewBox の倍率で縮む。390px の画面では幅 WIDTH_AT_390（390 − 左右の余白 16px×2）で描かれるので、
 * fontSize 13 × 358/360 ≈ 12.9px（最小 12px・DESIGN.md §8。2026-11-08 qa Q2）。検査 (10) がこの2つの定数から計算して見る。
 * 月のラベルは 9か月以上で間引く（13 の大きさで隣と重ならない数）。
 */
const W = 360
const H = 150
const TOP = 20
const BOTTOM = 22
const PLOT_H = H - TOP - BOTTOM
/** 390px の画面での描画幅（px）。検査 (10) が読む */
export const WIDTH_AT_390 = 358

export function MonthBars({ months }: { months: readonly MonthBucket[] }) {
  const { ref, revealed } = useRevealOnce<SVGSVGElement>()
  if (months.length === 0) return null

  const n = months.length
  const max = Math.max(1, ...months.map(m => m.count))
  const slot = W / n
  const barW = Math.min(28, slot * 0.6)
  // 月が多いときはラベルを間引く（390px で重ならない数）
  const step = Math.ceil(n / 8)
  const label = `${MONTH_COUNT_TITLE}: ${months.map(m => `${monthText(m.month)} ${countText(m.count)}`).join('、')}`

  return (
    <figure className="space-y-2">
      <figcaption className="text-small font-semibold text-ink">{MONTH_COUNT_TITLE}</figcaption>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-w-[36rem]" role="img" aria-label={label}>
        <line x1={0} x2={W} y1={TOP + PLOT_H} y2={TOP + PLOT_H} stroke="var(--axis)" strokeWidth={1} />
        {months.map((m, i) => {
          const h = (m.count / max) * PLOT_H
          const x = i * slot + (slot - barW) / 2
          const y = TOP + PLOT_H - h
          const showLabel = n <= 12 || i % step === 0 || i === n - 1
          const showMonth = n <= 8 || i % step === 0 || i === n - 1
          return (
            <g key={m.month}>
              {m.count > 0 && (
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={h}
                  fill="var(--ink-2)"
                  className={`origin-bottom [transform-box:fill-box] transition-transform ${SHAPE_TRANSITION} ${revealed ? 'scale-y-100' : 'scale-y-0'} motion-reduce:scale-y-100`}
                />
              )}
              {showLabel && (
                <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize={13} fill="var(--ink)" className="tabular-nums">
                  {m.count}
                </text>
              )}
              {showMonth && (
                <text x={x + barW / 2} y={H - 6} textAnchor="middle" fontSize={13} fill="var(--muted)">
                  {monthShortText(m.month)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </figure>
  )
}
