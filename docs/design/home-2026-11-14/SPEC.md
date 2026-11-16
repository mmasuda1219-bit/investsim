# designer 仕様書 S-D0（2026-11-16）: 黒の地のトークン・ホームの節ごとの仕様・3画面の見た目

> MC の決定（2026-11-16）: (1) `--brand-strong` は designer の提案どおり **#D1D1D6**（計画の #FFFFFF はホバーが見えないため）。(2) AI の実例の節に新しい見出しは置かない（今のホームも PICK_NOTE が先頭で見出し無し。新しい言い回しを作らない制約のため）。

## 1. 要約
黒の地は PLAN の22個の値をほぼそのまま。変更は `--brand-strong` #FFFFFF → #D1D1D6 のみ（#F5F5F7 との差 1.09 ではホバーが見えない。1.40 にする）。
光の玉: hero（2つ・PC 幅）と start（1つ）だけ。静止・`filter` 不使用。見出し（h1/h2）を包む要素の疑似要素として描き、見出しの下端より下に出さない → 注記・免責・ボタンが玉の上に乗ることが仕組みとして起きない。
ホームは黒・大見出し・白いピル・中央そろえを引き継ぐ。すりガラス→透けないカード、漂う動き・スクロール入場→なし、「運」と棒のグラデーション→なし、赤ペン→なし、5列格子と縦書き見出し→390px で壊れるので形を変える。
`/trade`・`/learn`・`/review` は見た目だけ。字の段階は変えない。主ボタン白いピル・副ボタン輪郭ピル・札 6px・入力欄は黒い穴（輪郭 3:1 以上）。

## 2-A. 22トークンの最終値（`app/globals.css` の `:root`）
WCAG 2.1 の式。半透明は `#000`（必要なら `#0F0F0F`）に重ねた実色で比べる。閾値: 文字 4.5・輪郭 3.0・区切り線 1.3。正は check-theme の出力。

| トークン | 最終値 | 根拠 |
|---|---|---|
| `--bg` | `#000000` | 地 |
| `--card` | `#0F0F0F` | 地との差 1.10 → **必ず `--border` と組**。白6%を地に重ねた色と同等・透けない |
| `--surface` | `rgb(255 255 255 / .08)` | 地の上 #141414（1.14）／カードの上 #222222（1.20） |
| `--brand-tint` | `rgb(255 255 255 / .10)` | 地の上 #1A1A1A（1.21）／カードの上 #272727（1.28） |
| `--ink` | `#F5F5F7` | 地 19.29／カード 17.60／surface 16.92（14.61）／brand-tint 15.98（13.72） |
| `--ink-2` | `#A1A1A6` | 地 8.16／カード 7.45／surface 7.16（6.19）／brand-tint 6.77（5.81） |
| `--muted` | `#8E8E93` | 地 6.44／カード 5.88／surface 5.65（カードの上 4.88）／brand-tint 5.34（カードの上 4.58） |
| `--brand` | `#F5F5F7` | `--ink` と同値 |
| `--brand-strong` | **`#D1D1D6`** | `--brand` との差 1.40。黒文字 13.80 |
| `--on-brand` | `#000000` | `--brand` の上 19.29。ボタンの短い語だけ |
| `--focus` | `#FFFFFF` | 地 21.0／カード 19.17 |
| `--success` / tint | `#30D158` / `#0E2616` | 地 10.39／カード 9.48／tint 上 7.94 |
| `--danger` / tint | `#FF6B6B` / `#2B1212` | 地 7.57／カード 6.91／tint 上 6.32。入力の誤り・元に戻せない操作だけ |
| `--warning-ink` / tint | `#FFD60A` / `#2A2405` | 地 14.88／カード 13.58／tint 上 10.99 |
| `--border` | `rgb(255 255 255 / .18)` | 地 1.55／カード 1.69／surface 1.36 |
| `--border-input` | `rgb(255 255 255 / .45)` | 地 4.43／カード 4.53／surface 3.89 |
| `--axis` | `rgb(255 255 255 / .38)` | 地 3.39／カード 3.54 |
| `--rule-line` | `rgb(255 255 255 / .16)` | 地 1.44／カード 1.56／surface 上 1.27＝不足 → `--bg`・`--card` の上だけ |
| `--scrim` | `rgb(0 0 0 / .72)` | 浮かせる面は縁の線で見せる（影は見えない） |

