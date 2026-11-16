'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { StockSearch } from './StockSearch'
import { AuthMenu } from './AuthMenu'

/**
 * 3段（書く→くらべる→振り返り＝**1件の記録が育つ順**: 自分で書く → AIの記録と見くらべる → 20営業日ほど後に読み返す）。
 * 順序を入れ替えないこと。心臓は `/trade`（COMPANY.md 原則12。「心臓は `/trade`」は 2026-09-11 から維持）。
 * 2026-11-07 オーナー決定（DECISIONS 同日 D5・S-L2 を 2026-11-12 に実施）で、2026-10-19 の4段（学ぶ→くらべる→書く→振り返り）から
 * 「学ぶ」（/study）を段から外した。**作ったものは消さず、見せないだけ**（lib/features.ts の SHOW_LAB_9983=false で /study は 404・
 * sitemap からも消える）。段の定義は下の STUDY_STAGE に退避してある。
 * **段のラベルに番号を付けない**（2026-10-19 に全廃。順番は並び順と呼び名の語そのもので示す。DESIGN.md §6-7）。
 * `/watch`（AIの判断）は段に置かず、「くらべる」の中と全ページ共通フッターの常設リンク（app/layout.tsx）から到達させる
 * （公開か全面非表示かの二択・ログイン必須にしない法務の不変条件・DECISIONS.md 2026-09-29／2026-10-09。
 * 検査は scripts/check-watch-reachable.ts）。
 * hint（説明文）に「名人」の語を出さない（DECISIONS 2026-09-24 決定(2)。名人を隠している間、無いものを約束しない）。
 *
 * **この `NAV` が呼び名（label）・行き先（href）・順序の唯一の出所**。label・href・順序は
 * scripts/check-features.ts・check-theme.ts が固定している。
 * 他の画面から呼び名や説明文を参照するときは、**添字（NAV[0] など）ではなく下の labelOf()・hintOf() で路から引く**
 * （添字で読むと並びを変えた日に文が黙って嘘になる。2026-10-19 に3段→4段で実際に起きかけた。2026-11-12 の4段→3段でも並びが変わった）。
 */
export const NAV = [
  { href: '/trade',  label: '書く',     hint: 'なぜ買うのか・どうなったらやめるのかを書く' },
  // hint は「いまある機能」を書く（S1 レビュー W2）。この文はホームの一覧に本文として出るので、
  // S3 で作る「自分のメモとAIのメモを並べる」を先に約束しない（DECISIONS.md 2026-09-29 決定(3)）。
  { href: '/learn',  label: 'くらべる', hint: '条件を決めて過去のデータに当て、AIの分析を読む' },
  { href: '/review', label: '振り返り', hint: '書いた理由と、その後の株価を並べる' },
] as const

/**
 * 段から外した「学ぶ」（S-L2・2026-11-07 オーナー決定 D5）。**NAV には入れない**（ナビにも下部ナビにも出ない）。
 * 消さずに残すのは、戻す日に呼び名と説明文を作り直さないため。読むのはホームの学ぶ節（app/(night)/page.tsx の
 * {SHOW_LAB_9983 && ( の内側＝いまは描画されない）だけ。
 * 戻すときは lib/features.ts の SHOW_LAB_9983 の注釈の手順（定数を true・この1本を NAV に戻す・検査の期待値を戻す）。
 * 戻す位置（何段目か）はそのときにオーナーが決める（2026-10-19 は1段目だった）。
 */
export const STUDY_STAGE = { href: '/study', label: '学ぶ', hint: '1社の決算を題材に、見る・つなげる・書く・添削の練習をする' } as const

type NavHref = (typeof NAV)[number]['href']

/** 路から段の呼び名を引く。見つからなければ投げる（綴り間違いを黙って空文字にしない） */
export function labelOf(href: NavHref): string {
  const e = NAV.find(n => n.href === href)
  if (!e) throw new Error(`labelOf: ${href} は NAV にありません`)
  return e.label
}

/** 路から段の説明文を引く。見つからなければ投げる */
export function hintOf(href: NavHref): string {
  const e = NAV.find(n => n.href === href)
  if (!e) throw new Error(`hintOf: ${href} は NAV にありません`)
  return e.hint
}

/** 現在地の判定。'/' は全パスの接頭辞になってしまうので startsWith を使わない。 */
function isActive(path: string, href: string) {
  return path === href || path.startsWith(href + '/')
}

