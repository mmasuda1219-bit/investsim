# 「振り返る」作り直し Phase 1 実装計画（architect 2026-11-07・オーナー承認 2026-11-07「全部推奨どおり」）

前提: `SPEC.md`（A 節が優先）・`reference-demo.html`。D1〜D6 はすべて推奨で確定。

## 方針
/review の上部（主ボタン「過去の取引を入れる」の直下）に縦スクロールの「振り返りのレポート」を置く。並び 01 蓄積 → 02① 傾向 → 02② 4マス → 05 今回の分析。下の記録一覧・仮想資金・「記録をやり直す」は残す。既存の HabitSummary はレポートの下へ移す（D4）。
計算は `lib/review/report/` の純関数。判断プロセス点は `score.ts` の1か所（`SCORE_WEIGHTS`・`PROCESS_THRESHOLD = 60`）。点の入力型に買値・売値・損益を入れない（ReviewRecord から id・seq・source・entryAt・entryReason だけを Pick）。
根拠の種類は `lib/review/habits/catalogue.ts` の `materialsOf`（5区分）＋「どれにも当たらない」。デモの「割安さ」「リスク想定」は作らない。
今の記録に無い項目は作った値で埋めない（原則9）: 逆のシナリオ20点は外して配り直し（D1）。レーダーの「リスク想定」軸は「【注目】を書いた割合」に名前ごと差し替え、「『外れるとしたら』を書く欄は、まだありません」と1行。
部品は `components/review-report/`（`components/review/**` は凍結）。

## score.ts（v0）
| 項目 | 配点 | 付け方 |
|---|---|---|
| 根拠の具体性 | 30 | 見立てに単位つきの数字があり、かつ会社の事実の材料もある＝30、片方＝15、無し＝0 |
| 降りる条件 | 25 | exitRuleKind が数値の種類（pricePct / priceValue / 数字つき company・combined）＝25、文だけ＝12、空・`isNoRule`＝0 |
| 予定の期間 | 15 | `parsePlannedHold` で読めた＝15 |
| 材料が2種類以上 | 15 | `materialsOf` が2種類以上＝15 |
| 【注目】 | 15 | 書いてある＝15 |
- 入力欄に無い項目は分母から外して100点換算（過去の取引の入力には【注目】欄が無い→85点満点を100に換算）。
- 見出しの無い古い記録は点を付けず件数だけ。返り値 `{ total, items:[{key, earned, max, applicable}] }`。

## outcome.ts（D2）
- 売り終えた記録: 売った株数で重み付けした売値平均 vs 本人の記録の買値。
- 予定の期間が過ぎた保有中: `entryAt + plan.days` 以降の最初の日足終値 vs 買った日の日足終値（同じ取得元）。
- 勝ち(>0)／負け(<0)／±0（4マスに入れず件数だけ）。予定の期間が無い保有中は「結果待ち」。既定期間を当てはめない。
- 日足が取れない記録は「評価できなかった N件」。値で埋めない。株価は既存の market プロバイダ（/api/stocks/[symbol]/history と同じ経路）。

## aggregate.ts
月ごとの件数・点の月平均（0件の月は線を切る）／根拠の内訳（延べ数で割合）／書けている割合（見立て・予定の期間・降りる条件・注目）／4マス／根拠別平均リターン（1区分3件未満は出さない）／レーダー: 今回＝直近10件、前回＝その前10件。軸: 具体性／注目を書いた割合／出口の計画（数値1.0・文だけ0.5）／材料の幅（種類÷5）／記録の継続（書いた週÷期間の週）。

## text.ts
割合は必ず「24件のうち7件（29%）」。02① の見出しは一番書けていない項目から型どおりの文。05 の3行は軸ごとの固定文で行き先は /trade の欄名のみ。10件未満は「記録が10件に満たないため、件数だけを並べています」（「あと◯件」は書かない＝R12）。点と4マスには「書いた材料と過程についての点で、銘柄や売買の良し悪しではありません」を組にする。