その他: `color-scheme: dark`。`@theme inline` の `--radius-card: 20px`。`--shadow-float` は据え置き。浮かせる面は必ず `border border-border`。`#000000` を `--on-brand` に使うのは「本文に純黒を使わない」の目的に反しない（ボタンの短い語だけ）。

**4つの状態**

| 部品 | ふだん | ホバー | フォーカス | 選択中 | 押せない |
|---|---|---|---|---|---|
| 主ボタン（白いピル） | `--brand`／`--on-brand` | `--brand-strong` | 白 2px＋2px 隙間 | — | `--surface`＋`--muted`＋1px `--border`。opacity 不使用 |
| 副ボタン（輪郭ピル） | 透明・1px `--border-input`・`--ink` | 線→`--ink`、面→`--surface` | 同上 | — | 線 `--border`・`--muted` |
| チップ・切り替え | 副ボタン形・角丸 6px | 同上 | 同上 | `--brand-tint`＋2px `--brand`（1px 線＋内側 1px リング）＋`--brand` 600 | `--surface`＋`--muted` |
| 文字リンク | `--brand`＋下線（`--border-input`） | 下線→`currentColor` | 同上 | `aria-current` は下線なし・600 | — |
| 入力欄 | `--bg`・1px `--border-input`・`--ink`・例文 `--muted` | 線→`--ink` | 線 `--ink`＋白 2px | — | — |
| 入力の誤り | 線 `--danger`＋直下に `--danger` の文 | | | | |
| タブ | `--muted` | `--ink` | 内側の線 | `--ink` 600＋下 2px `--brand` | `--muted`＋「近日対応」 |
| 帯の中の行 | 透明 | `--surface` | 内側の線 | `--brand-tint`＋ラジオ | — |

**ホバーの落とし穴**: 地の上で `bg-card`→`hover:bg-surface` は差 1.04 で見えない。地の上のボタン・チップは **線を明るく（`hover:border-ink`）**。カードの中の行だけ `hover:bg-surface`（1.20）で足りる。

## 2-B. 光の玉
| 項目 | 値 |
|---|---|
| 置く節 | hero（2つ・PC 幅）と start（1つ）だけ。process の玉は置かない |
| 色（`.page` の局所変数） | `--orb-indigo: 94 92 230;`／`--orb-cyan: 100 210 255;`。生の値はこの2つだけ |
| 濃さ上限（中心） | 藍 .50／水色 .20。`opacity` は使わずグラデーション各段の透明度で |
| ぼかし | `filter: blur()` 不使用。多段 radial-gradient。藍: `radial-gradient(ellipse closest-side, rgb(var(--orb-indigo) / .50) 0%, …/.38 25%, …/.20 50%, …/.07 70%, …/.02 85%, …/0 100%)`。水色は同じ位置で `.20/.15/.08/.03/.01/0` |
| hero | `.heroGlow`（`position:relative; isolation:isolate`）の疑似要素。`::before`（藍）: `position:absolute; z-index:-1; pointer-events:none; left:50%; transform:translateX(-50%); width:min(960px,170vw); top:calc(-1 * var(--hero-pt)); bottom:0`。`::after`（水色・1024px 以上のみ）: `left:70%; width:min(560px,60vw); top:calc(-1 * var(--hero-pt)); bottom:35%`。`.hero { overflow-x: clip }` |
| start | `.startGlow::before` 1つ。`radial-gradient(ellipse closest-side, rgb(var(--orb-indigo)/.50) 0%, rgb(var(--orb-cyan)/.20) 40%, rgb(var(--orb-cyan)/.06) 70%, rgb(var(--orb-cyan)/.02) 85%, rgb(var(--orb-cyan)/0) 100%)`、`width:min(880px,170vw); top:calc(-1 * var(--start-pt)); bottom:0` |
| 下に出さない | 玉の下端＝見出しの下端。包む要素の中は h1/h2 だけ。支えの1文・1円の行・ボタン・注記・`<Disclaimer>` は外 |
| 玉の上の比 | 藍の芯 #2F2E73: ink 10.96／ink-2 4.64／muted 3.66×。水色の芯 #142A33: ink 13.69／ink-2 5.80／muted 4.57。重なり #3A4F8F: ink 7.16／ink-2 3.03× → 玉の上は `--ink` の見出しだけ |
| 動き | 静止。infinite なし。入場なし。reduced-motion は何もしなくてよい |
| スマホ（1024px 未満） | 藍のみ（`::after` は `display:none`） |

