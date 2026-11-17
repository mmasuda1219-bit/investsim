# 黒基調のホーム＋3画面の計画（architect・2026-11-14 / オーナー承認 2026-11-16）

> オーナーの決定: 7点（2026-11-14）＋ Q1〜Q5 すべて推奨どおり（2026-11-16）。
> 手本: 同フォルダの Main.dc.html / Phone.dc.html / canvas.json（オーナーが Claude Design で作ったもの。製品には含めない）。

## オーナーの決定（確定）

1. ホームは「書く・くらべる・振り返る」の3段だけ。手本の learn（レッスン）節は入れない（`SHOW_LAB_9983=false`・コードは残す）。
2. 「5つのこと」の配点と項目名は `lib/review/report/score.ts` の `SCORE_WEIGHTS`（30/25/15/15/15）。手本の 25/25/20/15/15 は使わない。
3. 4マスの言葉は現行表記「判断プロセス点 60点以上／未満」（`QUADRANT_AXIS_LABEL`）。「勝った／負けた」は使わない。
4. 「このまま続けたら」は使わない。「過去の似た場面では」は `SHOW_SIMILAR_SCENES` が true になるまでホームに書かない（Q4）。
5. 「無料で始める」「料金」「有料」は書かない。入口は主ボタン「1件目のメモを書く」（`/trade`）＋「保存するときだけログインが要ります。」（Q1）。
6. サイト全体を黒基調に切り替える。
7. 記入例・棒グラフの数字は「架空の記入例」「表示例」と明記。
- Q2: `/trade` は見た目だけ。欄は足さない。
- Q3: A — AI が実際に書いた記録2件（実データ）の節は3段の下に残す。
- Q5: 赤（#FF6B6B）は入力の誤り専用。記入例に赤ペンは入れない。

## 1. 方針

テーマの切り替えは `app/globals.css` の `:root` にある22個のトークン値を黒の地用に置き換えるだけ。CSS 変数は使い続け、`@theme inline` の27色名は不変。`data-theme`・明暗切替は作らない（SV1a 2026-09-25 / L1 2026-10-12 と同じ仕組み。DESIGN.md §9 の一覧を逆向きにたどる）。`/trade`・`/learn`・`/review` と部品には色の直書きがほぼ無いので、値の差し替えで3画面とも黒になる。凍結中の `components/review/**` は触らない。

`scripts/check-theme.ts` は期待値を黒の地に書き直す。「data-theme が無い」「トークン22個」「直書き色なし」「infinite なし」の検査は残す。

フォント: `next/font/google` は使わない（2026-07-08 の時間切れ）。Inter は入れず Geist（同梱・字形が近い）＋ Noto Sans JP。ホームの明朝（Noto Serif JP）は読み込みをやめる（パッケージは残す）。

## 2. スライス

| # | ゴール | 出荷単位 |
|---|---|---|
| S-D0（コードなし） | legal-compliance に差し替え表と「ホームで判断プロセス点・4マスを見せてよいか」を通し、designer が黒の地のトークン値と3画面の仕様を確定（PC のメモリが少ないので1人ずつ） | 法務の判定＋仕様書 |
| S-D1 テーマの土台 | サイト全体を黒の地に。ロゴ・ナビ・フッター・チャートの保険の色を合わせる（ホームの構成はまだ変えない） | 1コミット |
| S-D2a ホーム（点を使わない節） | header・hero・who・3段（how）・AI の実例（Q3-A）・not・faq・start | 1コミット |
| S-D2b ホーム（点を使う節） | memo・axes・process（4マス）・review（棒） | 法務の判定後に1コミット |
| S-D3 `/trade` | 見出し・面・主ボタン（白いピル）・入力欄。欄は足さない | 1コミット |
| S-D4 `/learn` | 面・タブ・札・図 | 1コミット |
| S-D5 `/review` | `/review/[recordId]`・`/review/backfill` の枠も。`components/review/**` は触らない | 1コミット |

## 3. 変更ファイル

