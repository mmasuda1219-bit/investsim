'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { STUDY_STAGE, hintOf, labelOf } from '@/components/SiteNav'
import { Disclaimer } from '@/components/ui/Disclaimer'
import { AnswerCheckCard } from '@/components/AnswerCheckCard'
import { MIN_ELAPSED_BUSINESS_DAYS } from '@/lib/entry/answer-examples'
import { SHOW_AI_WATCH, SHOW_LAB_9983 } from '@/lib/features'
import { LAB_9983, fyLabel } from '@/lib/lab/9983'
import { formatSignedPercent } from '@/lib/lab/money'
import { signWord } from '@/lib/lab/display'
import { FIXED_COMPANY_NOTE } from '@/lib/lab/fixed-note'
import { QUADRANT_NAME_NOTE } from '@/lib/review/report/text'
import { ACTION_LABEL, NOTE_AI, type HomeExample } from '@/components/entry/fragments'
import {
  BACKFILL_LINK, FAQ_H2, FAQ_Q1, FAQ_Q2, FAQ_Q3, FAQ_Q4, HERO_H1_LINES, HERO_SUPPORT, HOW_BODY, HOW_H2_LINES,
  LOGIN_NOTE, NOT_H2, NOT_ITEMS, PRIMARY_BUTTON, START_H2, WHO_ITEMS,
} from '@/lib/entry/home-text'
import s from '@/components/entry/home.module.css'

/**
 * トップページ＝入口画面。黒の地・オーナーの手本（Claude Design・docs/design/home-2026-11-14/Main.dc.html）で作り直した
 * S-D2a 版（2026-11-16・DECISIONS.md 2026-11-14）。それまでの正（Steep の様式・2026-10-25）から替えた。
 * 文言の正は lib/entry/home-text.ts（legal-compliance の LEGAL.md §3 を通した文だけ）。見た目の正は SPEC.md §2-B・§2-C と
 * components/entry/home.module.css。:root の22トークンには触らない。
 *
 * 構成（上から順に。SPEC §2-C）:
 *   header … 共通 SiteNav（ホーム専用の帯・「無料で始める」は置かない）
 *   hero   … 光の玉（.heroGlow の疑似要素。中は h1 だけ）→ 支えの1文 → 1円の行（法務・玉の外・入場なし）→ 主ボタン（/trade）
 *            → ログインの文 → 文字リンク（/review/backfill）
 *   who    … 見出しなし・3枚のカード
 *   [S-D2b: memo（判断メモの記入例・架空）→ axes（点が付く5つのこと）→ process（4マス）→ review（棒）を、ここ（who と how の間）に
 *            足す。点を使う節は legal-compliance の判定の後（PLAN §2）。文言は home-text.ts に、数と語は lib/review/report の定数から]
 *   how    … h2「1件の記録が、3つの段で育つ。」→ <ol aria-label="このサイトの3つの段">（書く → くらべる → 振り返り＝ナビの NAV と同じ順。
 *            見出しは labelOf(href)・主張は hintOf(href)・番号の文字は出さない）。学ぶ節は {SHOW_LAB_9983 && ( の内側に残す（描画しない）
 *   AI の実例 … how の下 96px の独立区画（data-section="ai-examples"）。PICK_NOTE → AnswerCheckCard×2（実データ・3状態）→ NOTE_AI。
 *            見出しなし。点・4マスの札を付けない（LEGAL §2-3）。4マス（S-D2b・process）とは how を挟んで離す（§2-4）
 *   not    … h2「やらないこと。」→ 枠だけのカード3枚
 *   faq    … <dl> で全部見せる（<details> にしない＝R7）。Q4 は /privacy の文を一字も変えずに写し、/privacy へリンク
 *   start  … 光の玉（.startGlow の中は h2 だけ）→ 主ボタン → ログインの文 → 文字リンク
 *   免責   … <Disclaimer part="general" />（共通部品・地の上・start の玉の外・畳まない）。その下は共通フッター（app/layout.tsx）
 *
 * 守っていること:
 *  - AIの判断は **保存済みデータの読み出しだけ**（GET /api/entry/examples の1本。AI推論は走らせない）。候補が無ければ出さない。架空で埋めない（原則9）
 *  - 取得の状態は loading / ready / empty / error の4つ（DESIGN §6-12）。**失敗を「無い」と見せない**（error は文で出す）
 *  - ログイン状態・記録の有無・時刻・流入元で並び・中身を変えない（法務 2026-09-25 C3〜C5。localStorage・cookie・useSearchParams を使わない）
 *  - ヒーローに騰落率を置かない（R3）。/stocks/ へリンクしない。学ぶ節の数字は lib/lab/9983.ts からだけ
 *  - 法務の注記（1円の行・PICK_NOTE・NOTE_AI・QUADRANT_NAME_NOTE・DISCLAIMER_TEXT）は一字も変えず・畳まず・薄めず・13px 未満にしない・
 *    光の玉と半透明の面の上に置かない・入場の動きに入れない（LEGAL §4・論点7）
 *  - 書かない語は lib/entry/home-text.ts の注釈と scripts/check-entry.ts。「過去の似た場面では」は SHOW_SIMILAR_SCENES が true になるまで書かない
 *  - 動きは h1 の入場（rise）だけ。光の玉は静止。スクロールで後から現れる演出は置かない（DESIGN §5-6）
 * 検査: scripts/check-entry.ts（構成・法務・見た目の値）・check-answer-examples.ts（選び方）・check-theme.ts（目印）・check-headings.ts
 */