## 2-C. ホームの節ごとの仕様
**共通の局所変数（`.page`）**: `--sec-pad` 64/96/128px（<768／768〜1279／≥1280）。`--hero-pt` 80/96/120px。`--start-pt` 96/128/160px。見出し→リード 20px、リード→中身 48px（スマホ 32px）、リード無しなら見出し→中身 56px（スマホ 40px）。角丸3種: カード 20px・札と入力欄 6px・ボタン 999px。カード: `background:var(--card); border:1px solid var(--border); border-radius:20px; padding:24px`（スマホ 20px）。枠だけのカード（not）: 透明＋1px `--border`。見出し中央そろえ（ホームだけ）。カード内と faq は左そろえ。13px 未満なし。

**字の段階（ホームだけ）**
| 役割 | 値 |
|---|---|
| h1 | `clamp(36px, 6.4vw + 11px, 96px)`・1.12・700・−0.02em・`palt` |
| h2 | `clamp(28px, 4.2vw + 12px, 64px)`・1.2・700・−0.02em・palt |
| start h2 | `clamp(40px, 5.2vw + 20px, 88px)`・1.12・700 |
| hero 支えの1文 | `clamp(18px, 0.9vw + 14.5px, 24px)`・1.6・400・`--ink-2` |
| リード | 17px（≥768 19px）・1.7・`--ink-2`・max 30em |
| カード見出し | 18/600（how h3 は 24/1.4/600） |
| カード本文 | 15px・1.75・`--ink-2` |
| 法務の注記 | 15px・1.7・`--ink-2` |
| ラベル | 14px・1.5・`--ink-2` |
| 大きな数字 | Geist・700・`tabular-nums`・−0.02em |

h1/h2 は `<br>` で切る。`word-break: keep-all` 不使用。`text-wrap: balance`。390px で h1 1行9字・h2 1行12字まで。

