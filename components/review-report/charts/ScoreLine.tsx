'use client'

import type { MonthBucket } from '@/lib/review/report/types'
import { MONTH_SCORE_GAP_NOTE, MONTH_SCORE_TITLE, monthShortText, monthText, scoreText } from '@/lib/review/report/text'
import { SERIES } from '@/components/chartTheme'
import { SHAPE_TRANSITION, useRevealOnce } from '../useRevealOnce'

/**
 * 判断プロセス点の月平均（01）。inline SVG の折れ線。縦軸は 0〜100 で固定。
 * 点のある記録が無い月（averageTotal が null）は線を切る（値で埋めない）。1点だけの区間は丸で描く。
 * 動きは stroke-dashoffset だけ（pathLength=1 で 1→0）。最初と最後の値は線の端に直接ラベル。
 * 線の色は SERIES.you（1系列なので凡例なし）。点に良し悪しの色を付けない。
 * 文字は viewBox の倍率で縮むので、390px で 13 × 358/360 ≈ 12.9px になる大きさ（最小 12px・DESIGN.md §8。2026-11-08 qa Q2）。
 * 縦軸の「100」と最初の値が重ならないよう、線の左右の余白 PAD_X を 32 にした。月のラベルは 9か月以上で間引く。
 */
const W = 360
const H = 150
const PAD_X = 32
const TOP = 18
const BOTTOM = 22
const PLOT_H = H - TOP - BOTTOM
/** 390px の画面での描画幅（px）＝ 390 − 左右の余白 16px×2。検査 (10) が読む */
export const WIDTH_AT_390 = 358

type Pt = { x: number; y: number; v: number }

export function ScoreLine({ months }: { months: readonly MonthBucket[] }) {
  const { ref, revealed } = useRevealOnce<SVGSVGElement>()
  const known = months.filter(m => m.averageTotal !== null)
  if (months.length === 0 || known.length === 0) return null

  const n = months.length
  const xOf = (i: number) => (n === 1 ? W / 2 : PAD_X + (i * (W - PAD_X * 2)) / (n - 1))
  const yOf = (v: number) => TOP + PLOT_H - (Math.max(0, Math.min(100, v)) / 100) * PLOT_H

  // null で区切った区間
  const segments: Pt[][] = []
  let cur: Pt[] = []
  months.forEach((m, i) => {
    if (m.averageTotal === null) {
      if (cur.length) segments.push(cur)
      cur = []
      return
    }
    cur.push({ x: xOf(i), y: yOf(m.averageTotal), v: m.averageTotal })
  })
  if (cur.length) segments.push(cur)

  const all = segments.flat()
  const first = all[0]
  const last = all[all.length - 1]
  const hasGap = months.some(m => m.averageTotal === null)
  const step = Math.ceil(n / 8)
  const label = `${MONTH_SCORE_TITLE}: ${months.map(m => `${monthText(m.month)} ${scoreText(m.averageTotal)}`).join('、')}`
  const color = SERIES.you.color
  const anchorOf = (p: Pt) => (p.x < W * 0.15 ? 'start' : p.x > W * 0.85 ? 'end' : 'middle')

  return (
    <figure className="space-y-2">
      <figcaption className="text-small font-semibold text-ink">{MONTH_SCORE_TITLE}</figcaption>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-w-[36rem]" role="img" aria-label={label}>
        <line x1={0} x2={W} y1={TOP + PLOT_H} y2={TOP + PLOT_H} stroke="var(--axis)" strokeWidth={1} />
        <text x={0} y={TOP + PLOT_H - 4} fontSize={13} fill="var(--muted)">0</text>
        <line x1={0} x2={W} y1={TOP} y2={TOP} stroke="var(--border)" strokeWidth={1} />
        <text x={0} y={TOP - 4} fontSize={13} fill="var(--muted)">100</text>

        {segments.map((seg, si) =>
          seg.length === 1 ? (
            <circle key={si} cx={seg[0].x} cy={seg[0].y} r={3} fill={color} />
          ) : (
            <path
              key={si}
              d={seg.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
              fill="none"
              stroke={color}
              strokeWidth={SERIES.you.width}
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray="1"
              className={`transition-[stroke-dashoffset] ${SHAPE_TRANSITION} ${revealed ? '[stroke-dashoffset:0]' : '[stroke-dashoffset:1]'} motion-reduce:[stroke-dashoffset:0]`}
            />
          ),
        )}

        {/* 最初と最後の値（最初から表示） */}
        <circle cx={last.x} cy={last.y} r={3.5} fill={color} />
        <text x={last.x} y={last.y - 8} textAnchor={anchorOf(last)} fontSize={13} fontWeight={600} fill="var(--ink)" className="tabular-nums">
          {scoreText(last.v)}
        </text>
        {all.length > 1 && (
          <text x={first.x} y={first.y - 8} textAnchor={anchorOf(first)} fontSize={13} fill="var(--ink-2)" className="tabular-nums">
            {scoreText(first.v)}
          </text>
        )}

        {months.map((m, i) =>
          n <= 8 || i % step === 0 || i === n - 1 ? (
            <text key={m.month} x={xOf(i)} y={H - 6} textAnchor="middle" fontSize={13} fill="var(--muted)">
              {monthShortText(m.month)}
            </text>
          ) : null,
        )}
      </svg>
      {hasGap && <p className="text-caption text-muted">{MONTH_SCORE_GAP_NOTE}</p>}
    </figure>
  )
}