### S-D1
- 変更: `app/globals.css`（`:root` 22値・`color-scheme: dark`・`--radius-card` 12→20px・`@layer base` に `a.text-brand` の下線）、`app/layout.tsx`（`themeColor '#000000'`・`colorScheme 'dark'`。フッター文言は一字も変えない）、`components/SiteNav.tsx`（ロゴ `/logo-night.svg`・`/logo-mark-night.svg`、帯 `bg-background`、影→スクロール時だけ `--border` の下線）、`app/auth/login/page.tsx`（ロゴ src のみ）、`components/chartTheme.ts`（`FALLBACK` を黒の地に。系列4色は不変）、`DESIGN.md` §2/§4-2 R5/§5-1/§8/§9
- 検査: `scripts/check-theme.ts`（TOKENS・再現の数値・向き・ロゴ・viewport・FALLBACK を黒の地に。光の玉の芯の上のコントラスト計算を新設）、`scripts/check-chart-palette.ts`（既定の地 `#000`・面 `#0F0F0F`）、`scripts/check-signals-undecidable.ts`（`--axis`・`--rule-line`）、`scripts/verify-learn-3c1.mjs`/`3c2.mjs`（定数 `BG` のみ・このPCでは実行不可）

**22トークンの出発点**（正は check-theme の出力）

| 種類 | 値 |
|---|---|
| 地と面 | `--bg #000000` / `--card #0F0F0F` / `--surface rgb(255 255 255/.08)` / `--brand-tint rgb(255 255 255/.10)` |
| 文字 | `--ink #F5F5F7` / `--ink-2 #A1A1A6` / `--muted #8E8E93` |
| ブランド | `--brand #F5F5F7` / `--brand-strong #FFFFFF` / `--on-brand #000000` / `--focus #FFFFFF` |
| 意味の色 | `--success #30D158`・tint `#0E2616` / `--danger #FF6B6B`・tint `#2B1212` / `--warning-ink #FFD60A`・tint `#2A2405` |
| 線 | `--border rgb(255 255 255/.18)` / `--border-input /.45` / `--axis /.38` / `--rule-line /.16` |
| 幕 | `--scrim rgb(0 0 0/.72)` |

### S-D2a
- 新規: `lib/entry/home-text.ts`（法務を通した文言の唯一の置き場。検査が一字違わず照合）、`docs/design/home-2026-11-14/`（手本の写し。製品に含めない）
- 変更: `app/(night)/page.tsx`（作り直し。残すもの: `{SHOW_LAB_9983 && (` の学ぶ節・`<ol aria-label="このサイトの3つの段">`・`labelOf`/`hintOf`・`{SHOW_AI_WATCH && (`・`<Disclaimer part="general" />`・AI の実例の節）、`components/entry/home.module.css`（作り直し。光の玉の色2つだけ局所変数で生の値）、`app/(night)/layout.tsx`（明朝 import を外す）、`DESIGN.md` §3/§10-00
- 検査: `check-entry.ts`（大きく書き換え。法務・構造の検査は残す）、`check-theme.ts`（page の目印）、`check-headings.ts`（HERO 規則）、`check-review.ts`（ホームの1行）。`check-features`・`check-watch-reachable`・`check-lab-9983` は**編集せず緑のまま**
- 部品（DemoPanel・CompareView・RecordView・RereadView）は消さない

### S-D2b
- `app/(night)/page.tsx`・`home.module.css`・`lib/entry/home-text.ts`。数字と語は import（`SCORE_WEIGHTS`・`PROCESS_THRESHOLD`・`scoreRecord`・`SCORE_ITEM_LABEL`・`SCORE_ITEM_RULE`・`SCORE_PAST_NOTE`・`SCOPE_NOTE`・`QUADRANT_AXIS_LABEL`・`QUADRANT_SUB`・`QUADRANT_NAME_NOTE`・`COMPLETENESS_LABEL`）
- 検査: `check-entry.ts` に「配点が SCORE_WEIGHTS と一致」「記入例の点を scoreRecord で出す」「QUADRANT_NAME_NOTE が4マスの直下」「表示例・架空の明記」