| 節 | 仕様 |
|---|---|
| header | 共通 SiteNav。ホーム専用の帯・「無料で始める」なし |
| hero | 中央・max 960px。高さは中身（92vh やめる）。上 `--hero-pt`、下 96px（スマホ 64px）。`.heroGlow`[h1] → 32px（24px）→ 支えの1文 → 20px → 1円の行（16px・1.7・`--ink`・入場なし・玉の外）→ 32px → 主ボタン（h56・px32・18/600・`--brand`/`--on-brand`・999px・影なし・押下 `translateY(1px)`）→ 12px → ログインの文（14px `--ink-2`）→ 8px → 文字リンク「過去に買った株を記録する →」（16px・h44）。入場（rise）は h1 だけ |
| who | 見出しなし（`<div>`＋`<ul>`）。上 0、下 `--sec-pad`。≥1024 3列（gap16）、未満 1列（12）。max 1040px。見出し 18/600 `--ink`＋8px＋本文 15 `--ink-2` |
| memo | h2 →56px→ `<figure aria-label="判断メモの記入例（架空）">` max 680px・カード・padding 40（24）。上端: 左「判断メモ」15/600、右に札「架空の記入例」（14・`--ink-2`・1px `--border`・6px・px8）。`<dl>` 項目間 20px。dt（銘柄／見立て／注目／降りる条件）14 `--ink-2`、dd 17/1.7 `--ink`、下 6px に規則の1行 14/1.6 `--ink-2`（赤なし）。≥640 は dt を 96px 列、未満は縦積み。下段: 上 1px `--border`、上余白 24、gap 28。「判断プロセス点」14 `--ink-2`＋数字 48/700＋「/ 100」16 `--ink-2` をベースラインそろえ。16px あけて SCOPE_NOTE →「記入例の会社は架空です。」。【降りる条件】は数字の無い文（25点のうち12点）。満点にしない |
| axes | h2 → リード（`SCORE_SOURCE_NOTE`）→ max 880px の縦の一覧（1枚のカードを行に分け、行間に 1px `--border`、各行 py20）。≥640: `grid-template-columns: 72px 200px minmax(0,1fr)`＝配点 40/700 │ 項目名 18/600 │ 規則 `SCORE_ITEM_RULE` 15 `--ink-2`。未満は配点＋項目名 → 規則の2行。順・配点・名は `SCORE_WEIGHTS`×`SCORE_ITEM_LABEL`。一覧の直下（地の上）に「数字は配点です。合計100点。」＋`SCORE_PAST_NOTE` |
| process（4マス） | 玉なし。h2 →56→ `<figure aria-label="判断プロセス点と結果の4マス">` max 720px。本物の `<table>`。thead/tbody を `display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px`、tr `display:contents`。左上の空きマス出さない。列見出し `QUADRANT_AXIS_LABEL.loss`／`.win`（14 `--ink-2`・中央）。行見出し `th scope="row"` は `grid-column:1/-1` の横書き行（14 `--ink-2`・左・上 8px）。全幅で同じ・2×2 固定。マス: カード・min-h 96（≥1024 128）・`QUADRANT_SUB` `clamp(20px, 1vw + 16px, 28px)`/600・中央。「運」だけ 2px `--ink` の縁取り。塗り・グラデーション・太さの差なし。件数・丸・割合なし。figcaption: `QUADRANT_NAME_NOTE` →8px→ `SCOPE_NOTE`（上 20px）。図の後 32px で LEGAL 行21の文（18px（≥768 20px）・`--ink-2`） |
| review（棒） | h2 →56→ `<figure aria-label="記録に書けている項目の表示例（数字は架空）">` max 640px・地の上・行間 20。≥640: `grid-template-columns:120px minmax(0,1fr) max-content; gap:16px; align-items:center`＝ラベル 15 `--ink-2` │ 棒 │ 値（`ofText` 15 `--ink`・tabular）。未満は1行目ラベル（左）・値（右）、2行目に棒。棒: h10・999px・下地 `--surface`＋内側 1px `--border`、塗り `--ink`。いちばん書けていない項目はラベルと値を `--warning-ink` 600。`COMPLETENESS_LABEL` 固定順。動きなし。棒 `aria-hidden`、値は文字。figcaption: 「24件書いた場合の表示例です。数字は架空です。」（上 24px） |
| how（3段） | h2 →56→ `<ol aria-label="このサイトの3つの段">`。≥1024 3列（gap16）、未満 1列。max 1104px。番号なし。カード（padding 32・28）: 小図（120×56・`aria-hidden`・`--ink-2`・角丸 2.5）→24→ h3 `labelOf(href)` 24/600 →8→ `hintOf(href)` 17 `--ink` →10→ 本文 15 `--ink-2`（LEGAL 行26〜28）。小図: 書く＝横棒 (0,6,90,5)・(0,25,120,5)・(0,44,64,5)。くらべる＝左 (0,10,52,5)・(0,28,40,5)・(0,46,48,5)、右 (68,10,52,5)・(68,28,44,5)・(68,46,30,5)。振り返り＝(0,6,90,5)・(0,25,64,5)＋x=104 の縦破線（1.5px・`stroke-dasharray 3 3`・`--ink-2`）。上がる線は描かない（R2） |
| AI の実例 | how の下 96px の独立区画（`<div data-section="ai-examples">`）。4マスとの間に review 節と how を挟む。max 1104px。先頭 `PICK_NOTE`（16 `--ink`・max 42rem）→16→（≥900 2列・gap16）`AnswerCheckCard`×2。外側 `bg-card border border-border rounded-card`。→16→ `NOTE_AI`。点・4マスの札なし。読み込み中・空・失敗の文はいまのまま。**見出しは置かない** |
| not | h2「やらないこと。」→56→ ≥1024 3列、未満 1列。max 1040px。枠だけのカード（padding 28）。見出し LEGAL 行30b（20/600）、本文 行31〜33（15 `--ink-2`） |
| faq | max 720px・左そろえ（h2 も左）。h2 →48→ `<dl>`。各組 `<div>`: 上 1px `--border`・py24（最後は下にも線）。dt 18/1.6/600 `--ink`、dd 8px あけて 16/1.8 `--ink-2`・max 40em。Q4 の /privacy はリンクの形。`<details>` 不使用 |
| start | 中央・max 720px。上 `--start-pt`、下 `--sec-pad`。`.startGlow`[h2「まずは1件。」] →40→ 主ボタン →12→ ログインの文 →8→ 文字リンク。ボタンと文は玉の外 |
| footer＋免責 | start の下に `<Disclaimer part="general" />`。地の上・ブロック中央寄せ・文は左・max 42rem。その下は共通フッター（文言不変） |

