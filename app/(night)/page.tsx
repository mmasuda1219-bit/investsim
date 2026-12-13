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
import { SCORE_WEIGHTS } from '@/lib/review/report/score'
import {
  COMPLETENESS_LABEL, QUADRANT_AXIS_LABEL, QUADRANT_EMPHASIS, QUADRANT_NAME_NOTE, QUADRANT_SUB, SCOPE_NOTE, SCORE_ITEM_LABEL,
  SCORE_ITEM_RULE, SCORE_PAST_NOTE, SCORE_SOURCE_NOTE, SCORE_TITLE, ofText,
} from '@/lib/review/report/text'
import { SCORE_KEYS } from '@/lib/review/report/types'
import { ACTION_LABEL, NOTE_AI, type HomeExample } from '@/components/entry/fragments'
import {
  AXES_H2, AXES_TOTAL_NOTE, BACKFILL_LINK, FAQ_H2, FAQ_Q1, FAQ_Q2, FAQ_Q3, FAQ_Q4, HERO_H1_LINES, HERO_SUPPORT, HOW_BODY, HOW_H2_LINES,
  LOGIN_NOTE, MEMO_ARIA, MEMO_BADGE, MEMO_FICTION_NOTE, MEMO_H2_LINES, MEMO_ROWS, MEMO_SCORE, MEMO_TITLE, NOT_H2, NOT_ITEMS,
  PRIMARY_BUTTON, PROCESS_ARIA, PROCESS_H2_LINES, PROCESS_LUCK_LINE, REVIEW_ARIA, REVIEW_CAPTION, REVIEW_EXAMPLE_BARS,
  REVIEW_EXAMPLE_WEAKEST, REVIEW_H2_LINES, SCORE_FULL, START_H2, WHO_ITEMS,
} from '@/lib/entry/home-text'
import s from '@/components/entry/home.module.css'

/**
 * トップページ＝入口画面。黒の地・オーナーの手本（Claude Design・docs/design/home-2026-11-14/Main.dc.html）で作り直した
 * S-D2a 版（2026-11-16・DECISIONS.md 2026-11-14）。それまでの正（Steep の様式・2026-10-25）から替えた。
 * S-D2b（2026-11-17）で点を使う4つの節（memo・axes・process・review）を who と how の間に足した。
 * 文言の正は lib/entry/home-text.ts（legal-compliance の LEGAL.md §3 を通した文だけ）。見た目の正は SPEC.md §2-B・§2-C と
 * components/entry/home.module.css。:root の22トークンには触らない。
 *
 * 構成（上から順に。SPEC §2-C）:
 *   header … 共通 SiteNav（ホーム専用の帯・「無料で始める」は置かない）
 *   hero   … 光の玉（.heroGlow の疑似要素。中は h1 だけ）→ 支えの1文 → 1円の行（法務・玉の外・入場なし）→ 主ボタン（/trade）
 *            → ログインの文 → 文字リンク（/review/backfill）
 *   who    … 見出しなし・3枚のカード
 *   memo   … h2 → <figure aria-label="判断メモの記入例（架空）">（札「架空の記入例」・銘柄＋ /trade の3つの問い・各欄の下に規則の1行・
 *            判断プロセス点＝scoreRecord の計算結果・直下に SCOPE_NOTE →「記入例の会社は架空です。」）。赤ペンは置かない（Q5）
 *   axes   … h2 → リード（SCORE_SOURCE_NOTE）→ 配点の一覧（SCORE_KEYS の順に SCORE_WEIGHTS │ SCORE_ITEM_LABEL │ SCORE_ITEM_RULE）
 *            → 「数字は配点です。合計100点。」＋SCORE_PAST_NOTE
 *   process… h2 → <figure aria-label="判断プロセス点と結果の4マス">（本物の <table>・呼び名 QUADRANT_SUB だけの概念図。件数・丸・割合を
 *            置かない＝LEGAL §2-2。「運」だけ 2px --ink の縁取り）→ figcaption に QUADRANT_NAME_NOTE → SCOPE_NOTE → 図の後に「運」の1文
 *   review … h2 → <figure aria-label="記録に書けている項目の表示例（数字は架空）">（COMPLETENESS_LABEL の固定順の棒。数字は
 *            home-text.ts の REVIEW_EXAMPLE_BARS＝架空・見本データから写さない）→ figcaption「24件書いた場合の表示例です。数字は架空です。」
 *   how    … h2「1件の記録が、3つの段で育つ。」→ <ol aria-label="このサイトの3つの段">（書く → くらべる → 振り返り＝ナビの NAV と同じ順。
 *            見出しは labelOf(href)・主張は hintOf(href)・番号の文字は出さない）。学ぶ節は {SHOW_LAB_9983 && ( の内側に残す（描画しない）
 *   AI の実例 … how の下 96px の独立区画（data-section="ai-examples"）。PICK_NOTE → AnswerCheckCard×2（実データ・3状態）→ NOTE_AI。
 *            見出しなし。点・4マスの札を付けない（LEGAL §2-3）。4マス（process）とは review と how を挟んで離す（§2-4）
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

/**
 * 4マスの段と列（上の段＝点が線以上・下の段＝線未満／左の列＝下で終えた・右の列＝上で終えた。lib/review/report/types.ts の QUADRANT_KEYS と同じ並び）。
 * マスの読み上げ名は QUADRANT_AXIS_LABEL から組む（LEGAL 行46）。件数は持たない（呼び名だけの概念図＝LEGAL §2-2）
 */
