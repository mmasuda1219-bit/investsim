import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
// 日本語フォント（Noto Sans JP・可変ウェイト）。
// `next/font/google` はビルド時にGoogleのCDNへ取りに行くため、過去に ETIMEDOUT で
// ビルドが不安定になった実績がある（DECISIONS.md 2026-07-08。そのため Geist は
// セルフホストの `geist` パッケージに置換済み）。同じ轍を踏まないよう、日本語も
// 同じ方針＝npmで配られるセルフホストのフォントパッケージを使い、ビルド時の外部
// フェッチをゼロにする。unicode-range で124サブセットに分割されているので、
// ブラウザは実際に描画する文字分のwoff2だけを取りに行く。
import '@fontsource-variable/noto-sans-jp'
import './globals.css'
import Link from 'next/link'
import { SiteNav } from '@/components/SiteNav'
import { SHOW_AI_WATCH } from '@/lib/features'

// 「AI自動売買」は (1) 実決済と誤読されうる (2) 助言性を帯びる、の2点で
// legal-compliance の懸念があり、原則11の転換（ゴールは人間の投資スキル向上）
// 後の実態とも合わないため改称した。
const SITE_NAME = 'InvestSim'
const SITE_TITLE = 'InvestSim — 投資判断の練習場'
// 2026-09-25 S1c: 名人（著名投資家）を画面から隠している間は、検索結果と OGP に出るこの1文にも出さない。
// 「無料」「リスクゼロ」「上手くなる」は書かない（legal-compliance 2026-09-25・DESIGN.md §7）。
const SITE_DESC =
  '買う理由を書いて残し、あとで実際の株価と読み返す練習場。仮想資金で、実際のお金は1円も動きません。'

export const metadata: Metadata = {
  // OG画像などの相対URLを絶対URLへ解決するために必須。
  metadataBase: new URL('https://investsim-nine.vercel.app'),
  title: SITE_TITLE,
  description: SITE_DESC,
  applicationName: SITE_NAME,
  // og:image / twitter:image は app/opengraph-image.png のファイル規約から
  // Next.js が自動生成する（ここで images を重複指定しない）。
  openGraph: {
    type: 'website',
    locale: 'ja_JP',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESC,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESC,
  },
}

// colorScheme は 'dark' を明示する（S-D1・2026-11-16。地を黒 #000000 に切り替えた。DECISIONS.md 2026-11-14）。
// 端末の設定に追随させると、端末がライトモードのときに iOS Safari が select / input[type=number] を
// 白で描画し、黒い地の上に白い入力欄だけが浮く（L1 の明るい地で起きた事故の裏返し）。
// Windows のスクロールバー・iOS の引っぱり戻しの地もこの宣言で暗くなる。
// globals.css の `:root { color-scheme: dark }` と同じ値にそろえること（<meta> と CSS の両方が要る）。
// themeColor はモバイルのアドレスバー色。ページの地（--bg）と揃える。明暗の切り替えは作らない（DESIGN.md §9）。
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#000000',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}>
      {/* ハードコードの色（bg-background / text-ink 等）は globals.css のトークンを
          上書きしてしまい、トークンを差し替えても画面に反映されなかった。
          トークン側のユーティリティに寄せてあるので、明るい地→暗い地の転換（SV1a・2026-09-25）も、
          暗い地→明るい地への復帰（L1・2026-10-12）も、黒の地への切り替え（S-D1・2026-11-16）も
          globals.css の :root を差し替えるだけで追随した。 */}
      <body className="min-h-full flex flex-col bg-background text-ink">
        <SiteNav />
        {/* max-w が無いと大画面で本文が1行90文字まで伸びて読めない。
            スマホの下部ナビ（SiteNav の fixed・h-14）に隠れないための pb-20 は、下のフッターへ移した。 */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5">
          {children}
        </main>
        {/* フッターの枠（DESIGN.md §4-2 R10「全ページ共通」・legal-compliance 2026-09-25）。
            S1c ではトップ（app/(night)/layout.tsx）だけに置いていたのを、SV1a で全ページに。
            /privacy・/terms はページができたので Link（2026-10-25）。運営者情報・お問い合わせは連絡先が埋まるまで文字のまま（「準備中」）。
            連絡先が埋まったら /privacy#operator への Link に替える。
            <main> の外の <footer> なので、支援技術には contentinfo（ページ情報の目印）として伝わる。

            /watch への常設リンク（S1「3段の道」・DECISIONS.md 2026-09-29）: ナビの段から外した /watch（AIの判断）へ、
            全ページから到達できる唯一の固定導線。lib/features.ts の SHOW_AI_WATCH（2026-10-09 オーナー指示「いったん全面的に隠す」）
            に連動する**二択**: true なら**無条件で1本**（ログイン状態・流入元・記録の有無で出し分けない。
            session / cookies / headers / 三項 / && をこの中に入れない）、false なら出さない（画面も 404）。
            その中間＝ログインした人にだけ見せる形は作らない（監督指針 VII-3-1(2)②）。scripts/check-watch-reachable.ts が
            同じ定数を読んで両方の規則を機械で見る。SHOW_AI_WATCH && の1つだけが許された分岐。
            「無料」はサイトでここ1か所だけ・打消し（将来、有料の機能を作る可能性）とセット（legal-compliance 2026-09-28・DESIGN.md §7）。 */}
        <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-20 md:pb-5">
          {/* 本文との境目は 1px の線ではなく空白で分ける（L2・2026-10-14 決定(2)③。design-taste-frontend「細い線を使わない」）。
              フッターの中身（無料の1文・運営者行・/watch の常設リンクの規則）は変えていない。 */}
          <div className="mt-16 space-y-2">
            {SHOW_AI_WATCH && (
              <p className="text-small">
                <Link href="/watch" className="text-brand hover:underline">AIの判断を読む（ログイン不要）</Link>
              </p>
            )}
            {/* 利用規約の改定の告知（出荷N・2026-12-11。文の正は docs/design/no-cash-jp-2026-12-10/LEGAL.md）。
                誰にでも同じ1行を出す（出し分けない）。2026-12-18 の出荷S1 で外す。検査: scripts/check-legal-pages.ts (14) */}
            <p className="text-small text-muted">
              2026年12月18日に利用規約の第2条を改めます。 <Link href="/terms" className="text-brand hover:underline">お知らせを読む</Link>
            </p>
            <p className="text-small text-muted">
              現在は無料で公開しています。将来、有料の機能を作る可能性があります。
            </p>
            <p className="text-small text-muted">
              InvestSim ／ 運営者情報・お問い合わせ（準備中） ／ <Link href="/privacy" className="text-brand hover:underline">プライバシーポリシー</Link> ／ <Link href="/terms" className="text-brand hover:underline">利用規約</Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  )
}