## 表示・動き（MC 決定）
縦1ページ＋目次（PC左に追従、スマホ上部の横スクロールのチップ）。IntersectionObserver は `components/review-report/useRevealOnce.ts` だけ。1回発火で監視終了。動きは形の変化だけ（棒の scaleX、線の stroke-dashoffset、レーダーの1回の変形 900ms 以内・requestAnimationFrame）。文字は最初から表示（opacity 0 で待たせない）。カウントアップ・infinite 禁止。reduced-motion は最終状態で静止。
色は意味だけ。損益・根拠別の棒に緑／赤を使わない（符号と位置）。4マスは淡い地の色の差＋言葉、「運」だけ縁取り。課題の強調は既存の注意色トークンの文字と言葉。免責は常時（R7）。図は inline SVG、`role="img"`＋同内容の `aria-label`、2系列以上は凡例、主な値は直接ラベル。390px で崩れない。

## 作るファイル
- `lib/review/report/{types,score,outcome,aggregate,text}.ts`
- `components/review-report/{ReviewReport,ReportToc,Accumulation,Tendency,LuckQuadrant,Analysis}.tsx`・`useRevealOnce.ts`・`charts/{MonthBars,ScoreLine,Donut,CompletenessBars,DivergingBars,Radar}.tsx`
- `scripts/check-review-report.ts`: 点が価格に依存しない／4マス境目 59・60・61・±0／書けている割合・100点換算／結果の定義（一部売り、期間当日と前日、日足無し）／並べ替えても同じ答え／禁止語（推奨・買い時・目標株価・予想・上がる・儲かる 等＋`scripts/lib/habits-forbidden.ts`）／損益と根拠別の棒に `--success`/`--danger`・緑・赤が無い／`infinite`・カウントアップ・IntersectionObserver が useRevealOnce.ts の外に無い／fixtures を import するのは確認ページだけ
- `scripts/fixtures/review-report-seed.ts`: 開発専用24件。実在しない記号（見本A〜）、合成日足、取得元ラベル「開発用の見本」、見分け用文字列 `SEED-FIXTURE-DO-NOT-SHIP`。デモの数値（24件、撤退条件の記載率29%前後 など）がおおよそ出る形
- `app/dev/review-report/page.tsx`: 本番では `notFound()`。見本は `process.env.NODE_ENV !== 'production'` の中の `await import()` でだけ読む。noindex・sitemap に載せない。`next.config.ts` は凍結（pageExtensions 不可）。作る前に `node_modules/next/dist/docs/` で notFound と分岐の除去を確認。ビルド後に `.next` を見分け用文字列で検索する検査を付ける

## 変えるファイル
- `app/review/page.tsx`: レポートを差し込み、HabitSummary をその下へ。日足取得は「予定の期間が過ぎた保有中」の銘柄だけ・重複除去・最大6銘柄（7つ目以降は「株価をまだ取りに行っていません N件」）。レポート部分だけ幅を広げる。他の節は触らない
- `app/review/[recordId]/page.tsx`: 札の文言（D6）→「このサイトは、銘柄や売買の良し悪しを判定しません。点を付けるのは、書いた材料と過程だけです。」
- `scripts/check-review.ts`: 1番「合成スコアを作っていない」から `lib/review/report/**` だけを理由と日付（オーナー決定 2026-11-07）つきで除外。lib/review の外へ逃がしてすり抜けない。9番の画面構成の期待を更新
- `scripts/check-review-record.ts`（札の文言）・`scripts/check-review-habits.ts`（HabitSummary の位置）
- `DESIGN.md`: §5-6 に useRevealOnce.ts だけの例外／§6-4 維持＋根拠別の棒は無彩色と追記／§6-15 札の文言／§6-21「振り返りのレポート」新設／§6-20 の「%を使わない」は HabitSummary に限ると明記
- `DECISIONS.md`: 追記（下）
- 変えない: `lib/review/**` の既存ファイル、`components/review/**`、`next.config.ts`、`app/study/**`・`components/lab/**`・`lib/lab/**`・`scripts/check-lab-9983.ts`（別の会話が作業中）

