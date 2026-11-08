'use client'

import type { MaterialReturn, PriceSource } from '@/lib/review/report/types'
import {
  MATERIAL_BUCKET_LABEL,
  MATERIAL_RETURN_LEAD,
  MATERIAL_RETURN_MIN_NOTE,
  MATERIAL_RETURN_NOTE,
  MATERIAL_RETURN_TITLE,
  materialReturnCountText as countText,
  materialReturnSourceText,
  returnText,
} from '@/lib/review/report/text'
import { SHAPE_TRANSITION, useRevealOnce } from '../useRevealOnce'

/**
 * 材料ごとの、1件あたりの平均の騰落率（02②）。ゼロ線を中心に左右へ伸びる横棒。
 * **無彩色**（棒は上も下も --ink-2）。上か下かは位置と符号つきの数字（returnText の +／−）で表す。緑・赤を使わない（§6-4）。
 * 3件に満たない材料は平均を出さず、件数だけ（棒を描かない）。値は文字が正で、棒は aria-hidden の飾り。
 * 動きは棒の scaleX だけ（ゼロ線から外へ）。reduced-motion は最初から最終形。
 * 棒の直下に MATERIAL_RETURN_NOTE（平均は上がりやすさを示さない・2026-11-08 legal。12px・--muted・地の上・畳まない）、その下に出所と時点（R8・2026-11-08 reviewer W3）: 12px（text-caption）・--muted・地の上。取得できなかった行だけ --warning-ink。
 *
 * 列は全行で ROW_GRID の1つだけ（2026-11-08 qa Q1）。右の値の列を固定幅（6rem・tabular-nums）にして、
 * 平均がある行と件数だけの行で「0 の線」の位置がずれないようにする（以前は auto で、1280px で 22px ずれていた）。
 * ラベルの列は 15rem（「会社の数字（売上・利益・決算など）」が1280px で1行に収まる幅。qa Q3）。
 * 640px 未満はラベルを上の行に出し（2列にまたがる）、棒と値を下の行に並べる＝ラベルを細い列に押し込まない。
 * 検査 (10) が「grid-cols の定義はこの定数だけ・最後の列は固定幅（auto を使わない）」を見る。
 */
const ROW_GRID = 'grid grid-cols-[minmax(0,1fr)_6rem] sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_6rem] items-center gap-x-3 gap-y-1'
export function DivergingBars({ rows, source }: { rows: readonly MaterialReturn[]; source: PriceSource }) {
  const { ref, revealed } = useRevealOnce<HTMLUListElement>()
  const max = Math.max(0, ...rows.map(r => (r.averageReturnPct === null ? 0 : Math.abs(r.averageReturnPct))))
  const hasHidden = rows.some(r => r.averageReturnPct === null)

  return (
    <div className="space-y-2">
      <p className="text-small font-semibold text-ink">{MATERIAL_RETURN_TITLE}</p>
      <p className="text-small text-ink-2 max-w-[42rem]">{MATERIAL_RETURN_LEAD}</p>
      <ul ref={ref} className="max-w-[40rem]">
        {rows.map(r => {
          const v = r.averageReturnPct
          const w = v === null || max === 0 ? 0 : (Math.abs(v) / max) * 100
          const bar = `h-full bg-ink-2 transition-transform ${SHAPE_TRANSITION} ${revealed ? 'scale-x-100' : 'scale-x-0'} motion-reduce:scale-x-100`
          return (
            <li key={r.key} className={`border-t border-border first:border-t-0 py-2 ${ROW_GRID}`}>
              <span className="col-span-2 sm:col-span-1 text-small text-ink min-w-0 text-pretty">{MATERIAL_BUCKET_LABEL[r.key]}</span>
              <div className="grid h-3 grid-cols-2" aria-hidden="true">
                <div className="flex justify-end border-r border-axis">
                  {v !== null && v < 0 && <div className={`${bar} origin-right`} style={{ width: `${w}%` }} />}
                </div>
                <div className="flex justify-start">
                  {v !== null && v > 0 && <div className={`${bar} origin-left`} style={{ width: `${w}%` }} />}
                </div>
              </div>
              <span className="text-small tabular-nums whitespace-nowrap text-right">
                {v === null ? (
                  <span className="text-muted">{countText(r.count)}</span>
                ) : (
                  <>
                    <span className="text-ink font-semibold">{returnText(v)}</span>
                    <span className="text-muted">{` ${countText(r.count)}`}</span>
                  </>
                )}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="text-caption text-muted max-w-[42rem]" data-report-material-return-note="">{MATERIAL_RETURN_NOTE}</p>
      <div className="max-w-[42rem] space-y-0.5" data-report-price-source="">
        {materialReturnSourceText(source).map(l => (
          <p key={l.text} className={`text-caption ${l.warning ? 'text-warning-ink' : 'text-muted'}`}>{l.text}</p>
        ))}
      </div>
      {hasHidden && <p className="text-caption text-muted max-w-[42rem]">{MATERIAL_RETURN_MIN_NOTE}</p>}
    </div>
  )
}
