import { exitRuleKind, materialsOf } from '@/lib/review/habits/catalogue'
import type { MaterialKind } from '@/lib/review/habits/types'
import { isNoRule } from '@/lib/review/exit-rule'
import { parsePlannedHold, type PlannedHold } from '@/lib/review/planned-hold'
import { parseReason } from '@/lib/trade/reason'
import { SCORE_KEYS, type ScoreInput, type ScoreItem, type ScoreKey, type ScoreResult } from './types'

/**
 * 判断プロセス点（v0）。**点の計算はこのファイルの1か所だけ**（PLAN-phase1.md・オーナー承認 2026-11-07）。
 *
 * 点を付けるのは「判断に使った材料と過程」だけ。買った銘柄・買値・売値・損益は入力の型（ScoreInput）に無い。
 * 同じ文には常に同じ点（I/O・時計・乱数を持たない）。
 *
 * 配点（SCORE_WEIGHTS。合計 100）:
 *  - 根拠の具体性 30 … 【見立て】に単位つきの数字があり、かつ会社の数字を理由にした文（materialsOf の company）もある＝30。片方＝15。無し＝0
 *  - 降りる条件 25 … exitRuleKind が数値の種類（pricePct / priceValue、数字つきの company・combined）＝25。文だけ＝12。空・「決めていなかった」＝0
 *  - 予定の期間 15 … 【降りる条件】か【見立て】から parsePlannedHold で読めた＝15（lib/review/habits/catalogue.ts の K9 と同じ読み方）
 *  - 材料が2種類以上 15 … materialsOf が2種類以上＝15
 *  - 【注目】 15 … 書いてある＝15。**過去の取引を入れる画面にはこの欄が無い**ので、source が past の記録では分母から外す（85点満点を100点に換算）
 *
 * 見出しの無い古い記録（旧形式・理由なし）は点を付けない（total: null）。書いていないことを責めないため、件数だけ数える。
 * 元の指示書にあった「逆のシナリオ 20点」は、いまの入力欄に無いので作らず、残りに配り直した（PLAN D1。架空の値で埋めない＝原則9）。
 *
 * 検査: scripts/check-review-report.ts。scripts/check-review.ts (1) は lib/review/report/** をこの理由で対象外にしている。
 */

export const SCORE_WEIGHTS: Readonly<Record<ScoreKey, number>> = {
  specificity: 30,
  exitRule: 25,
  plannedHold: 15,
  materialBreadth: 15,
  catalyst: 15,
}

/** 根拠の具体性で、数字と会社の事実のどちらか片方しか無いときの点 */
export const SPECIFICITY_HALF = 15
/** 降りる条件が、数字の無い文だけのときの点 */
export const EXIT_RULE_TEXT_ONLY = 12
/** 4マスの段（判断プロセス点 60点以上／未満）を分ける線。この値以上が上の段 */
export const PROCESS_THRESHOLD = 60

// ── 書いた欄を読む ─────────────────────────────────────────────────────────────

/** 買う前に書いた3つの欄。無い欄は空文字 */
export interface EntryFields {
  thesis: string
  catalyst: string
  exitRule: string
}

/** 見出し付きの文を欄に分ける。見出しが1つも無い（旧形式・理由なし）なら null */
export function entryFields(entryReason: string | null | undefined): EntryFields | null {
  if (!entryReason) return null
  const sections = parseReason(entryReason)
  if (!sections.some(s => s.label !== null)) return null
  const m = new Map<string, string>()
  for (const s of sections) if (s.label !== null) m.set(s.label, s.value.trim())
  return { thesis: m.get('見立て') ?? '', catalyst: m.get('注目') ?? '', exitRule: m.get('降りる条件') ?? '' }
}

/**
 * 単位つきの数字（「+18%」「1,200円」「$150」「3期」「2割」「半年」は含めない＝数字が無い）。
 * 西暦（「2026年」）は事実の数字ではないので数えない。表記は NFKC でならす（「１５％」も同じ）。
 */
const UNIT_AFTER =
  /^(?:%|円|ドル|ユーロ|倍|割|兆|億|万|千|年|か月|ヶ月|カ月|箇月|週間|週|日|株|人|店舗|店|台|件|社|か国|カ国|ヵ国|ポイント|pt|bp|期|四半期|回|トン|kg|km|GB|TB)/i