export function SiteNav() {
  const path = usePathname()
  // 見た目の土台は :root 一本（DESIGN.md §9）。S1a のあいだ `/` にいるときだけ data-theme="night" を付けて
  // ロゴを出し分けていた分岐は SV1a（2026-09-25）で撤去済み。S-D1（2026-11-16）で地を黒 #000000 に切り替えたので、
  // 全ページで暗い地用のロゴ（public/logo-night.svg / logo-mark-night.svg。文字 #EEF1F5 は地の上 18.54）を使う。
  // 明るい地用の元ファイル（logo.svg / logo-mark.svg）は削除せず残す（戻すときのため）。

  // 先頭（scrollY 0）にいるかどうか。黒の地では影が見えないので、帯の境目はスクロールされているときだけ
  // 1px の --border の下線で作り、先頭では透明にする（S-D1・SPEC §2-D 3。L2 の「影で境目」を黒の地用に読み替え）
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      {/* bg-background（= --bg・黒）の帯。地と同じ色なので、帯と本文の境目は 1px の下線で作る。
          S-D1（2026-11-16・SPEC §2-D 3）: 黒の地では影（L2・2026-10-14 の「スクロール時だけ控えめな1枚」）が見えないので、
          スクロールされているときだけ border-border の下線、先頭にいるときは border-transparent（線の有無で高さが変わらないよう
          常に border-b を持つ）。すりガラス（背景のぼかし）は L2 で落としたまま戻さない（R11・SPEC §2-G 12）。 */}
      <header className={`sticky top-0 z-40 bg-background border-b transition-colors duration-150 ${scrolled ? 'border-border' : 'border-transparent'}`}>
        <div className="max-w-screen-2xl mx-auto px-4 py-2.5 flex items-center gap-4">
          {/* ロゴ（2026-09-11 オーナー提供のデザインをベクター化した public/logo.svg が元。黒の地では色だけ差し替えた
              *-night.svg＝文字 #EEF1F5（地の上 18.54）・マークの始点 #2566B2（3.62・図形 3:1）・#0B8C8E（5.16））。
              スマホ幅はマークだけにする。ヘッダには検索とログインも並ぶので、文字まで入れると
              390px で横にはみ出す（2bd216a と同種の事故）。 */}
          <Link href="/" className="shrink-0 flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-night.svg" alt="InvestSim" width={143} height={28} className="hidden sm:block h-7 w-auto" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark-night.svg" alt="InvestSim" width={25} height={28} className="sm:hidden h-7 w-auto" />
          </Link>

          {/* スマホでは下部ナビに任せるので隠す */}
          <nav className="hidden md:flex items-center gap-0.5">
            {NAV.map(({ href, label, hint }) => {
              const active = isActive(path, href)
              return (
                <Link
                  key={href}
                  href={href}
                  title={hint}
                  aria-current={active ? 'page' : undefined}
                  // 段のリンク（SPEC §2-D 3）: ふだんは --ink-2 でホバーで --ink（地の上で bg-surface のホバーは差 1.04 で見えないので
                  // 文字の明るさで示す）。現在地は丸い下地 --brand-tint＋--ink＋太字（font-medium は外した。太さは 400/600 の2段）
                  className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-brand-tint text-ink font-semibold'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {/* 「● 運用中」の常時点灯は撤去（DESIGN.md §6-7: 状態表示は実際にその
                      状態のときだけ出す。自動tickは1日3回までで、常に運用中ではない）。 */}
                  {label}
                </Link>
              )
            })}
          </nav>

          {/* shrink-0 だと検索ボックス（max-w-lg=512px）が縮まず、ログインボタンが
              加わったスマホ幅で右にはみ出して全ページに横スクロールが出る。
              グループ側を縮められるようにし、検索ボックスに幅を譲らせる。
              ログインボタン側は AuthMenu が shrink-0 で自分の幅を守る。 */}
          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2">
            <StockSearch />
            <AuthMenu />
          </div>
        </div>
      </header>

      <BottomNav path={path} />
    </>
  )
}

/**
 * スマホ用の下部ナビ。主機能の往復が多く片手操作になるため、上部タブではなく
 * 親指の届く位置に置く。アイコンのみは初心者に通じないのでラベルは必須。
 * スクロールで隠さない（監視中にナビが消えるのは不安を生む）。
 */
function BottomNav({ path }: { path: string }) {
  // 下部ナビは常に内容の上に浮いている（fixed）。黒の地では影が見えないので、境目は 1px の --border の上線（S-D1・SPEC §2-D 3。
  // L2・2026-10-14 の「上向きの控えめな影」を黒の地用に読み替え）
  return (
    <nav
      aria-label="メインナビゲーション"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-3 bg-background border-t border-border pb-[env(safe-area-inset-bottom)]"
    >
      {NAV.map(({ href, label, hint }) => {
        const active = isActive(path, href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            // gap は置かない（段の番号を全廃して並ぶのは呼び名1つだけ。sr-only の説明文は position:absolute で
            // flex の流れから外れるので、gap-0.5 は何にも効いていなかった＝2026-10-20 レビュー S6）
            className={`flex flex-col items-center justify-center h-14 text-xs leading-tight transition-colors ${
              // 現在地は --brand（旧 emerald は 2026-09-11 以前のブランド色の残り。DESIGN.md §10 P1）。他は --ink-2（S-D1・SPEC §2-D 3）
              active ? 'text-brand font-semibold' : 'text-ink-2'
            }`}
          >
            {/* 段の番号（{i + 1}）は 2026-10-19 に全廃した（DESIGN.md §6-7・§10-00。ホームが L2 で番号を
                落としていて規則が割れていたのを、4段にするこの機会に全画面でそろえた）。
                呼び名だけを置く（最長「くらべる」4文字。4列のとき 390px で折り返さないことを実測。2026-11-12 から3列） */}
            <span>{label}</span>
            <span className="sr-only">{hint}</span>
          </Link>
        )
      })}
    </nav>
  )
}