## 別スライス
- Phase 1b「過去の似た場面」（D3）: 同じ銘柄の日足で似た場面（直近20日騰落の区分×出来高比の区分×±3%日）→ 予定の期間（無ければ20営業日）後を「N回のうちM回」＋最小・中央・最大。米国株は SEC 8-K items。日本株は EDINET 鍵の登録後。ほかの銘柄は名前を出さず合計だけ。5回未満は節ごと出さない。期間・本数・出所・時点と「過去の分布であり、将来を予測するものではありません」を常時
- S-L2「学ぶ」を見せない（D5）: `SHOW_LAB_9983=false`、`NAV` から /study を外し3段「書く → くらべる → 振り返る」、`NAV_FIXED`（check-features・check-theme）、check-lab-9983 (e)(g)（別会話のコミット後）、check-entry のホーム節数、COMPANY.md 原則12・conventions・DESIGN §6-7

## DECISIONS.md 追記案
## 2026-11-07: 振り返りの上部に「振り返りのレポート」（01・02①・02②・05）を置き、この画面に限って判断プロセス点と4マスを出す（Phase 1・今ある trades.reason だけ・スキーマ変更なし）
- 背景: オーナーが見本 docs/review-redesign/reference-demo.html と SPEC.md を持ち込み、点と4マス（「運」の強調）をデモどおり出すと決定（SPEC A-1〜5）。DESIGN §6-15/§6-20・DECISIONS 2026-09-30/2026-10-25 の「点数を付けない」「%にしない」と衝突する。オーナーは 2026-11-07 に D1〜D6 をすべて推奨で承認
- 決定: 点は lib/review/report/score.ts の1か所（SCORE_WEIGHTS・PROCESS_THRESHOLD=60）。入力型に価格・損益を入れない。逆のシナリオの20点は外して配り直し、入力欄に無い項目は分母から外して100点に換算する。根拠の種類は materialsOf の5区分＋「どれにも当たらない」。結果は「売り終えた」か「予定の期間が過ぎた（日足の終値どうし）」だけ。割合は件数と併記。部品は components/review-report/、IntersectionObserver は useRevealOnce.ts だけ（§5-6 の例外）。「過去の似た場面」は Phase 1b
- 却下: 【注目】を「リスク想定」と呼び替える（欄の中身を偽る）／保有中に20営業日を既定で当てはめる（本人が書いていない期間）／点の計算を lib/review の外に置いて check-review.ts をすり抜ける／見本データを本番の束やDBに入れる／数字のカウントアップ・infinite
- 不変条件: 点は損益を読まない（価格を変えても同じ）／損益と根拠別の棒に緑・赤を使わない（§6-4）／「あと◯件」と書かない（R12）／免責は常時（R7）／銘柄の推奨・将来の値を出さない。目的: 過程の点を「銘柄の良し悪し」に読ませず、実データだけで判断のクセに気づかせるため
- 影響: lib/review/report/*・components/review-report/*・app/review/page.tsx・app/review/[recordId]/page.tsx（札の文言）・scripts/check-review-report.ts・check-review.ts・check-review-record.ts・check-review-habits.ts・scripts/fixtures/review-report-seed.ts・app/dev/review-report/page.tsx・DESIGN.md §5-6/§6-15/§6-20/§6-21

## リスク（出荷前に必ず）
1. 法務の線を越える（点・4マス・「雑な判断」、点のプロファイリング性と /privacy）→ 出荷前に legal-compliance
2. 今のデータでは中身が薄い（materialsOf が厳しい・結果が少ない）→ 下限（10件・3件）
3. 既存の検査との衝突 → 外す範囲を最小に、理由を書く
4. 動き・配置の崩れ（目次の追従とヘッダー、390px）→ qa
5. 見本の本番混入 → `.next` 検索の検査を出荷の門に
