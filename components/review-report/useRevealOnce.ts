'use client'

import { useEffect, useState } from 'react'

/**
 * 画面に入ったら1回だけ true になる（「振り返りのレポート」の図の、形の変化のきっかけ。Phase 1・2026-11-07）。
 *
 * **IntersectionObserver（要素が画面に入ったかを見る仕組み）を使うのはこのファイルだけ**
 * （DESIGN.md §5-6 の例外・DECISIONS 2026-11-07。scripts/check-review-report.ts (10) が他のファイルに無いことを見る）。
 *
 *  - 1回発火したら unobserve／disconnect する（監視を続けない。スクロールに連動して動かさない＝§5-6 の禁止）
 *  - prefers-reduced-motion（端末の「動きを減らす」設定）なら、効果の中で即 true。図の側は motion-reduce: のクラスで
 *    最終状態に固定してあるので、JS が走る前から静止した最終形で見える（R4・§5-6「reduced-motion は最終状態で静止」）
 *  - IntersectionObserver が無い環境でも true にして、形が隠れたままにならない
 *  - SSR では false のまま（サーバーと最初の描画を一致させる）。**文字は revealed に依らず最初から表示する**
 *    （opacity 0 で待たせない）。revealed が変えるのは棒の scale・線の stroke-dashoffset・レーダーの形だけ
 *  - ref は callback ref（要素を state で持つ）。図が最初は return null で要素を描かず、あとで描いたときにも監視を始められる
 *    （useRef だと最初の効果が null を見て終わり、あとから描いた図が隠れた形のまま残る。2026-11-08 reviewer S4）
 */
export function useRevealOnce<T extends Element>(): { ref: (node: T | null) => void; revealed: boolean } {
  const [el, setEl] = useState<T | null>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    if (!el || revealed) return
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      // 動きを減らす設定・観測できない環境: 待たずに最終状態へ
      // （効果の本体で同期に setState しない＝react-hooks/set-state-in-effect。マイクロタスクで1回だけ）
      let alive = true
      queueMicrotask(() => {
        if (alive) setRevealed(true)
      })
      return () => {
        alive = false
      }
    }
    const io = new IntersectionObserver(
      entries => {
        if (!entries.some(e => e.isIntersecting)) return
        setRevealed(true)
        io.unobserve(el)
        io.disconnect()
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [el, revealed])

  return { ref: setEl, revealed }
}

/** 端末の「動きを減らす」設定。SSR では false */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** 形の変化のイージングと時間（DESIGN.md §5-6 の入場と同じ曲線・900ms 以内）。class の文字列は Tailwind が走査できるよう1か所に */
export const SHAPE_TRANSITION = 'duration-[900ms] ease-[cubic-bezier(.2,.75,.2,1)] motion-reduce:transition-none'