/** 応答: 実例あり { examples: { up, down } }／実例なし { examples: null }（正常）。失敗は HTTP 502 */
interface ExamplesBody {
  examples: { up: HomeExample; down: HomeExample } | null
}

function isBar(v: unknown): v is HomeExample['bars'][number] {
  if (v == null || typeof v !== 'object') return false
  const b = v as Record<string, unknown>
  return typeof b.t === 'string' && typeof b.close === 'number'
}
/** 実例1件の形。壊れた要素を ready にしない */
function isExample(v: unknown): v is HomeExample {
  if (v == null || typeof v !== 'object') return false
  const e = v as Record<string, unknown>
  return typeof e.symbol === 'string' && typeof e.decidedAt === 'string' && typeof e.reasoning === 'string'
    && typeof e.changePct === 'number' && typeof e.elapsedBusinessDays === 'number'
    && typeof e.baseAsOf === 'string' && typeof e.priceAsOf === 'string' && typeof e.source === 'string'
    && typeof e.action === 'string' && e.action in ACTION_LABEL
    && Array.isArray(e.bars) && e.bars.every(isBar)
}
/** 応答の形を確かめる。形が違えば失敗（error）として扱い、「まだ無い」にも ready にも倒さない */
function isExamplesBody(v: unknown): v is ExamplesBody {
  if (v == null || typeof v !== 'object' || Array.isArray(v)) return false
  const o = v as Record<string, unknown>
  if (o.examples === null) return true
  if (o.examples == null || typeof o.examples !== 'object') return false
  const ex = o.examples as Record<string, unknown>
  return isExample(ex.up) && isExample(ex.down)
}

// 取得の打ち切り。スマホの弱い回線で応答が返らないとき、いつまでも薄い面のままにしない
const FETCH_TIMEOUT_MS = 15_000

/**
 * 状態は4つ（DESIGN §6-12）:
 *  loading … 薄い面／ready … 実例あり／empty … 200 で examples が null のときだけ「まだ無い」／
 *  error   … HTTP が ok でない・JSON で読めない・形が違う・回線の失敗・時間切れ。**失敗を「記録が無い」と見せない**
 */
type HomeState = 'loading' | 'ready' | 'empty' | 'error'

/** 実例2件の選び方（法務 2026-09-29 論点5。一字も変えない。scripts/check-answer-examples.ts が見る） */
const PICK_NOTE = '判断日が古い順に、値上がりした例と値下がりした例を1件ずつ。成績のよい判断を選んでいるのではありません。'
const EMPTY_LINE = `並べて見せられるAIの記録は、まだありません（判断日から${MIN_ELAPSED_BUSINESS_DAYS}営業日以上たったものが要ります）。`
const ERROR_LINE = 'AIの判断の記録を読み込めませんでした。記録が消えたわけではありません。時間をおいて、ページを読み込み直してください。'

/** 読み込み中の薄い面（完成時と同じ大きさ。回り続ける動きは付けない＝R4） */
function Skeleton({ height }: { height: number }) {
  return <div role="status" aria-busy="true" aria-label="読み込み中" className={s.skeleton} style={{ height }} />
}

