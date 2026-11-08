import { SERIES } from '@/components/chartTheme'
import type { MaterialBucket } from '@/lib/review/report/types'

/**
 * 「振り返りのレポート」で色を使う場所は2つだけ（PLAN-phase1.md「色は意味だけ」）:
 *  (1) 根拠（見立てに使った材料）の種類の塗り分け … このファイル
 *  (2) レーダーの「今回／前回」 … 今回＝SERIES.you の実線、前回＝--muted の破線（charts/Radar.tsx）
 * 損益・騰落率・4マス・点には色を付けない（§6-4・P8）。
 *
 * 値は components/chartTheme.ts の SERIES から引く（色の定義は1か所＝§6-14。ここで新しい色を作らない）。
 * 5色は scripts/check-chart-palette.ts で地の上 3:1・色覚3型でも見分けられることを確かめた値。
 * 色だけに頼らない: 図の中と凡例に必ず材料の名前（text.ts の MATERIAL_BUCKET_LABEL）を文字で添える。
 * 「どれにも当たらない」は色を持たず、薄い灰（--border）の面＋輪郭（--border-input）で描く。
 */
export const MATERIAL_FILL: Readonly<Record<Exclude<MaterialBucket, 'none'>, string>> = {
  company: SERIES.you.color, // 青
  momentum: SERIES.master.color, // 橙
  fame: SERIES.ai.color, // 紫
  forecast: SERIES.earnings.color, // 黄土
  opinion: SERIES.baseline.color, // 灰
}

export interface Swatch {
  /** SVG の fill／stroke に渡す値（CSS 変数可） */
  fill: string
  /** 輪郭。色のある材料は無し */
  stroke: string | null
}

export function materialSwatch(key: MaterialBucket): Swatch {
  if (key === 'none') return { fill: 'var(--border)', stroke: 'var(--border-input)' }
  return { fill: MATERIAL_FILL[key], stroke: null }
}
