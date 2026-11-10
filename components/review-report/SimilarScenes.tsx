import type { HistoricalBar } from '@/types'
import { openShares, type ReviewRecord } from '@/lib/review/record'
import { entryFields, plannedHoldOf } from '@/lib/review/report/score'
import { DEFAULT_HOLD_DAYS, similarScenesOf } from '@/lib/review/report/similar'
import {
  SIMILAR_COUNT_LABEL,
  SIMILAR_COUNT_ORDER,
  SIMILAR_HEADING,
  SIMILAR_NOTE,
  similarCountText,
  similarResultText,
  similarRuleText,
  similarSourceText,
} from '@/lib/review/report/text'
import type { SimilarScenes as SimilarScenesData } from '@/lib/review/report/types'

/**
 * 「過去の似た場面では」（Phase 1b-1・2026-11-09・docs/review-redesign/PLAN-phase1b.md・DESIGN.md §6-22）。
 * 1件のページ /review/[recordId] の、売り終えた記録だけに出す節。計算は lib/review/report/similar.ts の純関数、文は text.ts。
 *
 * 守っていること（legal-compliance 2026-11-08 の制約・DECISIONS 2026-11-09 の不変条件）:
 *  - 規則の全文・結果の文・3つの数・常時の1文・出所と時点を**すべて畳まない**（開閉の部品を使わない）
 *  - 上・下・同じの3つは**同じ字の大きさ・同じ色・固定の順（上 → 下 → 同じ）**。色で上下を示さない（§6-4）。どれかを見出しにしない
 *  - リンク・選ばせる欄・銘柄名を置かない。割合・平均・騰落率を出さない（型に無い）
 *  - 動きを付けない（useRevealOnce も使わない）。文字は 12px 以上（text-caption 以上）
 *  - 390px: 3つの数は3列の格子（数の幅は小さい）。文は折り返す。横スクロールを作らない
 * 検査: scripts/check-review-similar.ts (9)〜(11)。
 */

/** 節を出すかどうかの条件（ページの条件をここに切り出した。検査 (9) がこの関数を直接呼ぶ） */
export interface SimilarScenesGate {
  /** lib/features.ts の SHOW_SIMILAR_SCENES。session／user などを組み合わせない（公開か全面非表示かの二択） */
  show: boolean
  record: ReviewRecord
  /** ページが既に取っている日足（figure.bars）。null＝まだ無い／取れなかった */
  bars: readonly HistoricalBar[] | null
}

/**
 * 売り終えた記録（1回以上売っていて、残りの株が無い＝ページの closed と同じ定義）で、表示スイッチが on で、日足があるときだけ数える。
 * 保有中・一部売り・スイッチ off・日足なし・回数が最小未満は null（節ごと出さない）。
 *
 * 予定の期間は**振り返りのレポートと同じ読み方**（score.ts の plannedHoldOf(entryFields(...))＝【降りる条件】→【見立て】の順・
 * 見出しの無い旧形式は読まない。outcome.ts の結果の定義と同じ）で、record.entryReason からこの関数の中で読む。
 * ページの parsePlannedHold(全文) の値（PlanVsActualBars 用）には頼らない（2026-11-09 reviewer W4。読み方が2つあると、
 * 同じ記録で図と回数の期間が食い違う）。読めなければ DEFAULT_HOLD_DAYS 営業日。
 */
export function similarScenesForRecord(g: SimilarScenesGate): SimilarScenesData | null {
  if (!g.show) return null
  if (g.record.sells.length === 0 || openShares(g.record) > 0) return null
  if (!g.bars) return null
  const f = entryFields(g.record.entryReason)
  const hold = f ? plannedHoldOf(f) : null
  return hold === null
    ? similarScenesOf({ bars: g.bars, entryAt: g.record.entryAt, holdDays: DEFAULT_HOLD_DAYS, holdSource: 'default' })
    : similarScenesOf({ bars: g.bars, entryAt: g.record.entryAt, holdDays: hold.days, holdSource: 'written', holdLabel: hold.label })
}

/** idSuffix は同じ画面に2つ以上並べるとき（開発用ページ）だけ。見出しの id が重ならないように */
export function SimilarScenes({ scenes, fetchedAt, idSuffix }: { scenes: SimilarScenesData; fetchedAt: number | null; idSuffix?: string }) {
  const headingId = idSuffix ? `similar-scenes-heading-${idSuffix}` : 'similar-scenes-heading'
  const rule = similarRuleText({
    baseDate: scenes.baseDate,
    from: scenes.window.from,
    to: scenes.window.to,
    barCount: scenes.window.bars,
    holdDays: scenes.holdDays,
    holdSource: scenes.holdSource,
  })
  return (
    <section aria-labelledby={headingId} className="space-y-3" data-similar-scenes="">
      <h2 id={headingId} className="text-h2 text-ink text-balance">{SIMILAR_HEADING}</h2>
      <div className="bg-card rounded-card border border-border px-4 py-4 space-y-4">
        <p className="text-small text-ink-2 max-w-[42rem] break-words" data-similar-rule="">{rule}</p>
        <p className="text-body text-ink max-w-[42rem] break-words" data-similar-result="">{similarResultText(scenes)}</p>
        {/* 3つの数: 同じ大きさ・同じ色・固定の順。札も数も全部同じ class */}
        <dl className="grid grid-cols-3 gap-2 max-w-[24rem]" data-similar-counts="">
          {SIMILAR_COUNT_ORDER.map(k => (
            <div key={k} className="rounded-card border border-border bg-surface px-3 py-2 min-w-0" data-similar-count={k}>
              <dt className="text-small text-ink">{SIMILAR_COUNT_LABEL[k]}</dt>
              <dd className="text-body text-ink tabular-nums">{similarCountText(scenes[k])}</dd>
            </div>
          ))}
        </dl>
        {/* 常時の1文・出所と時点（--muted・12px・畳まない） */}
        <p className="text-caption text-muted max-w-[42rem]" data-similar-note="">{SIMILAR_NOTE}</p>
        <p className="text-caption text-muted tabular-nums" data-similar-source="">{similarSourceText(fetchedAt)}</p>
      </div>
    </section>
  )
}