## 2-D. S-D1 で先に直す所
1. `app/globals.css`: 22値・`color-scheme: dark`・`--radius-card: 20px`。`@layer base` にリンク下線:
   ```css
   a:is(.text-brand,.text-accent,.text-accent-ink):not([aria-current]){text-decoration-line:underline;text-decoration-thickness:1px;text-underline-offset:.2em;text-decoration-color:var(--border-input)}
   a:is(.text-brand,.text-accent,.text-accent-ink):not([aria-current]):hover{text-decoration-color:currentColor}
   ```
2. `app/layout.tsx`: `themeColor: '#000000'`・`colorScheme: 'dark'`。フッター文言不変。
3. `components/SiteNav.tsx`: ロゴ `/logo-night.svg`・`/logo-mark-night.svg`（#EEF1F5 18.54／#0B8C8E 5.16／#2566B2 3.62）。帯 `bg-background border-b ${scrolled ? 'border-border' : 'border-transparent'}`（影やめる）。段のリンク: ふだん `text-ink-2 hover:text-ink`、現在地 `rounded-full bg-brand-tint text-ink font-semibold`（`font-medium` 外す）。下部ナビ `bg-background border-t border-border`、現在地 `text-brand font-semibold`、他 `text-ink-2`。
4. **`components/AuthMenu.tsx`（追加）**: ヘッダーの「ログイン」を文字ボタン `shrink-0 inline-flex min-h-11 items-center rounded-full px-3 text-sm text-ink-2 hover:text-ink`（白い塗りを2つにしない）。
5. **`components/StockSearch.tsx`（追加）**: 外枠 `bg-card border border-border-input rounded-field`。候補 `ul` `bg-card border border-border rounded-field shadow-float`。行 `bg-transparent hover:bg-surface`。市場の札 `rounded-field border border-border text-ink-2`（`bg-surface` 外す）。
6. `app/auth/login/page.tsx`: ロゴ src のみ。
7. `components/chartTheme.ts` `FALLBACK`: `background '#0F0F0F'`・`text '#8E8E93'`・`grid/border '#3A3A3A'`・`ink '#F5F5F7'`・`ink2 '#A1A1A6'`・`muted '#8E8E93'`・`accent '#F5F5F7'`。系列5色不変（カード上: あなた 5.08／AI 4.06／著名 4.92／基準 5.34／決算 5.28）。ローソク: 上げ中空（面 #0F0F0F・輪郭 #F5F5F7）、下げ #A1A1A6 塗り。
8. S-D3〜5 に持ち越す一覧: 主ボタンの正確なピル／`/trade` の銘柄チップの白塗り／入力欄の線 `--border` が 3:1 未満／線なしの `bg-card rounded-card` 面（HabitSummary・/learn 設定帯）／札の `bg-surface`／浮かせる面に `border-border`。
9. 印刷（別スライス・低優先）: `@media print { :root { 明るい地の値 } }`。