const QUADRANT_ROWS = [
  { axis: 'good', cells: [{ key: 'goodLoss', col: 'loss' }, { key: 'goodWin', col: 'win' }] },
  { axis: 'rough', cells: [{ key: 'roughLoss', col: 'loss' }, { key: 'roughWin', col: 'win' }] },
] as const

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
          <p className={s.money}>記録するだけの練習です。<br />売買で実際のお金は1円も動きません。</p>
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

      {/* ── memo（判断メモの記入例・架空。点は scoreRecord の計算結果。赤ペン・手書きの数字なし＝LEGAL 行9〜13・論点6） ── */}
      <section aria-labelledby="memo-heading" data-section="memo" className={s.section}>
        <h2 id="memo-heading" className={s.h2}>{MEMO_H2_LINES[0]}<br />{MEMO_H2_LINES[1]}</h2>
        <figure aria-label={MEMO_ARIA} className={`${s.card} ${s.memo} ${s.afterHead}`}>
          <div className={s.memoHead}>
            <p className={s.memoTitle}>{MEMO_TITLE}</p>
            {/* 「架空の記入例」の札は図の内側・上端（LEGAL §2-6・§4） */}
            <p className={s.badge}>{MEMO_BADGE}</p>
          </div>
          <dl className={s.memoList}>
            {MEMO_ROWS.map(row => (
              <div key={row.label} className={s.memoRow}>
                <dt className={s.memoDt}>{row.label}</dt>
                <dd className={s.memoDd}>
                  <p className={s.memoValue}>{row.value}</p>
                  {/* 規則の1行（項目名：N点のうちM点。scoreRecord の結果と SCORE_ITEM_RULE から。--ink-2・赤なし） */}
                  {row.rules.map(rule => (
                    <p key={rule} className={s.memoRule}>{rule}</p>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          <div className={s.memoFoot}>
            <p className={s.scoreLine}>
              <span className={s.scoreLabel}>{SCORE_TITLE}</span>
              <span className={`${s.bigNum} ${s.scoreNum}`}>{MEMO_SCORE.total}</span>
              <span className={s.scoreOf}>/ {SCORE_FULL}</span>
            </p>
            {/* 点の直下・同じ図の中に SCOPE_NOTE →「記入例の会社は架空です。」（一字も変えない・畳まない・15px・--ink-2） */}
            <p className={s.figNote}>{SCOPE_NOTE}</p>
            <p className={s.figNote}>{MEMO_FICTION_NOTE}</p>
          </div>
        </figure>
      </section>

      {/* ── axes（配点の一覧。数・名・規則は lib/review/report の定数＝LEGAL 行14〜17） ── */}
      <section aria-labelledby="axes-heading" data-section="axes" className={s.section}>
        <h2 id="axes-heading" className={s.h2}>{AXES_H2}</h2>
        <p className={s.lead}>{SCORE_SOURCE_NOTE}</p>
        <ul role="list" className={`${s.card} ${s.axes} ${s.afterLead}`}>
          {SCORE_KEYS.map(key => (
            <li key={key} className={s.axis}>
              <span className={`${s.bigNum} ${s.axisWeight}`}>{SCORE_WEIGHTS[key]}</span>
              <span className={s.axisName}>{SCORE_ITEM_LABEL[key]}</span>
              <span className={s.axisRule}>{SCORE_ITEM_RULE[key]}</span>
            </li>
          ))}
        </ul>
        {/* 一覧の直下・地の上（LEGAL §4） */}
        <p className={s.axesNote}>{AXES_TOTAL_NOTE}{SCORE_PAST_NOTE}</p>
      </section>

      {/* ── process（4マス。呼び名だけの概念図。件数・丸・割合を置かない＝LEGAL §2-2。光の玉なし。
            AI の実例とは review と how を挟んで離す＝§2-4） ── */}
      <section aria-labelledby="process-heading" data-section="process" className={s.section}>
        <h2 id="process-heading" className={s.h2}>{PROCESS_H2_LINES[0]}<br />{PROCESS_H2_LINES[1]}</h2>
        <figure aria-label={PROCESS_ARIA} className={`${s.quad} ${s.afterHead}`}>
          {/* 本物の <table>。見た目は thead / tbody を2列の格子にし、行見出しは全幅の横書きの行（390px でも 2×2 のまま）。
              display: grid / contents で表の扱いが落ちるブラウザ向けに role を明示し、マスと見出しの対応は位置に頼らず id と headers で結ぶ */}
          <table role="table" className={s.quadTable}>
            <thead role="rowgroup" className={s.quadGrid}>
              <tr role="row" className={s.quadTr}>
                {/* 左上の空きマス。列の数をそろえるために読み上げの木には残し、場所は取らない（display: none にしない） */}
                <td role="cell" className={s.quadCorner} />
                <th role="columnheader" scope="col" id="quad-col-loss" className={s.quadCol}>{QUADRANT_AXIS_LABEL.loss}</th>
                <th role="columnheader" scope="col" id="quad-col-win" className={s.quadCol}>{QUADRANT_AXIS_LABEL.win}</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className={`${s.quadGrid} ${s.quadBody}`}>
              {QUADRANT_ROWS.map(row => (
                <tr key={row.axis} role="row" className={s.quadTr}>
                  <th role="rowheader" scope="row" id={`quad-row-${row.axis}`} className={s.quadRow}>{QUADRANT_AXIS_LABEL[row.axis]}</th>
                  {row.cells.map(cell => (
                    <td
                      key={cell.key}
                      role="cell"
                      headers={`quad-row-${row.axis} quad-col-${cell.col}`}
                      aria-label={`${QUADRANT_AXIS_LABEL[row.axis]}・${QUADRANT_AXIS_LABEL[cell.col]}：${QUADRANT_SUB[cell.key]}`}
                      className={cell.key === QUADRANT_EMPHASIS ? `${s.quadCell} ${s.quadLuck}` : s.quadCell}
                    >
                      {QUADRANT_SUB[cell.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {/* 4マスの直下・同じ図の中に、呼び名の断り → SCOPE_NOTE（/review と同じ定数・一字も変えない・「運」の1文より前） */}
          <figcaption className={s.quadCaption}>
            <p className={s.figNote}>{QUADRANT_NAME_NOTE}</p>
            <p className={s.figNote}>{SCOPE_NOTE}</p>
          </figcaption>
        </figure>
        <p className={s.processLine}>{PROCESS_LUCK_LINE}</p>
      </section>

      {/* ── review（書けている項目の棒・表示例。数字は home-text.ts の架空の定数。棒は飾りで、値は文字が正） ── */}
      <section aria-labelledby="bars-heading" data-section="review" className={s.section}>
        <h2 id="bars-heading" className={s.h2}>{REVIEW_H2_LINES[0]}<br />{REVIEW_H2_LINES[1]}</h2>
        <figure aria-label={REVIEW_ARIA} className={`${s.bars} ${s.afterHead}`}>
          <ul role="list" className={s.barList}>
            {REVIEW_EXAMPLE_BARS.map(bar => (
              <li key={bar.key} className={bar.key === REVIEW_EXAMPLE_WEAKEST ? `${s.barRow} ${s.barWeak}` : s.barRow}>
                <span className={s.barLabel}>{COMPLETENESS_LABEL[bar.key]}</span>
                <span className={s.barTrack} aria-hidden="true">
                  <span className={s.barFill} style={{ width: `${(bar.written / bar.total) * 100}%` }} />
                </span>
                <span className={s.barValue}>{ofText(bar.total, bar.written)}</span>
              </li>
            ))}
          </ul>
          {/* 表示例・架空の明記（図の直下・畳まない） */}
          <figcaption className={s.barCaption}>{REVIEW_CAPTION}</figcaption>
        </figure>
      </section>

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
            4マス（process）とは review と how を挟んで離す＝LEGAL §2-4） ── */}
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
