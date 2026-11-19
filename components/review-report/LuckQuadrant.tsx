import { QUADRANT_KEYS, type PriceSource, type QuadrantKey, type ReportAggregate } from '@/lib/review/report/types'
import {
  OUTCOME_DEFINITION,
  OUTCOME_LOADING_NOTE,
  QUADRANT_AXIS_LABEL,
  QUADRANT_EMPHASIS,
  QUADRANT_NAME_NOTE,
  QUADRANT_SUB,
  SCOPE_NOTE,
  flatText,
  ofText,
  pendingText,
  quadrantCellName,
  quadrantLead,
  unpricedText,
  unscoredDecidedText,
} from '@/lib/review/report/text'
import { DivergingBars } from './charts/DivergingBars'

/**
 * 02② 結果と、書いた過程を分けて見る（4マス）。
 * マスの名前は呼び名（QUADRANT_SUB）だけ。段と列は軸（判断プロセス点 60点以上／未満 × 上で終えた／下で終えた）の見出しで示す
 * （オーナー決定 2026-11-19: ホームの4マスと同じ言葉にそろえる。点は「書いた中身」の点なので、判断の良し悪しの言葉でマスを呼ばない）。
 * マスの中は、呼び名（text-body・太字）を件数の行（text-small）より1段大きくして主にする。
 * 読み上げには、段・列：呼び名（quadrantCellName）を、目に見えない文字（sr-only）で名前の行に添える。
 * マスは色を持たない: 4マスとも同じ面（--card＋--border の線 1px・角丸 20px）で、段の違いは軸の見出しと呼び名で分ける
 * （S-D5 2026-11-17。下の段の --surface をやめた＝ホームの4マス components/entry/home.module.css の .quadCell とそろえる）。
 * 「運」（判断プロセス点 60点未満・上で終えた＝QUADRANT_EMPHASIS）だけ濃い縁取り（--ink・2px）。色・影は付けない。
 * マスの中の点（1件＝小さな丸）は最初から最終位置に静止（動かさない）。
 * 4マスの直下に QUADRANT_NAME_NOTE（呼び名の断り・2026-11-08 legal）→ SCOPE_NOTE の順で常に組にする。
 * マスの中の丸には銘柄名・記録番号・リンクを付けない（1件を特定させない。検査 (10)）。4マスに入れなかった件数は text.ts の文で下に並べる。
 * 日足の取得中（outcomesLoading）は4マスと材料別の棒を出さず、取得中の文だけ（取得中の記録を「出せなかった」と見せない）。
 * 取りに行っていない件数（notFetchedCount）はここに出さない（/review の上の注記に出す＝unpricedText と二重に数えない）。
 */
function Cell({ k, count, placed }: { k: QuadrantKey; count: number; placed: number }) {
  const emphasis = k === QUADRANT_EMPHASIS
  const edge = emphasis ? 'border-2 border-ink' : 'border border-border'
  return (
    <div className={`rounded-card bg-card ${edge} p-3 space-y-2 min-w-0`} data-report-quadrant={k}>
      <p className="text-body font-semibold text-ink">
        <span className="sr-only">{quadrantCellName(k)}</span>
        <span aria-hidden="true">{QUADRANT_SUB[k]}</span>
      </p>
      <p className="text-small text-ink tabular-nums">{ofText(placed, count)}</p>
      {count > 0 && (
        <div className="flex flex-wrap gap-1" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className="size-2 rounded-full bg-ink" />
          ))}
        </div>
      )}
    </div>
  )
}

export function LuckQuadrant({
  aggregate,
  priceSource,
  outcomesLoading = false,
}: {
  aggregate: ReportAggregate
  priceSource: PriceSource
  outcomesLoading?: boolean
}) {
  if (outcomesLoading) {
    return (
      <p className="text-small text-ink-2 max-w-[42rem]" data-report-outcomes-loading="">
        {OUTCOME_LOADING_NOTE}
      </p>
    )
  }
  const q = aggregate.quadrants
  const countOf = (k: QuadrantKey) => q.cells.find(c => c.key === k)?.count ?? 0
  const notes = [
    q.flatCount > 0 ? flatText(q.flatCount) : null,
    q.unscoredCount > 0 ? unscoredDecidedText(q.unscoredCount) : null,
    q.pendingCount > 0 ? pendingText(q.pendingCount) : null,
    q.unpricedCount > 0 ? unpricedText(q.unpricedCount) : null,
  ].filter((s): s is string => s !== null)

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="text-small text-ink-2 max-w-[42rem]">{quadrantLead(q.placed)}</p>

        {/* 列＝結果（左: 下で終えた／右: 上で終えた）、段＝点（上: 基準以上／下: 基準未満）。並びは QUADRANT_KEYS の順 */}
        <div className="grid max-w-[40rem] grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-2">
          <span />
          <p className="text-caption text-muted">{QUADRANT_AXIS_LABEL.loss}</p>
          <p className="text-caption text-muted">{QUADRANT_AXIS_LABEL.win}</p>
          {[QUADRANT_KEYS.slice(0, 2), QUADRANT_KEYS.slice(2, 4)].map((row, ri) => (
            <div key={ri} className="contents">
              <p className="text-caption text-muted self-center">
                {ri === 0 ? QUADRANT_AXIS_LABEL.good : QUADRANT_AXIS_LABEL.rough}
              </p>
              {row.map(k => (
                <Cell key={k} k={k} count={countOf(k)} placed={q.placed} />
              ))}
            </div>
          ))}
        </div>

        <p className="text-caption text-muted max-w-[42rem]" data-report-quadrant-name-note="">{QUADRANT_NAME_NOTE}</p>
        <p className="text-caption text-muted max-w-[42rem]" data-report-scope-note="">{SCOPE_NOTE}</p>
        {notes.length > 0 && (
          <ul className="max-w-[42rem] space-y-1">
            {notes.map(n => (
              <li key={n} className="text-small text-ink-2">{n}</li>
            ))}
          </ul>
        )}
        <p className="text-caption text-muted max-w-[42rem]">{OUTCOME_DEFINITION}</p>
      </div>

      <DivergingBars rows={aggregate.materialReturns} source={priceSource} />
    </div>
  )
}
