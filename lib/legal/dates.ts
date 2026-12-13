/**
 * /privacy（プライバシーポリシー）と /terms（利用規約）の日付（2026-10-25 新設）。
 * 日付はここ1か所だけに置く（ページに手書きしない）。
 *
 *  - まだ公開していないので null。null の間は画面に文案の穴「【要オーナー記入：公開日】」をそのまま出す。
 *  - 公開する日に 'YYYY-MM-DD' の文字列を入れる。改定したら *_REVISED_AT を書き換える。
 *  - **公開の日に *_ESTABLISHED_AT（制定日）と *_REVISED_AT（最終改定日）の両方を入れる**（初版は同じ日）。
 *    改定したら *_REVISED_AT だけを書き換える。値は 'YYYY-MM-DD' の形だけ。
 *    REVISED だけ入れて ESTABLISHED を null のままにすると scripts/check-legal-pages.ts が落ちる
 *    （legalDateLine の「null なら最終改定日と同じ」は表示の保険で、頼らない）。
 *  - 検査: scripts/check-legal-pages.ts（`--ship` で【 】が残っていれば落とす）
 */

export type LegalDate = string | null

/** プライバシーポリシーの最終改定日 */
export const PRIVACY_REVISED_AT: LegalDate = '2026-12-04'
/** 利用規約の最終改定日（2026-12-18: 第2条2項を改めた＝出荷S1「残高をなくす」。制定日は変えない） */
export const TERMS_REVISED_AT: LegalDate = '2026-12-18'
/** 制定日（公開の日に REVISED_AT と一緒に入れる。以後は変えない） */
export const PRIVACY_ESTABLISHED_AT: LegalDate = '2026-12-04'
export const TERMS_ESTABLISHED_AT: LegalDate = '2026-12-04'

/** 未記入の日付の表示（文案の穴そのまま） */
export const DATE_PLACEHOLDER = '【要オーナー記入：公開日】'

/** 'YYYY-MM-DD' を「YYYY年M月D日」に */
function formatDate(d: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d)
  if (!m) return d
  return `${Number(m[1])}年${Number(m[2])}月${Number(m[3])}日`
}

/** h1 直下の1行「制定日: …　最終改定日: …」。どちらも未記入なら文案の行そのまま */
export function legalDateLine(revised: LegalDate, established: LegalDate): string {
  if (revised === null) return `制定日: ${DATE_PLACEHOLDER}　最終改定日: 【同上】`
  return `制定日: ${formatDate(established ?? revised)}　最終改定日: ${formatDate(revised)}`
}