## 2-E. /trade・/learn・/review
共通: 字の段階不変。面 `bg-card border border-border rounded-card`（`rounded-xl` 置換）、`p-5 sm:p-6`。主ボタン `rounded-full bg-brand text-on-brand hover:bg-brand-strong active:translate-y-px`、disabled `bg-surface text-muted border border-border`。副ボタン `rounded-full border border-border-input bg-transparent text-ink hover:border-ink hover:bg-surface`。札 `rounded-field`、無彩色 `border border-border text-ink`、注意 `bg-warning-tint text-warning-ink`。

**S-D3 `/trade`**: 入力欄 `rounded-field bg-background border border-border-input text-base text-ink placeholder:text-muted hover:border-ink focus:border-ink focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2`。誤り `border-danger`。銘柄チップ: 選択中 `rounded-field border border-brand ring-1 ring-inset ring-brand bg-brand-tint text-brand`、他 `border border-border-input text-ink-2 hover:text-ink hover:border-ink`、`aria-pressed`。▲買う／▼売る `rounded-full h-12`（選択中は現状）。記録ボタン `h-14 rounded-full`。LoginLink は副ボタン形。「（必須）」`text-brand`、「（任意）」`--muted`。

**S-D4 `/learn`**: タブ現状可。チップ（`ModeScopeBar`・`settingsChipClass`・`InvestorModelPicker`・`ProConditionPicker`・`ReaderProfilePanel`）選択中に `ring-1 ring-inset ring-brand`、他 `bg-transparent hover:border-ink`。設定帯に `border border-border`。`BUTTON_PRIMARY/SECONDARY/DISABLED` ピル。`MetricStrip.PILL`・`ExecutionPlanCard.PILL_NEUTRAL`・page.tsx 1222 の札 `rounded-field`、無彩色 `border border-border bg-transparent`。図は `readChartTheme` で追随。系列4色不変。

**S-D5 `/review`**: 主ボタン `h-14 rounded-full`。日付レールの札→札の形。`[recordId]` BADGE: `bg-surface` 外す（R11）・`rounded-field`。`HabitSummary` の dl/ul に `border border-border`。`ReportToc` 札 `hover:border-ink`。`LuckQuadrant`: 4マス全部 `rounded-card bg-card border border-border`（下段の `bg-surface` 外す）、「運」`border-2 border-ink`。`CompletenessBars`・`DivergingBars`・`Radar`・`MATERIAL_FILL` 不変。`backfill`: `rounded-xl`→`rounded-card`、入力欄は /trade と同形、「売った／まだ」選択中は `bg-accent` やめてチップ選択中の形、送るボタン ピル `h-12`。`components/review/**` 触らない。

図の点検: 系列色不変。`check-chart-palette.ts` を `#000000` と `#0F0F0F` で回し直す。基準の灰色は線 1px で後ろへ。

## 2-F. フォント
Inter 入れない。h1/h2 700・−0.02em＋palt・行間 1.12/1.2。数字 Geist 700 tabular −0.02em。本文: ホーム 17/1.8、他 16/1.8、400。太さ 400/600/700 のみ。明朝 import 外す。