/** 学ぶ節の数字（lib/lab/9983.ts の Sourced から。画面に数字を書かない）。符号は U+2212 と語で示し、色を付けない */
const STUDY_NET_PROFIT_YOY = LAB_9983.netProfit.yoy
const STUDY_PRICE_CHANGE = LAB_9983.price.changePct
function signedWithWord(n: number): string {
  const w = signWord(n)
  return w ? `${formatSignedPercent(n)}（${w}）` : formatSignedPercent(n)
}

/** 3段の小図（120×56・aria-hidden・--ink-2・角丸 2.5）。上がる線は描かない（R2）。SPEC §2-C how */
function StageFigure({ kind }: { kind: 'write' | 'compare' | 'review' }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 120 56" width={120} height={56} className={s.figure}>
      {kind === 'write' && (
        <>
          <rect x="0" y="6" width="90" height="5" rx="2.5" fill="currentColor" />
          <rect x="0" y="25" width="120" height="5" rx="2.5" fill="currentColor" />
          <rect x="0" y="44" width="64" height="5" rx="2.5" fill="currentColor" />
        </>
      )}
      {kind === 'compare' && (
        <>
          <rect x="0" y="10" width="52" height="5" rx="2.5" fill="currentColor" />
          <rect x="0" y="28" width="40" height="5" rx="2.5" fill="currentColor" />
          <rect x="0" y="46" width="48" height="5" rx="2.5" fill="currentColor" />
          <rect x="68" y="10" width="52" height="5" rx="2.5" fill="currentColor" />
          <rect x="68" y="28" width="44" height="5" rx="2.5" fill="currentColor" />
          <rect x="68" y="46" width="30" height="5" rx="2.5" fill="currentColor" />
        </>
      )}
      {kind === 'review' && (
        <>
          <rect x="0" y="6" width="90" height="5" rx="2.5" fill="currentColor" />
          <rect x="0" y="25" width="64" height="5" rx="2.5" fill="currentColor" />
          <line x1="104" y1="0" x2="104" y2="56" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
        </>
      )}
    </svg>
  )
}