### S-D3 `/trade`
- `app/trade/page.tsx`・`components/ReasonFields.tsx`。検査: `check-trade-reason.ts`・`check-headings.ts`・`check-signals-undecidable.ts`
- **実施（2026-11-17）で変えた点**: `ReasonFields.tsx` は check-lab-9983 (f) の凍結に入っていたので触らず、`page.tsx` の `REASON_SKIN` から上書き。検査は `check-theme.ts` に「/trade の見た目」の節を足した（DECISIONS.md 2026-11-16 の S-D3 の行）

### S-D4 `/learn`
- `app/learn/page.tsx`・`components/analyze/*.tsx`（MetricStrip・ExecutionPlanCard の札→角丸6px）。検査: `check-features.ts`・`check-headings.ts`

### S-D5 `/review`
- `app/review/page.tsx`・`app/review/[recordId]/page.tsx`・`app/review/backfill/page.tsx`・`components/review-report/**`・`components/habits/HabitSummary.tsx`（`LuckQuadrant` の縁取りをホームの4マスとそろえる）。検査: `check-review*.ts`・`check-headings.ts`

### 触らない（別の会話が作業中）
`app/study/**`・`components/lab/**`・`lib/lab/**`・`scripts/check-lab-9983.ts`・`.claude/settings.json`

## 4. 文言の差し替え表

