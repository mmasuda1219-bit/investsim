'use client'

import type { CSSProperties } from 'react'
import type { MaterialBreakdown } from '@/lib/review/report/types'
import { MATERIAL_BUCKET_LABEL, MATERIAL_TITLE, countText, materialCountsText, ofText } from '@/lib/review/report/text'
import { materialSwatch } from '../palette'
import { SHAPE_TRANSITION, useRevealOnce } from '../useRevealOnce'

/**
 * 見立てに使った材料の内訳（02①）。ドーナツ＋凡例。
 * 色は材料の塗り分けだけ（palette.ts の materialSwatch）。凡例には必ず材料名と「N件のうちM件（P%）」を文字で出す。
 * 中央は見立てが書かれた記録の件数。割合の分母は延べ数（mentions）。
 * 動きは各弧の stroke-dasharray だけ（0 → 最終の長さ）。最終の値は CSS 変数 --dash-final に置き、
 * motion-reduce: のクラスで JS を待たずに最終形にする。
 *
 * 2026-11-08 qa Q3・Q4:
 *  - 凡例は flex-wrap で、凡例の列が 24rem 取れないときは図の下に落ちる（1280px の2列の中でも、390px でも下）。
 *    1行の中で材料名と「N件のうちM件（P%）」が並びきらないときは、数の方が次の行へ回る＝材料名を1〜3文字で折らない。
 *  - 中央の数（見立てを書いた記録）と割合の分母（材料の延べ数）が違うので、図のすぐ上に materialCountsText で両方を言う。
 *  - 図は w-36（144px）固定で viewBox 140 なので、中央の 18 は 390px でも 18 × 144/140 ≈ 18.5px。検査 (10) が定数から計算して見る。
 */
const R = 52
const SW = 20
const SIZE = 140
const C = SIZE / 2
/** 390px の画面での描画幅（px）。w-36 固定なので画面幅に依らない。検査 (10) が読む */
export const WIDTH_AT_390 = 144

export function Donut({ materials }: { materials: MaterialBreakdown }) {
  const { ref, revealed } = useRevealOnce<SVGSVGElement>()
  const { mentions, thesisCount, shares } = materials
  const visible = shares.filter(s => s.count > 0)

  const pct = visible.map(s => (mentions > 0 ? (s.count / mentions) * 100 : 0))
  const arcs = visible.map((s, i) => ({
    key: s.key,
    p: pct[i],
    // それまでの弧の合計だけ回す
    offset: -pct.slice(0, i).reduce((a, b) => a + b, 0),
  }))

  const label = `${MATERIAL_TITLE}: ${shares.map(s => `${MATERIAL_BUCKET_LABEL[s.key]} ${ofText(mentions, s.count)}`).join('、')}`

  return (
    <figure className="space-y-3">
      <figcaption className="text-small font-semibold text-ink">{MATERIAL_TITLE}</figcaption>
      <p className="text-caption text-muted max-w-[42rem]" data-report-material-counts="">{materialCountsText(thesisCount, mentions)}</p>
      <div className="flex flex-wrap items-center gap-4">
        <svg ref={ref} viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-36 h-36 shrink-0" role="img" aria-label={label}>
          <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border)" strokeWidth={SW} />
          <g transform={`rotate(-90 ${C} ${C})`}>
            {arcs.map(a => (
              <circle
                key={a.key}
                cx={C}
                cy={C}
                r={R}
                fill="none"
                // 「どれにも当たらない」は下地の輪（--border）と同じ色になるので、輪郭の色（--border-input）で描く
                stroke={materialSwatch(a.key).stroke ?? materialSwatch(a.key).fill}
                strokeWidth={SW}
                pathLength={100}
                strokeDashoffset={a.offset}
                style={{ '--dash-final': `${a.p} ${100 - a.p}` } as CSSProperties}
                className={`transition-[stroke-dasharray] ${SHAPE_TRANSITION} ${revealed ? '[stroke-dasharray:var(--dash-final)]' : '[stroke-dasharray:0_100]'} motion-reduce:[stroke-dasharray:var(--dash-final)]`}
              />
            ))}
          </g>
          <text x={C} y={C + 6} textAnchor="middle" fontSize={18} fontWeight={600} fill="var(--ink)" className="tabular-nums">
            {countText(thesisCount)}
          </text>
        </svg>
        <ul className="min-w-0 flex-[1_1_24rem]">
          {shares.map(s => {
            const sw = materialSwatch(s.key)
            return (
              <li key={s.key} className="border-t border-border first:border-t-0 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2">
                <span className="flex max-w-full items-baseline gap-2 text-small text-ink text-pretty">
                  <svg viewBox="0 0 10 10" className="size-2.5 shrink-0" aria-hidden="true">
                    <rect x={0.5} y={0.5} width={9} height={9} fill={sw.fill} stroke={sw.stroke ?? 'none'} />
                  </svg>
                  {MATERIAL_BUCKET_LABEL[s.key]}
                </span>
                <span className="ml-auto shrink-0 text-small text-ink tabular-nums whitespace-nowrap">{ofText(mentions, s.count)}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </figure>
  )
}
