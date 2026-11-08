'use client'

import { useEffect, useState } from 'react'
import { RADAR_AXES, type Radar as RadarData, type RadarAxis, type RadarShape } from '@/lib/review/report/types'
import { RADAR_AXIS_LABEL, RADAR_AXIS_NA, RADAR_AXIS_RULE, RADAR_LEGEND, RADAR_TITLE } from '@/lib/review/report/text'
import { SERIES, fade } from '@/components/chartTheme'
import { prefersReducedMotion, useRevealOnce } from '../useRevealOnce'

/**
 * 5つの軸で見た、今回と前回（05 前回からの変化）。inline SVG のレーダー。
 * 前回＝--muted の破線（塗りなし）、今回＝SERIES.you の実線＋薄い塗り。凡例は常に出す。
 * 動きは「前回の形 → 今回の形」への1回の変形だけ（900ms・requestAnimationFrame。**rAF を使うのはこのファイルだけ**）。
 * 前回が無いときは中心から今回の形へ。prefers-reduced-motion なら最初の1フレームで最終形にする。
 * 軸の値は表示のときだけ Math.round。null の軸（【注目】の欄がある記録が無い）は値を作らず「—」と RADAR_AXIS_NA を文字で出し、
 * 図の上では中心に置く（その旨を下の一覧で必ず文字にする）。
 */
const W = 440
const H = 284
const CX = W / 2
const CY = 150
const R = 88
const DURATION = 900
/**
 * 軸のラベル（2026-11-08 qa Q2）。viewBox 幅 440 を 390px の画面では WIDTH_AT_390 で描くので倍率 358/440 ≈ 0.81。
 * 15 × 0.81 ≈ 12.2px で最小 12px（DESIGN.md §8）を満たす。以前の 12 は 390px で 11.x、しかも右の
 * 「注目を書いた割合 60」が viewBox の外へはみ出して値が切れていたので、名前と値を2行に分けた
 * （最も長い「注目を書いた割合」8字 × 15 = 120 が、右端の起点 317 から 437 で収まる）。検査 (10) が定数から計算して見る。
 */
const LABEL_SIZE = 15
const LABEL_LINE = 18
const LABEL_GAP = 14
/** 390px の画面での描画幅（px）＝ 390 − 左右の余白 16px×2（max-w 30rem より狭い）。検査 (10) が読む */
export const WIDTH_AT_390 = 358

const angleOf = (i: number) => ((-90 + i * (360 / RADAR_AXES.length)) * Math.PI) / 180
const pointAt = (i: number, v: number) => {
  const r = (Math.max(0, Math.min(100, v)) / 100) * R
  return { x: CX + r * Math.cos(angleOf(i)), y: CY + r * Math.sin(angleOf(i)) }
}
const valuesOf = (s: RadarShape | null): number[] => RADAR_AXES.map(k => s?.axes.find(a => a.key === k)?.value ?? 0)
const polygon = (vs: readonly number[]) =>
  vs.map((v, i) => {
    const p = pointAt(i, v)
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
  }).join(' ')
const ease = (t: number) => 1 - Math.pow(1 - t, 3)

function valueText(s: RadarShape | null, key: RadarAxis): string {
  const v = s?.axes.find(a => a.key === key)?.value ?? null
  return v === null ? '—' : String(Math.round(v))
}