| 節 | 手本 | 使う文 | 理由 |
|---|---|---|---|
| header | 「使い方」「振り返り」 | SiteNav の NAV 3段＋検索＋ログイン | NAV が正 |
| header | 「無料で始める」 | 置かない | 決定5 |
| hero | h1「その判断、／根拠を書けますか。」 | そのまま | 問いの形 |
| hero | 「結果ではなく、考え方を添削するAI。」 | 「買う理由と、やめる条件を書いて残す練習場です。」＋「仮想資金の練習です。売買で実際のお金は1円も動きません。」（既存・一字も変えない） | 添削機能は無い |
| hero/start | 「無料で始める」 | 「1件目のメモを書く」（`/trade`）＋「保存するときだけログインが要ります。」＋「過去に買った株を記録する →」（`/review/backfill`） | 決定5・Q1 |
| who | 「投資歴1〜5年の人へ／自分のスタイルがまだ定まっていない時期に。」 | 「個別株をはじめて間もない人へ／買った理由を、書いて残すところから。」 | 上達の約束に読める語を避ける |
| who | 「銘柄は選ばない／…AIは選び方だけを見ます。」 | 「銘柄は選びません／選ぶのはあなた。このサイトは、書いた理由を残して、あとで並べるだけです。」 | AI は選び方を見ていない |
| who | 「実際の売買は不要／…見送りとして記録できます。」 | 「実際のお金は動きません／仮想資金で売買を記録します。過去に実際に買った株を、あとから記録することもできます。」 | 「見送り」の欄は無い |
| memo | h2「答えは出さない。／問いを返す。」 | 「答えは出さない。／書いたことを、残す。」 | 問いを返す機能は無い |
| memo | 欄「銘柄／根拠／撤退条件」 | 銘柄＋`/trade` の3つの問い（見立て／注目／降りる条件）。「ハヤマ製菓（架空）」の例を書き直す | 実物の欄 |
| memo | 赤ペン「何の数字が…」「どこまで下がったら…」 | 置かない。各欄の横に規則の1行（例「降りる条件が空欄 → 25点のうち0点」） | 添削無し・Q5 |
| memo | 「判断プロセス点 30 / 100」 | `scoreRecord` で計算した値＋直下に SCOPE_NOTE | 作った数字にしない |
| memo | 「点数は結果ではなく…」 | SCOPE_NOTE＋「記入例の会社は架空です。」 | 「点数」は禁止語 |
| axes | h2「AIが見る、5つのこと。」 | 「点が付く、5つのこと。」 | 点は規則で付く |
| axes | 「当たったかどうかは見ません。…」 | 「株価も損益も使いません。書いた欄の中身だけから、決まった規則で付けます。」 | 「当たった」は禁止語 |
| axes | 25/25/20/15/15・項目名 | 30 根拠の具体性／25 降りる条件／15 予定の期間／15 材料が2種類以上／15 注目（`SCORE_WEIGHTS`×`SCORE_ITEM_LABEL`・説明は `SCORE_ITEM_RULE`） | 決定2 |
| axes | 「数字は配点。合計100点が判断プロセス点になります。」 | 「数字は配点です。合計100点。」＋SCORE_PAST_NOTE | 過去の記録は換算 |
| process | h2「勝ちと、／良い判断は別もの。」 | 「結果と、／書いた過程は別もの。」 | 禁止語 |
| process | 列「負けた／勝った」・行「良い判断／雑な判断」 | 列「下で終えた／上で終えた」・行「判断プロセス点 60点以上／未満」（`QUADRANT_AXIS_LABEL`・`PROCESS_THRESHOLD`） | 決定3 |
| process | マス「不運／実力／学び／運」 | `QUADRANT_SUB`＋直下に QUADRANT_NAME_NOTE（一字も変えない） | /review と同じ |
| process | 「いちばん気づきにくいのは、右下。」 | 「いちばん気づきにくいのは、右下の「運」です。」 | 法務確認 S-D0 |
| review | h2「続けると、／クセが見える。」 | 「続けると、／書けていない欄が見える。」 | 効果の約束を避ける |
| review | 棒「買う理由／想定期間／撤退条件／逆のシナリオ」・% | `COMPLETENESS_LABEL`＋「24件のうち7件（29%）」件数併記 | 無い欄を出さない |
| review | 「24枚書いた場合の表示例。数字は架空です。」 | 「24件書いた場合の表示例です。数字は架空です。」 | 決定7 |
| how | h2「1枚、5分。」 | 「1件の記録が、3つの段で育つ。」 | 「◯分で」型は禁止 |
| how 1 | 「書く／銘柄、買う・売る・見送る、根拠、…」 | `labelOf('/trade')`・`hintOf`・「問いは3つ（見立て・注目・降りる条件）。理由と、やめる条件を書かないと記録できません。」 | 実物の欄 |
| how 2 | 「添削が返る／…」 | `labelOf('/learn')`・`hintOf`・「左右に並べて読む画面は準備中です。」 | 添削は無い |
| how 3 | 「振り返る／10枚たまると傾向が出ます…」 | `labelOf('/review')`・`hintOf`・「{N}営業日ほど経つと…同じことを5回書くと、共通するところを1つだけ出します。記録が10件たまると、書けている項目の傾向を出します。」（数は定数） | 名は「振り返り」 |
| how | 番号「1」「2」「3」 | 出さない（`<ol>`） | check-entry 229 |
| not | 「売買の推奨／買うべき銘柄も、目標株価も出しません。」 | 「どの銘柄を買うかも、いくらになるかも出しません。」 | 打ち消しでも禁止語は落ちる |
| not | 「値動きの予想／『このまま続けたら』…」 | 「この先の株価は出しません。」 | 決定4・Q4 |
| not | 「作られた数字／AIが示す数字は…」 | 「画面の数字は、実際の株価（出所と時点つき）と、あなたの記録を決まった規則で数えたものです。例の数字には『架空』と書きます。」 | /learn と合わせる |
| faq | `<details>` | `<dl>` で全部見せる | check-entry 194・R7 |
| faq Q1 | 「…『見送り』として書けます…」 | 「使えます。仮想資金で売買を記録します。過去に実際に買った株を、あとから記録することもできます。」 | 見送り無し |
| faq Q2 | 「決済を入力したとき、または想定期間が過ぎたとき…」 | 「売り終えたとき、または書いた予定の期間が過ぎたときです（買った日と期間の終わりの日の終値どうし）。期間を書いていない記録は、売り終えるまで『結果待ち』です。」 | D2 |
| faq Q3 | 「点数が低いと、負けるということですか。」 | 「点が低いと、買った値より下で終えるということですか。」→「いいえ。点は書いた欄の中身だけから決まった規則で付け、株価や損益は使いません。60点未満でも上で終えることはあります。その組み合わせを『運』と呼んでいます。」 | 禁止語 |
| faq Q4 | 「[データの扱いを記載]」 | /privacy 3章②の写し＋/privacy へのリンク | 一致 |
| faq Q5 | 「無料と有料の違いは何ですか。」 | 削除 | 決定5 |
| start | 「まずは1枚。」 | 「まずは1件。」 | 単位 |
| start | 「無料プラン：…有料プランもあります。」 | 削除し「保存するときだけログインが要ります。」 | 決定5 |
| footer | 手書きの免責 | 置かない。`<Disclaimer part="general" />`＋既存フッター3行を一字も変えない | check-entry 193 |
| footer | 「運営：[運営者名] お問い合わせ：[連絡先]」・「料金」 | 既存の「運営者情報・お問い合わせ（準備中）」。料金リンクは削除 | 料金無し |
| 全体 | 注記の文字色 `#6E6E73` | `--muted #8E8E93` | 4.14 で不合格 |