## 2-G. check-theme（と check-entry）に足す検査
1. 光の玉の芯（藍 .50・水色 .20・重なり）の上で `--ink` ≥ 4.5。
2. `home.module.css`: `rgb(var(--orb-indigo) / X)` の X ≤ .50、水色 ≤ .20。`filter:`・`backdrop-filter`・`opacity: 0.x`・`infinite`・`word-break: keep-all` なし。生の色は `--orb-indigo`・`--orb-cyan` だけ。
3. page.tsx: `.heroGlow` の中は `<h1` だけ、`.startGlow` は `<h2` だけ。1円の行・`<Disclaimer>`・SCOPE_NOTE・QUADRANT_NAME_NOTE・PICK_NOTE・NOTE_AI が包む要素・`.rise` の中に無い。玉の疑似要素は hero と start だけ（3つ）。
4. h1/h2 の1行字数（h1 ≤9・h2 ≤12）。
5. `#6E6E73` が `app/`・`components/`・`lib/` に無い。
6. リンク下線の規則（`:not([aria-current])` 含む）が `@layer base` にある。
7. 向き: `--brand-strong`/`--brand` ≥ 1.3。`--on-brand` on `--brand-strong` ≥ 4.5。文字トークンが `#000000`/`#FFFFFF` でない。`#000000` は `--bg`・`--on-brand`・`--scrim` だけ。
8. `--surface`・`--brand-tint` を `#0F0F0F` に重ねた上で `--muted` ≥ 4.5。
9. `--rule-line` と `bg-surface` が同じ className に無い。
10. `bg-card rounded-card` に `border`（警告・一覧）。
11. `MetricStrip.PILL`・`PILL_NEUTRAL` に `rounded-full` 無し（S-D4 後）。
12. viewport `#000000`/`dark`、`:root` `color-scheme: dark`、`--radius-card` 20px、`backdrop-filter`/`backdrop-blur` なし。

## 3. 手本から意図的に変える点
| # | 手本 | このサイト | 理由 |
|---|---|---|---|
| 1 | ホバー #FFFFFF | `--brand-strong` #D1D1D6 | 差 1.09 では見えない |
| 2 | 玉が漂う | 静止 | R4 |
| 3 | 濃さ .75/.6・blur 40〜60 | .50/.20・フィルターなし・多段グラデーション | 文字の比・範囲固定・性能・check-entry 196 |
| 4 | 玉が節全体 | 見出しの周りだけ | 論点7・R5 |
| 5 | process の玉・「運」グラデーション | 玉なし・2px 縁取り | LEGAL #20 |
| 6 | 棒のグラデーション | `--ink` 塗り＋`--warning-ink` 文字 | /review と同じ |
| 7 | すりガラス | 透けない `--card`＋枠 18% | R11・1.27 不足 |
| 8 | 注記 #6E6E73・13px | `--ink-2` 15px | 4.14 不合格 |
| 9 | h1 44〜104px・keep-all | 36〜96px・`<br>` | 390px ではみ出す |
| 10 | −0.04em・500 | −0.02em＋palt・400/600/700 | 句読点の不ぞろい |
| 11 | スクロール入場・棒が伸びる | 静止（h1 入場だけ） | §5-6 |
| 12 | `<details>` | `<dl>` | R7 |
| 13 | axes 5列 | 縦一覧 | 規則の文が長い |
| 14 | 4マス行見出し縦書き | 横書き行 | 390px で収まらない |
| 15 | 赤ペン・番号・無料・料金 | 置かない | Q5・229・決定5 |
| 16 | 角丸 14〜24 | 20/6/999 | 3種類の規則 |
| 17 | フォーカス 3px | 2px/2px | §8 |
| 18 | hero 92vh・余白 80〜160 | 中身に合わせる・64/96/128 | 次の節が見える |

## 4. 確証の弱い点
- コントラストは手計算。正は check-theme。
- 玉のグラデーションの縞（バンディング）は描かないと分からない → qa の画面写真1枚。手本より暗く感じる可能性。
- 日本語1行幅は 1字＝0.96em の見積もり。
- カード内の行ホバーは差 1.20 で控えめ。
- `--border-input` .45 はやや重く見えるかも（下げても .40 まで）。
- 黄色 #FFD60A はかなり目立つ（14.88）。
- AuthMenu.tsx と StockSearch.tsx は PLAN に無く S-D1 に追加。