export function Radar({ radar }: { radar: RadarData }) {
  const { ref, revealed } = useRevealOnce<SVGSVGElement>()
  const [t, setT] = useState(0)
  const { current, previous } = radar

  useEffect(() => {
    if (!revealed) return
    let raf = 0
    if (prefersReducedMotion()) {
      raf = requestAnimationFrame(() => setT(1))
      return () => cancelAnimationFrame(raf)
    }
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION)
      setT(p)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [revealed])

  if (!current) return null

  const to = valuesOf(current)
  const from = valuesOf(previous)
  const k = ease(t)
  const shown = to.map((v, i) => from[i] + (v - from[i]) * k)
  const color = SERIES.you.color

  const label = `${RADAR_TITLE}: ${RADAR_AXES.map(key => {
    const c = `${RADAR_LEGEND.current} ${valueText(current, key)}`
    const p = previous ? `・${RADAR_LEGEND.previous} ${valueText(previous, key)}` : ''
    return `${RADAR_AXIS_LABEL[key]} ${c}${p}`
  }).join('、')}`
  const hasNA = current.axes.some(a => a.value === null) || (previous?.axes.some(a => a.value === null) ?? false)

  return (
    <figure className="space-y-3">
      <figcaption className="text-small font-semibold text-ink">{RADAR_TITLE}</figcaption>

      {/* 凡例（2系列） */}
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-small text-ink">
        <li className="flex items-center gap-2">
          <svg viewBox="0 0 24 10" className="h-2.5 w-6" aria-hidden="true">
            <line x1={0} x2={24} y1={5} y2={5} stroke={color} strokeWidth={2} />
          </svg>
          {RADAR_LEGEND.current}
        </li>
        {previous && (
          <li className="flex items-center gap-2">
            <svg viewBox="0 0 24 10" className="h-2.5 w-6" aria-hidden="true">
              <line x1={0} x2={24} y1={5} y2={5} stroke="var(--muted)" strokeWidth={2} strokeDasharray="4 3" />
            </svg>
            {RADAR_LEGEND.previous}
          </li>
        )}
      </ul>

      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-w-[30rem]" role="img" aria-label={label}>
        {[25, 50, 75, 100].map(g => (
          <polygon key={g} points={polygon(RADAR_AXES.map(() => g))} fill="none" stroke="var(--border)" strokeWidth={1} />
        ))}
        {RADAR_AXES.map((key, i) => {
          const end = pointAt(i, 100)
          return <line key={key} x1={CX} y1={CY} x2={end.x} y2={end.y} stroke="var(--border)" strokeWidth={1} />
        })}

        {previous && <polygon points={polygon(from)} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="4 3" />}
        <polygon points={polygon(shown)} fill={fade(color, 0.14)} stroke={color} strokeWidth={SERIES.you.width} strokeLinejoin="round" />

        {RADAR_AXES.map((key, i) => {
          const a = angleOf(i)
          const lx = CX + (R + LABEL_GAP) * Math.cos(a)
          const ly = CY + (R + LABEL_GAP) * Math.sin(a)
          const cos = Math.cos(a)
          const sin = Math.sin(a)
          const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end'
          // 1行目（名前）のベースライン。上の軸は2行ぶん持ち上げ、下の軸は点の下から、横の軸は点をまたぐ
          const y1 = sin < -0.5 ? ly - 6 - LABEL_LINE : sin > 0.5 ? ly + LABEL_SIZE : ly - 2
          return (
            <text key={key} x={lx} y={y1} textAnchor={anchor} fontSize={LABEL_SIZE} fill="var(--ink)">
              {RADAR_AXIS_LABEL[key]}
              <tspan x={lx} dy={LABEL_LINE} fontWeight={600} className="tabular-nums">{valueText(current, key)}</tspan>
            </text>
          )
        })}
      </svg>

      {/* 軸ごとの値と付け方（図の値は文字が正） */}
      <dl className="max-w-[42rem]">
        {RADAR_AXES.map(key => (
          <div key={key} className="border-t border-border first:border-t-0 py-2 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5">
            <dt className="text-small text-ink">{RADAR_AXIS_LABEL[key]}</dt>
            <dd className="text-small text-ink tabular-nums whitespace-nowrap">
              {`${RADAR_LEGEND.current} ${valueText(current, key)}`}
              {previous && <span className="text-muted">{` ／ ${RADAR_LEGEND.previous} ${valueText(previous, key)}`}</span>}
            </dd>
            <dd className="col-span-2 text-caption text-muted">{RADAR_AXIS_RULE[key]}</dd>
          </div>
        ))}
      </dl>
      {hasNA && <p className="text-caption text-muted max-w-[42rem]">{`「${RADAR_AXIS_LABEL.catalyst}」: ${RADAR_AXIS_NA}`}</p>}
    </figure>
  )
}