export function hasUnitNumber(text: string): boolean {
  const t = (text ?? '').normalize('NFKC')
  if (/[$¥€]\s*\d/.test(t)) return true
  const re = /\d[\d,]*(?:\.\d+)?/g
  let m: RegExpExecArray | null
  while ((m = re.exec(t)) !== null) {
    const after = t.slice(m.index + m[0].length)
    const u = UNIT_AFTER.exec(after)?.[0]
    if (!u) continue
    // 「2026年」のような西暦は数えない（4桁の整数＋年）
    if (u === '年' && /^(?:19|20)\d{2}$/.test(m[0])) continue
    return true
  }
  return false
}

/** 降りる条件の書き方の段階: 数字で線が引ける／文だけ／無し */
export type ExitRuleLevel = 'numeric' | 'text' | 'none'

export function exitRuleLevel(exitRule: string | null | undefined): ExitRuleLevel {
  if (isNoRule(exitRule)) return 'none'
  const k = exitRuleKind(exitRule)
  if (k === 'pricePct' || k === 'priceValue') return 'numeric'
  if ((k === 'company' || k === 'combined') && /\d/.test((exitRule ?? '').normalize('NFKC'))) return 'numeric'
  // period（「3年は持つ」）・other・数字の無い company は「文だけ」
  return 'text'
}

/** 予定の期間。【降りる条件】→【見立て】の順に読む（catalogue.ts の K9 と同じ） */
export function plannedHoldOf(f: EntryFields): PlannedHold | null {
  return parsePlannedHold(isNoRule(f.exitRule) ? null : f.exitRule) ?? parsePlannedHold(f.thesis)
}

/** 見立てに当たった材料（空の見立ては空配列） */
export function materialsOfThesis(thesis: string): MaterialKind[] {
  return thesis ? materialsOf(thesis) : []
}

/** 【注目】の欄があるのは練習（/trade）の記録だけ */
export function hasCatalystField(source: ScoreInput['source']): boolean {
  return source === 'practice'
}

// ── 点 ───────────────────────────────────────────────────────────────────────

function item(key: ScoreKey, earned: number, applicable = true): ScoreItem {
  return { key, earned: applicable ? earned : 0, max: SCORE_WEIGHTS[key], applicable }
}

export function scoreRecord(input: ScoreInput): ScoreResult {
  const f = entryFields(input.entryReason)
  if (!f) {
    // 見出しの無い記録: 点を付けない。項目はすべて「対象外」で返す（画面が形を変えずに「点なし」と出せるように）
    return { total: null, items: SCORE_KEYS.map(key => item(key, 0, false)) }
  }

  const materials = materialsOfThesis(f.thesis)

  const unit = hasUnitNumber(f.thesis)
  const companyFact = materials.includes('company')
  const specificity = unit && companyFact ? SCORE_WEIGHTS.specificity : unit || companyFact ? SPECIFICITY_HALF : 0

  const level = exitRuleLevel(f.exitRule)
  const exitRule = level === 'numeric' ? SCORE_WEIGHTS.exitRule : level === 'text' ? EXIT_RULE_TEXT_ONLY : 0

  const plannedHold = plannedHoldOf(f) ? SCORE_WEIGHTS.plannedHold : 0
  const materialBreadth = materials.length >= 2 ? SCORE_WEIGHTS.materialBreadth : 0

  const catalystApplicable = hasCatalystField(input.source)
  const catalyst = catalystApplicable && f.catalyst ? SCORE_WEIGHTS.catalyst : 0

  const items: ScoreItem[] = [
    item('specificity', specificity),
    item('exitRule', exitRule),
    item('plannedHold', plannedHold),
    item('materialBreadth', materialBreadth),
    item('catalyst', catalyst, catalystApplicable),
  ]

  const denominator = items.filter(i => i.applicable).reduce((s, i) => s + i.max, 0)
  const earned = items.reduce((s, i) => s + i.earned, 0)
  // 入力欄に無い項目は分母から外して 100 点に換算する（past は 85 → 100）
  const total = denominator > 0 ? Math.round((earned / denominator) * 100) : null
  return { total, items }
}