### 黒の地のコントラスト（手計算・正は check-theme）

| 組み合わせ | 比 | 判定 |
|---|---|---|
| `#F5F5F7` 地／カード | 19.29／17.6 | 合格 |
| `#A1A1A6` 地／カード `#0F0F0F` | 8.16／7.45 | 合格（本文・注記に可） |
| `#6E6E73` 地／カード | 4.14／3.78 | 不合格 |
| 黒文字 on `#F5F5F7` | 19.29 | 合格 |
| `#FF6B6B` | 7.57 | 合格 |
| `#64D2FF` | 約12.2 | 合格 |
| `#5E5CE6` | 約4.15 | 文字には使わない |
| 枠 白12% | 1.27 | 不合格（区切り線の下限 1.3）→ 18% で 1.55 |
| `#A1A1A6` on 光の玉の芯 | 藍 .75 で約3.0／水色 .6 で約1.8 | 不合格。上限: 藍 .5（4.6）・水色 .2（5.8） |

## 5. リスクと対策

1. 法務: ホームで点・4マス・配点を見せる＝「点を広告に使う」に当たるか（E24・DECISIONS 2026-11-08・2026-11-07）。→ S-D2b に切り出し、legal の判定後。
2. 黒の地で読めない文字 → check-theme に光の玉の上のコントラスト計算、R5 の読み替え（1画面2つまで・濃さの上限・注記を玉の上に置かない）、`infinite` 無し（玉は静止）、スクロール入場無し（§5-6）、`backdrop-filter` 無し（R11）。
3. 検査の書き換えで守りが消える → builder が「残す／差し替える」一覧を先に出し reviewer が確認。法務の定数・3段と NAV・`/study` 入口・`/watch` 二択・禁止語・`<details>` 無し・13px 未満なし は意味を変えず残す。
4. 他ページへの波及（`/stocks` `/simulate` `/privacy` `/study`）→ リンク下線を globals に1つ。S-D1 後に check-lab-9983 を走らせ、落ちたら別の会話へ渡す。
5. 別の会話との衝突（ホームが `lib/lab/9983.ts`・`fixed-note.ts` を import）→ 自分の行だけコミット。

## 6. 落ちる検査の見込み

| スライス | 見込み | 方針 |
|---|---|---|
| S-D1 | check-theme 約30件、check-chart-palette の既定、check-signals-undecidable 1件 | 期待値を黒の地に。新検査（光の玉・リンク下線・`#6E6E73` 不使用） |
| S-D2a/b | check-entry 120〜150件、check-theme 2件、check-headings HERO | 見た目の値は作り直し、法務・構造は残す |
| S-D2a/b | check-features・check-watch-reachable・check-lab-9983 | 緑のままが条件 |
| S-D3〜5 | 各数件〜十数件 | 該当 check-review*・check-trade-reason を毎回全部 |

