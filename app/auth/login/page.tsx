'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { safeNextPath } from '@/lib/auth/next-path'
import { SHOW_AI_WATCH } from '@/lib/features'

function LoginForm() {
  const searchParams = useSearchParams()
  const errorMsg = searchParams.get('error')
  // 「やる」「振り返る」の途中で来た人を、ログイン後に元の場所へ返すための戻り先。
  // ここでも検証はするが、最終判断は /auth/callback 側（URLは手で書けるため）。
  const next = safeNextPath(searchParams.get('next'))

  const signInWithGoogle = async () => {
    const supabase = createClient()
    const callback = new URL('/auth/callback', window.location.origin)
    if (next) callback.searchParams.set('next', next)
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: callback.toString() },
    })
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="bg-panel border border-border rounded-2xl p-8 w-full max-w-sm text-center">
        {/* 絵文字＋文字の代わりにロゴ。サイト名は alt として h1 に残す。
            S-D1（2026-11-16）で地を黒 #000000 に切り替えたので、ヘッダーと同じ暗い地用の public/logo-night.svg
            （文字 #EEF1F5・地の上 18.54。明るい地用の logo.svg は削除せず残す） */}
        <h1 className="flex justify-center mb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-night.svg" alt="InvestSim" width={184} height={36} className="h-9 w-auto" />
        </h1>
        <p className="text-muted text-sm mb-6">
          ログインすると、売買と判断の記録が
          <br />
          あなたのアカウントに残ります
        </p>

        {/* 認証の失敗＝「入力の誤り・操作の失敗」なので --danger の役割の内（DESIGN.md §5-1）。
            既製色（text-red-700 / bg-red-50 / border-red-200）は暗い地で白い箱になるので、SV1a でトークンに。
            文字は 12px 以上（§5-2）、役割は role="alert"（3c-2 と同じ形） */}
        {errorMsg && (
          <div role="alert" className="mb-4 text-caption text-danger bg-danger-tint rounded-field px-3 py-2">
            {errorMsg === 'auth_failed' ? '認証に失敗しました。もう一度お試しください。' : decodeURIComponent(errorMsg)}
          </div>
        )}

        <button
          onClick={signInWithGoogle}
          className="w-full flex items-center justify-center gap-3 bg-card text-ink border border-border font-medium py-3 px-4 rounded-xl hover:bg-surface transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Googleでログイン
        </button>

        {/* 規約への同意の1文（2026-10-25・legal-compliance 文案 §3・民法548条の2第1項・E33）。
            ボタンの直下に常時（出し分けない）・12px 以上（text-small）・--muted より薄くしない。検査: scripts/check-legal-pages.ts (6) */}
        <p className="text-small text-ink-2 mt-3 leading-relaxed">
          ログインすると、<Link href="/terms" className="text-brand underline">利用規約</Link>と<Link href="/privacy" className="text-brand underline">プライバシーポリシー</Link>に同意したものとします。
        </p>

        {/* 「見るだけOK・保存はログイン」の方針をここでも明示する。
            旧文言は削除済みのスクリーナー機能を指していた。
            「AIの判断を読む」（/watch）は lib/features.ts の SHOW_AI_WATCH で出し分ける（/review と同じ形。2026-10-09「いったん全面的に隠す」） */}
        <p className="text-muted text-xs mt-4 leading-relaxed">
          {SHOW_AI_WATCH ? '「AIの判断を読む」「くらべる」' : '「くらべる」'}はログインなしで使えます。
          {next && (
            <>
              <br />
              ログイン後は元のページに戻ります。
            </>
          )}
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