export default function Home() {
  const [examples, setExamples] = useState<ExamplesBody['examples']>(null)
  const [state, setState] = useState<HomeState>('loading')

  useEffect(() => {
    let alive = true
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS)
    // 読み口は1本だけ（保存済みの判断と日足の読み出し。AI推論は走らせない）
    fetch('/api/entry/examples', { signal: ctrl.signal })
      .then(async r => {
        if (!r.ok) throw new Error(String(r.status))
        // 本文が JSON でない（途中で切れた応答・HTML のエラーページ）も失敗として扱う
        return r.json() as Promise<unknown>
      })
      .then((body: unknown) => {
        if (!alive) return
        // 形が違う（examples が壊れている等）は失敗として扱う。200 で examples が null のときだけ「まだ無い」
        if (!isExamplesBody(body)) throw new Error('unexpected shape')
        if (body.examples) {
          setExamples(body.examples); setState('ready')
        } else {
          setState('empty')
        }
      })
      .catch(() => { if (alive) setState('error') })
      .finally(() => clearTimeout(timer))
    return () => { alive = false; clearTimeout(timer); ctrl.abort() }
  }, [])

  return (
    // 地は <body> の bg-background（globals.css の --bg）。フッターは app/layout.tsx（全ページ共通）。
    <div className={s.page}>

      {/* ── hero ─────────────────────────────────────────────────────────────── */}
      <section aria-labelledby="hero-heading" data-section="hero" className={s.hero}>
        <div className={s.heroInner}>
          {/* 光の玉は .heroGlow の疑似要素。この div の中は h1 だけ（下端＝見出しの下端。注記・ボタンが玉の上に乗らない） */}
          <div className={s.heroGlow}>
            <h1 id="hero-heading" className={`${s.h1} ${s.rise}`}>{HERO_H1_LINES[0]}<br />{HERO_H1_LINES[1]}</h1>
          </div>
          <p className={s.support}>{HERO_SUPPORT}</p>
          {/* 法務の1文（一字も変えない・入場なし・玉の外）。「1円」を行末で割らないので <br /> は作者が決める */}
          <p className={s.money}>仮想資金の練習です。<br />売買で実際のお金は1円も動きません。</p>
          <div className={s.actions}>
            {/* 主ボタンは1画面に1つ。行き先は /trade 固定 */}
            <Link href="/trade" className={s.button}>{PRIMARY_BUTTON}</Link>
            <p className={s.loginNote}>{LOGIN_NOTE}</p>
            <Link href="/review/backfill" className={s.textLink}>{BACKFILL_LINK}</Link>
          </div>
        </div>
      </section>

      {/* ── who（見出しなし） ─────────────────────────────────────────────────── */}
      <section aria-label="このサイトが向いている人" data-section="who" className={s.who}>
        <ul className={`${s.grid3} ${s.whoList}`}>
          {WHO_ITEMS.map(item => (
            <li key={item.title} className={s.card}>
              <p className={s.cardTitle}>{item.title}</p>
              <p className={s.cardBody}>{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── [S-D2b] memo → axes → process（4マス）→ review（棒）はここに入る（PLAN §2・LEGAL §3 行10〜24）。
            点を使う節なので legal-compliance の判定の後。AI の実例とは how を挟んで離す（LEGAL §2-4） ── */}

      {/* ── how（3段＝ナビの NAV と同じ順。順序は要素で持ち、番号の文字は出さない） ───── */}
      <section aria-labelledby="how-heading" data-section="how" className={s.section}>
        <h2 id="how-heading" className={s.h2}>{HOW_H2_LINES[0]}<br />{HOW_H2_LINES[1]}</h2>
        <ol className={`${s.grid3} ${s.stages} ${s.afterHead}`} aria-label="このサイトの3つの段">

          {/* 学ぶ（2026-11-07 オーナー決定 D5・S-L2 で段から外した）。作ったものは消さず、SHOW_LAB_9983=false で描画しないだけ。
              呼び名と説明文は NAV ではなく SiteNav の STUDY_STAGE（段から外した定義の退避先）から読む。
              戻すときに何段目へ置くかはそのときに決める（2026-10-19〜11-12 は1段目。lib/features.ts の SHOW_LAB_9983 の注釈） */}
          {SHOW_LAB_9983 && (
            <li className={`${s.card} ${s.stage}`} data-stage="study">
              <h3 className={s.h3}>{STUDY_STAGE.label}</h3>
              {/* 1社固定の断り。/study と同じ定数（文字列で書き直さない）。見出しの直下に無条件で出す */}
              <p className={s.hint}>{FIXED_COMPANY_NOTE}</p>
              <p className={s.stageBody}>{STUDY_STAGE.hint}</p>
              <p className={s.stageBody}>純利益が増えたと発表された翌営業日に、株価は下がりました。なぜでしょう。</p>
              <dl className={s.figures}>
                {STUDY_NET_PROFIT_YOY && (
                  <div>
                    <dt className={s.dt}>純利益（{fyLabel(LAB_9983.company.latestFy)}）の前期比</dt>
                    <dd className={s.bigFigure}>{signedWithWord(STUDY_NET_PROFIT_YOY.value)}</dd>
                    <dd className={s.meta}>{STUDY_NET_PROFIT_YOY.source.label}・{STUDY_NET_PROFIT_YOY.source.asOf}</dd>
                  </div>
                )}
                <div>
                  <dt className={s.dt}>決算発表の翌営業日（{LAB_9983.price.closeDate}）の株価の前日比</dt>
                  <dd className={s.bigFigure}>{signedWithWord(STUDY_PRICE_CHANGE.value)}</dd>
                  <dd className={s.meta}>{STUDY_PRICE_CHANGE.source.label}・{STUDY_PRICE_CHANGE.source.asOf}</dd>
                </div>
              </dl>
              <p className={s.stageMore}><Link href="/study" className={s.textLink}>{STUDY_STAGE.label}を開く →</Link></p>
            </li>
          )}

          {/* 心臓（COMPANY.md 原則12） */}
          <li className={`${s.card} ${s.stage}`} data-stage="write">
            <StageFigure kind="write" />
            <h3 className={s.h3}>{labelOf('/trade')}</h3>
            <p className={s.hint}>{hintOf('/trade')}</p>
            <p className={s.stageBody}>{HOW_BODY.write}</p>
          </li>
          <li className={`${s.card} ${s.stage}`} data-stage="compare">
            <StageFigure kind="compare" />
            <h3 className={s.h3}>{labelOf('/learn')}</h3>
            <p className={s.hint}>{hintOf('/learn')}</p>
            <p className={s.stageBody}>{HOW_BODY.compare}</p>
          </li>
          <li className={`${s.card} ${s.stage}`} data-stage="review">
            <StageFigure kind="review" />
            <h3 className={s.h3}>{labelOf('/review')}</h3>
            <p className={s.hint}>{hintOf('/review')}</p>
            <p className={s.stageBody}>{HOW_BODY.review}</p>
          </li>
        </ol>
      </section>

      {/* ── AI の実例（実データ2件・how の下 96px の独立区画・見出しなし・点や4マスの札を付けない。
            4マス（S-D2b の process）とは how を挟んで離す＝LEGAL §2-4） ── */}
      <div data-section="ai-examples" className={s.aiExamples}>
        <p className="max-w-[42rem] text-small text-ink-2">{PICK_NOTE}</p>
        {/* 候補が無ければカードは出さない（AnswerCheckCard が null を返す）。架空で埋めない */}
        {state === 'loading' && (
          <div className={s.twoUp}>
            <Skeleton height={248} />
            <Skeleton height={248} />
          </div>
        )}
        {state === 'error' && <p role="status" className="text-small text-ink-2">{ERROR_LINE}</p>}
        {state === 'empty' && <p className="text-small text-ink-2">{EMPTY_LINE}</p>}
        {examples && (
          <div className={s.twoUp}>
            <AnswerCheckCard example={examples.up} kind="up" />
            <AnswerCheckCard example={examples.down} kind="down" />
          </div>
        )}
        <p className={s.note}>{NOTE_AI}</p>
        {SHOW_AI_WATCH && (
          <Link href="/watch" className={s.textLink}>AIの判断を全部読む →</Link>
        )}
      </div>

      {/* ── not（枠だけのカード） ──────────────────────────────────────────────── */}
      <section aria-labelledby="not-heading" data-section="not" className={s.section}>
        <h2 id="not-heading" className={s.h2}>{NOT_H2}</h2>
        <ul className={`${s.grid3} ${s.notList} ${s.afterHead}`}>
          {NOT_ITEMS.map(item => (
            <li key={item.title} className={s.outline}>
              <p className={s.cardTitleLarge}>{item.title}</p>
              <p className={s.cardBody}>{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── faq（<dl> で全部見せる。<details> にしない） ────────────────────────── */}
      <section aria-labelledby="faq-heading" data-section="faq" className={s.faq}>
        <div className={s.faqInner}>
          <h2 id="faq-heading" className={s.h2}>{FAQ_H2}</h2>
          <dl className={s.faqList}>
            <div className={s.faqItem}>
              <dt className={s.faqQ}>{FAQ_Q1.q}</dt>
              <dd className={s.faqA}>{FAQ_Q1.a}</dd>
            </div>
            <div className={s.faqItem}>
              <dt className={s.faqQ}>{FAQ_Q2.q}</dt>
              <dd className={s.faqA}>{FAQ_Q2.a}</dd>
            </div>
            <div className={s.faqItem}>
              <dt className={s.faqQ}>{FAQ_Q3.q}</dt>
              {/* 末尾に QUADRANT_NAME_NOTE（/review と同じ定数・一字も変えない。LEGAL 行37・§4） */}
              <dd className={s.faqA}>{FAQ_Q3.a}{QUADRANT_NAME_NOTE}</dd>
            </div>
            <div className={s.faqItem}>
              <dt className={s.faqQ}>{FAQ_Q4.q}</dt>
              {/* /privacy の文を一字も変えずに写す（scripts/check-entry.ts が部分文字列で照合）。結びの「プライバシーポリシー」だけリンク */}
              <dd className={s.faqA}>
                {FAQ_Q4.intro}{FAQ_Q4.quotes.join('')}{FAQ_Q4.tail.before}<Link href="/privacy" className={s.inlineLink}>{FAQ_Q4.tail.link}</Link>{FAQ_Q4.tail.after}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ── start（光の玉は見出しの周りだけ。ボタンと文は玉の外） ─────────────── */}
      <section aria-labelledby="start-heading" data-section="start" className={s.start}>
        <div className={s.startInner}>
          <div className={s.startGlow}>
            <h2 id="start-heading" className={`${s.h2} ${s.h2Start}`}>{START_H2}</h2>
          </div>
          <div className={`${s.actions} ${s.startActions}`}>
            <Link href="/trade" className={s.button}>{PRIMARY_BUTTON}</Link>
            <p className={s.loginNote}>{LOGIN_NOTE}</p>
            <Link href="/review/backfill" className={s.textLink}>{BACKFILL_LINK}</Link>
          </div>
        </div>
      </section>

      {/* ── 恒久免責（共通部品。地の上・start の節の外＝光の玉の外・畳まない） ────── */}
      <div className={s.disclaimer} data-section="disclaimer">
        <Disclaimer part="general" />
      </div>
    </div>
  )
}