`next build` は使えないので `npx tsx scripts/check-*.ts` を全部走らせる。

## 7. DECISIONS.md 追記案

```
## 2026-11-14: サイト全体を黒の地（#000）に切り替え、ホームをオーナーの手本（Claude Design）で作り直す。/trade・/learn・/review はトークンで追随させ、画面ごとのスライスで見た目をそろえる（S-D1〜S-D5）
- 背景: オーナーが Claude Design で作った黒基調のホーム（Main/Phone.dc.html）を持ち込み、7点を決めた（3段だけ・配点は SCORE_WEIGHTS・4マスは「判断プロセス点 60点以上／未満」・「過去の似た場面では」・料金と無料の語なし・全体を黒に・例は架空と明記）。2026-11-16 に Q1〜Q5 も推奨どおり（入口は「1件目のメモを書く」・/trade は見た目だけ・AI の実例2件は残す・「過去の似た場面では」は公開と同時・赤は入力の誤り専用）。2026-10-12 L1（明るい地）を覆す
- 決定: 切替は :root の22トークンの値の差し替えだけ（SV1a/L1 と同じ仕組み。data-theme・明暗の切替は作らない。@theme inline の27色名は不変）。地 #000・面 #0F0F0F・文字 #F5F5F7／#A1A1A6／#8E8E93・主ボタンは白いピル（--brand #F5F5F7・--on-brand #000）・線は白18%。ロゴは *-night.svg。フォントは Geist＋Noto Sans JP（Inter は入れない）。ホームの点・配点・4マス・項目名は lib/review/report の定数から描き、記入例の点は scoreRecord で計算する。点を使う節（S-D2b）は legal-compliance の判定の後
- 覆すもの: 2026-10-12 L1／2026-10-14 (2)③④⑤（線・グラデーション・すりガラスの禁止）をホームについて／2026-10-25（明朝・ピル却下・大見出し却下）／DESIGN §2 の同形カードの格子・中央揃えの禁止（ホームだけ）／§5-2 の 700 禁止（ホームの見出しだけ）／§3「クセの実物をホームに出さない」（表示例と明記して出す）
- 却下: next/font/google／ホームだけ data-theme／backdrop-filter／光の玉の漂う動き（infinite＝R4）／スクロールの入場（§5-6）／#6E6E73（4.14）／枠 白12%（1.27）／手本の配点・「勝った／負けた」・「このまま続けたら」・「無料で始める」・「料金」・赤ペンの添削・「AIが見る」・「見送り」「逆のシナリオ」
- 不変条件: 文字 4.5・輪郭 3.0・区切り線 1.3（黒の地で再計算・光の玉の芯の上も）／R1〜R12／法務の定数（DISCLAIMER_TEXT・NOTE_AI・PICK_NOTE・「売買で実際のお金は1円も動きません。」・SCOPE_NOTE・QUADRANT_NAME_NOTE・フッター3行）は一字も変えず・畳まず・半透明の面に載せない／3段の並びと NAV・labelOf／学ぶ節のコードと /study の入口は残す／/watch は二択のまま／例の数字には「架空」「表示例」を明記し本番データに混ぜない／「過去の似た場面では」は SHOW_SIMILAR_SCENES が true になるまでホームに書かない。目的: 見た目を大きく変えても、助言に見えない線・実データの原則・読める文字を1つも緩めないため
```

## 8. 確証の弱い点
- コントラストは手計算。正は check-theme。ぼかしで芯は薄まるが、検査は安全側（ぼかし無し）で計算。
- E24 の「広告」にホーム（入口のページ）が含まれるかは解釈。legal-compliance の判定が要る。
- ホームに `score.ts` を import すると JS が増える（量は未測定）。
- `check-lab-9983.ts` が色やトークン値を見ているかは未確認。S-D1 後に走らせる。
- Phone.dc.html は文言だけ照合。390px の並びは designer が S-D0 で確認。
- Geist ≠ Inter。どうしても Inter なら `@fontsource-variable/inter`（同梱方式）を足す案。
