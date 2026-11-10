# 次にやること（UX改善ロードマップ）

> ## 🚩🚩🚩🚩🚩 現在地（2026-11-08）— これが最新
>
> **「振り返りのレポート」Phase 1 = 実装完了・reviewer（critical 0）・qa（出荷の門 合格）済み・legal-compliance 確認中・コミット前**。
> オーナーがクラウドで作った見本 `docs/review-redesign/reference-demo.html` を `/review` の上部に導入した（2026-11-07 決定・D1〜D6 承認）。
> 節は 01 これまでの蓄積 → 02 見えてきた傾向 → 03 運と実力の切り分け（判断プロセス点 60 で分ける4マス）→ 04 前回からの変化（レーダー）。
> 計算は `lib/review/report/`（点は `score.ts` 1か所・価格を読まない）、部品は `components/review-report/`、開発用の確認ページ `/dev/review-report`（本番は 404）、
> 検査 `scripts/check-review-report.ts`（出荷の門 (11)＝`.next` に見本の印が無い）。記録: `DECISIONS.md` 2026-11-07・`DESIGN.md` §6-21・`docs/review-redesign/{SPEC,PLAN-phase1}.md`。
>
> ### 残っている作業（順序つき・2026-11-08 時点）
>
> 0. **人間ゲート②（出荷前承認）→ コミット**。legal の結果を反映してから。コミットは `DECISIONS.md` の**自分の節だけ**を載せる（別の会話が 2026-09-24 の節を編集中＝`git add -p` か update-index）。
>    別の会話の未コミット（`app/study/**`・`components/lab/**`・`lib/lab/**`・`scripts/check-lab-9983.ts`）は混ぜない。`docs/` を追跡するかは下の旧 3 と同じ論点（`docs/review-redesign/` と `docs/vision/` が増えた）。
> 0-b. **S-L2「学ぶを見せない」**（オーナー決定 2026-11-07・別スライス）: `SHOW_LAB_9983=false`、`NAV` から `/study` を外して3段「書く → くらべる → 振り返る」、`NAV_FIXED`（check-features・check-theme）、
>    `check-lab-9983.ts` (e)(g)（**別の会話がコミットしてから**）、`check-entry.ts` のホーム節数、`COMPANY.md` 原則12・conventions・`DESIGN.md` §6-7。作ったものは消さない。
> 0-c. **Phase 1b「過去の似た場面では、こうだった」**: **1b-1（同じ銘柄の日足・`882a773`）と 1b-2（米国株・SEC 8-K 2.02「過去の業績の発表の届出では」・`f6ee82e`）はコミット済み。どちらも表示スイッチ off**（`SHOW_SIMILAR_SCENES`・`SHOW_EARNINGS_SCENES`）。
>    **本番で on にする前の条件**: 弁護士確認 E21（補足・補足その2の質問 (i)〜(viii)）／`/privacy` 3章②に「記録の銘柄と買った日を使い、公開の株価と SEC の届出から回数を数えて本人に表示する（保存しない）」を追記して公開（オーナーの穴埋めと一緒に）／sec-events の口に回数制限／本番に `SEC_CONTACT_EMAIL`／有料側に入れない・回数を宣伝に使わない／本物の記録で qa の確認点をやり直す。
>    残り: ほかの銘柄は 1c（集まりの偏り対策を決めてから）、日本株（EDINET・TDnet）とニュースの蓄積は設計だけ。宿題: 規則の全文が長く結果より先に来る（スマホでスクロールが長い）→ E21 の文が固まるときに順を見直す。大手銀行（3年分遡れない）は出ない。
> 0-d. **Phase 2「考え方へのアドバイス」**（LLM・引用の実在と禁止語の検証つき）と **「書く」の作り直し**（根拠タイプ・逆のシナリオ・自信度・見送りの欄＝マイグレーション）は、オーナーがデザインしてから。
> 0-e. 小さな負債: `outcome.ts` の `dayKey` が UTC（日本株の日足で境目が 9 時間ずれ得る）／「記録の継続」の軸の意味（同じ週に10件でも100）を strategist に／`SHOW_LAB_9983` の定数名／`docs/vision/review-vision.{html,pdf}`（2026-11-07 のビジョン資料・Oura の型）は参考として残す。
>
> ---
>
> ## 現在地（2026-10-20）— 1つ前
>
> **🚢 S-L1a「学ぶを `/study` で公開する」= 出荷済み**（`ced54cc`。オーナー決定 2026-10-19・人間ゲート①承認済み）。
> 2026-10-09 に隠しページ `/lab/9983` として作った「添削プロトタイプ」を **`/study` に引っ越して公開**した。
> `SHOW_LAB_9983 = true`・noindex を外した・`app/sitemap.ts` に載せた・`/lab/9983` は 404（308 は足さない決定）。
> 添削 §3 の見出しを「誤り・要確認」→「計算の確かめと、確認したいこと」に（断定から問いの形へ）。
> h1 の直下に1社固定の断りを無条件で出す。`/trade` へ銘柄を引き継がない（`?symbol=` を作らない）・`/stocks/` へ繋がない。
>
> **🚢 S-L1b「ナビを4段にする」= 実装完了・検査緑・コミット前**（2026-10-20）。`NAV` が4本（学ぶ `/study` → くらべる `/learn`
> → 書く `/trade` → 振り返り `/review`）になり、下部ナビは4列・**段の番号は全廃**（「01 書く」→「書く」）。
> 「読み返す」→「振り返り」は**ナビと段ラベルだけ**で、画面の中の動詞「読み返す」（h1「書いたことを、株価と並べて読み返す」・
> 「この1件をくわしく読み返す →」）は残した。呼び名と説明文は `labelOf(href)`・`hintOf(href)` で**路から引く**形にした
> （添字 `NAV[0]` のままだとホームの文が「実際に書くのは『学ぶ』」になって嘘になる）。文書とコードの4段がこれで揃った。
>
> ### 残っている作業（順序つき）
>
> 1. **生の NUL バイトが入っているソース 3 ファイル**。いずれも「鍵の区切り」に NUL を使っており、
>    それが `'\u0000'` の**エスケープではなく実体のバイト**になっている:
>    `lib/lab/citations.ts:27`（`sourceKey` の `.join(…)`）・`lib/ai-usage/limit.ts:65`（`fileKey`）・`lib/review/judgement.ts:62`（`lotKey`）。
>    このため `grep -rn` がこれらを「Binary file … matches」と言って中身を出さず、`git diff` も `Bin 6708 -> 6702 bytes` としか言わない。
>    2026-10-19 の注釈の洗い出しで citations.ts を**見落としかけた**（検索にかからないファイルがあると、改名や文言の一斉変更がここだけ抜ける）。
>    3 ファイルとも `'\u0000'` のエスケープに直す（振る舞いは変わらない・各 1 行）。
>    棚卸しの手段: `git ls-files` を回して各ファイルのバイトに `0x00` が無いか見る（検査に入れてもよい）。
> 2. **`NAV`・`labelOf`・`hintOf` を `lib/nav.ts` に切り出す**（2026-10-20 レビュー W5）。いまは `components/SiteNav.tsx` に
>    置いてあり、そのファイルは `'use client'` で `StockSearch`・`AuthMenu` を引き込む。サーバ側の画面から呼び名を引きたく
>    なったときにクライアント境界を跨ぐので、`'use client'` の無い `lib/nav.ts` へ移し、`SiteNav` からは再 export する。
>    読み先を直すのは検査4か所（`check-features.ts`・`check-theme.ts`・`check-entry.ts` の `navLabel`・`check-lab-9983.ts` (e)）。
>    当面は `check-features.ts` の「`'use client'` の無いファイルが labelOf / hintOf を import していない」検査で気づけるようにしてある。
> 3. **`docs/` を git で追跡するか決める**。`docs/drafts/lawyer-questions-evaluation-2026-10-05.md`（弁護士向け質問。
>    E18 は 2026-10-20 に「公開画面での指摘」前提へ書き換え済み）・`privacy-2026-09-30.md`・`terms-2026-09-30.md` の3本が
>    **未追跡**のまま。追跡しないならどこに置くか、追跡するなら弁護士に出す前の草案を公開リポジトリに入れてよいかを決める。
> 4. **`/study` の手入力データの更新運用**（`lib/lab/9983.ts`）。数値は手入力の実データで、全数値に出典が付いている（`Sourced<T>`）。
>    **次の決算は例年1月上旬**（ファーストリテイリングの第1四半期）。発表されたら ①`lib/lab/9983.ts` の数値と `SOURCES` の URL を更新
>    ②`fyLabel`・`latestFyLabel` の期を1つ進める ③`scripts/check-lab-9983.ts` (k) が「前期比の計算値が会社公表の % と一致」を見るので、
>    ここが落ちたら数字の写し間違い。**取り込みを自動化しない限り、古い数字が画面に残り続ける**のが最大の負債
>    （原則9 の「恒久的なフォールバックにしない」に触れる手前）。
> 5. **`/learn` → `/compare` の将来スライス**。いまの `/learn` は「条件を決めて過去に当てる」バックテスト画面で、段の呼び名
>    「くらべる」と中身が合っていない。本来の「自分のメモと AI のメモを並べる」中身（S3）を作るときに、URL も `/compare` へ
>    移すかを決める。**移すなら 308（恒久転送）が必要**（`/learn` は公開済みで外から来る人がいる＝`/lab/9983` と違って転送を省けない）。
>    `next.config.ts` と `app/sitemap.ts`・`NAV` の3点が連動する。
> 6. **`SHOW_LAB_9983` の定数名の負債**。画面の住所は `/study`・段の呼び名は「学ぶ」になったのに、定数名・検査スクリプト名
>    （`scripts/check-lab-9983.ts`）・ディレクトリ名（`lib/lab/**`・`components/lab/**`）は `lab/9983` のまま。2026-10-19 は
>    **わざと改名しなかった**（import 40本以上と検査900行超を同時に動かすと、公開の差分が読めなくなる）。改名するときは
>    `SHOW_STUDY` などに1スライスで通し、`lib/features.ts` の並びの検査（`check-features.ts`・`check-lab-9983.ts` (g)）も一緒に直す。
>
> **据え置いたもの**: `LAB_CRITIQUE_AI` は `false` のまま（添削 §3 の AI＝S-B は `/privacy`・`/terms` を公開するまで開けない。
> 個人情報保護法28条・DECISIONS 2026-10-09 の不変条件）。`next.config.ts` は凍結（`/lab/9983` → `/study` の 308 を足さない）。
> 添削の下の注記2つ（範囲を断る文・バッジ）は **12px のまま**（2026-10-20 オーナー承認。13px 以上はホーム（L2）だけの値で、
> ほかの画面の下限は 12px＝`DESIGN.md` §10-00）。
> 計画にあった `check-review-record.ts` の1か所は、中身が**動詞の「読み返す」**（「この1件をくわしく読み返す →」・
> 「ログインして記録を読み返す」）だったので**触っていない**（変えたのは段の呼び名だけ、という決定どおり）。
>
> ## 🚩🚩🚩🚩 2026-09-30 夜の記録
>
> **🚢 この日に出荷したもの**: `ddffee6` `/simulate` を `/learn` へ転送／`3013abd` **S1「3段の道」**／`30aad4f` **S2「プレゼン型ホーム」**／**S2b「振り返りの作り直し」（オーナー「出荷していいよ」）**
>
> **S2b の中身**: `/review` を「①日付 → ②**買う前に、あなたが書いたこと（主役）** → ③売るときに書いたこと → ④株価の折れ線＋ずれの1文 → ⑤数字は最下部」に。5節→3節（「取引履歴」を削除・金額とリセットを最下部へ）。**5件以上で4/5以上が同じ側のときだけ「あなたのクセが、1つ見えてきた。」を1つ**（軸4つ・損益との相関は見ない）。新規 `lib/review/patterns.ts`・`lib/review/exit-rule.ts`・`components/review/PriceSincePanel.tsx`・`scripts/check-review.ts`（154件）。決定は `DECISIONS.md` 2026-09-30（2本目）
>
> **🔴 S2b レビューで見つけた critical（出荷前に塞いだ）**: 降りる条件に「**株価が2倍になったら**」と書くと図に「降りる条件 **$2.00**」の線が引かれ、「書いた条件（$2.00）にはまだ触れていません」と**本人が書いていない条件を断定**していた（「株価が3割下がったら」→$3.00、「株価が下がったら100株売る」→$100.00 も同様）。数字の直後の単位・助数詞（倍・割・株・日・か月…）を見ずに拾っていたのが原因。→ **単位が付いていたら null**。意地悪な文8通り＋買値の安い銘柄で検査に追加
> **あわせて直した warning 5件**: W1「終値では触れていません」と明記（安値で割っていた可能性を無かったことにしない）／W2「決めていなかった」を条件として扱わない（過去取引の記入例がこの文言）／W3 買った当日・5年より前を「取得できませんでした」ではなく理由を書く／W5「数字ではない」→「株価の値ではない」（画面に 15% が見えていて矛盾）／W4 分割して売った1回の買いを1件に間引く（間引かないと2回しか買っていない人に「5件のうち4件」と言う）
>
> **検査の合計: 1,150 件・FAIL 0**（S1 出荷時 753 → S2 819 → S2b）
>
> **⚠️ 実データでの描画は未確認**（ログインできないため）。本番は登録2名・売買1件で、**クセが出る人は現時点でゼロ**＝実際に出るのは段階0〜2だけ。**オーナーがご自身のアカウントで `/review` を開いて見てくださるのがいちばん有効**
>
> **🟦 新規（2026-09-30 夜・オーナー仕様受領）: 「1件のふりかえり」画面 `/review/[recordId]`**。仕様の原文は scratchpad `spec-review-record.md`（8節: ヘッダー＋判定バッジ「判定：まだ分かりません」／あなたが書いたこと／ロジックの検証（前提に4種の判定）／言ったこと vs やったこと（2段のタイムライン）／基準率（コード計算）／逆の見方（AI 検索・出典 URL 必須）／次の問い（質問3つ＋自由記述）／フッター）。AI ジョブ A〜D は別エンドポイント・スキーマ検証で推奨・予測・正誤判定・点数を弾く。**オーナー決定: 見た目は仕様の明るい配色ではなく夜のテーマに写像する**（明暗の切り替えは作らない・9/24 決定を維持）。architect（計画）・legal-compliance（§3/§5/§6/§7 の可否）・researcher（Web 検索ツールと10年日足の可否）を並行で起動中 → 揃い次第 **人間ゲート①**
>   - **✅ legal-compliance（2本目）: 利用規約・プライバシーポリシーの草案** → `docs/drafts/privacy-2026-09-30.md`・`terms-2026-09-30.md`（**未コミット・未承認**）。Anthropic の条件を原文で確認: **商用規約「Customer Content を学習に使ってはならない」**・**30日以内に自動削除**（例外あり）・所在は「米国ほか」・ZDR は個別契約（未締結）。**コードから分かった訂正3つ**: ①認証は **Google OAuth**（`app/auth/login/page.tsx:15-22`）＝氏名・プロフィール画像も受け取り得る ②**退会の口が無い**。「記録をすべて消す」は `source='practice'` しか消さない（`0007:120-131`）③`lib/report/claude.ts:26-29` は API キーが無いと **`claude` CLI にフォールバック**（消費者向け条件＝学習利用の余地）→ **S3b は利用者の文章を CLI 経路に絶対に通さない（fail-closed）**。**オーナーが埋める空欄7つ**: 運営者名／連絡先／Supabase のリージョン／米国の制度の1〜2文（弁護士）／Anthropic の保護措置（弁護士）／管轄裁判所／制定日。弁護士論点 36〜43 を予約（28条の該当性・みなし同意・規則17条2項・OAuth の scope・削除機能の不存在・自己断定・免責の有効性・有料化時の特商法）。**S3b の出荷ゲート＝フッターの「（いずれも準備中）」を実リンクに替えること**
>   - **✅ data-engineer: S3c「あなたが書いていないことの、出どころ」の取得設計**: **米国株＝SEC EDGAR `submissions` API**（ティッカー→CIK→提出履歴が1リクエスト・無料・鍵不要。URL は提出書類のトップページ `…-index.htm`＝実在確認済み。様式は 10-K/10-Q/8-K（＋/A）・20-F/6-K/40-F の完全一致リスト。Form 3/4/5 は除外。**`User-Agent` に連絡先必須・10 req/s**）／**日本株＝EDINET API v2 のみ**（鍵は無料登録。公開 PDF `disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/{docID}.pdf`。**決算短信は EDINET に無い**＝該当0件の期間が多い→節ごと出さない）。**TDnet は不可**（公式 API 月7万円・無料ページは直近31日）。J-Quants は原本 URL 欄が無く不可。Yahoo ニュースは時刻で変わる＋期間指定不可で不可。期間＝買った日の前後30暦日・上限20件（切ったら件数を明記＋全件ページへ）・**公開日昇順・同日は accessionNumber/docID 昇順**・**開いた最初の1回だけ解決して記録に凍結**（`0010_primary_sources.sql`＝0009 と独立）。許可ドメインは**表示用**（`www.sec.gov`・`disclosure2dl.edinet-fsa.go.jp`・`disclosure2.edinet-fsa.go.jp`）と**取得用**（`data.sec.gov`・`api.edinet-fsa.go.jp`＝鍵が載るので画面に出さない）に分ける。**環境変数 `SEC_CONTACT_EMAIL`・`EDINET_API_KEY`（オーナー）**。AI も PP も不要。確証の弱い点: `primaryDocument` の有無（依存しない設計）・EDINET の鍵をヘッダで渡せるか・PDF URL の恒久性・`filings.recent` は直近約1年（古い記録は追加取得）
>   - **✅ 見出しの階層＋「読み返す」の主役の入れ替え（2026-10-05・実装完了・未コミット）**: 決定は `DECISIONS.md` 2026-10-05 の2エントリ。**①見出し**: `h2` を `text-h2 text-ink`（20/600）に統一（`/review` 3・`/review/[recordId]` 6・`/watch` 3・`PrimarySources` 1）。段ラベルを `text-caption text-muted` に。`/trade`・`/review/backfill` の `text-2xl font-bold`／`text-xl font-semibold` を `text-h1`／`text-h2` に（**700 をやめた**）。`Opening` の5分岐を `text-h3 font-normal`（＝リードの文）に。余白 `space-y-6`→`space-y-8`・`space-y-2`→`space-y-3`。**法務が要求する注記は1か所も触っていない**。**②主役**: `/review` のヘッダー直後に主ボタン「過去の取引を入れる」（56px・影なし・常に出す）＋理由の1文。最下部は「記録をやり直す」（消すだけ）。**ナビ・ホーム・`/trade` は不変**。新規 `scripts/check-headings.ts`（122件・未適用の画面は「情報」として件数を出すだけで FAIL にしない＝designer の「一度に全画面を変えない」に沿う）。`check-review` 171→**186**。**合計 1,502 件 FAIL 0**、`tsc` 0、build OK
>   - **実物で確認**: `/trade`（未ログインで全体が見える）を 390/1280 で撮影 → `h1` 24px/600・`h2` 20px/600・横スクロールなし。写真 `shots/headings/trade-390.png`・`trade-1280.png`。**⚠️ 前後比較の画像を作ろうとして失敗した**（素の `globals.css` を inline しても Tailwind のクラスは組み立てが要るので効かず、両方とも同じに見える画像ができた）→ 実物のページの計測値で確かめ直した。`/review` 本体はログインが要るので実描画は未確認
>   - **⚠️ builder が最後の仕上げ（DESIGN.md の追記）で停止** → MC が状態を確認して引き継ぎ、検査とビルドを通した。未適用のまま残っているもの（FAIL にはならない）: `/learn`・`/simulate`・`/stocks/[symbol]`・`components/analyze/*`・`AuthMenu`・`RealtimeQuote`・`TradeModal` の `h2` 5件と `font-bold` 15件。`/watch` 下半分の `h3` 10本と `app/watch/client.tsx:106` の「AI TRADER」（全大文字＝§2 の禁止形）は**触っていない・未決**
>   - **✅ 0010 実行済み・実データで動作確認（2026-10-05・オーナーが Supabase で実行）**: `review_primary_sources`・`primary_source_cache` とも作成済み。`SEC_CONTACT_EMAIL=mmasuda1219@gmail.com`（オーナー指定・`.env.local` に追記＝git には載らない。Vercel にも設定済みとの申告）。SEC は名乗り無しだと **403**、この名乗りで **200**。**本番の実記録3件で解決してみた結果**: AAPL 買い 2026-09-03 → `ok` 1件（8-K/A・2026-09-01）／AMAT 2026-09-29 → `empty` 0件（節を出さない＝正しい）／ASTS 2026-09-29 → `ok` 1件（8-K・2026-09-28）。URL は全件 `www.sec.gov` の提出書類ページ
>   - **🟢 長らくの未決が解消: `ai_usage_counters`（0004）は本番に存在する**（1行）＝ S3b の AI の日次上限（`consumeAiQuota`）は本番で効く。**`ai_decisions`（0008）はまだ無い**（AI の判断の控えは未稼働）。`review_insights`（0009）は S3b で作るのでまだ無くて正常
>   - **⚠️ 表題が様式名だけになる場合がある**: SEC の `primaryDocDescription` が様式名と同じとき、画面の表題が「8-K」のように素っ気なくなる。作文しない方針の結果なので直さない（必要なら将来 `items` の説明欄を増やす）
>   - **🔴 EDINET の鍵は当面不要（2026-10-05 判明）**: オーナーが鍵の登録で詰まった（手順4のあと真っ白）ため調べた結果 — **`data/universe.json` の 5,489 銘柄に日本株（`.T`）は0件**。日本株が出るのは `lib/ai-trader/universe.ts` の AI 監視銘柄7つ（4063/6758/6861/7203/8306/9432/9984.T）だけで、**`/review/[recordId]` が扱うのは利用者自身の記録＝米国株のみ**。よって **S3c は SEC だけで全記録をカバーでき、SEC は登録不要・鍵不要**（`SEC_CONTACT_EMAIL` に名乗る連絡先を入れるだけ）。→ **節を出すのに必要なのは `SEC_CONTACT_EMAIL` と `0010` の実行の2つだけ**。`EDINET_API_KEY` は「日本株を売買できるようにする日」まで保留
>   - **真っ白の原因（分かった分）**: `https://api.edinet-fsa.go.jp/api/auth/index.aspx?mode=1` は 302 で **Microsoft の `fsaedinetauth.b2clogin.com`（Azure AD B2C）へ転送**される。仕様書のポップアップ許可の案内は `api.edinet-fsa.go.jp` しか挙げていないので、**`b2clogin.com` 側の Cookie／ポップアップが止まっていると認証が完了せず真っ白になる**。EDINET の API 自体は生きている（鍵なしで `StatusCode 401` の正常応答を確認）
>   - **🚢 S3c 出荷（2026-10-02・`a220dfd`・オーナー「だしていいよ」）**: 本番で新 API `GET /api/review/<uuid>/primary-sources` が未ログインで 401（古い版は 404）・`cache-control: private, no-store`・他ページ全部 200・`/review/<uuid>` 200。**節が出る条件（オーナーの手作業・未）**: ① `EDINET_API_KEY`（無料登録）② `SEC_CONTACT_EMAIL` ③ `0010_primary_sources.sql` の実行。揃ったら AAPL と日本株を1件ずつ本番で確認（EDINET の鍵がヘッダで通るかもそのとき判明）
>   - **✅ S3c 実装完了＋レビュー反映（2026-10-02）**: builder 完了（SEC 実データで AAPL・買った日 2026-08-10 → 3件・公開日昇順・URL は `www.sec.gov` で HEAD 200。EDINET は鍵が無く `failed`＝想定どおり。表が無い状態では節が出ないだけで壊れない）。レビュー critical 0・warning 4 → 反映: **W1** クエリ方式に切り替わった後の HTTP 401 が24時間の失敗控えに入り、鍵を直した直後に取れなかった → 鍵無効として控えない／**W2** クエリ方式では鍵が URL に載るので、例外文経由で控え・ログに残る余地 → `scrubKey` で機械的に伏せる／**W3** 固定1秒待ち＋控えの往復で61日が `maxDuration=120` に収まらない恐れ → 前回の送信からの残りだけ待つ／**W4（設計の決定・MC）** 買った直後に開くと「後ろ側が空の窓」で永久に凍結される → **窓（買った日＋30日）が今日まで届くまでは結果を返すが保存しない**。窓が揃った最初の1回で凍結／S5 24h の定数を共有。検査 `check-primary-sources` 129→**132**、**合計 1,316 件・FAIL 0**、`tsc` 0、build OK。先送り: S1 EDINET `disclosureStatus '1'` の扱い／S2 外国発行体の `/A`／S3 再試行回数の検査／S4 `.env.example`／S6 控えの肥大（日次一覧を許可種別だけに絞る）／S8 同時 POST の `ignoreDuplicates`
>   - **🟦 S3c 着手（2026-10-01・オーナー「1で」＝EDINET で代える・TDnet は契約しない・決算短信は出さない）**: builder が実装中（`lib/review/primary-sources/`・`0010_primary_sources.sql`・`app/api/review/[recordId]/primary-sources/route.ts`・`components/review/PrimarySources.tsx`・`scripts/check-primary-sources.ts`）。**オーナーの手作業（出荷後に必要）**: ① EDINET API の鍵を無料登録（https://disclosure2dl.edinet-fsa.go.jp/guide/static/disclosure/WZEK0090_001.html ・メール登録）→ Vercel の環境変数 `EDINET_API_KEY` ② SEC が要求する連絡先を `SEC_CONTACT_EMAIL` に（無記名で叩くと 403）③ `supabase/migrations/0010_primary_sources.sql` の実行（0008/0009 と独立）。鍵・表が無い間は**節が出ないだけで壊れない**設計
>   - **🚢 S3a 出荷（2026-10-01・`9fdb592`・オーナー「だしていいよ」）**: 本番で `/review/<uuid>` 未ログイン → 200・「1件のふりかえり」＋「ログインして記録を読み返す」・404 画面なし・横スクロールなし・console は既知の 401 だけ（Playwright・390）。`/review/not-a-uuid` → 404。他ページ 200。**バッジは記録が描かれるときに出る**（未ログイン・読み込み中には出ない＝reviewer S5・判定と読める中身も無いので可）。⚠️ 出荷確認の教訓: 「新しい版なら 404」を待ち条件にすると、古い版も 404 なので区別できない（本番の反映は「新しい版にしか無い文字列」で見る）
>   - **✅ S3a 実装完了＋レビュー反映（2026-10-01）**: 新規 `app/review/[recordId]/page.tsx`・`lib/review/{record,base-rates,planned-hold}.ts`・`components/review/{PremiseChain,PlanVsActualBars}.tsx`・`scripts/check-review-record.ts`（158件）／変更 `app/review/page.tsx`（導線1本）・`scripts/check-review.ts`（164）・`DESIGN.md` §6-15・`SKILL.md`。レビュー critical 0・warning 2 → 反映: **W1** 書かれた見立て・注目に「確かめようがありません」を付けていた（法務の定義は「意見・感想＝原理的に確かめられない」で語がずれ、S3b で「確認できた」と矛盾）→ **状態を付けず「この画面では…突き合わせていません」の注記だけ**／**W2** `planned-hold` が「3年は持てない」を 3年の予定として読む → 否定形を弾く（検査に6文追加）／S1 説明文を実物（6段）に合わせた／S2 保有日数に「＝暦日」を明記。**検査合計 1,177 件・FAIL 0**、`tsc` 0、build OK。**未確認: ログイン済みの実描画**（本番は登録2名・売買1件）。→ **人間ゲート②**
>   - **✅ 人間ゲート①通過（2026-09-30 夜）**: 3本に割る計画を承認／3枚のカードは 見立て・注目・降りる条件（「売る条件」は作らない）／逆の見方は**一次情報（IR・決算短信）の一覧を要約せずに出す**（S3c・AI も PP も不要）。決定の全文は `DECISIONS.md` 2026-09-30（3本目）。→ **builder が S3a を実装中**（AI なし・SQL なし・費用ゼロ）
>   - **✅ architect（2026-09-30）**: recordId＝買いの `Trade.id`（uuid・`lib/portfolio/server.ts:52`）。`${symbol}@${date}` は同日2件が衝突するので不採用／`judgement.ts` は触らず `lib/review/record.ts` に id 付き FIFO を新設し**対応づけの一致を検査で固定**／基準率は AI を使わず `lib/review/base-rates.ts`／AI は原文の逐語引用（原文に文字列として含まれなければ落とす）と問いだけ・`confirmed`/`broken` は日足で裏が取れるときだけ／上限は既存 `consumeAiQuota`（`review:global` 50/日・`review:user` 10/日）／保存は `0009_review_insights.sql`（0008 と独立・RLS 有効ポリシー無し）／配色の写像表（§7）／`PriceSincePanel` は無変更で再利用、上段（予定 vs 実際）だけ新部品／**「予定していた期間」はいまの問いに無いので読めたときだけ描く**（恒久解は `/trade` に【期間】＝別スライス）／MC が覆した点: ジョブは**仕様どおり別エンドポイント**（architect は1本案）
>   - **✅ legal-compliance（2026-09-30）**: 節ごとの判定＝§2 可／§4 可／§3 条件つき（verdict は**前提の事実命題だけ**・結論のノードに付けない／「崩れた」→「事実と違いました」（並置の文）・「穴」→「書かれていません」だけ／**観点は AI に発明させずコード側の固定3〜5個**／**赤は不可**＝アイコンの形＋テキスト＋並び順で区別）／§5 条件つき（**数値はコード計算・AI 出力に数字を含めない**・評価の副詞なし・**各項目直下に 対象期間／出所／取得日／母数**・「当社の分析」と名乗らない・本人の記録の割合は n<5 なら件数だけ・算出を再現可能に残す）／**§6 現仕様は不可**（方向を持った選別＝助言性・時刻で変わり「全員に同じ順」を満たせない・要約は翻案のおそれ・無登録業者へのリンク）→ **代替1（推奨）: 利用者自身の過去の記録から出す**、代替3: 一次情報（IR・決算短信・適時開示）を要約せず一覧・許可ドメインをコードに固定、二次情報は弁護士確認後／§7 条件つき（疑問符で終わる1文・主語は「あなたが書いたこと」だけ・選択肢なし・評価語なし・原文の語か固定語彙・1つは「書かれていません」への問い。仕様3つ目「次に同じ状況が来たら、何を変えますか？」は不可 →「次に同じことを書くとしたら、どの言葉を足しますか？」）／**§1・§8 現文言は不可**（「まだ」「期間が必要」＝いつか正解を出す約束）→ バッジ「このサイトは良し悪しを判定しません」・フッター「…出しているのは、あなたが書いたことと、実際に起きたことの記録だけです。…3年後にこの記録をもう一度開くと、そのときまでの株価が並びます。」／スキーマ検証で弾いたら「この項目は、表示できる形になりませんでした。」・節ごと空なら出さない・ログに残す・**リトライ最大1回**／禁止語の追加 F（穴・不足・甘い・改善・よくある・珍しい・意外・判定します・判定できます・分析・崩れた・的中率・成功率）と誤検知の除外3件（「N点」の形／免責の固定文／AI 生成部分だけ）／**🔴 プライバシー: 利用者の記録本文を米国の Anthropic に送るので、AI を使う節は利用規約・プライバシーポリシー（いま「準備中」）を公開してからでないと出せない**（画面に1行の告知・氏名/メール/ID を落とす・削除導線・匿名訪問者には走らせない）／**この画面は将来の有料ゲートの内側に置かない**（監督指針 VII-3-1(2)②イ「個別・相対性の高い投資情報等」に最も近い画面。無償の間は薄い＝**弁護士論点28 最優先**）／弁護士論点 28〜35 を予約
>   - **✅ researcher（2026-09-30）**: ①**決算日の履歴は取れない**（yahoo2 の `earningsHistory` は直近4四半期・`calendarEvents` は次回1件。`fundamentalsTimeSeries` は期末日で発表日ではない。`chart(events:'earn')` は型に無く未検証）→ **§5「決算翌日に3%以上動いた回数（27回中19回）」は実データで出せない＝外すか直近4回に縮める**。§5 は日足だけで出せる項目に寄せる ②10年日足: 最長 `5y`（`lib/market/types.ts` の `Period`/`PERIODS`・`providers/yahoo2.ts` の `RANGE_MAP`）。`'10y': { days: 3700, interval: '1d' }` を足せば通る見込み（未実測）。**`2y` は週足**＝日足は `1y` 以下と `5y` だけ（落とし穴）。`.T` も同経路 ③**Web 検索は可**: `@anthropic-ai/sdk@0.100.1` に `web_search_20250305`（`20260209` は使わない）。`max_uses`・`allowed_domains`/`blocked_domains`（片方だけ）・citations（url/title/cited_text 150字）。**検索1回 $0.01＋結果本文の input tokens**。`stop_reason:'pause_turn'` の続行処理が要る。エラーは HTTP 200 で `web_search_tool_result_error`。haiku-4-5 の対応は未確認（builder が1回投げる）。Yahoo ニュース `getNews` は直近ニュースで反対意見ではない＝代替にならない。旧 `lib/ai-trader/news.ts fetchNews` は 429（使わない）④Next 16.2.6: `after()` は安定だがルートの maxDuration 内。**A〜D は4本の POST Route Handler に分け各 `maxDuration`**。⑤**🔴 別件の発見: Vercel Hobby の関数上限は 300 秒**（docs 2026-08-24）。コードの「60秒」前提（`app/api/cron/tick/route.ts:6-8 maxDuration=60`・`lib/ai-trader/engine.ts:96-99`）は古い → 棚卸し候補（fluid compute 有効かは未確認・`vercel.json` 無し）
>
> **次の候補（未着手）**: S3「`/learn` の中身を『くらべる』にする」（いまはバックテスト画面。ナビの説明は現状どおりに直してある）／SV1b-3 の掃除（`lib/portfolio.ts:70` の 401・枠なし帯・`PeriodSelector` の枠・取得失敗の色の統一・CRLF 2ファイル）／`RULES.md` §7 に弁護士論点25〜27（4f も触るので単独コミット）／S2b の先送り（`compareCandidates` の重複・全部同値のとき線が最下端・`Date.now()` で埋める既存箇所）
>
> **🔴 オーナーの手作業（変わらず）**: ① Supabase SQL Editor で 0003〜0007 の確認クエリ（9行が期待値）の結果を貼る → ② `supabase/migrations/0008_ai_decisions.sql` を実行（S0 の完成に必要。ホームの実装には不要）
>
> ## 🚩🚩🚩🚩 2026-09-30 昼の記録
>
> **🚢 出荷済み（2026-09-29）**: `ddffee6` `/simulate` を `/learn` へ転送（禁止語「自動売買」と名人の選択画面を本番から消した）／`3013abd` **S1「3段の道」**（ナビ3段・段ラベル・フッターに `/watch` 常設・`app/sitemap.ts` 新設・`COMPANY.md` 原則12 改訂・検査追従＋新規 `check-watch-reachable.ts`）。本番で全ページ 200・旧 URL 転送・フッターのリンク5ページ分・sitemap 5本を確認
>
> **✅ S2 レビュー（2026-09-30・critical 0 / warning 5 / suggestion 6）→ warning 5 件すべて MC が反映**:
> - **W1 営業日の数え方が安全側でなかった**（土日しか除かず祝日を営業日として数える＝「営業日」と名乗りながら営業日でない数字が画面に出る）→ **画面に出す N と 20 の判定を、図と同じ日足の本数から数える**（`bars.length - 1 - baseIdx`）。実測 COST 56→**54**・9984.T 56→**51**（祝日分が消えた）。土日だけ除く数え方は事前の絞り込みにだけ残す（平日数 ≥ 取引日数なので通すべきものを落とさない）
> - **W2 1銘柄でも日足が取れないと節が恒久的に 502**（選び方が「古い順」で決定的なので、最古の候補が上場廃止だと毎回同じ所で落ちる）→ **銘柄ごとの失敗は飛ばして数え、1件も取れなかったときだけ 502**
> - **W3 まだ無い機能を現在形で約束していた4文**（条件の線／触れたかどうか／「これと同じ形で並びます」）→ 削除・書き換え。**`check-entry.ts` に「予告していない」の検査あり。S2b の出荷と同じコミットで裏返すこと**
> - **W4 `DESIGN.md` §3 と `AnswerCheckCard` の注釈が、出荷直前に直した計算法と食い違ったまま**（次に触る人が古い計算法を正と読んで戻す危険）→ 5か所を実装に合わせた
> - **W5 本番で service-role の鍵が無いと「まだ無い」に化ける**（設定漏れがデータ無しに見える）→ 本番で鍵が無ければ 502 に倒す
> - suggestion 6 件は先送り（`compareCandidates` の重複／全部同値のとき線が最下端／ラベルの数 px ずれ／直列取得30銘柄の時間／「やめる条件」と「降りる条件」の呼び名／検査の正規表現を強くする）
>
> **🟦 S2「プレゼン型ホーム」= 実装完了・レビュー反映済み・オーナー承認（2026-09-30「だしていいよ」）・コミット直前**（`app/(night)/page.tsx` 全面／新規 `lib/entry/answer-examples.ts`・`app/api/entry/examples/route.ts`・`components/AnswerCheckCard.tsx`・`scripts/check-answer-examples.ts`／`lib/entry/samples.ts` に `isTextShowable` を切り出し／`check-entry.ts` 全面書き直し）。`tsc` 0・build 成功・検査 **check-entry 147／check-answer-examples 50／check-watch-reachable 9／check-features 19／check-night-theme 119／check-signals-undecidable 169／check-markets 78／check-ai-decisions 186／check-chart-palette dark 42** すべて FAIL 0。幅 390/1280 で地・横スクロール・主ボタン1つ・console error 0 を Playwright 確認済み
>
> **🔴🔴 出荷直前に見つけて直した原則9違反（`DECISIONS.md` 2026-09-30）**: 実例カードの騰落率を記録側の `DecisionRecord.price` から計算していたが、**本番の blob の価格が実際の株価と食い違っていた**（2026-07-14: AMZN 記録 188.25 相当／実際の終値 247.49、9984.T 記録 9,447 相当／実際 6,574。方向も比率もばらばらで分割では説明が付かない）。→ **騰落率を図と同じ日足の系列から出す**形に変更（判断日の終値 → 最終足の終値・`baseAsOf` を文に出す）。実測 XOM +10.88%（145.09→160.875）・9984.T −8.20%（6,574→6,035）が図から計算し直した値と完全一致。**⚠️ 同じ `price` は S0 の `ai_decisions` にも入る**ので、表を作る前に扱いを決めること（未決欄）
>
> **MC がもう1つ直した**: ホームの「同じことを5回書くと、共通するところを1つだけ出します」を削除（その機能は S2b で `/review` に作るもの。無いものを約束しない・原則9）。**S2b の出荷と同じコミットで検査を裏返して戻すこと**（`check-entry.ts` に「予告していない」の検査あり）
>
> **次**: S2 レビュー → ホームの見た目の承認＋出荷承認（人間ゲート②）→ **S2b「振り返りの作り直し」**（designer 設計済み・画面2枚を描いてオーナー確認済み）→ S3「`/learn` の中身」
>
> **🔴 オーナーの手作業（変わらず）**: ① Supabase SQL Editor で 0003〜0007 の確認クエリ（9行が期待値）の結果を貼る → ② `supabase/migrations/0008_ai_decisions.sql` を実行（**ホームの実装には不要**。S0 の完成に必要）／ログイン後の `/review` を目視して損益に緑赤が無いことの確認
>
> ## 🚩🚩🚩 2026-09-29 の記録
>
> **✅ オーナー決定（2026-09-29）= 案1 採用＋ホーム作り直し**（`DECISIONS.md` 2026-09-29 に記録済み）
> 1. **並びを3段に**: `01 書く`(/trade) → `02 くらべる`(/learn) → `03 読み返す`(/review)。`/watch` は段から外し「くらべる」の中＋**全ページ共通フッターの常設リンク**へ。**URL は4つとも据え置き**
> 2. **ホームをプレゼン型に**: オーナー原文「ホームではこのアプリがどのようになっているのかプレゼンテーションのように視覚的にわかりやすく、何をやっているのかがわかりやすいようにしたい」→ 説明文の羅列をやめ、**実際の3画面の断片を1本のレールで順に見せる**（01 書く＝3つの問いの入力欄／02 くらべる＝自分とAIのメモを左右／03 読み返す＝メモ＋折れ線＋ずれの1文）。段の間に「書いたその日に」「20営業日ほど経つと」の時間のラベル
> - **描いた画面**: https://claude.ai/artifact/Fui8ijjhx2X8Rjq26R3WBX の `Home1280`（パソコン 1280×2560）と `Home390`（スマホ 390×2480）。**オーナーの見た目の承認はまだ**
> - **🟦 architect が実装計画を作成中**（スライスの切り方・変更ファイル一覧・新部品 `AnswerCheckCard`・リスク・DECISIONS 追記案・検査への波及）。上がり次第 **人間ゲート①（計画承認）** をオーナーに
> - **MC の見立て（architect が覆してよい）**: 今回は「ナビ3段＋ホーム＋各ページの見出しと導線＋フッター常設リンク＋検査の追従」まで。`/learn` の**中身**（いまはバックテスト画面）を「くらべる」に作り替えるのは次スライス
>
> **🔴 オーナー追加要望（2026-09-29・最優先）— 振り返りの見せ方**
> 原文「**肝心なのは振り返りがどのようにわかりやすく出るかをホームでも視覚的に説明してほしい。そして実際の振り返りでももっとわかりやすい文章それから視覚的にわかりやすいように工夫してほしい。**」→ **振り返り（`/review`＝03 読み返す）がサイト全体の見返り（払い戻し）**で、ここが分かりにくいと他が全部無駄になる、という位置づけ。**designer に設計を依頼中**（A 返すべき意味＝記録0/1/2〜4/5件以上の段階ごとの実際の文面と「クセ」として言える候補を実在データだけから／B 1件のカードの設計＝書いた文章を主役に・折れ線の注記線・ずれの1文の型・色を使わない区別／C `/review` 全体の構成と現状との差分／D ホームの 03 の節にどこを縮めて見せるか／E 文言の言い換え表10行以上／F builder 向け実装仕様と検査3件／G 確証の弱い点）。芯は**オーナー自身の2026-09-24 のモックの見出し「あなたのクセが、1つ見えてきた。」**を生かし、**成績の比較（あなた+8.2%／AI+11.4%…）は出さない**（`MARKETING.md` 違反で却下済み）。→ **S2 のホーム 03 の節と、新スライス「S2b 振り返りの作り直し」に反映する**
>
> **✅ designer の振り返り設計を受領（2026-09-29）＋ MC が画面2枚を描いた**（artifact に `Review390`＝記録1件のとき／`ReviewPattern390`＝5件でクセが出たとき）。要点:
> - **A 返す意味**: 0件「読み返す材料は、まだありません。」／1件「{SYMBOL} を買ったときに書いたことが、1件残っています。」＋書いた全文の再掲＋「{◯月◯日}ごろ読み返せます」／2〜4件「{N}件の記録が残っています。同じ軸で5件そろうと、共通するところを1つだけ出します。」／**5件以上で偏りあり「あなたのクセが、1つ見えてきた。」**＋「{N}件のうち{K}件がそうでした。」／5件以上で偏りなし「同じ向きに寄っているものは見つかりませんでした。」。**「あと◯件」のカウントダウンにしない**（R12）
> - **クセの軸（実在データだけ）**: ①降りる条件を書いたか ②保有の長さ（1週間） ③【注目】を書いたか ④同じ銘柄に戻る ⑤書いた条件に株価が触れたか（**数値が取れたときだけ**）。**出すのは常に1つ**（固定順 ①→⑤・純関数）。**不採用**: 理由の長さ／曜日・時間帯／買値の位置。**禁止**: 損益との相関（成績を掲げることになる＋n=5 で因果は誤り）
> - **⚠️ 構造上の非対称**: `/trade` では【降りる条件】が必須なので、軸①③の差が出るのは **`source='past'`（backfill）の記録だけ**。クセが最初に見えるのは過去の取引を入れた人＝`/review/backfill` の存在意義と一致。builder は注釈に残すこと
> - **B カード**: ①日付レール ②**買う前に、あなたが書いたこと（主役・`--ink`）** ③売るときに書いたこと ④そのあと、株価はこう動きました（96px・1系列 `SERIES.you`・凡例なし・**買った日の縦線は必ず／降りる条件の横線は数値が取れたときだけ**・高安2つ・出所必須） ⑤ずれの1文（図の直下・位置固定） ⑥数字は**いちばん下**。触れた／触れていないは**語＋中空の丸＋位置**で区別（色を使わない）。**図は最新3件まで**（Yahoo 429 回避）
> - **⚠️ `parseExitLevel` の落とし穴**: `lib/trade/reason.ts:78` のプレースホルダ「成長率が15%を割ったら」は**株価の条件ではない**。% があるだけで線を引くと別物を「あなたの条件」として描く（原則9違反）→ **曖昧なら必ず null**
> - **C 画面構成**: 5節→**3節**。C3 `初期資本 $100,000` をファーストビューから削除／C4 リセットを最下部へ／**C10「取引履歴（最新10件）」の節を削除**（同じ売買を2回出しており理由が無い。**← オーナー確認が要る削除**）／C9 資産＋保有を1節に統合し最下部へ
> - **D ホームの 03**: カードの縮小版1枚・`/review` と同じ順と語。**「クセが見えてくる」はホームに出さない**（材料は AI の判断1件で、クセは本人の5件から出る＝ホームで見せると架空データになる／主語が壊れる）。代わりに1行だけ予告「同じことを5回書くと、共通するところを1つだけ出します。」→ **MC が Home1280/Home390 に反映済み。ヒーローの騰落率と 03 の横線も同時に外した**
> - **E 言い換え表18行**（「判断を振り返る」→「書いたことを、株価と並べて読み返す」／「リセット」→「記録をすべて消す」／FIFO の説明を平易に 等）
> - **F 実装**: 新規 `lib/review/patterns.ts`（`findPattern` 純関数）・`lib/review/exit-rule.ts`（`parseExitLevel`）・`components/review/PriceSincePanel.tsx`。**`lib/review/judgement.ts` は1文字も変えない**（合成スコアを作らない方針の担保）。検査 `scripts/check-review.ts` 7項目
> - **G 確証の弱い点**: 実データ0件で設計（本番は登録2・売買1・過去0＝**クセが出る利用者は現時点でゼロ**）／`parseExitLevel` の歩留まり未知／1週間の線に投資上の根拠なし／3件に絞ったのは 429 回避の推測・未実測／96px で注記が読めるかは未検証（390px 幅で目視すること）
>
> **🚢 出荷済み（2026-09-29）**: `ddffee6` 名人を隠している間は `/simulate` を `/learn` へ送る（本番で 307・「自動売買」「著名投資家」とも消えたことを確認）
>
> **🟦 builder が S1「3段の道」を実装中**（ナビ3段・段ラベル・フッター常設リンク・`COMPANY.md` 原則12・`DESIGN.md`・スキル・検査追従＋新規 `check-watch-reachable.ts`・`app/sitemap.ts`）
>
> **🔴 オーナー承認待ち**
> 1. **`/simulate` を `/learn` へ転送**（`app/simulate/layout.tsx`・実装と検証は済み・未コミット）。本番でいま「著名投資家のロジックで1ヶ月の**自動売買**」（`RULES.md` #16 の禁止語）と名人の選択画面が見えている。legal-compliance が「案の選択と無関係に**先に潰す**」と評価した【高】の1件
> 2. ホームの見た目（上の artifact）
>
> **🔴 オーナーの手作業（S0 を動かすために必要・変わらず待ち）**: ① Supabase SQL Editor で 0003〜0007 の確認クエリ（9行が期待値）の結果を貼る → ② `supabase/migrations/0008_ai_decisions.sql` を実行
>
> ## 🚩🚩 現在地（2026-09-28 夜）— 出荷の記録。下の 9/24〜9/25 の節は経緯
>
> **🚢 出荷済み（2026-09-28・オーナー「だしていいよ」）**: `b19b8c6` **S0** AIの判断を Supabase の表 `ai_decisions` に1件1行で控える（表はまだ無いので、オーナーが SQL を実行するまで静かに何もしない）／`68f2dfc` **SV1a/b/c** 全ページを暗い見た目に統一（`:root` を夜のトークンに・損益の緑赤を外す・チャートを `SERIES`＋色覚検査・ローソク足は中空/塗り・`/markets` `/lab` `/report` `Navbar.tsx` 雛形 SVG を削除・DESIGN.md 改訂）。**本番確認済み**: 8 ページ 200・旧 URL 308・`theme-color #0A0C10`・`/simulate` に旧色なし・`/watch` に名人なし・`/api/ai-decisions` 503（表が無い＝仕様どおり）。検査: `tsc` 0・静的 8 本 PASS・`check-features` 19/0（コミット後に緑）・3c1 87・3c2 87・shoot-replay 60・qa 全画面 18 通り。**注意**: `app/api/cron/tick/route.ts` と `app/simulate/page.tsx` は HEAD も作業ツリーも CRLF で、コミットの差分が改行だけの全行差分に見える（`--ignore-cr-at-eol` で 3/0・30/23）。動作に影響なし。S7 の後始末で LF にそろえる
>
> **📣 オーナーの回答 3 件（2026-09-28）**:
> 1. 出荷 → 「だしていいよ」（上のとおり出した）
> 2. 4段階の並び → 「**書く → まねる → 振り返る** のほうが意図に合っている気がする。**もっと検討したい**」。**MC の読み違いが判明**: 9/24 の「入口→まねる→ふりかえり」は作る順ではなく**画面の並び**の意図だった。→ `DECISIONS.md` 2026-09-28: 並びの不変条件を保留・決定はオーナーへ。ナビは決まるまで現状のまま
> 3. 「何がしたいのかわからない」への根本対処 → 「**私（MC）が案を 3 つ描いて選んでもらう**」を選択
>
> **🟦 進行中（2026-09-28 夜）— 根本対処「1つの仕事・1本の道」の案づくり**:
> - designer（構成 3 案: 約束の一文／ナビの並び／各ページ最初の 1 文と主ボタン／入口→答え合わせの道／空の状態／捨てるもの／実装の大きさ）と cmo（1つの仕事の定義／約束の一文／候補 A・B・C(+D) を「3秒で分類できるか・最初の1件までの速さ・約束が1つか・原則12」で比較／ラベルの語／捨てる文言／法務論点）を**並行で起動済み**。両方の報告 → MC が画面の案 3 つを描いて（artifact）オーナーに提示 → 選択 → architect → 人間ゲート①
> - 候補の並び: (A) 入口→まねる→ふりかえる（見る・やる を まねる に吸収）／(B) 書く→まねる→ふりかえる（オーナーの傾き）／(C) まねる→やる→振り返る→見る（4段のまま）
> - **入口の主ボタンは今も `/watch`（見る）に飛ぶ**（`app/(night)/page.tsx:326,407`）。並びが決まったら真っ先に直す
> - **✅ 3 本の報告を受領（2026-09-28 夜）→ MC が画面の案 3 つを描いた**: https://claude.ai/artifact/Fui8ijjhx2X8Rjq26R3WBX （幅 390 の入口 3 枚＋比較表 1 枚。**オーナーの選択待ち**）
>   - **cmo**: 1つの仕事＝P1「なぜ買ったか・なぜ負けたかを、あとで自分の言葉で言えるようにしたい」。友だち（未経験）には仕事ではなく**分類の1文**（「株を売り買いする理由を書いて残す記録帳」）が要る。約束1文（推奨）「株を売り買いする前に、その理由を書いて残す場所です。数週間後、実際の株価と並べて読み返せます。売買で実際のお金は1円も動きません。」（いまの h1 との差＝「◯◯の場所です」という**分類の名詞**）。ラベル: 見る→読む／まねる→**見くらべる**／やる→**書く**／振り返る→読み返す。4 軸比較の推奨＝**(D) 書く→読み返す→見くらべる**（ナビと約束の文が同じ語順＝3秒で分類）。(B) 書く→まねる→振り返る の弱点 4 つ（「まねる」が約束に無い内輪語のまま／「書いてからまねる」は日常の語順と逆／約束の後半が 2 段目に無い／未経験者は書く対象を持たない＝逃げ道で解く）。**捨てる**: トップの 3 択カード（着地点が 3 つ＝`MARKETING.md` §4 と矛盾）・「投資判断の練習場」ラベル。**🔴 別件**: `app/simulate/page.tsx:136-137`「著名投資家のロジックで1ヶ月の自動売買」＝RULES #16 禁止語＋名人を隠す決定と矛盾。確証の弱い点: n=1・伝聞／3 秒分類を測る仕組みが無い／designer と突き合わせていない
>   - **designer**: 根本原因の言い直し＝「順番の問題ではなく、**道の終点（手に入るもの）が最初の画面に映っていない**」。3 案共通の必須 A（最初の画面に終点の実物か一文）B（主ボタンは全ページ 1 つ）C（初回訪問でも答え合わせの姿が見える＝AI の 20 営業日以上経った判断／backfill の 2 本で埋める）。案1「1件の記録を育てる」書く→くらべる→答え合わせ（`/watch` は くらべる に吸収）／案2「完成品を先に見せる」見本→書く→答え合わせ／案3「1問だけ聞く」4 段のまま並べ替え＋トップに銘柄検索（最小改修・橋）。**推奨＝案1 を骨に、案2 のカードをトップに 1 枚**。(B) の弱点: 未経験者に 1 段目が最大の壁／「まねる」は書く前のお手本なので書いた後なら「くらべる」／3 段目に初回は絶対到達しない（必須 C を同じスライスに）／`/watch` を外すならフッター常設。**新部品「答え合わせカード」の仕様**（`components/AnswerCheckCard.tsx`・縦 3 段＝理由 1 行→小さな折れ線→ずれの 1 文・1 系列なので凡例なし・`SERIES.you`/`SERIES.ai`・注記線は `--muted`・軸は実値 2 つ・出所必須・空はダミー線を描かない・`role="img"`＋表トグル）。builder 向け変更点（`SiteNav.tsx:15-20` の NAV＝唯一の正・`BottomNav` `grid-cols-3`・`app/(night)/page.tsx` の CHOICES/選択カード/プレビュー右列/4 段階の一列を撤去・`/trade:191-192`・`/review:78-79`・`DESIGN.md` §3・`check-entry.ts`/`check-signals-undecidable.ts` の期待値は同じコミットで・URL は据え置き・**DECISIONS.md の「並びと数を変える」エントリがコードより先**）
>   - **legal-compliance**: 3 案に金商法上の差はほぼ無し。差は 2 点＝(1) `/watch` がナビに残るか（案2 が最も安全側。案1・案3 は **フッター常設リンク「AIの判断を読む（ログイン不要）」＋noindex にしない＋`client.tsx:433` の文言維持＋検査 1 本** が必須）(2) 1 段目に AI の判断が来るか（案3 は一段濃い）。**語**: 使ってよい＝くらべる／見くらべる／並べる／読みくらべる。**画面で使わない＝見本／お手本／模範／正解例**（推奨性）。**「答え合わせ」は単独で使わない**（正解があるように読める）→ 初出に「正解を出すのはこのサイトではありません」の 1 文、より安全な代替は「読み返す」「株価と並べる」。「数週間後、実際の株価と並べて読み返せます」は機能の記述で**可**（実装が伴うこと）。**論点4 `/simulate`＝【高】・案の選択と無関係に先に潰す**: 安全側の順 (b) ページごと `/learn` へ転送 ＞ (a) 文言だけ（単独では不可）＞ (c) 名前だけ消す（不可・原則9 の真逆）。**論点5 トップの答え合わせカード＝【高】条件つき可**（20 営業日＋判断日と取得時点を両方表示／勝ち負け両方＋**選び方を画面に明記**「判断日が古い順に、値上がりした例と値下がりした例を 1 件ずつ。成績のよい判断を選んでいるのではありません」／「当たった・外れた・的中」不可／但し書きを畳まない／騰落率を見出しにしない／`/stocks/[symbol]` へ直リンクしない／禁止語検査は理由の全文）。論点6: 再訪の約束は「◯月◯日ごろ、この記録を実際の株価と並べて読み返せます」＋根拠 1 行で可。**「（無料）」は CTA 直下に書かない**（打消しが要る）→ フッターに「現在は無料で公開しています。将来、有料の機能を作る可能性があります。」に集約。論点7: カードの選び方は**純関数**（時刻・ユーザー・ログイン状態・地域を入力にしない＋検査 1 本）。**弁護士論点 25〜27 を `RULES.md` §7 に追記すること（MC・未着手。RULES.md は 4f も触るので単独コミットで）**。法務の優先順: 案1 ≒ 案2 ＞ 案3
>   - **MC が案 3 つを描く際に法務を反映**: 「見本」→「くらべる」（案3 の 1 段目）／「答え合わせ」→「読み返す」（案1・案3 のラベル。道の説明に「正解を出すのはこのサイトではありません」）。最終的な 3 案＝**案1 書く→くらべる→読み返す**（designer 案1＋トップにカード 1 枚）／**案2 書く→読み返す→見くらべる**（cmo の D）／**案3 くらべる→書く→読み返す**（designer 案2＝完成品を先に）。designer 案3（4 段のまま並べ替え）は「最小の橋」として比較表に注記のみ
> - **✅ `/simulate` を `/learn` へ転送する `app/simulate/layout.tsx` を追加（2026-09-28・未コミット・出荷承認待ち）**: `SHOW_INVESTOR_MODELS=false` の間だけ `redirect('/learn')`（307＝一時的。定数を戻せば復活）。page.tsx は `'use client'` なのでサーバー側の layout で転送。`tsc` 0・静的検査 5 本 PASS・dev サーバーで `GET /simulate → 307 Location: /learn` を確認。**本番ではまだ「著名投資家のロジックで1ヶ月の自動売買」が見える**
>
> **🔴 オーナーの手作業（変わらず待ち）**: ① Supabase SQL Editor で 0003〜0007 の確認クエリ（9 行が期待値）の結果を貼る → ② `supabase/migrations/0008_ai_decisions.sql` を実行 → MC が backfill 試し実行 → `--write --yes` → 手動 tick → `/api/ai-decisions` の件数と最古の日付を報告 → `app/watch/client.tsx` に「これまでの判断 N件」1 行
>
> **先送り一覧（SV1b-3・次の掃除）**: `lib/portfolio.ts:70` 401 の本文を読み切らない（1 行）／枠なし `bg-card` 帯が地に溶ける（S2/S4/S5 で拾う）／`PeriodSelector` 選択中の枠／`TradeLog.tsx:238` 左罫の明るさ／取得失敗の色の統一（`--warning-ink`）／「次回決算予定」の中立形／`check-chart-palette --mode light` は `earnings` 1 件が 2.85（参考扱い・文書に明記済み）／ログイン済み＋取引ありの画面で損益に色が無いことの目視（オーナーの実アカウントで `/review`）／`/trade` `/review` 未ログイン時の 401 コンソール（既存）／CRLF 2 ファイルの LF 化／`--panel` `--accent*` 別名の撤去／`app/icon.svg` タイル／OGP・apple-icon 画像（オーナー）
>
> **触ってはいけないもの（別セッション）**: `marketing/`・`DECISIONS.md` の Instagram（Facebook 1 本化）ブロック・`.claude/settings.json` の音声フック・`.claude/hooks/voice-summary.*`・`.claude/voice.config.json`（4f）／`app/watch/client.tsx` 921-950・`EquityChart.tsx` のロジック・`lib/simulation.ts`・`check-previous-close.ts`（1b）。コミットは明示パスのみ・`DECISIONS.md` は 4f のブロックを除いた版を `git hash-object -w` で載せる
>
> ## 🚩 再開ポイント（2026-09-24 夜・オーナー離席時点）
>
> **この日、方針が根本から変わった。下の古い節より、この段落と「🔴 ✅ オーナー決定（2026-09-24 夜）」の節が正。**
>
> **確定していること（オーナー決定・すべて人間ゲート①通過）**
> 1. サイトの目的＝**再現性の追求**（「なぜ買ったか・なぜ負けたか、そして**なぜ勝ったか**を再現できるようにする」）
> 2. 対象読者＝**C 二段構え**（未経験者を入口・P1 を本命）
> 3. **投資家モデル（名人）は画面から外す。ファイルは消さず `lib/features.ts` の `SHOW_INVESTOR_MODELS = false` で隠す**（検査スクリプトも同じ定数を読む＝復活は定数1文字・5分）
> 4. **「まねる」のお手本＝このサイトのAIが積み重ねた判断**（著名投資家ではない）
> 5. **見た目＝案B「夜」**（暗い地 #0A0C10 ＋ 発光 #2DD4BF ＋ ガラス ＋ 入場アニメーション）。`DESIGN.md` はほぼ全面改訂
> 6. 作る順＝**S0 判断の保管庫 → S1 入口＋名人を隠す → S2 まねる → S3 ふりかえり**
>
> **出荷済み（2026-09-24）**: `b8d9eb4` AIの判断が上限で消えるのを止める応急処置（`memory.ts` 500→1500・`engine.ts` 50→200）。本番6回連続200で正常確認済み。**期限は消えたが本筋はS0。**
>
> ## 🔴 2026-09-25 オーナー指示で順序変更 — 「全ページの見た目」を S2〜S7 より先に
>
> S1 出荷後、オーナー「最初の画面はいいけど、見るとか他の機能に移ると前のサイトの感じのまま。それもすべて変えてほしい」＋「S0 を始めていい」。→ **計画の S7（`:root` 一本化）を前倒し**し、見た目を先に全ページへ広げる。中身の作り直し（S2 まねる・S3 書く・S4 ふりかえり）はその後。
>
> **並行で着手（2026-09-25・未コミット）**:
> - **✅ S0（裏側・builder 実装完了・レビュー中・未コミット）**: `0008_ai_decisions.sql`（列16・index 3・RLS 有効ポリシー無し・`if not exists`・**builder 追加の `check (action in ('buy','sell','hold','watch'))`**）／`lib/ai-trader/decision-store.ts`（`appendDecisions`＝service-role 無し→skipped・失敗は throw せず `console.error`＋`{ok:false}`・`upsert(ignoreDuplicates)`＝on conflict do nothing・`AbortSignal.timeout(5000)`。**`@/lib/supabase/admin` は動的 import**＝`lib/screen/cache.ts` と同じ既存パターン。理由: admin.ts の `server-only` を tsx から読めず backfill と検査が `toDecisionRow` を共有できない）／`engine.ts` **+6行のみ**（`session.decisions = …slice(0, 200)` の直後に `await appendDecisions`。blob の `upsertSession` 3か所は無変更）／`app/api/ai-decisions/route.ts`（GET・認証なし・no-store・`limit` 既定20 最大200・`symbol`/`action`/`before`/`since`・200 `{count, oldest, newest, items}`・503＝service-role 無し or 表が無い 42P01）／`scripts/backfill-ai-decisions.ts`（**既定 dry-run・`--write` のときだけ**・service-role・純関数 `planBackfill`。**重複排除は「同じ symbol・同じ reasoning・時刻差10分以内」**＝`AIDecision.decidedAt` と `DecisionRecord.timestamp` が数秒ずれるため完全一致だと全件二重になる。id は `decidedAt` 優先＝`decisionIdFor` と同じ鍵で tick 中の追記と収束。**`decidedAt` の無い旧判断は同 symbol・同 reasoning の DecisionRecord がちょうど1件ならその timestamp を借り、0件/2件以上は「時刻不明」で見送る＝時刻を作らない**）／`scripts/check-ai-decisions.ts` 152件（ネットワーク遮断・偽クライアントで実際に動かす）。tsc 0。**Supabase には一切書いていない・`app/watch/client.tsx` は未着手。** 出荷後の手順: ①オーナー SQL 実行 ②dry-run で件数と最古の日付 ③`--write` ④本番で手動 tick 1回 → `/api/ai-decisions` の count 増加と `/api/ai-session` 不変を確認 ⑤`app/watch/client.tsx` に「これまでの判断 N件」。
> - **✅ SV1a 完了（2026-09-25・未コミット・12ファイル）**: `:root` を night の値に（個数不変・`color-scheme: dark`・`[data-theme="night"]` 撤去・`--shadow-float` の2枚重ねを `@theme inline` に）／`app/layout.tsx`（`themeColor #0A0C10`・`colorScheme dark`・**フッターの枠を全ページへ**・下部ナビ用 `pb-20` をフッターへ）／`(night)/layout.tsx` はにじみ2つだけ／`SiteNav` の `/` 限定を撤去・全ページ night ロゴ／`auth/login` のロゴとエラー帯（`role="alert"`・Google 公式色は不変）／`DESIGN.md` §5-1 明るい地の表を撤去（`--axis`/`--rule-line` の暗い地の行に「2026-09-18 オーナー選択」注記を移して5個を維持・**行番号参照を検査名参照に**）・§9・§10-1／検査: `check-signals-undecidable`（`:root` 値・旧色正規表現に `#3FA96F` `#F87171`）・`check-night-theme` 107→119（前提反転・`data-theme` が無いこと）・`check-entry` 122→124・**`verify-learn-3c1/3c2`（`BG #0A0C10`・主ボタンは `bg-brand` クラスか `data-primary` で数え塗りも実測・`enclosures()` は `--border` 1px を除外・投資家モデルタブ3か所は `lib/features.ts` を読んで SKIP・**3c2 (2b) は「プロ・ハイブリッド＋条件1つ→プレビュー」に変更**＝クイックに prepare が無いため）・`shoot-replay` 同じ除外。build 緑・tsc 0・既存38本 +14 で落ちたものゼロ・`shoot-replay` 60/0・**14画面で横はみ出し0・console error 0**。
>   - **3c1 20 FAIL／3c2 12 FAIL はすべて1種類**「ヘッダー下の左右端が地 `#0A0C10`」（実測 `#1B1D21`＝`--surface`）。原因＝`app/learn/page.tsx:677`・`app/watch/page.tsx:19`・`app/review/page.tsx:69` が `bg-surface shadow-[0_0_0_100vmax_var(--surface)]` で自分の地を塗っている（不変条件「唯一の不透明な面は `--bg`」違反）→ **SV1b で3か所を外せば 0 FAIL の見込み**。
>   - **残った明るい箇所（SV1b/SV1c の作業リスト・SV1a 実測）**: SV1b＝上の3か所／`app/trade/page.tsx` 202（未ログイン帯・画面で唯一の白い箱）・191・282・366・398・406／`ReasonFields.tsx` 52・70・75／`TradeModal.tsx` 164・236・252・264・269／`app/watch/client.tsx` 30（`pnlCls`）・682・686・965・1099（**921-950 は 1b**）／`app/review/backfill/page.tsx` 165・180・204-315・302・351・361・371・379／`app/stocks/[symbol]/page.tsx:37` 市場札／**`EarningsPanel.tsx:50-55` 決算帯＝白文字が黄の上 1.1 で読めない（最も目立つ不具合）**・89／`PeriodSelector.tsx:30`／SV1c＝`StockChart.tsx`・`chartTheme.ts` FALLBACK・`AITradeChart.tsx`・`EquityChart.tsx` が白い面／`ChartWithControls.tsx:46-51,82`／`check-chart-palette` 3 FAIL。`/`・`/learn`・`/review`・`/auth/login` は残りゼロ。
> - **SV1a（表側・builder・元の計画メモ）**: `:root` を暗い地の値に一本化／`app/layout.tsx` の `themeColor`・`colorScheme: 'dark'`／`SiteNav` の `/` 限定を撤去し全ページで暗い枠＋night ロゴ／フッターの枠を root layout へ／ログイン画面のロゴとエラー帯／`DESIGN.md` §5-1 の「明るい地の表」撤去＋§9・§10-1 更新／検査4本の作り替え（`check-signals-undecidable` の `:root` 値・`check-night-theme` の前提反転・**`verify-learn-3c1/3c2` の `SURFACE`・`BRAND_RGB`（属性で数える）・`enclosures()`（`--border` 1px は囲いでない）・投資家モデルタブの skip**・`shoot-replay` の囲い）。**単独では出荷しない。** 報告に「残った明るい箇所の一覧」を出させ、それが SV1b・SV1c の作業リストになる。
> - **✅ SV1b 完了（2026-09-28・未コミット・3回の引き継ぎ）**: 項目1〜7（前担当）＋8〜11（`EarningsPanel.tsx:89` → `text-ink`・`PeriodSelector.tsx:30` → `bg-brand-tint text-brand`・`login/page.tsx` LF 化・**死んだファイル9つを `git rm`**（`Navbar.tsx`・`/markets` `/lab` `/report`・雛形 SVG5つ。参照0件を grep 確認・`next.config.ts` の308は残置）・`check-night-theme.ts` R4 許可リストから3行・計画外 `scripts/check-markets.ts`（削除ファイルを直読みしていた1行を除去））。build 緑・tsc 0・**`verify-learn-3c1` 87/0/6 SKIP・`3c2` 87/0・`shoot-replay` 60/0**（項目1の地の塗り撤去で赤32件が消えた）。Playwright 12画面で白い箱0・暗い文字0。**残った直値0件。**
>   - **🔴 目視で見つけた別種の問題（SV1b-2 として builder 作業中）**: 生の色ではなく `text-success`/`text-danger`/`var(--success)`/`var(--danger)` という**トークン名で損益・騰落に色を付けている箇所が8つ**（`RealtimeQuote.tsx:47`・`MarketOverview.tsx:108-110`・`watch/DecisionCard.tsx:33`・`watch/TradeLog.tsx:236-242`・`app/trade/page.tsx:315`・**`app/review/page.tsx:42` `pnlClass`＝振り返りの損益そのもの**・`app/learn/page.tsx:579,608,613`）。注釈「騰落は損益なので緑/赤を使ってよい」は 2026-09-24 決定前の古い記述。→ `text-ink`（ゼロは `text-muted`）に。あわせて `app/stocks/[symbol]/page.tsx`・`PeriodSelector.tsx` の CRLF を LF に。
>   - **✅ MC が入れた凡例（2026-09-28）**: `app/watch/client.tsx` 元 949-950 行の「AI」`text-emerald-700`/`bg-emerald-400`・「SPY」を、`SERIES.ai`（紫・破線2px）/`SERIES.baseline`（灰・実線1px）から取る見本の線に（ラベルは `--muted` のまま＝系列色は文字に使わない）。冒頭に `import { SERIES }` 1行。1b の 921-950 の内側だが色だけ＝合意済み・通知済み。
>   - **✅ SV1b＋SV1b-2 レビュー（2026-09-28・critical 0 / warning 5 / suggestion 7・出荷可）**: 削除ファイルへの参照ゼロ／`--success`・`--danger` の全14ヒットに損益は残っていない／`watch/client.tsx:921-950` は凡例2行だけ／原則9・10 に触れる差分なし／ESLint の28件は HEAD と同数（SV1b 由来でない・Next 16 は build で lint しない）。**MC が直接反映（builder を待たず・各1〜2行）**: W1 `ReasonFields.tsx:77` 必須文字数の検証＝入力の誤りなので `text-warning-ink`→`text-danger`（DESIGN §6-9 に一致）／W2 `/trade:405`・`backfill:353` 記録の成否を `result.ok ? 'text-success' : 'text-danger'` に戻し `TradeModal` と同じ規則に（`--success`＝「記録した」の完了・DECISIONS 2026-09-24 の定義どおり。注釈の「原則11」参照を §1-4 に訂正）／W3 ゼロ＝`--muted`（`pnlCls`・`/learn` の総リターン3か所）／S1 古い注釈3か所「緑/赤は損益だけ」→「損益に色を使わない」／S2 `EarningsPanel.tsx:50` の壊れた注釈／S6 `backfill` の行番号参照を名前参照に／S7 `/learn:152` に「削除済み」。反映後 `tsc` 0・`check-night-theme` 119・`check-signals-undecidable` 171・`check-entry` 124・`check-markets` 78・`check-analyze-s1` すべて PASS。**⚠️ 反映は qa の全画面巡回（同時刻に開始・ビルドは反映前）より後なので、qa の写真にはこの7行は写っていない**（変更はクラス名だけ・配置は不変）。**⚠️ node -e を bash の二重引用符の中で書いて `${}` が bash に食われ、2行が `className={}` に化けた** → 即 Edit ツールで復旧（差分で確認済み）。教訓＝置換スクリプトは Write で書いてから実行する（[[bash-heredoc-large-file-fails]] と同根）
>   - **先送り（SV1b-3 として次の掃除へ・出荷は止めない）**: **W4 `/simulate` の直値**（`text-green-700`/`text-red-700` 286・289・331、`bg-green-50`/`bg-red-50` 336-337・358、`text-blue-700`/`bg-blue-50` 324・326、`focus:border-blue-200` 205。SV1b-2 が `text-success|text-danger` で数えたので Tailwind の直値が漏れた。補助機能なので優先低）／**W5 枠なしの `bg-card` 帯**が地の上に直に載り「帯」のまとまりが見えない（`/learn` 10・`/review` 8・`/watch` 23か所。可読性は崩れない。S2/S4/S5 のページ作り替えで拾う。**qa は「帯が見えない」を既知として扱う**）／S3 `PeriodSelector` 選択中に §6-18 の `border border-brand font-semibold` が無い／S4 `TradeLog.tsx:238` 利益/損失の左罫 `--ink` 2px が行でいちばん明るい（`--border-input` 程度に落とす案・designer）／S5 取得失敗の色が `learn:125`・`watch:498`＝`danger-tint` と `trade:284`＝`warning-ink` で割れている（§5-1 は `--warning-ink`）／S2 「次回決算予定」は情報の帯なので中立形 `bg-surface text-ink-2` に寄せる案（designer）
>   - **✅ qa 全画面（2026-09-28・build 成功・9 ルート × 390/1280 の 18 通り・出荷可）**: 静的検査 8 本＋`tsc`＋`npm run build`（警告なし・`/markets` `/lab` `/report` は生成一覧から消え 308 で転送）／`verify-learn-3c1` 87 PASS・6 SKIP（名人タブ・想定内）／`3c2` 87／`shoot-replay` 60／全ルート `body` が `rgb(10,12,16)`・横スクロールなし・2000px² 以上の明るい要素 0／`/api/ai-decisions` 503（表が無いので仕様どおり）／`/stocks/AAPL` ローソク足 canvas 描画／`/watch` 成績タブの凡例 AI＝`2px dashed rgb(142,91,196)`・SPY＝`1px solid rgb(124,136,155)`（`SERIES` と一致）／`/` h1・主ボタン 56px・`aria-pressed` 3 個／`text-success|text-danger` は `/watch` `/review` `/learn` で 0 件（**未ログイン・データ無しの範囲のみ**。ログイン済み＋取引ありの画面は未確認）。写真は `shots/qa-sv1/`（36 枚＋切り分け 4 枚。390 幅の fullPage で下部ナビが1か所に焼き付くのは Playwright の制限で不具合ではない）。**見つけた 4 件と対応**: **① `check-chart-palette --mode light` 1 FAIL**（`earnings` #C08A2E が明るい地で 2.85）→ サイトは暗い地一本なので色は変えず、DESIGN.md:703 と `chartTheme.ts` の注釈を実測どおりに訂正（MC）／**② `/learn` の h1「名人の条件を過去に当てる」に「名人」が残る**（S2 送りだったが、名人を隠した画面で最も目立つ残り）→ `AnalyzeBanner.tsx:21` を SiteNav のヒントと同じ「条件を決めて、過去のデータに当てる」に。`verify-learn-3c1.mjs:322`・`3c2.mjs:513` の固定文言も同時に更新（MC）／**③ `/simulate` 実行後の結果に旧ライトの直値**（qa 実測: `text-blue-700` の銘柄名が地の上で **2.86**・保有/BUY/SELL の札が白く浮く 17.9〜18.7。reviewer W4 と同じ箇所。自動巡回は「開くだけ」なので操作後にしか出ない画面は見えなかった）→ 8 か所を直した（MC・`accent-brand`・`focus:border-brand`・損益は `--ink`＋符号・ゼロ `--muted`・銘柄名 `--ink`・保有 `bg-card text-ink`・売買札は `▲ 買い / ▼ 売り / 様子見` の語で区別し緑赤なし）／**④ `lib/portfolio.ts:70` が 401 の本文を読み切らずに return** → ブラウザが接続を「完了」にできず `networkidle` 待ちが 90 秒で必ず落ちる（画面は正常・2026-09-08 から無変更・今回の差分外）→ **先送り**（下の SV1b-3 に併記）。反映後: `tsc` 0・静的検査 5 本 PASS・palette dark 42／light 41+1（想定どおり）。**h1 の文言を変えたので build → 3131 → 3c1/3c2/shoot-replay を再実行** → **build 成功・`/learn` の h1 が新文言で「名人」なし・`/simulate` 初期 HTML に旧色なし・3c1 87/0/6 SKIP・3c2 87/0・shoot-replay 60/0・console error 0（2026-09-28）。→ 人間ゲート②へ**
>   - **先送り（追加）**: ④ `lib/portfolio.ts:70` は `if (res.status === 401) { await res.body?.cancel(); return … }` の 1 行（`submitTrade`/`submitPastTrade` は `await res.json()` を先に呼ぶので同じ問題なし）／ログイン済み＋取引ありの状態での「損益に色が無い」確認（テスト用アカウントが無い。オーナーの実アカウントで `/review` を目視するのが早い）
> - **SV1b（元の計画メモ）**: 色の直値の掃除（`app/trade/page.tsx` 6・`TradeModal.tsx` 6・`ReasonFields.tsx` 3・`app/review/backfill/page.tsx` 13・`EarningsPanel.tsx` 4・`ChartWithControls.tsx` 7・`PeriodSelector.tsx`・`StockSearch.tsx:57`・`app/watch/client.tsx:29` `pnlCls` 等）＋死んだファイル削除（`Navbar.tsx`・`/markets` `/lab` `/report`・雛形 SVG。到達不能は qa 確認済み）
> - **✅ SV1c 完了（2026-09-28・未コミット）**: `chartTheme.ts`（`FALLBACK` を暗い地の合成色に・**`SERIES` を `{ color, dash, width }`**・you `#3468C0`→`#5681DC`・earnings `#8A5300`→`#C08A2E`・`ma200`/`rsi`/`macd` 新設・`ChartTheme` から `up`/`down` を外し `ink`/`ink2`）／`StockChart.tsx`（直値22行→トークン・ローソク足＝上げ中空/下げ `--ink` 塗り・RSI 70/30 は `--muted` 破線・MACD 正 `--ink`/負 `--muted` の塗り＋ゼロ基準線）／`ChartWithControls.tsx`（凡例を `SERIES` の色＋線の形 `LineSwatch`・選択中 `border-brand bg-brand-tint text-brand`・`aria-pressed`）／`EquityChart.tsx`／`AITradeChart.tsx`／`ReplayStages.tsx`（`#C26A2A` 直書き→`SERIES.master.color`・実際は201行）／`ReplayChart.tsx`／`app/simulate/page.tsx`（ロジック不変）／計画外＝`investors/NumberLine.tsx`（`SERIES.you.color`）・`check-signals-undecidable.ts:363`・`check-chart-palette.ts`（object 形を受ける・検算を 9/11 の固定色に・`ma200`/`macd` 追加）。**palette 検査 31/3 → 41/0（両 bg）**。tsc 0・他の検査不変。DECISIONS 2026-09-28 と DESIGN.md §5-1/§6-14/§10-1 に記録済み。**残り: `app/watch/client.tsx:932-933` の凡例（emerald の AI → `SERIES.ai` 紫・破線、SPY → `SERIES.baseline`。1b の SPY 欄の内側だが色だけ＝1b 合意済み）を SV1b 完了後に MC が入れる。** 画面未確認（中空ローソクの面がほぼ透明でグリッドが透ける／`/simulate` の主線が橙の点線 2px／EquityChart の AI 線が破線 2px で主役として弱い可能性）→ qa の目視で判定。
>   - **SV1c レビュー（critical 1 / warning 5・2026-09-28）**: C1 `/watch` 凡例の緑（**MC が直接修正済み**・レビューは編集前の状態を見ていた）／**W1 中空ローソクの最終値ラベルが上げ足で真っ白な箱になる**（lightweight-charts の `priceLineColor || barColor`＋`generateContrastColors` が α を落とす仕様。R1「グラフを光らせない」違反）→ `priceLineColor: th.muted`／W2 `lineStyleOf()` を名前付き定数に／W3 `rgb(r g b / a)` 構文は v5.2 が受ける（確認済み）／W4 `check-chart-palette.ts` の `INDICATORS` に `rsi` が無い・記録との照合が今の値で計算／W5 MACD 負のバー `--muted` は許容／S1 `DESIGN.md:699` S5 行に `validate_palette` が残存／S3 選択チップの `text-brand`→`text-ink`／S5 `simulate:242` の `border-t-blue-500`。**→ ✅ SV1c-2 完了（2026-09-28）**: `StockChart.tsx` に `priceLineColor: th.muted`＋上げ足の面を `fade(th.ink, 0.10)`（α .035 だと透明でグリッドが透けるため。「中空」の意図は下げ足の `--ink` 塗りとの対比で保つ）／`chartTheme.ts` に `LW_LINE_STYLE = { solid: 0, dotted: 1, dashed: 2 }`／`simulate/page.tsx` に `as LineStyle`（型だけの import を追加）と輪 `border-t-ink`／`check-chart-palette.ts` の `INDICATORS` に `rsi`（36→42件）・記録との照合を `RECORD_HEX` 固定色で／`DESIGN.md:699` S5 行から `validate_palette` を除去／`ChartWithControls.tsx` 選択チップ `text-ink`。palette 両 bg 42/0・他の検査不変。**上げ足の面の濃さ（10%）は目視未確認→ qa。** 
>   - **⚠️ `check-features` が 1 FAIL（想定内・コミット後に消える）**: 「`components/investors` は HEAD と無変更」の凍結検査が、SV1c で `SERIES` を object にした追随（`NumberLine.tsx` の `SERIES.you` → `SERIES.you.color`・1トークン）を検知している。名人の部品の意味は変えていない（型に追随しただけ）。**HEAD を比較先にしているので、この変更をコミットした瞬間に緑に戻る。** 出荷前の qa ではこの1件だけ赤のまま許容し、コミット直後に再実行して緑を確認する。
> - **SV1c（元の計画メモ）**: チャート＝`chartTheme.ts` の `FALLBACK`・`SERIES`（**`validate_palette.js --mode dark` 必須**）・`StockChart.tsx` 22行（RSI/MACD の緑赤＝P8 違反も同時に）・`EquityChart.tsx` 9行・`AITradeChart.tsx`・`watch/replay/*`・`app/simulate/page.tsx` 16行・凡例と線の色の一致（§6-14）。**1b 確認済み（2026-09-25）: 7b は `EquityChart.tsx` を変更せず色の直値にも触らないので、`EquityChart.tsx` と `app/simulate/page.tsx` の色は SV1c でまとめて直してよい**（1b が触るのは `app/watch/client.tsx` 921-950・`benchmark-basis.ts`・新規 `check-benchmark-basis.ts` だけ。`lib/simulation.ts` の D/E はロジックのみで色に触らない）
> - 3つ揃えて reviewer → qa → 人間ゲート② → 出荷。
>
> **オーナーに依頼中（2026-09-25）**: Supabase SQL Editor で 0003〜0007 の適用確認（table 4＋function 5＝9行が出るか）。結果次第で S0 の `0008` の前に入れるものが決まる。**2026-09-27 時点で未回答。**
>
> **✅ S0 コード側 完了（2026-09-28・未コミット・検査全件緑）**: レビュー指摘 W1〜W4・S1・S2・S4・S6 を反映。担当が2度止まった（利用上限→PCスリープ）ため最後は MC が直接仕上げた: (1) 残っていたデバッグ行2つを削除 (2) `backfill` の照合キーに **heredoc 事故で実体化した生の NUL 文字**が入っていた（`${symbol}\u0000${reasoning}` のエスケープが化けたもの・grep が「バイナリ」扱いに）→ エスケープ表記に戻した（シェル経由だと再び化けるので Write で作った小スクリプトで置換） (3) **既存行との照合が候補の先着順で順序依存**（3秒差の候補でなく2分差の候補が既存行を奪う）→ 窓の内側の全組を差の小さい順に並べ両方未 claimed の組から確定する形に (4) 「admin の動的 import が失敗しても投げない」の検査は、検査ファイルが route.ts を静的 import しており admin.ts が先にキャッシュされるため `Module._load` 差し替えでも `require.cache` 削除でも再現できず → **製品コードにテスト用の差し込み口 `adminLoader.load`** を置き、検査はそれを差し替える（静的 import は無いまま＝server-only を持ち込まない趣旨は不変）。`check-ai-decisions.ts` すべて PASS・`check-engine-unavailable` 不変・tsc 0。**出荷は SV1 と同じコミットに載せる予定**（`0008` 未実行の間は tick ごとに console.error が1行出るだけで動作は変わらない）。
>
> **⚠️ 2026-09-27 中断と再開**: 9/25 深夜に S0 修正・SV1b・SV1c の3 builder が**利用上限（rate limit）で同時に途中停止**。作業ツリーを確認した結果＝S0 修正は W1〜W4・S4・S6 の痕跡がすべて入っており（`check-ai-decisions` 182 PASS / 3 FAIL＝仕上げ待ち）、SV1b は項目1（`learn/watch/review` の `--surface` 100vmax 地の撤去）を3か所とも完了、SV1c は未着手。**3本とも「途中から引き継ぐ」指示で再開**（S0 修正・SV1b は sonnet、SV1c は既定）。教訓: 3 builder 並行＋大きな指示は上限に当たる。**heredoc で大きな内容を書かない**（S0 修正の担当が「heredoc がバックスラッシュを壊した」と報告）。
>
> **🔴 再現性の欠陥を発見（qa 2026-09-25）**: `DESIGN.md` §5-1・`chartTheme.ts:88`・`DECISIONS.md` 2026-09-11 が「`dataviz` スキルの `validate_palette.js` 5項目すべて合格」と記録しているが、**その道具はリポジトリにも `C:\Users\marco\.claude` にも存在せず、`git log --all` にも一度も無い**（9/11 の designer の環境にあった使い捨て）。合格の記録だけが残り誰も再実行できない。**対処: 同じ趣旨の検査 `scripts/check-chart-palette.ts` を builder に作らせている**（地とのコントラスト 3:1／系列同士 CIE76 ΔE ≥ 8／色覚3型のシミュレーション後も ΔE ≥ 8／明度の帯／線種の冗長性。`chartTheme.ts` と `:root` の `--bg` を import して読む・`--mode dark` 可・落ちた色の置き換え候補を出す）。明るい地で 9/11 の記録値（5.40／4.73／3.90／3.59・ΔE 14.8）と合えば手順が正しい証拠。**以後はこれが正。`COMPANY.md` §3 の designer→`dataviz` の記述も実体が無いので見直し対象。**
>   - **✅ 作成済み `scripts/check-chart-palette.ts`（2026-09-25・未コミット）**: 検算4件（白の上 you 5.40／ai 4.73／master 3.90／baseline 3.59）**完全一致＝手順は正しい**。「最小 ΔE 14.8」は CIE76 でも CIEDE2000 でも再現できず（元の道具の計り方が不明）。**🔴 発見: 現行の you `#3468C0`（青）と ai `#8E5BC4`（紫）は1型色覚（protan）で ΔE 1.9＝見分けられない。明るい地でも同じ。** つまり 9/11 の「5項目合格」は少なくとも1型を見ていなかった。Machado 2009 と Viénot 1999 の両行列で同じ結論。**置き換え候補: you → `#5681DC`**（同じ色相・L* 44.9→54.9。これ1つで ai は据え置きのまま protan も明度の帯も通る。暗い地との比 5.19・面 `#131518` の上 4.85）。暗い地では **earnings `#8A5300` がチャートの面 `#131518` の上で 2.89（3:1 未達）**→ 決算マーカーの色も SV1c で差し替え。**項目5（`SERIES` に機械可読な線種が無い）は chartTheme.ts に `dash` 等を足すまで必ず FAIL＝現状 exit 1 が正しい状態**（SV1c で `SERIES` を `{color, dash}` にして緑にする）。使った式: IEC 61966-2-1／Lindbloom の sRGB D65 行列／CIE 1976 Lab／CIE76／WCAG 2.1／Machado 2009 severity 1.0（線形 RGB に適用）。閾値 3:1・ΔE ≥ 8・L* の帯（45／70／幅40）は仮。
>
> ## 🚢 S1 出荷済み（2026-09-25）— 次は S0
>
> **出荷**: `16940d4`（S1 本体）＋ `d68b0d8`（`/learn` の追い出し）。本番の全7ページ 200・新入口画面・旧文言の消滅・免責の差し替え・検索結果の説明文まで確認済み。検査 **2744 PASS / 0 FAIL**。
>
> **次の一手 = S0（AIの判断を1件1行の追記専用テーブルへ）**。`0008` は空いている（1b 確認済み）。
> 1. `supabase/migrations/0008_ai_decisions.sql`（列: id, session_id, symbol, name, action, price, change, reasoning, confidence, technicals, fundamentals, news, knowledge_refs, tick_id, decided_at。RLS 有効・ポリシー無し＝service-role のみ）
> 2. `lib/ai-trader/decision-store.ts`（`store.ts` と同じ `hasServiceRole()` 分岐）／`engine.ts` の保存段で append 1回（**失敗しても tick を落とさない**・blob は据え置き）
> 3. `app/api/ai-decisions/route.ts`（期間・銘柄・action・件数で絞る）
> 4. `scripts/backfill-ai-decisions.ts`（現存分の救出・`(symbol, timestamp)` で重複排除・1回きり）
> 5. `scripts/check-ai-decisions.ts`
> 6. `app/watch/client.tsx` に1行「これまでの判断 N件（最古 YYYY-MM-DD）」
> **人間ゲート②で見せるもの**: backfill 後の件数と**最古の判断の日付**（「7月の判断」が本当に残っているかがここで判明する）／本番で手動 tick を1回回して件数が増えること／`/api/ai-session` の応答が変わっていないこと。
> **⚠️ オーナーの手作業が要る唯一のスライス**: Supabase の SQL Editor で `0008` を実行。**その前に 0003〜0007 が適用済みかの確認も必要**（未適用だと `/review/backfill` が動かず S3 の設計が崩れる）。着手前に手順を出すこと。
>
> **その後**: S2 まねる（お手本をAI判断に・**`verify-learn-3c1.mjs` 6件／`3c2.mjs` 2件の赤もここで直す**＝S1b が消したタブを押しに行くタイムアウト。3c1 の3か所は skip 化で済むが 3c2 の (2b) は「クイックで prepare」への作り替えで qa が要る。`AnalyzeBanner.tsx:21` の h1「名人の条件を過去に当てる」も同時に）→ S3 書く → S4 ふりかえり → S5 `/watch` とチャート（**`/watch` への `<Disclaimer>` 追加もここ**・4f と合意済み）→ S6 `/stocks` → S7 後始末（`:root` 一本化・`app/layout.tsx:55-56`・`<body class="bg-background">`・`app/icon.svg`・死んだファイル削除・OGP画像）。
>
> **S1 スコープ外の既存挙動（別スライスで拾う）**: `/trade`・`/review` を未ログインで開くと `/api/portfolio` の 401 がコンソールに出る（画面は正常・qa 発見）。
>
> ---
>
> **調査は全部そろった（2026-09-24 夜）。architect・designer(色)・designer(棚卸し) の3本とも受領済みで、下に記録がある。**
>
> ### 📋 実装計画（機能の作り直しと見た目の作り直しを1本に統合したもの・人間ゲート①待ち）
>
> **ゲート0 — コードの前に、決定を記録する（原則3。所要30分・コード変更なし）**
> `DESIGN.md` §9 は「ダークモードは作らない。**作る場合は本書に章を追加してから**」と暗転を明示的に禁じ、§2 の82行は「暗い背景」を**最も避けたい印象（トレーディング端末＝玄人向け）の原因として名指し**している。オーナーの「bが完璧」は**見た目の選択**であって、この規則の覆しの承認ではない。→ **`DECISIONS.md` に3件を書き、オーナーに明示的に承認をもらう**:
> 1. 暗い地への転換（§9・§2 の覆し）と、その代わりに守る「怪しく見せない規則 R1〜R8」
> 2. **損益から色を外す**（`--ink`＋符号＋語。緑＝利益をやめる）
> 3. **明暗の切り替えを作らない**（暗い一本。印刷は `@media print` のトークン差し替え1ブロック）
>
> **S0 — AIの判断を消えない形にする（オーナーのSQL必要・他と並行できる）**
> `supabase/migrations/0008_ai_decisions.sql`（1判断1行・追記のみ）＋`lib/ai-trader/decision-store.ts`＋`app/api/ai-decisions/route.ts`＋`scripts/backfill-ai-decisions.ts`（現存361件の救出）。**`0008` の予約を `reason_readings` から差し替える**（1b に連絡済み・返答待ち）。※コミット `b8d9eb4` の応急処置で期限は消えているので、急ぎではなくなった。
>
> **S1 — 入口画面（暗い見た目の土台 ＋ 名人を画面から隠す）** ← オーナー指定の順1
> `app/globals.css` に**範囲付きで**暗いトークンを追加（**`:root` は触らない**）／`app/(night)/layout.tsx` 新規（`'use client'` のファイルは `viewport` を書けないのでルートグループが要る）／`app/page.tsx` → `app/(night)/page.tsx` へ移動（**直値0行なのでほぼ無傷**）／`components/SiteNav.tsx`（101行 `text-emerald-700` 含む）／`components/StockSearch.tsx`／ロゴ2つの暗い地用ファイル新規（**上書きしない**。ログイン画面は明るいまま）／`app/icon.svg` の白いタイルは判断／`lib/features.ts` 新規（`SHOW_INVESTOR_MODELS = false`）／`app/watch/client.tsx`2か所・`app/stocks/[symbol]/page.tsx`・`app/learn/page.tsx` のタブをフラグで囲う／`scripts/check-signals-undecidable.ts` 3件と `check-analyze-s1.ts` 3件を**同じ定数から期待値を導く形に**。
> **検査への影響ゼロ・1b との衝突ゼロ・オーナーの手作業ゼロ。** 人間ゲート②で見せるもの＝入口の実画面／名人が消えていること／**フラグを `true` に戻すと完全に戻る実演**／検査が全件緑で件数も減っていないこと。
>
> **S2 — まねる（お手本を著名投資家 → 自サイトのAI判断へ）** ← オーナー指定の順2
> `lib/learn/example.ts`＋`app/api/learn/example/route.ts`＋`components/learn/DecisionExample.tsx`＋`/learn` を暗く。**構造で縛る**: 判断日から20営業日以上経ったものだけ／勝ち例と負け例を必ず両方／「当たった・外れた」ではなく「AIはこう書いた／株価はこう動いた」の並置／`/trade` へ引き継ぐのは銘柄だけ。
> **⚠️ ここで検査が3つ当たる。`verify-learn-3c1.mjs:27` の `BRAND_RGB` は半透明化で「黙って合格する」（落ちるより悪い）ので、色に頼らない特定方法への作り替えを同じスライスに含める。** `enclosures()`（`3c2.mjs:106-125`・`shoot-replay.mjs:77-89`）も**半透明カードが1px枠＋角丸を持つ以上、必ず FAIL する**ので `DESIGN.md` §6-6 の改訂と同時に。
>
> **S3 — 書く（`/trade` を暗く ＋ 再現性の3項目を足す）**
> `lib/trade/reason.ts` の `BUY_FIELDS` に【期間】【根拠】、`SELL_FIELDS` に【当てはまり】を追加（**見出し方式なので DBスキーマ変更ゼロ**・旧形式の理由も壊れない）／`app/trade/page.tsx`／`components/ReasonFields.tsx`／`components/TradeModal.tsx`（140行に暗色時代の残骸あり）。**S4 より先に必要**（ふりかえりはここで記録したものを読むため）。
>
> **S4 — ふりかえり（`/review` を暗く ＋ クセ）** ← オーナー指定の順3
> `lib/review/patterns.ts` 新規（純関数・件数の下限を持つ）／`app/review/page.tsx`（**直値0行**）／`app/review/backfill/page.tsx`（13行）。**件数の線**: 1件目から数えられる事実だけ／往復3件以上で平均・中央値の語／**同じ軸で5件以上かつ4/5以上偏っているときだけ「クセが1つ見えてきた」を許す**（偏っていなければ「まだ傾向は見えません」と正直に出す）。※「5件・4/5」は統計的根拠ではなく言い過ぎないための運用上の線。
>
> **S5 — `/watch` とチャート全体（1b の作業が終わってから）**
> `app/watch/client.tsx`・`components/EquityChart.tsx`・`AITradeChart.tsx`・`chartTheme.ts`・`watch/replay/*`・`shoot-replay.mjs`。**`validate_palette.js --mode dark` の再実行が必須**（現行の系列色は白地での実測値で選ばれている）。
>
> **S6 — `/stocks/[symbol]`（`StockChart.tsx` 22行・生きたファイルで最悪）**
> ここで**既存の §6-14 違反も同時に直す**: RSI 70/30線と MACD ヒストグラムが緑赤（P8 違反）／凡例の色と実際の線の色が別物（`ChartWithControls.tsx:46-51`）。
>
> **S7 — 後始末**
> 死んだファイルの削除（`Navbar.tsx`・`/markets`・`/lab`・`/report`・雛形SVG5つ ＝ **約80行の直値が消える**。削除前に curl で到達不能を確認）／範囲付きの仕掛けを撤去して `:root` を暗い地に一本化／旧名 `--panel` `--accent*` の撤去／`opengraph-image.png`・`apple-icon.png` の作り直し（**画像なのでオーナーの手作業**）。
>
> **✅ 2026-09-25 未明: オーナー「そのまま進めていいよ」＝人間ゲート①通過。ゲート0 の3件を `DECISIONS.md` に記録済み。**
>
> **S1 は安全のため3つに割った（出荷は3つ揃えて1回）**:
> - **✅ S1a 暗い見た目の土台（完了・レビュー済み・未コミット）** — `app/globals.css` に `[data-theme="night"]` 追加（**`:root`・`@theme inline` は1文字も無変更**＝検査で値照合）／`app/page.tsx` → `app/(night)/page.tsx` に `git mv`（中身無変更）／`app/(night)/layout.tsx` 新規（`viewport.themeColor` 上書き・地は `shadow-[0_0_0_100vmax_var(--bg)]` で塗る）／`components/SiteNav.tsx`（`usePathname()==='/'` のときだけ night・`text-emerald-700` 撤去・ロゴを `*-night.svg` に出し分け）／`components/StockSearch.tsx`（札を無彩色に・`border-t-white`→`border-t-ink`＝旧は白に溶けて見えなかった実質バグ修正）／`public/logo-night.svg`・`logo-mark-night.svg` 新規（元は無傷）／`scripts/check-night-theme.ts` 新規 103件（`:root` の値照合・コントラスト実計算＋検算4件＋DECISIONS の9値の再現・R4 grep）／`scripts/check-signals-undecidable.ts:445` パス1行。**検査 2492→2596 PASS、落ちたものゼロ**。Next.js 16.2.6 の docs で確認: ルートグループは URL に含まれない・`viewport` は Server Component のみ・浅くマージで `themeColor` だけ置換。
>   - **計画と違った点**: 「night で `var(--surface)` が暗くなり地が塗られる」は不成立（night の `--surface` は白7%の半透明で明るい下地の上では明るいまま）。**トップの地は `--surface` ではなく `--bg`**（不透明な面は `--bg` だけ、の不変条件どおり）。旧名別名（`--panel` `--accent*`）は night ブロックで**宣言し直さないと `:root` の値が継承される**（落とし穴・`AuthMenu.tsx` を触らずに済んだ理由）。`--shadow-float` は `@theme inline` が生値を埋め込むため変数の上書きでは届かず、`@layer utilities { [data-theme="night"] .shadow-float { --tw-shadow: … } }` で `--tw-shadow` だけ差し替え。
>   - **レビュー（critical 0 / warning 2 / suggestion 8）**: W1 `app/(night)/page.tsx` の帯5か所が `bg-card` 枠なし（1.07 で見えない）→ S1c で作り直すので注釈だけ直す（S1b に含めた）／W2 `check-signals-undecidable.ts:411` の Disclaimer 文言が**並行セッション 1b の `marketing/RULES.md` 未追跡差分で赤**（S1a 無関係・1b に正をどちらにするか照会済み）／S3 `check-night-theme.ts` の `NAV_LINES` が hint 文字列まで固定＝**S1b で必ず赤になる**（S1b で href・label・順序だけの固定に直す）／S4 R4 検査が `animate-*` を見ていない（S1b で広げる）／S1 ロゴの `mk` グラデーションは `.30` の stop を**削除**（色替えでなく 5→4 stop・見た目の差は極小・designer 判断待ち）／S6 `<html>` は light のままで Windows のスクロールバー・iOS のバウンス時の地が明るい（**S7 で `app/layout.tsx:55-56` と `<body class="bg-background">` を対象に**）／`components/Navbar.tsx` は死んだ部品（S7 で削除）。
>   - **実画面（MC が目視）**: トップだけ暗く `/watch` は白のまま。四隅・最下部まで `#0A0C10`。横スクロールなし。ヘッダーのぼかしが**初めて本当に効いている**（旧は不透明で無意味だった）。**ただし中身は旧文言のままなので承認済みの絵にはまだ見えない**（S1c で入る）。スクリーンショット: scratchpad `shots-night/`。
> - **✅ S1b 名人をフラグで隠す（実装完了・レビュー中・未コミット）** — `lib/features.ts`（`SHOW_INVESTOR_MODELS: boolean = false`）／`app/watch/client.tsx` import＋439・581行の2か所のみ／`app/stocks/[symbol]/page.tsx`／`app/learn/page.tsx`（`ALL_ANALYZE_MODE_TABS` から導出）／`SiteNav` hint 3本＝見る「AIの判断と、その根拠を読む」・**まねる「条件を決めて、過去のデータに当てる」**（クイック／プロ両モードに共通の動作・S2 まで）・振り返る「書いた理由と、その後の株価を並べる」／`check-signals-undecidable.ts` 3件・`check-analyze-s1.ts` 3件をフラグから導出（件数 171・33 のまま）／`check-night-theme.ts` レビュー指摘3点（NAV は href・label・順序だけ固定／`stripTsComments`／R4 を `animate-*` に広げ許可リスト12ファイル）103→105件／`scripts/check-features.ts` 新規15件（名人本体5パスが HEAD と無変更＝`git diff --quiet HEAD -- ':(literal)…'`）。**検査 2596→2614 PASS・落ちたものゼロ（既存の1 FAIL は同じ1件）。復活の実演済み**: `true` で build → `/watch` 名人欄・`/stocks/AAPL` 投資家パネル・`/learn` 投資家モデルタブが戻り検査全件緑 → `false` に戻す（スクリーンショット scratchpad `shots-s1b-*/`・MC 目視確認済み）。
>   - **残置（計画外・MC 判断）**: `/watch` の `<h1>`「AIと名人の判断を読む」（`app/watch/client.tsx:178`）が名人の消えた画面で残る → **S1c で1行直す**（1b に通知）／`/learn` の `<h1>`「名人の条件を過去に当てる」（`components/analyze/AnalyzeBanner.tsx:21`）は `verify-learn-3c1.mjs:280`・`3c2.mjs:457` が固定しているので **S2 で一緒に**／`.claude/skills/investsim-conventions/SKILL.md:24-27` の表が旧 hint のまま／`app/learn/page.tsx` 冒頭の S3 説明・`ModeScopeBar.tsx` の「3モードは一切変更しない」注釈が古い（S2）。
>   - **qa 実機確認（2026-09-25・法務判定の土台）**: `/watch` はログインなしで読める＝PASS（`middleware.ts` 不在・`app/watch/page.tsx` に認証なし・`/api/ai-session` と `/latest` の GET に認証なし・本番 Cookie なし GET で 200＋実データ 916B／670KB）。ただし `/watch` は `'use client'` で判断本文は JS が API を呼んで初めて出る（生 HTML には本文も免責も無い＝JS を実行しないクローラーには見えない）。`/report` `/lab` `/markets` は本番で 308 → `/learn` `/learn` `/watch`（`next.config.ts:39-41` と一致）＝S7 で削除可。トップの「投資助言・代理業には該当しません」は本番に現存。**`/watch` は「無免責」ではなく「軽い注記あり（`client.tsx:572-576`・推奨ではありません）・正式文言なし」が正確。**
> - **✅ `DESIGN.md` 改訂を適用（2026-09-25・未コミット）** — designer の下書き（scratchpad `design-md-draft.md`）14項目＋法務の R9〜R12＋MC 判断（主ボタン 48→56px・角丸は12のまま・リード文は h3 の大きさを太さ400で）。§2 全面／§4-1 見出し＋P8 拡張＋**§4-2 怪しく見せない規則 R1〜R12 新設**／§5-1 全面（暗い地の表が正・明るい地の表は「移行中・S7 で撤去」として残置）／§5-2（display 52px・900 を許可・weight 300 以下禁止）／§5-5 影／§5-6 動きの規則（全面）／§6-1 56px／§6-4 損益に色なし／§6-6 「囲い」と「面の輪郭」の区別／§6-13／§6-14／§8 白の上限／§9 暗い一本／§10-1 暗転の差分表 新設。664→805行。**`check-signals-undecidable.ts` の DESIGN.md 5件（実際の行は 432-436）すべて PASS・`（2026-09-18 オーナー選択・DECISIONS.md 参照）` は5個。** builder は Node スクリプトで全17か所を一度に差し替え `rename` で置換（中間状態なし）。**軽微な積み残し**: §4-2 の説明文「すべて機械で判定できる形」は R9（記章・ロゴ）には当てはまらないので「R1〜R8 は」と限定する／§5-1・§10 の「`check-signals-undecidable.ts:428`」は実際には 432（下書きの記述のまま）→ S1c の builder に1行ずつ直させる。
> - **✅ S1b レビュー完了（critical 0 / warning 3 / suggestion 10）＋ MC が W1・W2 を修正（2026-09-25）** — 名人本体5パスはバイト単位で無変更（`git diff HEAD --stat` と `git status --porcelain -uall` の両方で出力なし）。`check-features.ts` の凍結検査は**正しく落ちる**ことを実証（変更済みファイルに同じ判定を当てると exit 1）。**フラグ `true` の実走もプロジェクトを書き換えずに確認**（scratchpad のランナーで `lib/features` の読み込みだけ差し替え）→ 検査が従来の期待値に切り替わって全件緑。`mode === 'investor'` は URL・localStorage からの復元経路が無く**到達不能**を確認。
>   - **W1 修正済み**: `app/learn/page.tsx:878` 「クイック**または投資家モデル**のタブに切り替えて」＝もう無いタブへの案内が到達可能だった → `クイック{SHOW_INVESTOR_MODELS ? 'または投資家モデル' : ''}のタブ` に。
>   - **W2 修正済み**: `scripts/check-signals-undecidable.ts:414` の正規表現を**行頭固定**（`/^\*\*短い版[^\n]*\n> ([^\n]+)/m`）に。2026-09-24 に 1b が `marketing/RULES.md:106` へ入れた Instagram 向け注記「> - **短い版（約120字）** …」を先に拾い、正しい定義（:115）があるのに赤くなっていた。**これで作業ツリーの検査は 2615 PASS / 0 FAIL（赤ゼロ）。**
>   - **W3（未対応・S2 送り）**: `check-night-theme.ts` の R4 許可リストがファイル単位なので、`app/learn/page.tsx`（1300行）等に後から装飾の `animate-pulse` が足されても落ちない → 許可リストに**期待ヒット数**を持たせる。
>   - **suggestion のうち採るもの**: S1 `check-features.ts` の凍結パスが存在しないと黙って PASS する → `git ls-files` が空なら FAIL を1行／S2 `MasterSignals`・`InvestorPanel` の importer を3ファイルに限定する検査（フラグが唯一の門であることの担保）／S3 `InvestorModelPicker` が CSS `hidden` で mount され DOM に名人の名前が残る → 他3か所と同じ囲いに揃える／S8 `app/stocks/[symbol]/page.tsx` と `check-analyze-s1.ts` の作業コピーが CRLF（git 正規化でコミットは LF なので実害なし）。**すべて S1c か S2 で拾う。**
>   - **画面に残る「名人」「投資家」（S5・S1c/S2 で直す）**: `app/watch/client.tsx:178` h1「AIと名人の判断を読む」（S1c）／`app/(night)/page.tsx:151` 「AIと名人と自分。」・`:170` 副ボタン（S1c）／`components/analyze/AnalyzeBanner.tsx:21` h1（**`verify-learn-3c1.mjs:280`・`3c2.mjs:457` が固定しているので S2 で一緒に**）／**`app/layout.tsx:21` の metadata description「AIと著名投資家と自分、…」＝検索結果と OGP に出る文**（S1c で拾う）／`app/watch/client.tsx:134,518`・`app/(night)/page.tsx:55` の「投資家人格」「特定の投資家の考え方は使っていません」は**AIのペルソナ機能で名人欄とは別物**・本番は `persona: null` なので文言はこのままでよい（MC 判断）。
> - **✅ S1c 入口画面の中身（実装完了・レビュー中・未コミット・2026-09-25）** — `app/(night)/page.tsx` 全面書き換え（ラベル／52px 見出し／リード／選択カード3枚・既定①・React state のみ／主ボタン1つ・選択に追随／文字リンク／プレビュー①②③／4段階／AI見本2件／`<Disclaimer part="general" />`＝**初の実使用**）。状態機械・`isSessionSummary`・`isDecision`・`FETCH_TIMEOUT_MS`・`formatWhen` は無改変で移植。旧文言7件＋手書き免責を削除。`app/(night)/layout.tsx` ににじみ2つ（青緑 .22 上左／藍 .16 上右・lg のみ。右下だと注記(B)の下に敷くことになり R5 違反）＋フッターの枠（R10・文字のみ「いずれも準備中」）。`app/globals.css` の `--text-display` を 52/1.26/900/−0.035em に（旧40/600は使用ゼロ）・`--animate-rise`・`@keyframes rise`（唯一・`infinite` なし）。`app/layout.tsx:21` `SITE_DESC`→「買う理由を書いて残し、あとで実際の株価と読み返す練習場。仮想資金で、実際のお金は1円も動きません。」。`app/watch/client.tsx:178` h1→「AIの判断と、その根拠を読む」。`DESIGN.md` §4-2「R1〜R8 は」・`:428`→`:432`。**新規 `scripts/check-entry.ts` 105件**（法務 (G)・R1/R4/R5・旧文言ゼロ・非保存・禁止語検査の存在・非 buy 分岐・フッター・SITE_DESC）。`check-features` +3・`check-night-theme` +2＋実測値の情報行・`check-signals-undecidable` トップ節2件書換（172のまま）・**計画外 `check-rulebook.ts` 2件書換**（`forbidden.ts` を直接 import するため。index 経由だとバフェットのルールブック本体が入口の JS に入る）。**build 緑・tsc 0・検査 2725 PASS / 0 FAIL（基準 2615 → +110・落ちたものゼロ）**・実画面 47/0（390/1280・横はみ出し0・console error 0・12px 未満なし・1280 で右列 sticky top=88 実測）。
>   - **本番データでの結果**: `/api/ai-session/latest`（101回目）= META ▼売り／INTC ▼売り／ORCL ◇様子見。**禁止語検査にヒットした判断 0 件**。プレビュー②= META「RSI81買われすぎ＋BB上限超えの成功パターン完全一致。」。見本2件は META・INTC で両方とも非 buy（3件目まで伸ばす分岐はコード上のみ・`check-entry` で固定）。注記(B)(C)は 14px・`--ink-2`・地の上を実測。
>   - **🟠 390px で 52px/900 の見出しが4行（262px）になり、主ボタンが折り線（下部ナビ上端 788px）から約190px 下（top=979）** → レビューで直し方を決める（`sm` 未満で display を小さく、が有力）。1280 では2行で mock と同じ位置で割れる。
>   - **🟠 `verify-learn-3c1.mjs`（73/6）・`3c2.mjs`（65/2）の FAIL 8件**＝`getByRole('tab', { name: '投資家モデル' })` のタイムアウト。**S1b が消したタブを押しに行っている**（S1c 起因ではない・`check-*.ts` の集計外・CI では走らない）。出荷前に最小の直し（フラグを読んで false なら skip）を入れるか S2 まで待つかをレビューで決める。`shoot-replay.mjs` は 60/0。
>   - **`Night.dc.html` と違えた点**: にじみ②を右上に／カード見出し 20px/600／角丸 12／プレビュー帯に影なし（§5-5）／分類ラベルは `text-small text-muted`／入場アニメは7要素（カード3枚を1塊）で 0〜390ms／390 では主ボタン `w-full`／プレビュー①の「これから何を見るか」に `任意` の caption（§6-9）／左右 56%/44%・gap 48。
>   - **やらなかった・保留**: トップの人格 caption（「{姓}の考え方で判断」）は**外した**（本番 `persona: null`・`INVESTOR_META_BY_ID` の import も除去）→ レビューで妥当性を判定／押下 `translateY(1px) 80ms` 未実装／`--text-display` の40px（金額）変種はトークン未登録（使用ゼロ）／見本の禁止語検査は冒頭1文だけ（`line-clamp-2` で2文目が見えうる）。
>   - **`DESIGN.md` と矛盾**: **§3「トップページの構成」が旧構成のまま**（「主ボタンは状態で出し分ける」等）→ 改訂が要る／§5-2 display「52／40」に対しトークンは52だけ／§6-6「主ボタンは画面の下に固定」→ トップは流れの中／§6-11(b)「フッターに免責」→ 免責はフッターの上の節。
>   - **✅ S1c レビュー完了（critical 0 / warning 6 / suggestion 8・2026-09-25）** — 法務5件（(A)`page.tsx:6,357`・(B)`:282-286`・(C)`:349-351`・(F1)`:97-114,193`・(D3) 3か所）／非保存（`localStorage`等 0件・`fetch` は GET 1本・`featured` は `choice` に依存しない）／3枚常時描画・既定①／見本の分岐は 0件・1件・全 buy で落ちない／R1 は2か所だけ／R5・R11 注記はにじみにかかっていない（1280 実測）／`:root` は HEAD と完全一致／架空データなし／`check-rulebook.ts` の書き換えは妥当（`index.ts:10` がモジュール先頭で buffett を import・`sideEffects` 未指定→バンドラは残す）。**アニメはコンパイル済み CSS で確認**（`backwards`・65〜390ms・reduced-motion でクラスが当たらない）。
>   - **🔄 修正パス（builder 作業中）**: W1 見本2件の禁止語検査を**全文**に（`line-clamp-2` は全文を描画して切るだけ。本番3件は全文でも hits=[]）／W2 h1 に `max-sm:text-[40px]`（40px なら 8字/行→3行・−111px。**ただし 390×844 では主ボタン下端が折り線から約60〜80px 下に残る**＝「最初に選ばせる」設計の帰結。カード72px を削らない）＋§5-2 に1文／**W3 `DESIGN.md` §3「トップページの構成」が旧構成のまま**（「主ボタンは状態で出し分ける」＝法務 C3〜C5 と正面衝突・次の builder が戻しうる）→ 承認構成に書き換え／W6 empty 状態の「「見る」を開く →」が 24px（44 未達）／S4 プレビュー③「まだ記録がありません」→「あなたの記録はここに並びます」／S6 注釈の禁止語列挙／S1 `firstSentence`・`isShowable`・`pickSamples` を `lib/entry/samples.ts` に切り出し6パターンを実際に呼ぶ検査＋「3枚常時描画」の検査を `&& (`/`? (` の不在で見る形に。
>   - **決定（MC）**: **W4 `verify-learn-3c1/3c2` の赤8件は S2 送り**（3c1 の3か所は skip 化で済むが、3c2 の (2b) は投資家モデルタブで prepare を走らせ後続がそれに依存するので「クイックで prepare」への作り替え＝挙動変更で qa が要る。`check-*.ts` の集計外・CI では走らない・`AnalyzeBanner.tsx:21` の h1 も 3c1:280／3c2:457 に固定されており S2 で一緒に直す）／**W5 persona の caption を外した判断は妥当**。代わりに「`SHOW_INVESTOR_MODELS=false` の間、本番の `persona` は null」を `DECISIONS.md` 2026-09-24 の不変条件に追記済み（本番を叩く検査はスクリプトに入れない・qa の手順で確認）／S3 「取得: 8時間前」の〈時点〉は `lastTickAt`（判断時刻）＝法務の文言は「取得」で固定なのでそのまま、意味は判断時刻でよいかを次に legal に一言／S5 読み込み中の骨組みが reduced-motion で静止した棒だけ（§5-6 は「取得中…」の文字への差し替えを求める）→ §6-12 の回／S8 `DESIGN.md` の `:432` 参照は行がずれるたびに直す運用→ 検査名での参照に（S7）。
> - **🔲 S1c 入口画面の中身（元の計画メモ）** — designer の構成仕様（§5-2〜5-7・「できることは3つです。どれから始めますか」・選択を保存しない・全員に同じ3つ）と cmo の文言を、承認済みの `Night.dc.html` の見た目（52px/900 見出し・にじみ2つ・ガラスカード・入場アニメ 65ms 刻み）で。帯の枠（W1）・免責を `<Disclaimer />` に（現行は「投資助言・代理業には該当しません」の自己断定＝§6-11 違反）・AI判断の節を「書き方の見本」に降格＋3→2件・主ボタンを `/trade` 1つに。
>   - **✅ 法務チェック済み（2026-09-25）— 7論点すべて可／条件つき可。不可ゼロ。「無いと出せないもの」5件**: (A) 手書き免責（287-292行）を丸ごと `<Disclaimer part="general" />` に（**初の実使用**）／(B) プレビュー②の**枠の中・直下**に注記「これは、このサイトのAIが仮想資金で出した判断の記録です。特定の銘柄の売買を推奨するものではありません。（取得: 〈時点〉）」（14px・`--ink-2`・**地 `--bg` の上**・畳まない）／(C) 節9（AI判断2件）の直下に注記「これは、このサイトのAIが仮想資金で出した判断の記録です（取得: 〈時点〉）。▲▼はAIの判断の分類で、特定の銘柄の売買を推奨するものではありません。」／(F1) **AI理由文から抜く冒頭1文に `forbiddenWordsIn(…, FORBIDDEN_IN_OUTPUT)` を通す。ヒットしたら出さず次の候補へ。候補0件なら `empty` と同じ扱い（仮の文で埋めない）**／(D3) 取得時点をプレビュー②・節9の両方に。
>   - **条件**: 節9の2件は**「買い」以外を1件以上含める**（最新2件が両方 buy なら3件目まで伸ばすか節ごと出さない）／カード②の「**今日**」を固定文字にしない（自動tickは失敗しうる）→「直近に」＋取得時点／札は発光させない（R1）／選択を保存しない**かつサーバーにも送らない**・解析で利用者に紐づけない／既定①を時刻・流入元・地域で変えない／3枚を常に見せる（「②を選ぶと開く」にしない）／ログイン状態で並び・既定・中身を変えない／プレビュー②の中身は誰が選んでも同じ1件（**唯一の生命線**）。
>   - **「無料」はトップ本文に書かない**（DYM 措置命令 令和4年4月27日で無償役務にも景表法5条が適用された事案あり。書けば打消しが要る。書かなければ要らない）。書くならフッターに「現在は無料で公開しています。将来、有料の機能を作る可能性があります。」の1文。「完全無料」「ずっと無料」「無料登録」は不可。
>   - **「再現」は52pxの見出しに入れない**。入れるならリード2文目に問いの形で1回（「同じ判断を、もう一度できるか」）。述語が利用者の動作（書く／残す／読み返す／確かめる）なら可、変化（上手くなる／身につく／**再現できるようになる**）なら不可（景表法7条2項・不実証広告）。**現行の見出し「買う理由を書いて残し、あとで株価と読み返す。」は効果の語がゼロで最も安全。そのまま。**
>   - **削除必須の現行文言**: 「投資助言・代理業には該当しません」（290行）／「リスクゼロで確かめる」（151行）／「うまくなるのはAIではなく、あなたです」（155行）。274行「これはAIの仮想運用の記録であり、売買の推奨ではありません」は (B)(C) の骨格として再利用。
>   - **法務から足す規則 R9〜R12**（`DESIGN.md` §4-2 に追加）: R9 登録・認可・公認の外観を作らない（鍵・盾・チェックの記章、「認証」「公式」「保証」「安心」、金融庁・取引所・証券会社のロゴや配色。金商法31条の3の2）／**R10 全ページ共通フッターに 運営者情報／お問い合わせ／プライバシーポリシー／利用規約 の枠を置く（中身未整備でも枠は置く。`app/layout.tsx` にフッターは存在しない）**／R11 免責と出所は半透明の面の上に置かず地 `--bg` の上に／R12 急かす表示を作らない（残り時間・残席・今だけ・先着）。
>   - **検査に足す（G）**: トップに `DISCLAIMER_TEXT` が1回以上／「投資助言・代理業には該当しません」「リスクゼロ」「うまくなる」「おすすめ」「買い時」「売り時」が0件／プレビュー②と節9の各ブロックに注記が存在し `<details>` の中でなく `text-small` 以上／`/watch` へのリンクを持つ節に注記。
>   - **弁護士確認論点の新規8件（17〜24）**: 17 **有料化後もAI判断を無料面に出し続ける構造の間接的対価性（最優先・課金設計の前に必要）**／18 未ログイン公開が登録要否でどちら向きか／19 理由文からの1文抜き出しは「編集行為」として運営者の表示になるか／20 「買い以外を1件混ぜる」選び方が恣意的編集と評価されないか（混ぜないと成績訴求・混ぜると恣意的編集の両方向リスク）／21 行動による導線選択が個別性に当たるか／22 DYM 事案を踏まえ無償サービスにも景表法5条が及ぶ前提で「1円も動きません」「練習場」が7条2項の対象になるか／23 「再現」の許容範囲と資料／24 「買う」前提の文を最も目立つ位置に置くことの勧誘性。
>   - **引き継ぎ**: cmo/content-creator＝`RULES.md` §4 のスクショ文言「例として表示している銘柄」はトップでは嘘になる（実物なので）→ 作り直し「画面に出ているのは、このサイトのAIが仮想資金で出した判断の記録です。この銘柄について何かを言っているのではありません。」／`RULES.md` §7-6「無償サービスは論点」→「不利側に倒して運用する」へ格下げ／monetization＝有料化後にAI判断を無料面に出し続けるかは課金モデルの前に決める分岐／**qa＝`/watch` が本当にログインなしで読めるか（middleware・RLS）を実機確認**（法務判定の土台）。
>   - **法務の確証が弱い点**: 「未ログイン公開＝安全側」は監督指針の裏返しの推論で明文根拠なし／金商法31条の3の2 の条文全文は一次資料未確認／DYM 事案は二次資料経由／「札を消すとかえって勧奨に読める」は n=0 の読み／「買い以外を混ぜる」の有利不利は自信が低い。
>
> **オーナーにお願いしている宿題（急ぎでない）**
> - **Supabase のマイグレーション 0003〜0007 が本番に適用済みかの確認**。未適用だと `/review/backfill`（過去の取引をあとから記録）が動かず、S3 の「クセが見えるまで初日で到達させる」設計が崩れる。S0 の `0008_ai_decisions.sql` 実行の前提でもある
> - オーナーのモックの深緑の正確な色番号（案Bに決まったので**不要になった可能性が高い**）
>
> **触ってはいけないもの（並行セッションの作業）**
> - **investsim-1b**（架空データ対策担当・オーナー指示で待機中）: `app/watch/client.tsx` の SPY リターン欄まわり（921-950行）／`lib/simulation.ts`・`app/simulate/page.tsx`／`scripts/check-previous-close.ts`／`lib/market/index.ts`
> - **✅ 確定（2026-09-25・4f の回答）**: `marketing/`（未追跡）・`DECISIONS.md` の未コミット追記「2026-09-24: 広報チャネルを…Instagram 1本に変える」・`.claude/` の音声フックは **investsim-4f の作業**（本セッションの記録で 1b と書いていた箇所は誤り）。4f はコミット予定なし・オーナー指示待ち。**法務からの `RULES.md` 改訂依頼3件（§7-6 格下げ・§4 スクショ文言・論点17〜24）は 4f が引き取り**（4f 側の Instagram 固有の論点13〜16 と番号は重複しない）。`check-signals-undecidable.ts:414` の赤は 4f の引用ブロック注記が原因で、行頭固定への修正が正しい対処と 4f も確認。**R10 フッターの分担**: 枠（S1c・トップ限定・文字のみ）と S7 の全ページ化は 7e、**中身の文（免責300字版・運営者情報・お問い合わせ・プライバシー・利用規約）とページ新設は 4f が builder に発注**。`/watch` への `<Disclaimer>` 追加は 4f が先に出しても衝突しない旨を伝えた。
> - `.claude/settings.json`・`.claude/hooks/voice-summary.*`・`.claude/voice.config.json` は音声秘書の設定（コミットに含めない）
> - **`0008` は空いている**（1b 確認済み・`supabase/migrations/` は 0007 まで）→ `0008_ai_decisions.sql` に充てて S0 を進めてよい
> - **`git add` は必ずファイル名を明示し、`git add -A` を使わない。`DECISIONS.md` は「HEAD＋自分の追記だけ」の版を `git hash-object -w` → `git update-index --cacheinfo` で載せる**（scratchpad `DECISIONS.staged.md` に用意済み・HEAD との差分に削除行なしを確認済み）。
>
> **保留（この作り直しが終わるまで着手しない）**: ニュース（EDINET）パック／usefinlit 骨格のトップ案（構成の考え方だけ生きている）／Duolingo 式の連続記録・進捗（再開条件＝実利用者の発生・未達）

> 作成: 2026-09-03 / 起点: オーナーの改善要望6件
> 目的: 次のセッションで、この1ファイルだけ読めばゼロから再開できるようにする。
> 役割分担: **DECISIONS.md**=決定の理由 / **PROGRESS.md**=日次ログ / **本ファイル**=順序つきの残作業と再開ポイント。
> 進んだら各ステップの `[ ]` を `[x]` にし、分かったことを追記すること。

---

## 0. オーナーが挙げた改善したい点（原文の要約）

1. サイトのデザインの再構築。堅苦しく、見るだけで重荷になる。
2. 分析結果・判断材料・教訓の説明が難しく、理解に時間がかかる。
3. PCでは正しく出るが、スマホだとログインが見切れるなど不完全。
4. 公開サイト https://investsim-nine.vercel.app/ に、その都度の変更を反映してほしい。
5. URLに vercel が入っているので名前を変えたい。
6. タブのアイコンがVercelのままなので、替え方を知りたい。

---

## 1. 調査で分かった事実（2026-09-03 時点・証拠つき）

### 【最重要】公開サイトは約1か月前のままで、止まっている

| 項目 | 実測 |
|---|---|
| `origin/main` の最終コミット | `e1482ce` **2026-08-03** |
| ローカル `learning-4-stages` | origin/main より **19コミット先行** |
| さらに未コミットの変更 | 変更12ファイル＋新規14個（past-trade / universe / trade / 認証まわり など） |
| 本番HTMLのCDN経過時間 | `Age: 2604786` 秒 ≒ **30日** |

つまり **8月にやった作業（学習の4段階への再編、スマホ崩れ修正、アカウント化、AI日次上限）は1つも公開されていない。**
本番のHTMLを実際に取得して確認した内容:

- タイトルが旧文言 `InvestSim — AI自動売買・著名投資家シミュレーター`（ローカルは `投資判断の練習場` に改称済み）
- ナビが旧構成の9本（投資家シミュレーション／AI TRADER／分析／マーケット／スクリーナー／バックテスト／ラボ／AIレポート／ポートフォリオ）。4段階（見る→まねる→やる→振り返る）も下部ナビも入っていない
- ヘッダ右側が `shrink-0` の旧実装。**要望3「スマホでログインが見切れる」の直接の原因**で、修正コミット `2bd216a`（ログインボタンで出た横スクロールを直す）はローカルにあるだけで未デプロイ

→ **要望3と4は同じ原因。まずデプロイを通すことが、他のすべての前提になる。**

### アイコンは、実は既に自作のものが配信されている

- 本番の `<head>` に `<link rel="icon" href="/icon.svg?...">` が出ており、実際に取得すると **緑グラデーションのISモノグラム**が返る（Vercelのロゴではない）。コミット `2d0cb38`「サイトアイコンをISモノグラムに変更」が反映済み。
- ただし **`/favicon.ico` は 404**。`favicon.ico` を要求する場所（ブラウザのタブ復元、ブックマーク、検索結果、Windowsのピン留め等）ではフォールバックが効かず、以前のキャッシュや汎用アイコンが出続けることがある。
- → 見えている「Vercelのアイコン」は、ブラウザのfaviconキャッシュか `/favicon.ico` 不在によるもの、という見立て。手当ては後述 Step 4。

### デプロイすると本番が壊れうる（先に手当てが要る）

本番Supabaseに適用済みのマイグレーションは **0001 と 0002 だけ**。ローカルには 0007 まである。

| ファイル | 状態 |
|---|---|
| 0001_ai_sessions / 0002_universe_fundamentals | 本番適用済み |
| 0003_knowledge_items / 0004_ai_usage_counters / 0005_user_owned_data / 0006_execute_trade | **コミット済みだが本番未適用** |
| 0007_past_trades | **未コミット・未適用** |

→ 何もせず push すると、テーブルの無い状態でアカウント機能・AI上限・売買が動くことになる。**Step 1（DB適用）を飛ばさないこと。**

### 「堅苦しい・重い」の正体（デザイン）

- 本文がほぼ `text-xs`（12px）で、`text-[11px]` `text-[10px]` も多用。例: `app/review/page.tsx` は見出し以外ほぼ全部が11〜12px。
- 本文の淡色 `--muted: #6b7280` が背景 `--bg: #030712` の上。**小さすぎる字＋低コントラスト＋高密度**の3点セットで、読む前に疲れる状態になっている。
- 情報量の偏り: `app/learn/page.tsx` が **1307行**、`app/report/page.tsx` が 865行。1画面に機能を積みすぎている。
- → 「デザインの作り直し」は、色を変える話ではなく **文字サイズ・コントラスト・余白・1画面あたりの情報量**の問題。

---

## 2. やる順序（この順に進める）

順序の考え方: **①まず公開サイトを今の姿にする → ②実機で本当の残りバグを数え直す → ③安く効く土台（名前・アイコン・文字）→ ④中身の言い換え → ⑤画面の作り直し**。
逆順にすると、直したはずのものが公開されず、直っていないものを二度直すことになる。

---

### Step 1 — 本番DBにマイグレーション 0003〜0006 を適用する 【オーナー手動・所要10分】

- [ ] Supabase の SQL Editor で、順番に実行する:
  - [ ] `supabase/migrations/0003_knowledge_items.sql`
  - [ ] `supabase/migrations/0004_ai_usage_counters.sql`
  - [ ] `supabase/migrations/0005_user_owned_data.sql`
  - [ ] `supabase/migrations/0006_execute_trade.sql`
- [ ] 本番の環境変数に `ADMIN_USER_IDS` など `.env.example` の新規キーが入っているかVercelで確認
- **なぜ最初か**: これが無いまま Step 2 を実行すると本番が落ちる。
- **注**: 0007 は未コミットのスライスに属するので、ここではまだ適用しない（Step 2b で扱う）。

### Step 2 — 溜まっている19コミットを本番へ出す 【所要30分・人間ゲート②あり】

**2026-09-05 に事前検証済み:**
- HEAD (`542cff2`) 単体で `tsc --noEmit` 緑・`npm run build` 緑（clean な worktree に `npm ci` して検証。作業ツリー込みのビルドとは別に確認した）
- ビルド結果に `/watch` `/learn` `/trade` `/review` が出て `/screener` `/analyze` は消えている＝4段階の再編が確かに入っている
- `main` (`e1482ce`) は HEAD の祖先 ＝ **早送りのみ**。競合もマージコミットも出ない
- ⚠ この機は Node がツールシェルの PATH に無い。npm/npx の前に `$env:PATH = "C:\Program Files\nodejs;$env:PATH"` が要る。git は Bash ツール側にしか無い

- [x] `npx tsc --noEmit` と `npm run build` が緑であることを確認
- [ ] `learning-4-stages` を `main` へマージし、`git push origin main`
- [ ] Vercel の自動デプロイ完了を確認（Deployments が Ready）
- [ ] 本番で目視: タイトルが「投資判断の練習場」／ナビが4段階／下部ナビが出る／横スクロールが消えた
- **ここで要望3と4が大きく前進する。要望1・2の評価はこの後にやる**（1か月前の画面を見て設計しても無駄になるため）。

### Step 2b — 未コミットの作業をどうするか決める 【判断が要る】

- [ ] 未コミットの26ファイル（`app/api/portfolio/past-trade/`, `app/api/universe/`, `app/review/backfill/`, `components/ReasonFields.tsx`, `lib/trade/`, `scripts/check-*.ts`, `data/universe.json`, `0007_past_trades.sql` ほか）が何のスライスか棚卸しする
- [ ] 出せる状態なら → 0007 を適用 → コミット → push → デプロイ
- [ ] まだなら → Step 2 と分けて後続にする
- **なぜ分けるか**: 19コミットの出荷と未完成スライスを混ぜると、本番で問題が出たとき原因の切り分けができなくなる。

### Step 3 — 実機（スマホ）で点検し直し、残っているバグだけを数える 【所要30分】

- [ ] オーナーが自分のスマホで全ページを開き、崩れている箇所を**具体的に**列挙（画面名＋症状）
- [ ] Step 2 で直っていたものは消し、本当に残っているものだけを本ファイルに追記
- **なぜここか**: 要望3の指摘は1か月前の本番を見てのもの。今のコードでは既に直っている可能性が高く、直っていない分だけを対象にしないと工数が無駄になる。

### Step 4 — 名前（URL）とアイコンを確定させる 【オーナー手動＋実装少し・所要1時間】

要望5・6。デザイン作業より先にやる。理由は、URLが変わると metadataBase・OG画像・認証のリダイレクト先が全部連鎖して直しになるため、**後回しにするほど手戻りが増える**から。

- [ ] **名前を決める**（例: `investsim.app` の独自ドメイン購入 or Vercelプロジェクト名の変更で `investsim.vercel.app` 系に）
  - 独自ドメイン: 年1,000〜3,000円程度。`vercel` の文字が完全に消える。**推奨**
  - プロジェクト名変更: 無料だが `.vercel.app` は残る
- [ ] Vercel ダッシュボードで設定（Settings → Domains、または Settings → General → Project Name）
- [ ] **URL変更で一緒に直すもの（漏らすと壊れる）**:
  - [ ] `app/layout.tsx` の `metadataBase: new URL('https://investsim-nine.vercel.app')`
  - [ ] GitHub Actions の secret `PROD_URL`（`auto-tick.yml` / `learn.yml` / `refresh-fundamentals.yml` の3本が参照）
  - [ ] Supabase → Authentication → URL Configuration の Site URL / Redirect URLs
  - [ ] Google OAuth の承認済みリダイレクトURI
  - [ ] `DECISIONS.md` 内の本番URL記載
- [ ] **アイコン**: `app/favicon.ico` を追加する（Next.js 16 のファイル規約。`favicon.ico` は `app/` 直下のみ有効。既存の `app/icon.svg` / `app/apple-icon.png` はそのまま残す）
- [ ] デプロイ後、シークレットウィンドウで開いてタブのアイコンを確認（通常ウィンドウは古いfaviconを長く保持するので判定に使わない）

### Step 5 — 読みやすさの土台を全ページ一括で入れる 【所要半日〜1日】

要望1・2の**土台**。個別画面の作り直しより先に、全ページに効く共通ルールを決める。

- [ ] designer に「本文タイプスケール＋コントラスト基準」を設計させる。決めること:
  - 本文の最小サイズ（現在12px → 14〜15pxへ引き上げる方向）
  - 淡色テキストの下限コントラスト（`--muted #6b7280` の見直し）
  - 行間・段落間・カード内余白の基準値
  - 数字（株価・損益）と文章のサイズ関係
- [ ] `app/globals.css` のトークンに反映し、builder が全ページの `text-xs` / `text-[11px]` / `text-[10px]` を新スケールへ機械的に置換
- [ ] スマホ実機で再確認（Step 3 のチェックリストを流用）
- **効果**: 「見るだけで重荷」の相当部分は、色ではなくこの3点（字の大きさ・濃さ・余白）で解消する見込み。

### Step 6 — 説明の言い換え（判断材料・分析結果・教訓） 【所要1〜2日】

要望2の**本体**。COMPANY.md 原則11「ゴールは人間の投資スキル向上」に直結する、価値が一番高い工程。

- [ ] 対象を1画面ずつ潰す。優先順: `/review`（振り返る）→ `/watch`（見る）→ `/learn`（まねる）
- [ ] strategist に「専門用語なしで、何を根拠に何を判断したかを言い切る」文言を書かせる
- [ ] 各説明に「一言でいうと」の1行サマリを先に置き、詳細は折りたたむ（結論→根拠の順）
- [ ] 用語集ページ、または用語のその場ツールチップを検討
- **なぜ Step 5 の後か**: 同じ文章でも、字が小さく詰まっていると難しく見える。土台を整えてから読み直すと、本当に言葉が難しい箇所だけが残る。

### Step 7 — 画面ごとのデザイン再構築 【所要数日・スライスに分割】

要望1の**本体**。一番高くつくので最後。

- [ ] `/learn`（1307行）を分解する計画を architect に立てさせる。1画面1目的へ
- [ ] `/report`（865行）と `/learn` の重複を整理（`next.config.ts` で既に `/report → /learn` へ308しているのに実体が両方ある）
- [ ] トップページ（`app/page.tsx`）を「何ができるサイトか」が3秒で分かる形へ
- [ ] 1スライスずつ出荷し、そのつどデプロイして実機確認

### Step 8 — 「その都度反映」を運用ルールにする 【所要30分】

要望4の再発防止。今回の1か月分の滞留は、ルールが無かったことが原因。

- [ ] ルールを決めて `DECISIONS.md` にADRとして記録。案:
  - **1スライス＝1デプロイ**。reviewer通過＋オーナー承認（人間ゲート②）の直後に必ず `push origin main` まで実行する
  - DBマイグレーションを含むスライスは、**先にSupabaseへ適用してから** push する
  - デプロイ後は本番URLを開いて目視確認するまでが「出荷完了」
- [ ] `PROGRESS.md` の日次エントリに「本番反映: 済/未」の欄を足す

---

## 2.5 Step 5-6 の実行計画（2026-09-08 に確定）

Step 1・2・2b は完了済み（公開・動作確認まで）。オーナーから追加のフィードバックが出たため、Step 5-6 を具体化した。

### オーナーの追加フィードバック（2026-09-08）

1. 入門編としてページが**堅苦しく分かりにくい**。もっと分かりやすくしてほしい
2. **怪しまれずに好印象を持たせられる**デザインにしたい
3. **視線誘導をロジックで組み立てて**ほしい（1番目にここ、2番目にここ）
4. スクリーニング結果の**銘柄情報が少なすぎる**
5. **「1分の1成立」が何のことか分からない**

### 調査で判明した事実

- **「N/M件成立」の正体**: そのプリセットが持つファンダ条件の個数のうち、実測で満たした個数。クイック3種は**条件が1つだけ**なので常に `1/1`＝緑バッジで「満点」に見える。投資家モデル3種は3条件で `3/3`。**1条件と3条件が同じ緑で同格に見えている**
- **より重い問題（原則9）**: 画面は「このプリセットの実際の条件」として `conditionNotes` を全文出しているが、`lib/screen/rank.ts` は `fundamentalFilters` **しか**評価していない（63-64行にその旨のコメントあり）。**5条件と読めるのに3条件でしか選別していない**
- **候補1件に会社名が無い**（ティッカーのみ）。各条件の実測値と合否は `gate.evaluations` に**既に入っているのに画面が使っていない**
- **`InvestorModelPicker`**（philosophy・approximationNotes を丁寧に表示する既存部品）が、**銘柄指定ありのパネルにしかマウントされていない**。スクリーニング画面に投資家の考え方が1文字も出ていない
- **視線の順序が反転**: 1番目に来るべき「条件」が10件の候補の後（最下部）、6番目でよい「データ取得日」が行の右上（一等地）
- **サイトが自分の主張を自分で否定**: `/review` は「見るべきは儲けた額ではなく判断の中身」と書きながら、損益を `text-2xl`＝ページ内最大の文字で表示している
- **免責が `text-[11px] text-slate-500`**＝投資詐欺サイトの視覚信号（免責を小さく薄く下に置く）と一致。信頼を作る文章が最も読めない書式になっている
- **「堅苦しい」の1位は字の小ささではなく内部用語**（「キャッシュ済みユニバース」「鮮度切れ」「ゲート」「Opus」「最大DD」）。専門用語で煙幕を張るのは情報商材の常套手段なので、善意の内部語が「わざと難しくしている」と読まれる
- 実測: `--muted #6b7280` on `--panel #111827` = **3.67:1**（AA基準4.5:1 未満）／`--border` on `--panel` = **1.21:1**（輪郭が見えない）／`<main>` に `max-w` 無し

### オーナーのLPデザイン（Claude Design 製）

- URL: https://claude.ai/code/artifact/55b984d4-54f9-472c-8dc2-aedd72823ede （タイトル「ui-ux-pro-max LP修正依頼」）
- **展開済みのHTMLを `design/lp-v1.html` にコミットしてある**（8.7MBのバンドルから `__bundler/template` を取り出してJSONデコードしたもの。再取得する場合は Artifact read → 382行目を `JSON.parse`）
- **設計値がdesigner部門の推奨と独立に一致した**: 本文16px・行間1.9・本文幅520px・見出し52px
- **配色**: 背景 `#0F1113` / 面 `#171A1D` / **アクセント `#E8734A`（テラコッタ）** / 濃 `#D77757` / 成功 `#6FCF9B` / 本文 白70% / 補足 白45%
- **ブランド色が emerald green → orange に変わる。**これは「怪しまれない」に直接効く（緑＋上向き矢印は投資詐欺サイトの視覚言語の第2位）
- 構成: 「投資をはじめて1年目の人へ」→「お金を使わずに、投資の『考え方』を身につける。」→ アプリ画面 → よくある壁 → やることは3つ → 理由が読めること → 5人の答えは割れる → 料金 → FAQ → 最終CTA → 免責
- 第一声が `PERSONA.md` の主ペルソナP1（個別株1年生）と完全に一致している

### オーナーの決定（2026-09-08）

| 論点 | 決定 |
|---|---|
| トップの見出し | **LPデザインを採用**（Claude Design で制作済み） |
| 条件が1つのプリセット | **今は触らない**。見た目（緑バッジで満点に見える）だけ直す |
| 着手順 | **全ページの土台から** |
| LPの料金セクション | **今回は外す**。決済が未実装のまま料金表を出すと景表法・特商法の問題になりうる。決済ができてから戻す |

### スライス（この順に出す）

- [ ] **S1 土台** … `app/globals.css` のトークン差し替え（上記配色＋コントラスト4.5:1以上）、`<main>` に `max-w-6xl`、日本語フォント（Noto Sans JP）追加、`text-[10px]`/`text-[11px]` 全廃・本文を14〜16pxへ、`/review` の損益と見出しの主従逆転を是正、免責を読めるサイズに。**emerald→orange の全置換はS2で行う**
- [ ] **S2 トップページのLP化** … `design/lp-v1.html` をメインサイトに組み込む（オーナー要望「うまくメインのサイトに組み込んでほしい」）。料金セクションは外す。emerald→accent の置換もここで
- [ ] **S3 内部用語の言い換え** … 「キャッシュ済みユニバースを評価中」→「保存済みのデータに条件を当てはめています」等。designer が置換表を作成済み
- [ ] **S4 `/learn` スクリーニング結果の作り直し** … 条件を結果の**上**へ／会社名を出す／条件チップ（実測値＋合否）／N件成立バッジを廃し状態を言葉で／**判定した条件と判定していない条件を分けて表示**（原則9の是正）／データ取得日を一等地から降ろす
- [ ] **S5 投資家の考え方の露出** … `InvestorModelPicker` 相当をスクリーニング画面にも出す。「信念→数字」の翻訳表。`approximationNotes` を1行要約＋展開で

### 2026-09-09 の進捗

- [x] **S1 土台** … コミット `c4ab9d4`（ライト基調への転換も同コミット。オーナーが実画面を見て「暗い」と指摘したため、当初のダーク前提を撤回してライトへ）
- [x] **`/watch` の骨組み** … 判断を主役に・なぜその銘柄かを4段で明示・結論→理由→根拠の3層・運営者UIを一般から分離。`components/watch/TickSummary.tsx` `DecisionCard.tsx`、`lib/ai-trader/universe.ts` 新設
- [ ] **`/watch` の根拠の視覚化** … designer が設計中。テクニカルは注釈つきチャート、銘柄ごとの取引は未使用の `components/AITradeChart.tsx` を活用、ファンダは数値タイル、ニュースはリンク。**`AIDecision` に `fundamentalsData?` と `newsArticles?` を足す改修が要る**（今は文章要約と見出しだけ保存していて、生数値とURLを捨てている）。過去の判断は新フィールドが無いので「当時は保存していない」と正直に出す（原則9）
- オーナーの参照画像: 日経平均と外国人売買を重ねた二軸グラフに「買越／売越」の注釈と矢印。**二軸は dataviz 規則で禁止**なので同じ「連動が見える」効果を二軸なしで出す設計を指示済み

### 2026-09-10 の進捗

- [x] **`/watch` の根拠の視覚化 S0+S1**（データ構造変更なし・過去の判断すべてに効く）… 根拠マップ（3入力→1結論の縦フロー）／ファンダのタイル4枚＋52週メーター＋全項目表（旧文字列の厳密パースで復元・13キー許可リストは書き込み側と一致を確認）／ニュースの「読んだ見出し→AIの読み」並置／銘柄タブ＋取引チャート（未使用だった `AITradeChart` を再配色して配線）＋往復テーブル（未決済を必ず出す）
- **決定（反転可能）**: 買い/売りを色で運ばない。同じページの「利益＝緑」と混ざり「AIが買った＝良いこと」と誤読させるため（原則11）。`AITradeChart.tsx` の `MARKER_COLOR` 1箇所で戻せる
- **dataviz 検証（MC が実行）**: MA20/MA50 の順序ランプ ALL PASS。損益の緑/赤は 2型色覚で ΔE 6.9（6-8 帯）→ ✓/✗＋符号付き数値の併用が必須。設計・実装とも満たしている
- **designer の3訂正**: `technicals` はAIの作文（機械信号ではない）／`techDetail` は死にコード／判断時刻は `memory.ts` の `DecisionRecord` に残っている（二重保存の片方）
- **builder の停止対策が確立**: 「1ファイルだけ読み、1つだけ書き、報告」の単位なら止まらない（6回中4回停止 → 以後ゼロ）。今後の builder 指示はこの単位で出す
- [ ] **S2 判断チャート＋信号チップ＋帯**（`AIDecision` に `decidedAt` `techSignals` `technicalsAt` `fundamentalsData` `newsArticles` を追加。二軸の代替＝時間軸共有の上下パネルを縦の帯が貫く。旧判断は `allDecisions` から時刻復元、復元不可なら縦線を描かない）
- [ ] **S3 ニュースの元記事リンク** … **legal-compliance を先に通す**（外部記事の見出し転載範囲／ニュース＋AI解釈＋売買判断の並置が助言と評価されうるか／リンク先の免責）
- [ ] **S4 根拠ごとの支持/反対/中立を AI に自己申告させる**（`evidenceStance`）… **strategist を先に通す**（プロンプト変更・`DECISION_MAX_TOKENS=2500` の余裕）。寄与%の捏造をせずに発散図を出せるようになる

### 2026-09-11 の進捗（3時間の自律作業・続き）

- **9/10 夜の停止**: 6部署を並行起動した直後に API の利用上限（429・2:10am リセット）で5部署が停止。builder の残骸は健全だった（tsc 0・テスト PASS）。**教訓: 同時起動は3部署まで**。以後そう運用
- [x] **根拠マップの行を図と札に**（オーナー指摘「文章の羅列が見にくい」）… `reading-highlight.ts`（AIの文を1文字も変えずに数値だけ札に・連結一致テスト）／`ReadingText.tsx`／ファンダ行はタイル＋52週メーターを最初から表示＋取得件数の横棒／NavBar の390px横はみ出し修正／chart API を 6mo に（MA50 が全幅で描ける）。**AIの文は表に分解しない**（3指標に評価1つの文を割ると主張が変わる＝原則9）
- [x] **戦略部門の S4 設計を受領**（`evidenceStance`: 根拠ごとに support/oppose/neutral を AI に自己申告させる。`unused` は AI に聞かずサーバー側の事実で判定。理由文は付けない＝トークンと助言性のため）。**副産物の重要な発見**: `engine.ts:435-436` は AI の返事の閉じフェンス ``` が無いと**判断を丸ごと0件にして黙って捨てる**。`DECISION_MAX_TOKENS=2500` は9銘柄でギリギリ・13銘柄では確実に不足。9/9 の「8銘柄中4銘柄しか判断が無い」と一致する可能性 → **S4-0（usage ログ＋打ち切り耐性パース）を S4 本体より先に**
- [x] **AIに渡していたファンダ数値の単位誤り＝確定**（data-engineer 調査＋MC 実測）:
  - Yahoo の `debtToEquity` は**%表記**（AAPL 78.4＝0.78倍）。`engine.ts:307` は倍率 `x` で保存 → AI は「D/E49倍で高レバレッジ」と誤読して判断していた（INTC の判断文で確認）。GOOGL 保存値 18.86 vs 実際 0.1886＝**有効数字4桁で100倍**
  - **`/api/signals/[symbol]` の投資家モデル5人が同じ原因で壊れている**: ダリオ（`>2.0` で売り）は全銘柄に売り、バフェット/グレアム/リンチの低負債条件は永久に不成立。`/stocks/[symbol]` に表示中の**既存バグ**
  - `.T` の時価総額・FCF に `$` 固定（トヨタ 35.9兆円が `$35892B`）
  - **PBR が取れていない**（3銘柄とも `pb: undefined`。summaryDetail から消えた疑い → `defaultKeyStatistics.priceToBook`）
  - ROE・売上成長・配当利回りは小数で正しい（`×100` は正しかった）
  - **採用 C2'**: 正準単位は「Yahoo原値＝%」のまま（`lib/backtest/fundamental.ts:76` の既存規約と一致）。誤読している消費側（`engine.ts` の書式・`signals/route.ts`）だけ直す。書式 v2 は `D/E=78.4%`・通貨は `quote.currency`・末尾 `| fmt=2` で機械判別。**過去の判断文字列は改竄しない**（AI への入力ログ）。表示側で v1 を検出し「当時AIには 49.00倍 と渡していた（単位の誤り）」と注記
  - **却下 C1（プロバイダ層で /100 に正規化）**: 単位は綺麗になるが `universe_fundamentals` キャッシュ（%で保存済み）の無効化・再取得が要り、スクリーニングが再取得まで空になる＝**オーナー判断が要るので後回し**。`investor-presets.ts:70` の `200→2.0` も同時変更が必要
  - ◀ builder が実装中（①types コメント → ②signals 変換 → ③engine 書式v2 → ④PBR フォールバック → ⑤⑥ parse/表示は reviewer 完了後）
- 保存容量（data-engineer）: 本番 API 応答 343KB（上限 4.5MB）。S2 で足す `newsArticles` は**AIに渡した3件だけ**保存＋取得件数を数値で。リッチ項目は直近24件に限定（`/watch` は最新＋12件しか描かない）。`learning.allDecisions` には足さない（+1MB）。**`GET /api/ai-session` が全項目を返す設計は要約に変えるべき**（一覧＝要約／`[id]`＝詳細／decisions はカーソル）— 次スライス候補

### 2026-09-11 午前の続き（reviewer → 修正 → S4-0）

- [x] **reviewer（別の目）**: critical 3・warning 8・suggestion 8。→ `16e5e74` で critical 2＋warning 7＋suggestion 4 を修正（C1 偽の株価で描く経路・C3 買い増し時の損益捏造と虚偽の「売り記録なし」・W1〜W3/W5〜W8・S1/S2/S4/S5/S6）。C2（単位）は `7b1e011`
- [x] **W4 照合（MC）**: 本番の判断264件に mock の固定値と一致するものは **0件**。テストが mock の値を例に使っていただけ
- [x] **S4-0**（`16e5e74`）: `lib/ai-trader/decision-parse.ts` `extractDecisionArray` で打ち切られた返事から完成分だけ救出＋usage/stop_reason を毎回ログ。**`DECISION_MAX_TOKENS=2500` の見直しは、このログが数tick貯まってから**（実測なしに触らない）
- [x] スクリーンショット（qa が停止前に 21枚保存 → MC が目視）: 1280/390/768 とも崩れなし。取引チャートの凡例が選択銘柄に追従することを Playwright で再確認（スクショの CVX/XOM 不一致は dev の再コンパイル中の一瞬）
- ⚠ **利用上限で3回停止**（9/10 夜 5部署、9/11 朝 qa＋builder 2本。fable は「session limit・11:10am リセット」）。今後の運用: **同時起動は2〜3部署**、builder には「1ファイル読み・1つ書き・報告」の単位で出す。止まった builder の残骸は毎回健全だった（tsc で確認してから引き継ぐ）

### 2026-09-11 午後（オーナー指摘「文章が難しい」／ロゴ採用）

- [x] **用語に初心者向けの意味を添える**（`5adc7de` ＋ 地の文への拡張）: AIの文は書き換えない（入力ログ・原則9）。`lib/ai-trader/glossary.ts` に指標14・テクニカル信号13・地の文の語23（本番の判断文842本で説明の無い語を数えて多い順: テクニカル・反発・移動平均・割高・レンジ・過熱・シグナル・レバレッジ・利確 など）。PC はホバー、スマホでも読めるよう文の下の折りたたみ「この文に出てきた用語」。`scripts/check-glossary.ts` が字数・禁止語（おすすめ・買い時 等）・本番の実例を検査
- [x] 数値の札の枠線と左右余白が日本語の文を分断していた → 太字＋点線の下線に
- [x] サイト自身の硬い文言6か所を平易に（「データ元から値が得られず N/A」→「数字が手に入りませんでした」など）
- [x] **ロゴ**（`5adc7de`）: オーナー提供の ChatGPT 生成 PNG を画素実測でベクター化（マークは座標から、文字は Poppins SemiBold と判定して輪郭化、i の点は元デザインどおり縦棒と同じ太さ）。ヘッダー（スマホはマークのみ）・ログイン画面・`app/icon.svg`（白の角丸タイル）・`app/favicon.ico`（**9/03 からの 404 を解消**＝要望6の残り）・`apple-icon.png`・`opengraph-image.png`（明るい地）。作業ファイルは scratchpad/logo（元画像・計測・生成スクリプト）
- **戦略部門は今日も10分無応答で停止**（用語説明の依頼）。MC が執筆。builder/strategist/qa の停止は今日だけで4回 → 小さく刻んでも止まる日がある。内容作成は MC が直接やる方が速い場面がある

### 2026-09-11 夕方（デザイン定義書 v1）

- [x] **`DESIGN.md` を新規作成**（見た目の唯一の基準）: 目的の一文・誰のためか・利用者のゴール・やらないこと／「分かりやすく洗練」の分解／4段階の役割と主ボタン／原則10（PayPay 公開情報から7つ転用＋独自3つ）／トークン（全色のコントラスト比を実測）／部品18種／言葉のルール／数値基準／移行チェックリスト（P0〜P2・ファイル:行つき）／未決13件。オーナーが見る用のページ版: https://claude.ai/code/artifact/01101492-4c89-4f16-88dd-b54cae4e6899 （元ファイルは scratchpad。原本は `DESIGN.md`）
- [x] オーナー決定3点: ブランド色＝ロゴの紺青 `#1A4787`／主役＝4段階の流れ・心臓は `/trade`（`COMPANY.md` 原則12を書き換え）／目的の一文＝「実データと仮想資金で、自分の投資判断を言葉にし、あとから答え合わせできるようになる練習場。」（法務の代案を退けて原文維持＝弁護士確認事項）
- [x] 別の目のレビュー: designer（Tailwind v4 の `@theme inline` 問題・問いは `lib/trade/reason.ts` が正・紺青の用途の一本化・金額はドル建て 等）と legal-compliance（画面間は銘柄だけ引き継ぐ・「リスクゼロ」禁止・全株価に時点表示 等）を反映済み。`DECISIONS.md` に記録
- [x] **同日夜・オーナー指摘「AI が作ったと分かる」→ 囲いと構成を A＋C に決定、未来感は「分析の過程の再生」で**（DECISIONS 同日）。動く見本を本物の第72回で作りオーナー承認。`DESIGN.md` §2 禁止の形・§6-6・§6-19・§10 P1.5 を追加
- [x] **同日夜・実装開始（オーナー「進めて」＝人間ゲート①）**: ①土台（`b1d95c5`）・②読めない所（`3988c8d`）をコミット。オーナー目視 OK 済み。③3a トップ＋/review の囲い撤去（A/C の見本。囲い 20→2、reviewer 指摘3件修正済み。PC 幅で灰の地が端まで届かない不具合を box-shadow 方式で修正。2026-09-12 オーナーが変更前後の比較 https://claude.ai/code/artifact/cdfb4721-5baa-413a-9a81-e88b5a358d0b を見て「**今のままが見やすい**」＝承認。トップの見出しは 24px のまま据え置き）。④4a tick 過程の記録（`lib/ai-trader/tick-record.ts` 新設・`engine.ts`、reviewer「出荷可」・小修正中・**未コミット**）。本番の次 tick から `ticks[]` が貯まり始める
- [x] **2026-09-12 公開**（オーナー承認「出す」＝人間ゲート②）: `e84d26a..38bef85` の5コミット（定義書・切り分け1/2/3a/4a）を main へ早送り push。DB 変更なし。本番で確認: `/ /watch /learn /trade /review /stocks/AAPL /simulate /favicon.ico` すべて200、`/api/ai-session` 200（372KB）、`/api/stocks/ZZZZ` 502（偽の株価を返さない）、トップの HTML に新しいクラス（`rounded-card` 等）。**過程の記録（ticks）は次の平日 tick（9/14 月・米国時間）から本番に入り始める** → 月曜以降に `/api/ai-session` の `ticks[0]` が埋まっているか確認すること
- [ ] **オーナー決定（9/12）: モーション（過程の再生）は「今ある記録で今すぐ作る」**。architect 計画（9/12）: **3b-1**（/watch 上半分の囲い撤去・`client.tsx` 1〜585行・DecisionCard は analyze/DetailsSection の読み込みをやめカード内で開閉・FundamentalsFigure のタイル→表・SiteNav の「● 運用中」撤去・`app/watch/layout.tsx` 削除）と **⑤-1**（`lib/ai-trader/replay-model.ts` 純関数＋`scripts/check-replay-model.ts`。回は ticks を正、無ければ allDecisions の同時刻群。各値に record/recomputed/none。株価は chart API を判断時刻から3か月に切り、判断日の足は判断価格で置換）を**並行で着手済み**（9/12: 3b-1 は reviewer「出荷可」＋小修正まで済み・**コミット `5a0c849`（未公開。⑤-2 と一緒に公開する予定）**／⑤-1 実装完了・検査136件 PASS・reviewer「W1 判断時点の保有を売買から逆算・W2 渡した銘柄数は記録なし・W3 9/14 以降の検査条件」を修正中。どちらも未コミット） → **⑤-2**（9/13: ⑤-1 はコミット `d45290a`（検査166件）。⑤-2 は designer 仕様どおり実装済み・**未コミット**（`components/watch/replay/` 4部品＋`lib/ai-trader/ai-config.ts`、TickSummary 削除、Playwright 60項目 PASS・再生 14.3秒／3倍 4.9秒）。reviewer は Fable の利用枠切れで停止 → Opus で再実行も開始直後に2回停止（10分無応答）→ 9/14 に Sonnet で「A 正しさ」「B 規則とわかりやすさ」の2本に小分けして再実行。**A は「正しさの観点で出荷可」**（記録なしの値の表示なし・engine の定数は値不変・クライアント安全・587行以降不変。warning: 再生中に reduce-motion が途中でオンになっても止まらない／suggestion: 足の取得に AbortController）。**B は開始直後に停止したため MC が実施**: 「記録なし」の重複（段1: 298/314/332、段3: 461/468 の行ごと、段5: 549 と 588 の同じ長文＋モデル/終わり方/トークン/所要時間の4行）、チャートの売買の印と端の名前に白縁取りなし（`ReplayChart.tsx` 226-238）、点の明滅は再生中だけで問題なし、再生中の写真のナビ写り込みは replay 部品に sticky/fixed が無く `scrollIntoView({block:'nearest'})` だけなので**撮影の写り込み（実害なし）**。以上を Opus の builder が修正済み（9/14）: 「記録なし」の出現 16→11（1280・390 とも）、390 の高さ 11402→11233px、再生中に reduce へ切替で 172ms（390）／265ms（1280）で完成状態に、足の取得に AbortController、チャート文字4つに白縁取り、`shoot-replay.mjs` 60項目 PASS のまま、tsc 0・build 成功。追加修正（段5の静止状態の空白・見出しの印との重複）も済み、**⑤-2 をコミット `7c7e65c`（未公開）**。続けて **3b-2（/watch 下半分の囲い撤去・中央760pxの1列・成績タイル→表・いまの相場の帯）は 9/14 実装完了・未コミット**（囲い 31→11、uppercase 9→0、3幅で横はみ出し0、再生の60項目 PASS のまま。Sonnet の reviewer が確認中）。**🔴 変更前からの不具合を発見（9/14 MC 確認）: 名人のシグナル（`components/MasterSignals.tsx`）が5人とも「判定なし」になる**。`/api/signals/AAPL`・`/CVX` は本番・開発版とも 200 で5人分の判定（buffett/soros/lynch/graham/dalio の `action`・`strength`・`reasons`）を返しているのに、本番（変更前のコード `38bef85`）の /watch でも「判定なし」が5回表示される＝部品が応答を読めていない。**原因（reviewer 特定）: `components/MasterSignals.tsx:40` が `setSignals(d)` で応答全体を入れ、102行で `signals[m.id]` をトップレベルで引いている（正しくは `d.signals`）** → **9/14 修正済み**（`d.signals` を読む。AAPL・CVX とも「判定なし」5→0、API の action と画面の札が 5/5 一致）。3b-2 の reviewer 判定は「出荷可」、warning のアルファの負号も U+2212 に修正済み（「−$15127」を画面で確認）。**コミット `6216ed2`（3b-2＋シグナル修正。未公開）**。次: /watch の変更前後の比較写真 → オーナーの承認 → 公開（`38bef85..6216ed2` の5コミット）。**3c（/learn＋analyze/*）の architect 計画も 9/14 に完成し、オーナーが「この計画で進める」と承認（人間ゲート①）→ 3c-1 を Opus の builder に依頼中**: 3c-1 設定（page.tsx 620〜973行＋AnalyzeBanner・ModeScopeBar・ConditionSummaryBar・ReaderProfilePanel・InvestorModelPicker・ProConditionPicker）→ 3c-2 結果（975〜1306行＋MetricStrip・InsightNote・DetailsSection）→ 3c-3 ExecutionPlanCard。`hidden` の3か所（入力を保つ仕掛け）・ラジオの name/onChange・`resetDownstream`・export・文言は変えない。`scripts/check-analyze-{s1,s3,s4,pro,sc}.ts` を緑に。**AI レポート生成は Opus の費用がかかり、呼び出し先にログイン確認は無い → 3c の検証では押さない**。ただし MC 確認（9/14）: `app/api/report/generate/route.ts` 60〜82行で AI を呼ぶ**直前**に `consumeAiQuota`（サイト全体 1日50回・IPごと 1日5回、環境変数で変更可）を消費し、カウンタが読めなければ 503 で止める（fail-closed）。1回約 $0.15 なので**1日の支出の天井は約 $7.5**。無認証は意図的な設計（コード内コメントに理由あり）で、新しい不具合ではない。**builder が見つけた残り（範囲外・未着手）**: `components/watch/TradeLog.tsx` の符号が `n>0?'+':n<0?'-':''`（負が ASCII ハイフン・ゼロに±なし）／運用成績の表の「最大ドローダウン -2.7%」「シャープレシオ -0.14」も ASCII ハイフン → §5-2 の一括統一（P1）で直す／名人の区画の銘柄チップが `useState(initialSymbol)` で最初の値しか読まず、チャートの銘柄を選び直しても追いかけない（常に AAPL で始まる。変更前から）→ 小さな別スライス。3b-2 が済んだら、3b-1・⑤-1・⑤-2・3b-2 をまとめてオーナー確認→公開。**9/14 オーナーが開発版で再生画面を確認し「説明はわかりやすくていいと思うよ」＝説明の量はこのまま**（「段ごとに1行＋詳細は押したときだけ」の削減はしない）。DECISIONS.md の ⑤-2 エントリにも、builder の作業が終わったら1行追記する。修正前後の写真は scratchpad の `shots/replay-before/`・`shots/replay/`。「説明を段ごとに1行＋詳細は押したときだけ」の大きな削減はオーナーの返事待ち。**本番の ticks は 9/14 朝の時点で0件**（tickCount 74・最終 9/11 21:55Z）。自動 tick は平日 UTC 14:37／17:23／19:48（日本時間 23:37／02:23／04:48、`.github/workflows/auto-tick.yml`）なので、9/14 23:37 JST 以降に `/api/ai-session` の `ticks[0]` を確認すること。**MC の目視で「記録なしの説明が段ごとに複数行・段5で重複・スマホで縦に約5画面・チャートの『買 194.91』が線に重なる」**。オーナーに http://localhost:3000/watch で実物を見てもらい「このままでいい／説明が多い」の返事待ち。レビュー指摘とオーナーの返事をまとめて1回で直してからコミット）（`components/watch/replay/*`、TickSummary を置き換え）→ **3b-2**（`client.tsx` 587行以降・TradeLog・MasterSignals・MarketOverview）の順。4b（読み出し API）は ticks 12件で圧縮後150KB超なら着手。**3b-1 レビューで後回しにしたもの**: `components/watch/EvidenceMap.tsx:282` 結論行の札が自前の `border rounded-lg`（8px は §5-4 に無い値。§6-5 は rounded-full・枠なし）→ ⑤-2 か 3c で直す／「根拠を開く」等の文字ボタンのクラス列が3か所に重複（DecisionCard・FundamentalsFigure・client.tsx）→ 3d で `components/ui/TextButton` に抽出
- [ ] **残り**: 3b /watch（囲い約35・ピル15・数字タイル8→表）→ 3c /learn＋analyze/*（約40）→ 3d Band/Row 抽出＋地の敷き方を layout へ → 4b 読み出し API（`/api/ai-session/[id]/ticks`、一覧の要約化＝343KB 問題も同時）→ ⑤ /watch の再生部品（4a の記録が数 tick 貯まってから。見本: https://claude.ai/code/artifact/a554ecc6-8b8c-42d6-bf7a-ee4639af40a6 ）。P0 の免責共通部品化・トップ文言（法務）は別スライス
- [ ] ~~**次の一手: `DESIGN.md` §10 の P0 から builder が1項目ずつ**。~~最初は「トークンを `@theme inline` に登録し、効いていない hover（59か所の疑い）を実機で確認」が効果大（全画面の土台）。計画承認（人間ゲート①）を取ってから
- [ ] 🔴 **legal-compliance 指摘・MC 未検証**: 株価の取得失敗で架空値に切り替わる箇所（`engine.ts` 224・252-254・797・889・906、`app/stocks/[symbol]/page.tsx:23`、`app/api/signals/[symbol]/route.ts:15-17`、`lib/simulation.ts:100・110`）。下の積み残し4（`allowMock`）と同根の可能性。見出しに「実データ」を掲げる前に解消が要る → architect で調査
- [ ] データ提供元の利用規約（Yahoo 商用利用禁止／Twelve Data 再配布契約／J-Quants 私的利用のみ）→ 有料化の前に弁護士確認

### オーナーの判断待ち（2026-09-11 時点）

1. ~~公開してよいか~~ → **2026-09-11 公開済み**（オーナー承認。`b8e53cc..e84d26a` の9コミット＝ライト基調・「見る」の作り直し・根拠の図・単位修正・レビュー修正・打ち切り救出・ロゴ・用語の意味。早送り・DB変更なし）。本番で確認: 主要8ページ200／favicon.ico ほかアイコン類200（9/03 からの 404 解消）／`/api/stocks/ZZZZ` 502・`chart/ZZZZ` 500（偽の株価を返さない）／投資家モデルが「負債資本比率 0.78は健全」と倍率で読む／`/watch` 1280px でロゴ全体・390px でマークのみ・横はみ出し0・コンソールエラー0
2. ~~**ブランド色**~~ → **2026-09-11 決定: ロゴの紺青 `#1A4787`**（`DESIGN.md` §5-1。実装は §10 の移行で。ログインボタンのオレンジもそこで直る）
3. **記録ファイルの保存**: `NEXT-STEPS.md` `DECISIONS.md` `HISTORY.md` `COMPANY.md` に MC の記録と音声秘書セッションの記録が同居。まとめて保存してよいか
4. 単位の規約を全体で倍率に統一するか（C1・スクリーニングが再取得まで空になる）
5. **事業の芯（`marketing/CORE.md`・2026-09-11 起草）の5つの決定**: 北極星を「自分で決めた降りる条件を守れた割合」にするか／最初の5人の集め方／アクセス解析の導入（＋プライバシーポリシー）／「なぜ作ったか」のオーナー自身の体験／MARKETING.md の改訂。**出発点の実測: 本番の登録2（運営側とみられる）・売買記録1・過去取引0・アクセス解析なし＝実利用者ゼロ・計測ゼロ**。成果を掲げられるのは測った後

### 🟦 進行中: 投資家の「ルールブック」と理由の読み直し（2026-09-17 オーナー要望・計画前）

- **要望**: 投資家の判断が「買うと言うか言わないか」だけで弱い → 投資家ごとに理念とルールの「ルールブック」を作り人物像を固める／利用者が書いた理由を、その投資家の目線でルールに照らして文章で返す／/watch の投資家の判断も同様に強化（「最初のページ」＝/watch と designer が確認）
- **3部署の調査で分かった事実**:
  - バフェットの基準が3か所で食い違う: `lib/investors/buffett.ts:19` PER<15（実はグレアム寄り）／`lib/backtest/investor-presets.ts:71` PER≤35／`lib/ai-trader/personas.ts:39`「PERの安さより質」。人格文は buffett と汎用のみ
  - 「言うか言わないか」に見える直接原因: `buffett.ts:26-44` 等は**満たした条件しか理由の行を作らない**＝満たさない・データが無い条件が画面から消える。/watch の人格（`engine.ts:272`）は読者の画面のどこにも出ていない。`MasterSignals` はページ最下部（`client.tsx:1108`）
  - 「ご本人とは無関係です」の1文が画面に無い（DESIGN §6-11 違反）。格言の「」斜体・頭文字の色付き四角が本人の言葉／似顔絵に見える
  - `DECISIONS.md:237`「理由の内容の良し悪しを判定しない」を書き換える ADR が要る
- **3部署が一致した推奨（オーナー未承認）**: 読み直しは**記録した後だけ**・1記録1回・会話なし／三人称（「私なら」禁止）／点数・合否・N件成立・買え売れを出さない。状態は「触れている／触れていない／判定できない」の語だけ（色の札なし）／利用者が1人を選ぶ／`/review/backfill` の実際の保有には付けない／ルールごとに一次出典を researcher が照合するまで出荷しない／定義は `lib/investors/rulebooks/{id}.ts` に一本化し analyze・personas はそこから生成／AI 出力はコードで後段検査（引用が利用者の文の部分一致か・ルールIDが実在か・禁止語）
- **2026-09-17 オーナー決定**: ①**A＝「理由の書き方」への読み直しに絞る**（銘柄の価値・売買・保有には触れない）②**A＝まず AI には理由の文章だけを渡す**（財務データは渡さない。データとの照合は弁護士確認の後に検討）③**A＝名人5人の「▲買い／◇様子見」札をやめ、ルールごとの一覧にする**。④画面での呼び名は未回答 → **暫定で「{姓}の考え方で読み直す」**（人間ゲート①で変更可）
- **2026-09-17 MC が architect（計画＋ADR）と researcher（バフェットの出典を一次資料で照合）へ並列で依頼**
- **researcher 照合結果（2026-09-17・バークシャー公式の手紙原文／Owner's Manual）**: 手紙は対象年度で呼ぶ（「2014年の手紙」＝2015年2月付）
  - **そのまま出せる**: B1 能力の輪（1996「Common Stock Investments」`circle of competence`。重心は「境界を知ること」）／B2 堀（2007 p.6「Businesses – The Great, the Good and the Gruesome」）／B4 借金控えめ（Owner's Manual 原則7 p.19。主語はバークシャー自身の財務方針と注記）／B5 価格と価値（2008 p.5＝**グレアムの言葉の引用と明記**、1989「Mistakes of the First Twenty-five Years」`wonderful company at a fair price`）／B8 先送りしない（2014 p.17-18「Investments」テスコ・"dawdling"、補強 2008 p.5）／嫌うもの1 借金で株を買う（2017 p.10）／嫌うもの2 短期予想（1992 `fortune tellers`・直前の見出しは未確定）／「10年持つ気が無いなら10分も」（1996「Common Stock Investments」）
  - **直せば出せる**: B3 は「好む会社」なら買収基準（2014 p.23「Acquisition Criteria」(3)）を併記（1979 `undue leverage` は経営成績の物差しの話）／B6 は **1996年に "Mr. Market" は無い**→外す。1987 `Mr. Market`（趣旨は「相場の気分を利用せよ」）＋予想の否定は 2008 p.4・2014 p.19 に差し替え／**B7 は要約がずれ**: オーナー利益＝報告利益＋減価償却等−競争力維持に必要な設備投資。「FCF 黒字」とは別の考え方で、原文は設備投資を引かないキャッシュフローを誤りと警告 → strategist が要約とデータルールを見直す
  - **出せない**: 「ルール1: 損をするな…」「分散は無知に対する防御」＝バークシャーの一次資料で見つからず（後者は 2014 p.19 がむしろ分散を勧めており趣旨が逆）
  - 注意: Owner's Manual に著作権表示。英語原文を製品に載せる範囲は legal-compliance に確認。PDF は取得ツールでは読めず保存ファイルを直接読む必要あり
- **スライス案（MC）**: 1 ルールブックの型＋判定関数＋バフェット1冊（出典照合）→ 2 /watch 名人欄をルール行に・人格名を表示・無関係の1文（AI 不使用）→ 3 /trade の読み直し（バフェット）＋/review で読み返し → 4 engine の AI 判断にルール照合と再生の段 → 5 残り4人（ダリオ・ソロスを個別株に使うかはその時に判断）
- **architect 計画（2026-09-17・人間ゲート①で提示済み・未承認）**:
  - 方針: `lib/investors/rulebooks/`（データだけ）＋純関数 `evaluate.ts` を正とする。**`analyze()` は /simulate 専用に残し作り直さない**（作り直すとバックテスト結果と売買の札が戻る）。出典照合済みのルールだけ出す（`publishedRules`）
  - **S1**（画面・DB 変更なし）: `rulebooks/{types,buffett,evaluate,index,forbidden}.ts` 新規＋`scripts/check-rulebook.ts`（ID 固定・字数・禁止語・D/E は `yahooPct` のみ・境界値 ROE 0.15/D/E 50/FCF 0・照合待ちが公開に入らない・画面が rulebooks を直接 import しない）。`op` に `gt`、`RuleCheck.state: meets|misses|read|undecidable`。**researcher 結果の反映: B3 出典併記・B6 は1996年を外す・B7 は要約をオーナー利益に合わせ FCF は「近似」と明記**
  - **S2**（AI 不使用・DB 変更なし）: `/api/signals/[symbol]` を evaluate に置換（応答 `rulebooks:{[id]:{version,checks}}`、`FUNDAMENTALS_INVESTOR_IDS` と /100 のコピー削除）／`MasterSignals`・`InvestorPanel` の札・色付き四角・格言を削除しルール行へ（積み残し18・20・21・22 を同時に解消）／`client.tsx` 名人欄を :565 の後へ・人格名 caption／`app/page.tsx:162` caption／`components/{investors/RuleCheckList,investors/InvestorLens,ui/Disclaimer}.tsx` 新規／`check-signals-undecidable.ts` の正規表現検査を振る舞い比較に置換し「既知の穴」を反転。合格: 1280/390 × 通常・mock 全滅・一部欠け で横はみ出し0・旧札0件・tsc/build/check 全 PASS・reviewer critical 0
  - **S3**（DB 変更あり 0008 `reason_readings`）: 練習場の記録（`source='practice'`）だけ・`past` は決済済みでも断る／1記録1回（unique）／銘柄の記号と社名を「この銘柄」に伏せ字（他社名は残す）／「触れていない」はコードが決め、検査で捨てた項目は「判定できない」／note・問いに数字が入ったら捨てる／全部外れたら `rejected` を保存し引き直させない。合格: 検査用の理由30本を実際の AI に通し MC と legal が出力を読む。**着手前にオーナーが Supabase で 0004〜0007 の適用状況を確認し 0008 を実行**（確認用 SQL は architect 出力の §5。`to_regclass` で ai_usage_counters・trades・trades.source を確認）
  - **S4**: personas をルールブックから生成・engine に `rules`/`basis`・`AIDecision.ruleChecks?`・DecisionCard/再生に表示。`memory.ts` は触らない。本番3回で max_tokens 打ち切りが出たらルール件数を2以下に
  - **S5**: 残り4人（出典照合つき）・`investor-presets.ts` に ruleId
  - リスク上位: 禁止語の検査では意味での踏み込みを止められない（note 40字・数字禁止・30本の人の目で担保）／本番 DB の 0003〜0007 適用状況が未確認／一本化のつもりが「4つ目の定義」になる
  - DECISIONS 追記案2件（名人欄をルール行へ・読み直しの不変条件）＋ :239・:178 への改訂の行 → **承認後に記録**
- **2026-09-17 オーナーが計画を承認（人間ゲート①）**: 名人欄は当面バフェット1人／/simulate に「簡易版の条件で、ルールブックとは別」と注記（S2 で）／読み直しは練習場の売買だけ（実際の取引は売却済みでも付けない）／呼び名「{姓}の考え方で読み直す」で確定。DECISIONS.md 冒頭に2エントリ＋過去エントリ2か所に改訂の行を記録済み
- **S1 を builder に依頼中（2026-09-17）**: 新規ファイルのみ・コミットしない。MC 起案のバフェット B1〜B8 の文言（title/plain/question・出典の位置）を渡した。sector が引けない銘柄数（B4 が常に判定できなくなる）の報告を依頼
- **S1 完了（2026-09-17・未コミット）**: `lib/investors/rulebooks/{types,buffett,evaluate,index,forbidden}.ts`＋`scripts/check-rulebook.ts`（430 PASS・tsc 0・build 成功・既存 check 30本 PASS）。**reviewer: critical 0・S1 は出荷可**。warning 2件（W1 自己資本マイナスで D/E が負になり B4 を満たしてしまう→`gte 0` を追加／W2 出典の年の検査が常に真→url のファイル名と年の一致を検査）を S2 の前に直す。suggestion のうち S3・S5 送り: 禁止語の部分一致（「立ち上がる」が「上がる」に当たる）／Owner's Manual の版／ROE が純利益と自己資本の両方マイナスで正になる／`forbidden.ts` に裸の「割安」「割高」が無い（S3 で legal と決める）。調査で判明: `data/universe.json` は sector 'Finance'・`us-universe.ts` は 'Financials'・Yahoo は 'Financial Services'。/watch 監視40銘柄のうち日本株7・ETF 2 は sector が無く B4 は常に判定できない
- **別セッション investsim-9e（allowMock スライス5・6 担当）と調整済み**: S2 を先に進め、9e は `app/api/signals/[symbol]/route.ts`・`app/watch/client.tsx` を S2 のコミットまで触らない。9e は engine.ts・yahoo2.ts・TradingChart.tsx・app/api/chart/route.ts・ai-session の chart route・check-previous-close.ts を触る。**同じローカルブランチなので、どちらかの push でもう一方のコミットも本番に出る → こちらはオーナー承認（ゲート②）までコミットしない・push 前に `git log origin/main..HEAD` を確認**。DECISIONS/NEXT-STEPS は双方 Edit の文字列置換だけで書く。`scripts/check-previous-close.ts` は route.ts と app/simulate/page.tsx の文字列を検査している（壊さない）
- **S2 を builder に依頼中（2026-09-17）**: W1・W2 の修正→変更前の画面を撮影→S2 実装→変更後を撮影（scratchpad/s2/）
- **S2 完了・reviewer 合格（2026-09-17・critical 0・warning 0・未コミット）**。比較ページ https://claude.ai/artifact/V2fiVpnuHPHBd8Etwb7NxH 。**オーナー判断「とっても堅苦しい・書類みたいで読む気がうせる・言葉はいい、デザインの問題」→ 見た目を作り直す**。designer の3案を MC が描いた比較 https://claude.ai/artifact/94GQeVemoanMgEQUfStGC9 から、**2026-09-18 オーナー選択: 数字の部分は案C（表＋数直線）、問いの部分は案B（ノート＋書き込み罫）**（DECISIONS.md 2026-09-18）。builder に作り直しを依頼中（見本 `scratchpad/s2/looks.html` が正、撮影は `after2-*.png`）
- 別セッションは investsim-1b に改名（旧 9e）。2026-09-18 に origin/main を 5808fad まで push（こちらの行は含まず）。`scripts/check-yahoo2-cache.ts` が増えた
- **S2 に追加（2026-09-18・1b からの依頼・1b によればオーナー承認済み）**: トップ `app/page.tsx` が取得失敗を「まだAIの判断記録がありません」と見せていた（オーナーの友だちがスマホで遭遇）→ `error` 状態を新設（§6-12 の三点形式＋「もう一度読み込む」・`--warning-ink`）。**fetch 先は `/api/ai-session` のまま**。1b が軽い API `GET /api/ai-session/latest` を作成中で、**1b から「本番に出た」と連絡が来てから切り替える**（先に切り替えると本番で 404）。latest に `persona` を足すよう 1b に依頼済み（無いとトップの人格の caption が消える）→ 1b が承諾（成功の3形すべてで `persona` キーあり・判断0件なら null）。**切り替えるときは `scripts/check-signals-undecidable.ts:445`（「トップは /api/ai-session のまま」を確かめている検査）も反転させること**（1b の builder が指摘・こちらの担当ファイル）
- **見た目の作り直し完了（2026-09-18・未コミット）**: 比較ページ（同じ URL・Version 3）でオーナーに提示中（人間ゲート②）。**reviewer: critical 0・出荷可**。公開前に直す W1（`check-signals-undecidable.ts:519` が未追跡の `marketing/RULES.md` を読み、別環境で異常終了）・W2（「9/18 時点」→「9/18 取得」。財務は直近決算の値）・W4（640〜700px で数直線が縮み 12px 未満）＋小修正 S2・S4・S8・DESIGN.md の1行×3 を builder に依頼中
- **S2 レビューの後回し（S3〜S5 で）**: S1 数直線の位置計算を純関数にして振る舞い検査に（今は文面一致の検査が約70件）／S3 出どころの年に画面に出ない avoids の出典（1992・2017）が入る／**S5 投資家を足すと /watch の MasterSignals が全員分並び、数直線が1画面2本を超える**（1人選ぶ形にするか検査を横断に）／S6 390px で表を block にしたので読み上げで表として扱われない（role を付ける）
- **コミット時の注意**: 作業ツリーに別セッションの `lib/ai-trader/engine.ts`・`app/api/ai-session/latest/`・`lib/ai-trader/benchmark-basis.ts`・`scripts/check-ai-session-latest.ts`・`scripts/check-engine-unavailable.ts`、および `.claude/`・`marketing/` が混在。**`git add -A` を使わず本スライスのファイルだけを stage**
- **2026-09-18 レビュー指摘の修正完了**（W1 未追跡ファイルは existsSync で skip／W2「9/18 取得」／W4 `sm:min-w-[168px]` で 640・700px も数直線 160px を維持／S2・S4・S8・DESIGN.md の1行×3）。`check-signals-undecidable` 165・`check-rulebook` 471・check 34本全 PASS・tsc 0・build 成功
- **2026-09-18 1b の軽い API `/api/ai-session/latest` が本番に出た（7806869・origin/main）→ トップの取得先の切り替えと `check-signals-undecidable.ts:445` の反転を builder に依頼中（S2 のコミットに含める）**
- **S2 のコミット対象（こちらの分だけ）**: `DECISIONS.md` `DESIGN.md` `NEXT-STEPS.md`（いずれも作業ツリーとHEADの差がこちらの行だけか確認してから）、`app/api/signals/[symbol]/route.ts` `app/globals.css` `app/page.tsx` `app/simulate/page.tsx` `app/watch/client.tsx` `components/InvestorPanel.tsx` `components/MasterSignals.tsx` `components/investors/` `components/ui/` `lib/investors/rulebooks/` `scripts/check-rulebook.ts` `scripts/check-signals-undecidable.ts`。**含めない**: `.claude/`（音声秘書）・`marketing/`・`lib/ai-trader/engine.ts`・`lib/ai-trader/tick-record.ts`（1b の③作業中）
- **2026-09-18 トップの切り替え完了**（`/api/ai-session/latest`・`isSessionSummary`＋`isDecision` で形を確かめ、壊れた成功も error に）。reviewer 出荷可 → 指摘2点（古い注釈・要素検査）も修正済み。`check-signals-undecidable` 171 PASS・tsc 0。**S1＋S2 の実装・レビュー・修正はすべて完了、オーナーの公開承認待ち**
- **次の一手**: オーナーの公開承認（人間ゲート②）→ S1＋S2 をコミット（上の対象ファイルだけ stage・DECISIONS/DESIGN/NEXT-STEPS は差分がこちらの行だけか確認）→ 1b に知らせる → push 前に `git log origin/main..HEAD` を確認 → 公開 → HISTORY.md に1段落 → S3（/trade の読み直し。着手前にオーナーが Supabase で 0004〜0007 の適用状況を確認）

### ✅ ログインが localhost に飛ぶ（2026-09-20 報告 → 2026-09-21 解決）

- **決着（2026-09-21）**: オーナーが Supabase の URL Configuration を直した直後に、本番でログイン成功。**別のアカウントでも成功**＝原因は②（Supabase の Site URL / Redirect URLs が初期値 `http://localhost:3000` のままだった）で確定。③（callback の origin）は原因ではなかったが、補強 `01d2819` はプロキシ経由の保険として残す
- **教訓**: 開発中は手元の環境（localhost）でログインしていたため、本番の戻り先が未登録であることに誰も気づかなかった。**外部サービスの設定は、コードの検査では守れない**。今後 OAuth・決済・メール等の外部連携を足すときは「本番で1回通す」を出荷条件に入れる
- 症状: 本番でログインすると「サーバーに接続できない」、住所が localhost に変わる
- **オーナーの手作業（最有力の原因・コードでは直せない）**: https://supabase.com/dashboard/project/ndrstuepugzgiwycsyrf/auth/url-configuration で Site URL を `https://investsim-nine.vercel.app`、Redirect URLs に `https://investsim-nine.vercel.app/auth/callback` と `https://investsim-nine.vercel.app/**` を追加（`http://localhost:3000/**` は開発用に残す）→ Save → スマホで本番のログインを試す → **2026-09-21 オーナーが設定を完了（本番でログインが通るかの確認待ち）**
- **`/**` の要否（オーナーの質問・2026-09-21）**: 必須ではない。Supabase は戻り先が Site URL と同じサイトなら許可する動きもあるため、**Site URL を本番の住所にすることが最重要**。ただし戻り先には `?next=/trade` のような付け足しが付くので、`/**` の1行を入れておくと確実（`/auth/callback` の行は無くてもよい）
- コード側の補強（`lib/auth/callback-base.ts`・DECISIONS 2026-09-20）は公開済み。保険として Vercel の環境変数に `NEXT_PUBLIC_SITE_URL=https://investsim-nine.vercel.app` を入れると、万一の経路でも本番へ戻る
- 未確認: 原因が②（Supabase の登録）か③（callback の origin）か。オーナーの「localhost が出たのは Google の直後か、サイトに一度戻ってからか」の答えで切り分ける

### 🟦 進行中: トップページの構成の作り直し（2026-09-24 オーナー指示「構成を根本的に変える」）

- **きっかけ**: オーナーが友だちにリンクを送ったところ「**何がしたいのかわからない**」。実利用者ゼロからの初めての外部の声（`marketing/CORE.md`「最初の5人」の1人目）
- **cmo 診断（2026-09-24・原因の順位）**: ①**約束が3つあって1つに定まらない**（AI／名人／自分の3主語が同時に立ち、主ボタンは `/watch`＝AI観察、副は `/learn`＝名人検証、本文は「あなたが練習」）②何が手に入るか書いていない（`CORE.md` の痛み「なぜ負けたか分からない」がトップに1文字も無い・無料かどうかも無い）③AIが主役に見える（読み順・ボタン・面積すべてAIが先）④最初の一手が2つでどちらも受け身（原則12・`MARKETING.md` §4「着地点は /trade 1つ」と自社決定に矛盾）⑤内輪の言葉（名人・まねる・判断の質）。「リスクゼロ＋AI＋投資」は詐欺広告の語の並びと同型の懸念（cmo の推測・未検証）
- **一般化の線引き（cmo）**: n=1 で決めてよい＝足りないものを足す（痛み・無料・最初の一手を1つに）。決めてはいけない＝対象読者を広げる／4段階の順序を壊す／`/trade` 中心を降ろす。**「根本的に変える」は対象ではなく «伝える順番» を変えること**として実行する
- **新しい約束の一文（案）**: 「株を買うときの『なぜ買うのか』と『どうなったらやめるのか』を書き残しておく場所です。数週間後、実際の株価と並べて読み返せます。お金は1円も動きません。」
- **見出し案3つ**: A 痛み直撃「買った理由を、思い出せなくなる前に。」／B 分類明快「投資の判断を書いてから買い、あとで答え合わせをする。」／C 一人称「なぜ負けたのかを説明できなくて、これを作りました。」（`RULES.md` #23 と整合）。**知人経由の今の段階は C 推奨、検索・SNS 流入が始まったら A、B は説明段として常設**
- **最初の一手（cmo 推奨）**: 主ボタンを `/trade` 1つに。「気になっている株を1つ選んで、理由を書いてみる」。文字リンクで `/review/backfill`（0007 未実行なら出さない）と `/watch` を格下げして併置。主ボタン直下に「保存するときだけログインが要ります／無料です」
- **MC 確認済み**: `/trade` は未ログインでも画面が見え、売買しようとした時点でログインを促す（`app/trade/page.tsx:83,149-150,203`）＝主ボタンにしても最初から壁ではない。見出しは「自分で判断して売買する」
- **捨てる候補**: 「リスクゼロ」「AIと名人と自分」「どの判断が正しかったか」（答えを出す場所に読める）／副ボタン「名人の条件を過去に当ててみる」／「上から順に降りてくるだけです」／「AIは、いまこう考えています」は最下部へ／「判断の質の変化を見る」→「書いた理由と、その後の株価を並べる」
- **🔴 確証が弱い点（cmo 自己申告）**: (1)**友だちが壊れた画面（9/18 のトップ読み込み失敗・9/21 まで壊れていたログイン）を見た可能性を排除していない** → オーナーに «見た時期» を確認中 (2)「何がしたいのか」の主語（サイトの目的か・自分が何をすべきか）が未特定 (3) n=1・伝聞 (4) 友だちが株をやっているか不明 (5) `/trade` を主 CTA にする推奨はログイン摩擦・$100,000 米国株プリセットの実測なし (6) **「4段階をファーストビューから外す」案は原則12 と緊張関係 → オーナー判断が要る**
- **オーナーへの依頼（2026-09-24 送付済み）**: 友だちへの5つの質問（誰のためのサイトか／最初に目に入った文／自分が何をする場所だと思ったか／滞在時間と閉じたときの気持ち／自分向けか・株をやっているか）。**返事に説明も反論もしない**（説明した時点でデータが死ぬ）
- **✅ 確証が弱い点(1)(4)は解消（2026-09-24 オーナー回答）**: 友だちは**壊れた画面ではなく全ページを普通に見た**／**投資未経験**。→ cmo 診断①〜⑤はそのまま有効。ただし友だちは `PERSONA.md` P1 の対象外で、「使いたくならない」のは設計どおり。**「何のサイトか分類できない」だけが欠陥**として残る。(2)(3)(5)(6) は未解消
- **次の一手**: designer の構成案（作業中）→ cmo の文言と合わせて MC が画面を描いて提示 → オーナーが選ぶ → builder → 人間ゲート②

#### オーナー案「ニュース起点の一連の流れ」（2026-09-24 提案・調査済み・着手判断待ち）

**オーナーの案**: トップに日本のニュースを画像つきで、日経の掲示板のような見た目で置く。①ニュース → ②そこから得られる情報 → ③投資的な判断 → ④AIが関係銘柄の株価を判断 → ⑤「このような判断ができます／参考にしてください」を**1つのパック**にする。

**legal-compliance 調査（2026-09-24）**:
- **①〜④は条件つきで可、⑤⑥（AIの判断文・「参考にしてください」）は不可**。ニュース＋銘柄の名指し＋AI判断＋勧奨文は金商法2条8項11号（投資助言）の対象を3つとも満たしにいく形。**無料の今は「報酬を得て」が欠けるが、この形のまま有料化すると要件が揃う**
- **見出しだけでも安全ではない**: ヨミウリ・オンライン見出し事件（知財高判 平17.10.6）は無断・営利・反復継続・鮮度の高い時期・デッドコピー・多数配信を理由に**不法行為の成立を認め賠償を命じた**。記事本文・報道写真は当然不可。**OGP画像の自動取得表示も報道写真の複製・公衆送信になりうる**
- **「日経風」は不競法2条1項1号（提携関係があるとの誤信も「混同」に含む）＋商標。ただし「新聞・掲示板という様式」自体は自由** → 狙いを「一次情報を淡々と並べる掲示板」に置き換えれば回避できる
- **有料化時の最大の防御＝ニュース面を有料プランの機能一覧に入れない**（ログイン不要・誰でも随時閲覧可を保つ）。課金の対価は「記録・振り返り・練習の場」に置く
- **銘柄一覧(③)の条件**: 選定基準を画面に明記／**証券コード順**（値動き順・AI評価順にしない＝ランキング性は推奨性）／最大5件／「注目」「狙い目」「関連銘柄はこちら」等を使わない／網羅性を主張しない
- **生データ(④)の条件**: 評価語（割安・割高・過熱）を付けない
- **設計制約12項目・必須表記の文案・弁護士確認論点9件**は legal-compliance レポート（タスク `accbcd0042eb515b7`）に全文。builder 着手時に再取得すること
- **法務の結論**: 終点を「AIの判断／参考にしてください」から「**あなたはこの記事をどう読みますか**」→ `/trade` の3つの問いに差し替えれば、芯を保ったままリスクは大きく下がる。**AIを終点に置くと「AIが答えを出すサイト」に見え、オーナーが感じている問題が悪化する**

**data-engineer 調査（2026-09-24）**:
- **現行の仕組みでは日本語ニュースは1件も取れない**（実測: `7203.T` → 0件、`Toyota` lang=ja-JP → 0件、`AAPL` → 7件すべて英語）。取得元は Yahoo `search` 1本（`lib/ai-trader/news.ts:13-29`、`lib/market/providers/yahoo2.ts:298-319`）で `title/publisher/link/publishedAt` の4項目のみ。**応答の `thumbnail` は取得しているのに捨てている**
- **日本株ユニバースが無いのが本当のボトルネック**: `data/universe.json` は Nasdaq Trader 由来＝米国のみ。日本株は `lib/market/providers/jquants.ts:61-72` の**手打ち10社**だけで、`jqGetFundamentals` は**常に `{}` を返す**（`:123-127`）
- **無料・合法・安定に報道記事を取る道は事実上ない**（各社RSS・Yahoo!ニュースRSSは個人利用のみ／NewsAPI Developer は本番不可・24時間遅延／**J-Quants は「データを利用したアプリの提供は営利・非営利を問わず禁止」と明記＝TDnetアドオン ¥11,000/月を買っても不可**）。有料なら Marketaux $29/月（**記事にティッカーがタグ付け済み**）または NewsData.io $149.99/月
- **今日から無料で作れる形＝EDINET（金融庁）**: 日本語・一次情報・**政府標準利用規約2.0系で出典明記すれば商用二次利用可**・完全無料（APIキーのみ）。画像は**他社写真を使わず自前の株価チャート画像を生成**して「画像つき掲示板」の見た目を権利リスクゼロで満たす
- **費用**: 第0段＝データ0円＋AI 月600〜900円（**ニュース1件につき1回だけ生成して全訪問者で使い回す**設計なので訪問者が増えても増えない）。Supabase は無料枠内
- **スキーマ案**: `news_items` / `news_symbol_links`（`confidence` に `'exact'|'entity'|'ai'` を持ち **AI推測の紐づけは画面で区別**＝原則9）/ `news_ai_takes` / `jp_universe`。`ai_sessions` には足さない（API応答343KB問題が悪化）。新規: `lib/news/{types.ts,index.ts,providers/edinet.ts}`、`app/api/cron/refresh-news/route.ts`、GH Actions を `:05` に（既存の 37/23/48・:15 と衝突させない）
- **着手前に直す既存の不具合2件**: `yahoo2.ts:317` 空配列の10分キャッシュ（積み残し37）／`lib/market/index.ts:151-159` にフェイルオーバーが無く失敗が黙って0件になる
- **🔴 確証が弱い点**: Yahoo 日本語0件は調査環境での2回の実測で、本番Vercel＋cookie経路は未確認／JPX・Yahoo!ニュースRSS の公式ページは403で直接確認できず検索結果の引用／EDINET固有の利用規約ページ本文は未読／TDnet の 24〜34万円/月は全量取得時の数字で従量で下がる可能性／PR TIMES の公式API の有無は未確認

**MC の評価（2026-09-24・オーナーへ送付済み）**: 案の芯（身近な入口から判断までを一続きで見せる）は残せる。変えるのは**終点の1点だけ**。ただし**この案は友だちの指摘への答えではない** — 「何がしたいのかわからない」は最初の画面の言葉と構造の問題で1日で直る。ニュース案は日本株ユニバース作りから始まる数週間規模で、しかも作ってもAIが主役に見えるままになりうる。**推奨する順序: ①最初の画面を直す → ②別の未経験者1人で効いたか確かめる → ③EDINET版パックを作る**。

**✅ オーナー決定（2026-09-24）— 対象読者は C**: **未経験者を「入口」、P1（含み損を抱えて買った理由を説明できない個別株1年目）を「本命」にする二段構え**。`PERSONA.md` の P1 は降ろさない。トップの最初の画面は未経験者でも「何のサイトか」が分かる言葉にし、その先（`/trade`・`/review`）は P1 向けの深さを保つ。→ 見出しは cmo の C案「なぜ負けたのかを説明できなくて、これを作りました。」を軸に、未経験者にも通じるよう調整する

#### 🔴 ✅ オーナー決定（2026-09-24 夜）— 見た目は「案B 夜」＝暗い地＋発光＋ガラス で確定

**経緯**: MC が描いた緑の入口画面に対しオーナー「**やっぱり画面がとってもちゃちい感じがする。もっとモダンな感じを出したい**」「**https://www.reactbits.dev の アニメーションなどを参考にできると思う**」「**色も緑じゃなくていい**」。→ MC が同じ中身を3つの気分で描いて提示（[artifact](https://claude.ai/artifact/614M9Gx5dZcv3KEiUvy6AL)）→ オーナー「**bが完璧**」。

**MC の自己診断（なぜ従来の画面がちゃちかったか）**: (1)全要素に1pxの枠線＝奥行きゼロ (2)見出し24pxで気迫が無い (3)余白がけち (4)影ゼロで全部が同一平面 (5)動きゼロ (6)色が弱い。**根本原因は `DESIGN.md` の縛りすぎ**（グラデーション禁止・影は浮いているものだけ・装飾的な動き禁止）。**規則のほうが間違っていたので書き換える。**

**確定した見た目（オーナー承認済み。`Night.dc.html` が正）**:
```
地=#0A0C10 ／ 文字=#EEF1F5・補助 rgb(238 241 245/.66)・注記 .45
主役=#2DD4BF（明るい青緑。ボタン塗り・ラベル・リンク）／ 第2の光=#818CF8（背景のにじみだけ）
背景 radial-gradient(closest-side, rgb(45 212 191/.22), transparent) の大円を2つ
カード既定 bg rgb(255 255 255/.035)＋枠1px rgb(255 255 255/.09)＋角丸16
カード選択 bg .07＋枠1px rgb(45 212 191/.45)＋影 0 22px 48px -22px rgb(45 212 191/.55)
主ボタン bg #2DD4BF／文字 #04201C／影 0 16px 40px -14px rgb(45 212 191/.70)／h56／角丸14
見出し 52px・行間1.26・太さ900・字間 -0.035em ／ 本文 18px・行間1.9
動き translateY(18px)→0 ＋ opacity 0→1、.85s cubic-bezier(.2,.75,.2,1)、60〜70ms ずつ遅延。CSS のみ
```

**🔴 最大の課題（designer に解かせ中）**: 暗い地＋発光＋青緑は**投資の文脈で「儲かる話」に最も見えやすい型**。`RULES.md`・`DESIGN.md` §1-4「成績で釣らない」と正面から緊張する。→「**かっこよさを1つも落とさずに怪しく見せない**」規則を5〜8個、明文で作らせている（例: 発光は押せるものだけ・数字や成績には使わない／上向き矢印や炎の記号を出さない／動きは入場1回だけで繰り返し光らせない／背景のにじみは1画面2つまで／免責は小さく薄くしない）。

**React Bits の扱い（MC 決定）**: ライセンスは MIT + Commons Clause で商用可。ただし**ライブラリは入れず、動きの考え方だけ借りる**（CSSで書ける入場・押下・数え上げ）。背景の粒子・オーロラ・3Dは入れない。**理由: 本番トップの表示完了が既に約6秒**（フォント31ファイル700KB が主因・積み残し00）で、重いアニメーション基盤を足す余地がない。

**MC が描き足した2画面（同artifact 下段）**: 「書く（/trade）」＝暗い地で最も崩れやすい長い入力欄の検証。答えている問いだけ青緑の枠で光らせ残りは沈ませた。免責は小さく薄くせず本文と同じ読みやすさで配置。／「ふりかえり（/review）」＝オーナーのモック①を案Bへ。**丸は色で分けず「塗り／中空」**（色覚に依存しない）。**成績比較（あなた+8.2%／AI+11.4%／バフェット型+14.0%）は外した**（`MARKETING.md`「勝率・利回りを成果として掲げない」）。数字・文章はすべて見本。

**進行中**: designer（色）＝暗い地のトークン一式（半透明は合成後の実効色でコントラスト計算）／明暗切替を作るか暗い一本か／損益の色を暗い地で再検討／動きの規則／**「怪しく見せない規則」5〜8個**。※1回目の依頼は大きすぎて途中停止したため、「値と規則」と「棚卸し」の2つに割って再依頼した（2026-09-24 夜）。

##### designer（色）の報告 — 暗い地のトークンと規則（2026-09-24 受領）

**🔴 オーナー承認値のうち3つがコントラスト基準に届かず調整した（MC が独立に検算し、担当の数字と完全一致を確認）**

| 承認値 | 実測 | 必要 | 調整後 |
|---|---|---|---|
| `--muted` = `rgb(238 241 245 / .45)`（注記・免責） | **4.12** | 4.5（文字） | **`.55` → 5.64** |
| カード枠 `rgb(255 255 255 / .09)` | **1.23** | 1.3（区切り線） | **`.16` → 1.54（surface の上でも 1.33）** |
| 選択中カードの枠 `rgb(45 212 191 / .45)` | **2.90** | 3.0（押せる部品の輪郭） | **`.55` → 3.79** |

検算（MC 実行・`node` で相対輝度式を実装）: `#1A4787` on 白 = 9.15 ／ `#2566B2` on 白 = 5.80 ／ `#C03535` on 白 = 5.52 ／ `#8A5300` on `#FDF3E1` = 5.75 — **4件すべて DESIGN.md の記載と一致**。半透明は `#0A0C10` に α合成した実効色で計算。

**トークン一式（`:root` を置き換え。個数は変えない。`@theme inline` は名前が同じなので触らない。`color-scheme: light` → `dark`）**
```
--bg #0A0C10（唯一の不透明な面。半透明はすべてこの上に合成）
--card rgb(255 255 255 / .035)（もう「白い紙」ではなく地にかけた薄い光。単独では地と見分けられない=1.07 なので必ず --border と対で使う）
--surface rgb(255 255 255 / .07)（★役割反転: くぼんだ面ではなく「一段明るい面」）
--brand-tint rgb(45 212 191 / .16)
--ink #EEF1F5（本文・見出し・金額。★損益の数字もこれ）
--ink-2 rgb(238 241 245 / .66)  --muted rgb(238 241 245 / .55)
--brand #2DD4BF  --brand-strong #5EEAD4（★暗い地では「濃く」ではなく「明るく」）  --on-brand #04201C
--focus #EEF1F5（★選択中の青緑と混同させないため白。色相を増やさない）
--success #3FA96F（★「記録した・保存できた」の完了だけ）  --success-tint rgb(63 169 111 / .14)
--danger #F87171（★入力の誤り・取り消せない操作だけ）  --danger-tint rgb(248 113 113 / .14)
--warning-ink #C08A2E（★青緑より暗く保ち、注意が画面で一番光らないようにする）  --warning-tint rgb(192 138 46 / .14)
--border rgb(255 255 255 / .16)（★暗い地では面ではなくこの線が区切りを担う唯一の手段）
--border-input rgb(255 255 255 / .40)  --axis rgb(255 255 255 / .30)
--rule-line rgb(255 255 255 / .13)（★--bg と --card の上だけ。--surface の上は 1.20 で不足）
--scrim rgb(2 3 5 / .72)
--shadow-float 0 24px 60px -20px rgb(0 0 0 / .80), 0 0 0 1px rgb(255 255 255 / .06)
  （★暗い地で黒い影は効かないので「影＋1pxの白い縁」の2枚重ねで浮きを作る）
部品仕様: 主ボタン bg #2DD4BF / 文字 #04201C / shadow 0 16px 40px -14px rgb(45 212 191 / .70) / h56 / 角丸14
         選択中カード bg var(--surface) / 枠 1px rgb(45 212 191 / .55) / shadow 0 22px 48px -22px rgb(45 212 191 / .55)
         にじみ radial-gradient(closest-side, rgb(45 212 191 / .22), transparent) の大円×2（片方は #818CF8 可）
```

**🔴 怪しく見せない規則8つ（すべて機械判定できる形。`DESIGN.md` §1 か §4 に新原則として入れる）**
| # | 規則 | 判定方法 |
|---|---|---|
| R1 | **光るのは押せるものだけ。数字・成績・グラフを光らせない** | 色付き `box-shadow`/`text-shadow` を許すのは主ボタンと選択中カードの2か所だけ。`rgb(45 212 191` を含む影がそれ以外に出たら差し戻し |
| R2 | **右肩上がりの飾り・上向き矢印・炎/星の記号を出さない** | 実データの図は本物なのでOK。装飾・空状態・ヒーローに「上がるグラフ」を複製しない。↑↓ は並び替えの意味だけ |
| R3 | **成績の数字をファーストビューに置かない** | 最初の1画面に金額・リターン・勝率・「+◯%」を置かない。トップで最大の数字は段階番号と記録件数まで |
| R4 | **動きは入場1回だけ。光り続けるものを作らない** | `infinite` を含む宣言は読み込み表示の部品ファイルにしか存在してはならない（grep 判定） |
| R5 | **にじみは1画面2つまで・中心の不透明度 .22 まで・注記の下に置かない** | にじみ中心の上の `--muted` は 4.54 でぎりぎり。12px の注記・免責をにじみの上に置かない |
| R6 | **断定の語と将来の数字を書かない** | 「稼ぐ/儲かる/必勝/AIが当てる/自動で増える」を見出し・ボタンに使わない。目標利回り・想定リターンを出さない |
| R7 | **免責を薄くしない・畳まない** | 12px 以上・`--muted`（5.64）以上。`<details>` で畳まない、追加の `opacity` をかけない。「仮想資金」は総資産の数字と必ず同じ視界に |
| R8 | **相場の数字の直下に出所と時刻を必ず出す** | 「Yahoo Finance・◯/◯ ◯:◯ 時点」。取れなければ `--warning-ink` で「取得できませんでした」。**出所の明示が詐欺サイトとの最大の見分けで、暗い配色では特に効く** |

**✅ 損益の色は外す（結論維持・むしろ強化）**: `#2DD4BF` は色相172°・輝度0.514。利益の候補 `#34D399` は輝度0.496、`#4ADE80` は0.553 で**明るさがほぼ同じ・色相差15〜30°**（MC 検算済み）。暗い地では「同じ光の2つの濃さ」にしか見えず、**主役色＝利益の色**になる。色で「このサイトの目的は儲け」と宣言することになり `RULES.md`・§1-4 に反する。色覚特性でも潰れる（ΔE 基準未達）。→ 損益は `--ink`＋符号（`+`/`−` U+2212）＋語＋`tabular-nums`。**右揃えで符号の列が縦に揃うので走査性はむしろ上がる**（`--ink` 17.28 > success 6.63 / danger 7.08）。`--success`/`--danger` は消さず役割を限定。

**✅ 明暗の切り替えは作らない（暗い一本）**: 理由＝(1)暗い地は好みでなくブランドの決定で、選べる形にすると決定が薄まる (2)二重のコントラスト検証と二重レビューが常時発生し原則8に反する (3)`/report` の印刷は**テーマではなく `@media print` のトークン差し替え1ブロック**で解く（`--bg:#FFF; --card:#FFF; --ink:#111; --border:#CCC;` ＋影とにじみを `none`）。色指定がすべてトークン経由なのでこの1ブロックで足りる。

**✅ 動きの規則（CSSのみ・ライブラリを足さない）**: 入場 `translateY(18px)→0`＋`opacity 0→1` / `.85s` / `cubic-bezier(.2,.75,.2,1)` / 1要素ごと **65ms・合計420msまで（最大7要素）**。ホバー150ms ease-out。押下 `translateY(1px)` 80ms。開閉220ms。読み込み中は幅の決まったバー1.2s linear。**禁止**＝`infinite`（読み込み部品以外）、数字のカウントアップ、点滅、パルス発光、走査線、グラデーションのスライド、`scale > 1.02`、スクロール連動。**入場アニメはファーストビューだけ**（スクロールで現れる部分は `opacity: 1` の静止で置く。理由＝表示完了が既に約6秒で `opacity:0` はさらに遅く見える。IntersectionObserver も使わない）。`animation-fill-mode: backwards` 必須。`prefers-reduced-motion` では入場を移動なし・即時 `opacity:1`、他は `.01ms`、読み込み表示は動かさず「取得中…」の文字＋静止バーに**差し替える**。

**🔴 未解決の衝突（DESIGN.md 改訂時に決めること）**: 承認済みの見出し「**52px・太さ900**」「本文18px」は `DESIGN.md` §5-2 の8段階（display 40px・body 16px）と**太さは400/600の2つだけ**という規則に反する。→ §5-2 を改訂するか、値を §5-2 に寄せるか。**MC 判断: §5-2 を改訂する**（ちゃちさの原因が「見出しが小さく細い」ことだったので、値を戻すと元の問題に戻る）。あわせて「**weight 300 以下の細字を使わない**」（暗い地でにじむ）を §5-2 に足す。

**🔴 確証が弱い点**: 境界ぎりぎりの4件は builder が実装後に機械で測り直すこと（`--rule-line` vs card **1.31**／`--muted` on にじみ **4.54**／`--border-input` on card **3.54**／`--border` vs surface **1.33**）。半透明の合成は sRGB 8bit の単純αを前提（広色域ディスプレイで数%ずれる）。にじみ上の値は中心の最大濃度で計算。`--success` は「完了だけ」に限定した結果**使用箇所ゼロになりうる**。「怪しく見えない」は計測できず、R1〜R8 は詐欺サイトに共通する視覚要素の裏返しで実ユーザー調査に基づかない。

##### designer（棚卸し）の報告 — 暗転で何が壊れるか（2026-09-24 受領・調査のみ）

**🟢 いちばん大きな収穫: 4段階のページ本体はほぼトークン化が済んでいる。** `app/page.tsx` / `app/learn/page.tsx` / `app/review/page.tsx` / `components/ui/Disclaimer.tsx` は**色の直値が0行**。全体で直値は 263行/42ファイルだが、うち **74行は到達しない死んだルート**（`/report` `/lab` `/markets` は `next.config.ts` が308でリダイレクト）＋6行は Next.js 雛形の残骸。**実質の対象は約180行で、大半がチャート関連に固まっている。**

**🔴 コードより先にオーナーの決定が要る（原則3）**:
- **`DESIGN.md` §9（571-574行）が「ダークモードは作らない。作る場合は本書に章を追加してから」と暗転を明示的に禁じている。**
- **§2 の82行が「トレーディング端末（玄人向け）← 暗い背景、数字の羅列、ネオン色」と、暗い背景をこのサイトが最も避けたい印象の原因として名指ししている。** §2 の66行も「光る色や暗い背景ではなく」。
- → **この3か所を覆す決定を `DECISIONS.md` に書いてから**コードに入る。オーナーの「bが完璧」は見た目の選択であって、この規則の覆しの明示的承認はまだ取っていない。**実装計画を出すときに、この覆しを1件の決定として明示的に承認をもらうこと。**

**🔴 検査が「黙って無意味になる」箇所（最優先）**: `scripts/verify-learn-3c1.mjs:27` の `BRAND_RGB = 'rgb(26, 71, 135)'` は「主ボタンは1画面に1つ」（§6-1）を `getComputedStyle().backgroundColor` の**文字列完全一致**で数えている。主ボタンの塗りが半透明や別値になると一致が外れて**該当0件になり、0件は「1つ以下」を満たすので PASS する**。FAIL より悪い。**色に頼らない特定方法（属性で印を付ける等）へ作り替えが要る。** `verify-learn-3c2.mjs:29,30` も同じ。

**✅ MC が即答できる未決（棚卸し担当の確証が弱い点8番）**: 「半透明カードが1px のヘアライン＋角丸を持つか」で結論が大きく変わる、との指摘。**オーナー承認済みのモック（`Night.dc.html`）は `border: 1px solid rgb(255 255 255 / .09)` ＋ `border-radius: 16px` を持つ。つまり持つ。** → よって `verify-learn-3c2.mjs:106-125` と `scripts/shoot-replay.mjs:77-89` の `enclosures()`（4辺に枠線＋角丸＝「囲い」を検出し0件であることを確認）は**大量に FAIL する**。`DESIGN.md` §6-6（396行「角丸の枠線で塊を囲わない」）の書き換えが必須。

**検査の分類**: 値の差し替えだけ＝`check-signals-undecidable.ts` 360/425/428、`verify-learn-3c2.mjs` 31/32/33 ／ **作り替えが要る**＝`verify-learn-3c1.mjs` の `BRAND_RGB`・`SURFACE` ピクセル判定、`verify-learn-3c2.mjs` の `enclosures()`、`shoot-replay.mjs` の囲い検出 ／ そのままでよい＝`check-previous-close.ts` 394-395、`check-signals-undecidable.ts` 359、`verify-learn-3c1.mjs:88`（**`role="alert"` で探す＝今回全スクリプトで踏襲すべき手本**）。

**`DESIGN.md` 書き換え対象**: §2（全面・暗い背景を名指しで否定）／§5-1（全面・全値と実測コントラストが白地基準）／§5-5（影が暗い地で見えない）／§6-4（値だけ・規則はそのまま）／**§6-6（「灰の地に白い帯」が半透明カードと両立しない・最重要）**／§6-13（スクリムが機能しない）／§6-14（一部）／§9（全面・暗転のゲート）／§10（棚卸しのやり直し）。**そのままでよい**＝§1-4／§4 P8（規則は直交。ただし実装側 `StockChart.tsx` が**現時点で既に違反**＝RSI 70/30線と MACD が緑赤）／§5-2（1点だけ注記: 暗い地では同じ太さ400でも光ってにじんで太く見える）／§6-11／§8（ただし §5-1 の再測定まで検証できない＋「純白の文字はコントラスト最大だがにじむ」＝上限の考え方を1行足す判断）。

**壊れるものの主なもの**: `public/logo.svg` の `fill="#0D1725"` 2箇所が地に沈む（**ログイン画面は明るいまま残るので上書きせず暗い地用の別ファイルが要る**）／`logo-mark.svg` のグラデーション始点 `#172F55` が沈む／`app/icon.svg` の白い角丸タイル（判断が要る）／`app/layout.tsx:55` `themeColor` と **56行 `colorScheme: 'light'`（こちらの方が重い。46-50行のコメントの理由が逆向きに効く）**／`--shadow-float` が暗い地で見えず「浮いている」表現が全滅／`--scrim` 32% が効かない／`components/chartTheme.ts` の `SERIES` 4系列は**白の上の実測値で選ばれており `validate_palette.js --mode dark` の再実行が必須**／`SiteNav.tsx:30,91` の `bg-panel backdrop-blur` は `--panel` が不透明なため**現在ぼかしが効いていない**（半透明化で初めて効き出す）／`ChartWithControls.tsx:46-51` の凡例の色が `StockChart.tsx` の実際の線の色と**別色**（§6-14 の468行に既に違反）。

**スライス分割（1本目は 1b と衝突ゼロ・検査への影響ゼロ）**:
- **仕掛け**: `:root` は明るいまま触らず、**範囲付きで暗いトークンを別定義**（`[data-theme="night"]`）。範囲は「入口画面のルートグループ層」と「`SiteNav` のヘッダー＋下部ナビ」の2か所だけ。`app/` に layout は `app/layout.tsx` 1つしか無いため、`app/(night)/` のルートグループを使えば URL を変えずにサーバー側 layout から `themeColor` を入口だけ上書きできる（**`'use client'` のファイルは `viewport` を書き出せない**ため、この一手が要る）
- **1本目**＝`app/globals.css`（追加のみ・`:root` 不変）／`app/(night)/layout.tsx`（新規）／`app/page.tsx` を `app/(night)/page.tsx` へ移動（**直値0行なので中身はほぼ無傷**）／`components/SiteNav.tsx`（101行 `text-emerald-700` 含む）／`components/StockSearch.tsx`／ロゴ2つの暗い地用ファイル（新規）／`app/icon.svg`（判断）。**検査は全部通り続ける**（`/learn` `/watch` も `:root` も DESIGN.md §5-1 も触らないため）
- **2本目** `/trade`（原則12の心臓）→ **3本目** `/review`＋backfill → **4本目** `/learn`（**ここで検査3つが当たる。`BRAND_RGB` の作り替えと「半透明カードは囲いか」の決着を同じスライスに含める**）→ **5本目** `/watch`＋チャート全体（**1b の作業が終わってから**。`app/watch/client.tsx` と `EquityChart.tsx` は 1b 担当）→ **6本目** `/stocks/[symbol]`（`StockChart.tsx` 22行・**§6-14 違反もここで同時に直す**）→ **7本目** 後始末（死んだファイル削除で約80行の直値が消える・`:root` を暗い地に一本化・旧名 `--panel` `--accent*` の撤去・OGP画像とAppleアイコンの作り直し）
- **1b との取り合い**: 色の直値を持つ 1b 担当ファイルは3つ（`EquityChart.tsx` 9行／`app/simulate/page.tsx` 16行／`app/watch/client.tsx` 6行・29行の `pnlCls` が損益の色そのもの）。**1本目はこの3つに一切触らない**

**🔴 確証が弱い点（棚卸し担当の自己申告）**: ビルドも画面表示もしていない（すべてソースからの推論）／`BRAND_RGB` が黙って PASS するという予測は未検証、**実際に走らせて確かめること**／`color-scheme` を `:root` 以外に付けたときの挙動は未検証（文書のスクロールバーは `:root` を見るので2本目 `/trade` の前に確認）／`/report` `/lab` `/markets` が到達不能という判断は `next.config.ts` の読み取りのみで、削除前に curl で確認すること／`app/apple-icon.png` は未確認／Grep の件数は「一致した行数」であって出現回数ではない。

**破棄**: 緑（#12513A）の体系と、その入口画面（[artifact](https://claude.ai/artifact/LCP1Z6uZXHqhdmEx164dZn)）。usefinlit 骨格のトップ案（[artifact](https://claude.ai/artifact/LfbDzXQHXaw1bqBGrB3c8v)）も見た目としては破棄（**構成の考え方＝見出しは時間と手に入るもの・中身を数えられる形で・3ステップ・値段を出す、は生きている**）。

**✅ オーナー決定（2026-09-24）— トップの構成は usefinlit.com の骨格をまねる**（オーナー原文「uselitfit のようにするのはどうだろう 構成をまねする」→ 確認の結果 **usefinlit.com**）

#### 参照サイト usefinlit.com の分析（2026-09-24 MC 調査）

**正体**: 投資を教える iOS/Android アプリ。トルコの製品（nav に TR/EN、市場に Borsa Istanbul）。**investsim に最も近い既存サービス**。中身＝600本の1分レッスン（32モジュール）＋クイズ／10万ドル仮想ポートフォリオ（NYSE・NASDAQ・BIST のほぼリアルタイム価格）／**すべての売買にAIフィードバック**／XP・バッジ・連続記録・週間リーグ・デイリークエスト／FAQ に「投資版のDuolingoですか？」を自分で掲載。料金＝Free（エネルギー5・5時間で1回復・広告なし）／**Premium $4.99月・$47.99年**。

**トップの構成（上から）**: ①nav（Features/Pricing/Blog/FAQ/言語/Start free）②hero: 見出し "5 minutes a day to learn investing." ＋補足 "1-minute lessons, quizzes and a virtual portfolio. One app, free on iOS." ＋ストアボタン2つ ③機能カード6枚（"Make investing intuitive"）④How it works 3ステップ ⑤利用者の声（App Store レビュー・星）⑥料金2列 ⑦FAQ ⑧ブログ3本

**効いている理由（MC の読み・要検証）**: (1)見出しが「**時間＋手に入るもの**」で詩がない (2)すぐ下に中身が**数えられる形**で並ぶ（600本・10万ドル） (3)使い方が**3ステップ各1文・動詞始まり** (4)**値段がトップにある**（「無料か？」の不安を先に消す）。→ いまの investsim の見出し「AIと名人と自分。どの判断が正しかったかを、リスクゼロで確かめる。」は美しいが**読者が何も数えられない**。友だちの「何がしたいのかわからない」の正体はここ、というのが MC の仮説

**🔴 まねてはいけない3点（2026-09-24 MC 決定）**:
1. **約束（プロミス）をまねない**。向こう＝「投資を**教わる**」／investsim＝「**自分の判断を書き残して、後で実際の株価と並べて答え合わせする**」。骨格ごと約束までまねると、**レッスン0本でレッスン600本と同じ土俵**に立つことになる。逆に「書いた理由が残り数週間後に読み返せる」は向こうがやっていない
2. **「AIが売買を採点する」を作らない**。向こうの目玉 "AI feedback on every trade" は legal-compliance が**不可判定**した部分そのもの（金商法2条8項11号）。適用される規則が違う。investsim の AI は**売買ではなく「書いた理由の書き方」を読み直す**＝法的に安全かつ原則11に忠実な差別化点
3. **XP・連続記録・リーグをトップに出さない**。オーナーが「焦らずに今やらない」と保留した件で、**再開条件（実利用者の発生）は未達**。usefinlit に引きずられて先に戻さない

**monetization 向けの発見**: この分野の実在の相場は **$4.99/月・$47.99/年**（無料枠はエネルギー制の従量制限）。投資学習アプリで課金が成立している証拠。有料化検討時に参照すること

**進行中（2026-09-24 着手）**: cmo＝トップの日本語文言（見出し3案／補足／主ボタン／中身カード／3ステップ／FAQ 5問／削るもの）、designer＝構成と見た目の仕様（セクション順／390px・604px 折り線／カード枚数／4段階の扱い／料金欄の要否／削除一覧／builder 向け仕様）。→ 揃ったら MC が画面を描いてオーナーに提示 → 選択 → builder → 人間ゲート②

#### ✅ オーナーの「なぜ作ったか」（2026-09-24 本人の言葉・これが正）

**オーナー原文**: 「作った理由は自分自身投資をしていて自分の判断で買った株がなぜ買ったのかそれとなぜ負けたのかとかの**再現性が一切なかった**から**ちりばめられた知識だけが蓄積してつかえるものがなかった**ため」

**画面に載せる形（案A・MC が語順と単語をほぼ変えずに整えたもの。磨きすぎないこと）**:
> 自分でも投資をしています。ただ、自分の判断で買った株について、なぜ買ったのか、なぜ負けたのかを、あとから再現できませんでした。
> 知識だけはちりばめられたまま溜まっていくのに、次に使えるものが何も残らない。
> それで、買う前に理由を書いて残す場所を作りました。

**🟢 ここから出た2つの発見（サイト全体に効く）**:
1. **「再現できない」は「説明できない」より正確で射程が広い**。「説明できない」は負けたときの話だが、「再現できない」は**勝ったときも同じ**（なぜ勝ったか分からなければ次も勝てない）。→ サイトの約束を「説明できるようにする」から「**再現できるようにする**」へ寄せる。オーナー自身の見出し案「あなたのクセが、1つ見えてきた。」と一直線につながる（クセが見える＝再現性の第一歩）
2. **「ちりばめられた知識だけが蓄積して、使えるものがなかった」が usefinlit への答えになっている**。向こうは1分レッスン600本＝まさに「ちりばめられた知識の蓄積」。オーナーは**あの製品が解決しない問題を自分の体験から名指ししている**。→ **レッスン0本であることは弱点ではない**。この対比を訴求の軸にできる（借り物でない差別化）

#### 🟦 2026-09-24 オーナー決定4件 — 「再現性」を軸に作り直す（人間ゲート①通過）

**オーナー原文**:「再現性をついきゅうするためのさいとにしたい　それと投資家モデルはいったんけしていいよ　でもいつでも復活できるようにしてほしい　いったんないバージョンで作り直したいから。　それと色は緑。　じゅんばんは入口 → まねる → ふりかえりでいいよ　まねるのところには自分のサイトで積み重ねたai判断をもとに例を出せるようにしたい」

1. **サイトの目的＝「再現性の追求」**。「説明できるようにする」から格上げ（上の「なぜ作ったか」の発見1と同じ線）
2. **投資家モデル（名人）を画面から外す。ファイルは消さず、いつでも復活できる形で。**「いったん無いバージョンで作り直したい」。→ S1/S2（`lib/investors/rulebooks/`・`components/investors/`・出典照合済みのバフェット8ルール）は**資産として残す**が画面からは外れる
3. **「まねる」（`/learn`）のお手本を、著名投資家 → このサイトの AI が積み重ねた判断 に差し替える。** → 出典問題・本人と無関係の但し書き・「5人いるのに1人分しかない」矛盾が**同時に全部消える**。原則11（AIは比較対象であって答えではない）とも初めて完全一致
4. **ブランド色を紺青 → 緑**。作る順番は **①入口（オンボーディング）→ ②まねる → ③ふりかえり**

**MC が確認した事実（2026-09-24）**: 本番 `/api/ai-session/latest` は `tickCount: 98`・`lastTickAt: 2026-09-23T22:27:11Z`・`decisions` 3件（`symbol/name/action/reasoning`）。**お手本の材料は98回分ある**。ただし外部に出しているのは直近3件のみで、「その後どうなったか」が残っているかは未確認（architect が調査中）。保存は `ai_sessions`（`data jsonb` blob・RLS有効ポリシー無し・service-role のみ）

**🔴 未解決の衝突（designer が解く）**: `DESIGN.md` §5・§10 P1 で「ブランドは紺青ひとつ／緑と赤は損益・誤り・元に戻せない操作にだけ」（2026-09-11 決定）。ブランドを緑にすると**緑が「ブランド」と「利益・正しい」の両方**を指し意味が壊れる。オーナーのモックでも既に衝突（ロゴと主ボタンが深緑＋「決めた通りに売った」の丸も緑）

**オーナー提案のモック3枚（2026-09-24 画像で受領）とその評価**:
| 画面 | 強い点 | 🔴 そのまま出せない点 |
|---|---|---|
| ①ふりかえり「あなたのクセが、1つ見えてきた。」 | **この1行がサイトの存在理由そのもの**。「もう一度ためす」CTA は「1回記録して二度と戻らない」への初の答え。よかったところ／気になったところの併置 | **「あなた+8.2%／AI+11.4%／バフェット型+14.0%」は `MARKETING.md`「勝率・利回り・AIの運用成績を成果として掲げない」に違反**、かつ「バフェット型が一番よかった」＝手法の推奨に読める。色だけで緑/橙の丸を区別（形も変える必要）。データ未実装（「決めた期間」は3つの問いに無い・保有日数・過去比較） |
| ②まねる「同じ見方を、自分の会社に当てる」 | 左右対比（見たもの/確かめたこと/やったこと ↔ 同じ/ちがう）が「まねる」を初めて絵にした | 「**いまの値段では買わない、という結論になる**」＝名指し銘柄への結論。任天堂＝**日本株のファンダは常に空**で PER を出せない。「今週のお手本 3/5」は保留中の進捗機構が静かに復活している |
| ③入口「どんな投資が、したい？」 | **説明せず始めさせ「選ぶと、こういうものが出ます」で見せている**。MC のLP案より正しい。→ **これをトップページそのものにする** | **属性による出し分けは legal 設計制約8 に抵触**（全員に同じものを同じ順で）。「投資助言ではありません」は自己断定で `RULES.md`:169 禁止 |

**進行中（2026-09-24 着手）**: architect＝(A)AI判断98回の中身と「その後どうなったか」の有無 (B)投資家モデルを消さずに外す設計と復活手順 (C)再現性を追うのに足りない入力項目 (D)スライス分割 (E)ADR案／designer＝緑のトークン一式（コントラスト実測付き）・`DESIGN.md` §5/§10/P8 改訂案・移行見積り・入口画面の構成仕様

**保留（この作り直しが終わるまで触らない）**: ニュース（EDINET）パック／トップの usefinlit 骨格案（[artifact](https://claude.ai/artifact/LfbDzXQHXaw1bqBGrB3c8v) に3枚。オーナー評価は「しっくりこない」→ ③入口案に置き換え）

### 積み残し（記録のみ・優先順）

00. **トップの表示完了が S2 後に約6秒（1b 測定・load→networkidle）**: MC が本番で1回測った内訳（2026-09-20）＝ TTFB 2.2秒（`/` は prerender・stale 300秒で、5分ごとの再生成に当たった1人目が待つ）＋ load 後のフォント後追い 31ファイル 700KB（`@fontsource-variable/noto-sans-jp` の unicode-range 分割＋**GeistMono 71KB＝DESIGN §5-2「等幅は使わない」なのに読んでいる**）。判断3件の表示は load＋40ms で、S2 の描画が重くした形跡なし。直すなら: GeistMono を `app/layout.tsx` から外す／Noto のサブセット見直し／`/` の再生成間隔。S3 の後

0. **（2026-09-17 architect・範囲外で発見）/simulate の D/E 単位ずれ**: `lib/simulation.ts:118,176` が Yahoo の D/E（%表記）を原値のまま `analyze()` に渡している。09-11 の単位修正は `app/api/signals/[symbol]/route.ts` だけだった → /simulate ではバフェット・グレアム・リンチの「借金が少ない」条件が一度も成り立たない。ルールブックの S2 とは別の小スライスで直す。**追記（別セッション investsim-9e が d80fd4c 後に確認）**: 現在の行は `lib/simulation.ts:176`・`:309`。`dalio.ts:21,26` の `> 2.0` に 78.4 等が入り、/simulate のダリオはほぼ全銘柄で「過剰」。**investsim-9e のトラックで「積み残し29（/simulate の空の財務→偽の様子見）」と一緒に直す案**（S2 の後・オーナー判断）

1. **S2 注釈つきテクニカル図**（オーナーの参照画像の代替）: `AIDecision` に `decidedAt` `techSignals` `technicalsAt` `fundamentalsData` `newsArticles`（AIに渡した3件のみ＋取得件数）を追加。時間軸共有の上下パネルを縦の帯が貫く。旧判断は `memory.ts` の `DecisionRecord` から時刻を復元（symbol+action+price+reasoning 完全一致・1件のときだけ）。**リッチ項目は直近24件に限定**（data-engineer）。designer 仕様は 9/09 の設計に全部ある
2. **S3 ニュースの元記事リンク**: legal-compliance が2回とも利用上限で着手前に停止。**先に法務を通す**（見出し転載の範囲・並置の助言性・リンク先の免責）
3. **S4-1〜3 `evidenceStance`**: strategist 設計済み（3値・理由文なし・`unused` は AI に聞かずサーバーの事実で）。S4-0 のログで打ち切り率を見てから
4. ~~**engine.ts:239-241 の `allowMock` 既定**~~ → **2026-09-17 の architect 調査で決着。行番号は当時のもので、現在生きているのは `engine.ts` 987・1156・1174 の3つだけ**（305・339-341 はスライス A で修正済み）。全9か所を5スライスで塞ぐ計画に統合＝`DECISIONS.md` 2026-09-17。engine の3つは**スライス3**
5. **engine.ts:630,670 が円建て価格を USD 現金から引く**（.T 銘柄）→ architect。W7 は表示を揃えただけで根本は未修正
6. **`generateFullLearning`（engine.ts:586 付近）にも S4-0 と同じ打ち切り全滅の弱点**
7. **`leadingUniqueRun` の近似**（tick 境界を銘柄の重複で推定）→ S2 の `decidedAt` で解消
8. **`GET /api/ai-session` が全項目（343KB）を返す** → 一覧は要約・`[id]` は詳細・decisions はカーソル（data-engineer 案）
9. **C1 単位の全体統一**（プロバイダ層で /100・`investor-presets.ts:70` 200→2.0・`universe_fundamentals` の再取得）→ **オーナー判断**（スクリーニングが再取得まで空になる）
10. `TradingChart.tsx` / `ReferencePanel.tsx` は参照ゼロ → 2ファイルまとめて削除候補。**`TradingChart.tsx` は `app/api/chart/route.ts` の唯一の呼び出し元で、その route の `high/low ?? 0` はフィルタが無く「ヒゲが 0 まで伸びる偽の足」を描きうる**（2026-09-17 architect）→ 2ファイルまとめて**スライス5**で削除（直すのではなく消す）。~~`ReferencePanel.tsx` はその範囲外~~ → **訂正（2026-09-17 architect）: `ReferencePanel.tsx:3` が `import type { Trade } from './TradingChart'` で型を読んでいるので、TradingChart だけ消すと型エラーになる。3ファイル一緒に消す**（ReferencePanel を使っている所は無い。TradeLog.tsx のコメントに名前が出るだけ） → **✅ 2026-09-18 ④で3ファイルとも削除済み**
11. `learning.fundamentalInsights` に「D/E が高くても…」等、単位バグ期の教訓が混ざっている可能性 → scout が目視して注記（自動削除しない）
12. `FundamentalsFigure` の未使用 `full` variant（原則8）
13. **502 の不統一**: `app/api/ai-session/[id]/chart/[symbol]/route.ts:61` は `allowMock:false` の失敗で 500 を返す。2026-09-17 に `/api/stocks/` `/api/signals/` を 502（上流のデータ源が返せなかった）へ揃えたので、ここだけ残っている。原則9違反ではない（`allowMock:false` は済み）ので急がない → スライス5で一緒に → **✅ 2026-09-18 ④で 502＋no-store＋和文に揃えた**
14. **エラー文に生の英語が出る2か所**: `components/MasterSignals.tsx:56-58` が画面に「HTTP 502 — …」と出す／`components/InvestorPanel.tsx:94` が「データ取得エラー: {生の英語}」と出す。**後者は 2026-09-17 の変更で `error` が長いチェーン文（3プロバイダの失敗理由の連結）になったため目立ちやすくなった** → スライス2で `MasterSignals` を触るときに一緒に
15. **「知らない銘柄」と「データ源の障害」を言い分けられる**: `app/stocks/[symbol]/page.tsx:80-82` は両方を並べた文言。`/trade`（`app/trade/page.tsx:283`）は `findStock` の結果で「一覧にありません」と言い分けている。同じサーバーコンポーネント内で `findStock(symbol)` を呼べば同じ分岐が作れる
16. **`tsx` が devDependencies に無い**（`package.json:29-39`）。検査の実行手順は `npx tsx` だが未インストールで、npx キャッシュ頼み。キャッシュが消えるとネット取得が要る → `tsx` を devDependencies に足し `"check": "tsx scripts/..."` を scripts に置くと再現性が上がる
17. **約定価格は描画時点の値で固定される**（`app/stocks/[symbol]/page.tsx:47-48`）。`RealtimeQuote` は `/api/stocks/[symbol]` を再取得して表示を更新するが、`TradeButton price={quote.price}` はサーバー描画時の値のまま。2026-09-17 のスライス1で「架空」は塞がったが「古い」は残る。原則9の外だが、売買記録の正確さには効く
18. 🔴 **財務が「一部だけ」取れたときの偽の様子見が残る**（2026-09-17 スライス2 reviewer W1・**原則9の残りの穴**）: `app/api/signals/[symbol]/route.ts:50` の `hasFundamentals` は「19項目のうち1つでも値があるか」なので、`marketCap` と `week52High` だけ取れた場合（yahoo2 で `financialData` モジュールが無い銘柄＝ETF 等。`lib/market/providers/yahoo2.ts:258-260` は undefined を落として返す）は4人のモデルが走り、`buffett.ts:59`／`graham.ts:72`／`dalio.ts:75`／`lynch.ts:32,71` が「○○基準を満たす指標が不足」の hold を返す＝画面は「◇ 様子見」。**架空の数値は作られないが「本物に見える判断」が残る**。変更前からの挙動でスライス2で悪化はしていないが、`DESIGN.md:628`「見出しに『実データ』を掲げる前に解消」の対象。**直し方**: 名人ごとに「判定に使う項目」を持たせ（例 buffett=`pe,pb,roe,debtToEquity,earningsGrowth`）、その名人の項目が1つも無いときに `undecidable` に入れる。`lynch.ts:32` の「PEG比率のデータなし」のようにモデル自身が「データ無し」を理由文に混ぜている箇所も同時に整理。**`scripts/check-signals-undecidable.ts` に既知の穴として assert 済み**＝スライス5で意図的に赤にして直す
19. **空の財務結果がサーバー内で30分キャッシュされる**（同 reviewer W2）: `lib/market/providers/yahoo2.ts:221-222,258-262` は**空 `{}` の結果もそのまま30分キャッシュ**し（`readCache` が `{}` を真として返す）、`lib/market/index.ts:119` はそれを見て yahoodirect（通常 429）へ落ちる。つまり yahoo2 が一度「成功したが空」を返した銘柄は、CDN とは無関係に**同じサーバーが最大30分「判定できません」を返し続ける**。`yahoodirect.ts:162` の `next: { revalidate: 3600 }` でも1時間残りうる。**直し方**: `yahoo2.ts:261` を `if (Object.keys(data).length > 0) writeCache(key, data)` に
20. **名人が何を材料にするかの二重管理**（同 reviewer S3）: `route.ts:28` の `FUNDAMENTALS_INVESTOR_IDS` と各モデルの引数が別々に真実を持ち、検査は正規表現で `analyze({ fundamentals }: AnalysisInput)` の形を読んでいる。18 の修正で名人ごとの必要項目が要るので、そのとき `types/index.ts:77-85` の `InvestorLogic` に `inputs` を1つ足して `investors` から導出すれば、この集合も正規表現検査も不要になる
21. **`InvestorPanel.tsx:57-70` の取得に `alive` ガードが無い**（同 reviewer S6・変更前から）: 銘柄を素早く切り替えると古い応答が勝ち、見出しの銘柄と判定が食い違う。`:61` は `encodeURIComponent` も無い。どちらも `MasterSignals.tsx:81,83,90` には入っている
22. **hold の札の文言が食い違う**（同 reviewer S7・変更前から）: `InvestorPanel.tsx:16`「＝ 保有」／`MasterSignals.tsx:25`「◇ 様子見」。**「保有」は何も持っていない利用者に「持て」と読める**ので誤解を招く → 「◇ 様子見」に統一
23. **検査の約11件が「ソースの文面一致」**（同 reviewer S1）: `scripts/check-signals-undecidable.ts:131-136,219-232`。無害な書き換えで赤になる一方、動作の保証にはならない。内訳は静的13＋振る舞い28＋画面11＝52 で**振る舞い28件は本物**。文面一致は「文面の検査」と明記するか3〜4件に絞る
24. 🔴🔴 **既存セッションの `benchmarkStart` が架空のまま、これから先も効き続ける**（2026-09-17 スライス3 reviewer W2・**スライスB と同種＝書き換えず注記**）: `benchmarkStart` は `engine.ts:986-993` の `startSession` で一度決まるだけで**再取得の経路が無い**（`:1035` の正規化も `undefined→null` のみ）。スライス3より前に乱数の SPY で始まったセッションは、**今後の全 tick で「実データの SPY − 乱数の起点」を `benchmarkPct` として計算**し、`app/watch/client.tsx:921-950` の「SPYリターン」と `components/EquityChart.tsx:59-73` の SPY 線に出し続ける。**ローカルの `data/sessions.json` は2件とも真っ黒**（2026-05-28 開始・`benchmarkStart` 567.8 と 568.37。mock の SPY 種値は `providers/mock.ts:104` の 568.4・sigma 0.010＝帯 565.56〜571.24 のど真ん中）。**本物の SPY は 2026-09-17 実測で 754.05** なので、この起点のままだと「S&P500 は +32% 上昇」という比較が出続ける。**本番（Supabase）は未確認**＝MC が本番読み取りを試みたが自動モードの制限で拒否された（オーナーの許可が要る）。**直し方**: `changeBasis`（`engine.ts:218-220,:1028`）と同じ型で `benchmarkBasis?: 'real-v1'` を `startSession` で付け、印の無いセッションでは `client.tsx:950` と `EquityChart` の SPY 線に「この比較の起点は実データと確認できません」の注記を出す。**値による判別（568 前後）は実際の SPY がその帯に入り得るので使わない**
25. **「評価額の株価取得に失敗N銘柄」の note が利用者に届かない**（同 reviewer W3）: note の生成と置き場（`engine.ts:1209-1210` → `ticks[].stages` の trade 段）は正しく `replay-model.ts:1044-1052` の `stageMs()` が `rec(s.ms, s.note)` で拾うところまで合っているが、**段7「売買」は `trades.length > 0` のときしか replay に積まれず**（約定0件の回＝大半で消える）、積まれても `ReplayStages.tsx:724-745,782-783` の `Trades` 部品と見出しは `st.ms.value` だけを描き `st.ms.note` を一度も出さない。加えて `TICK_RECORD_LIMIT = 12` に対し `equityHistory` は 5000 点なので、**13 tick 後には「取得単価で代用した点」を見分ける手段が無くなる**。**直し方**: `equityHistory` の点に任意項目 `valuationFallbacks?: number` を足し、資産曲線でその点に印を付ける。段7の表示条件を `trades.length > 0 || note あり` に広げる。※オーナーは 2026-09-17 に「/watch の成績の横に『うち N 銘柄は取得単価で計算』と1行添える」を承認済み（判断②）＝この項目と同じ話
26. **SPY が一時的に取れないと、そのセッションは一生ベンチマーク無し**（同 reviewer S3）: `engine.ts:986-993`。原則9 上は正しい挙動だが、画面は「N/A」とだけ出て理由が無い（`client.tsx:950`）。「最初に取れた tick の値を起点にして印と時刻を残す」か「N/A の理由を表示する」かを architect で決める
27. **分析対象が0銘柄でも Claude を呼ぶ**（同 reviewer S4・builder も独立に指摘）: `engine.ts:1103,:536-` に `stockData.length === 0` の早期 return が無い。実データ全滅の回でも AI 呼び出し1回ぶんの費用がかかり、返事は必ず「判断0件」。**費用より、最大40秒の枠（cron 50秒）を無意味に使うほうが痛い**。`decisions: []` と note「分析対象0件のため AI を呼ばず」を返す1分岐で足りる
28. **`buildStockContext` が quote 失敗時も `fetchNews` を並列で投げる**（同 reviewer S5）: `engine.ts:340-345` の `Promise.all`。全滅時に無駄な Yahoo 呼び出しが保有銘柄数ぶん出る。データの正しさには影響なし。`allSettled` の後で news を取るか、quote を先に await するかの2択
29. 🔴 **`/simulate` にも「財務が取れないと4人が様子見と嘘をつく」穴がある**（2026-09-17 スライス4 reviewer W2・**18 と同じ穴の別の入口**）: `/api/signals` はスライス2で `Object.values(f).some(v => v != null)` の門を付けたが、`lib/simulation.ts` には無い。`buffett.ts:12`（graham/dalio/lynch も `:12`）は `!fundamentals` しか見ず `{}` を素通りし、スコア0で hold を返す。`fundamentalsMap[sym]` は `Object.fromEntries` で全銘柄に必ず入るので「財務データを取得中です」の分岐は `/simulate` から到達不能。結果、**Yahoo の財務モジュールだけ落ちている日は、バフェット/リンチ/グレアム/ダリオの `/simulate` が「最終資産＝初期資本・取引0件・勝率0%」を戦略の判断として表示**し、`app/simulate/page.tsx:320` は「このユニバースでは買いシグナルが発生しませんでした」と言う（スライス4より前は模擬財務で架空の買いが出ていたので改善ではある）。**直し方（18 と一緒に）**: 財務が全項目 null の銘柄を数えて `SimResult` に載せ、`page.tsx:320` を「財務データを取得できず判定できなかった銘柄が N 件」に切り替える。財務系4人で全銘柄が null なら「財務データを取得できませんでした」で止める
30. **`/simulate` の検査が文字列一致だけで、`runSimulation` を実際に呼んでいない**（同 reviewer S1）: `scripts/check-previous-close.ts:384-399`。スライス4の「通常時の結果が修正前と同一」「3銘柄だけ取れないと17銘柄で走る」の証拠（md5 一致・JSON 完全一致）は builder のセッション（scratchpad の `engine-compare.ts`）にしか無く、repo から再検証できない。**直し方**: `scripts/check-signals-undecidable.ts:15,93-96` の流儀（`Module._load` で `@/lib/market` を差し替え、本物の関数を呼ぶ）で `check-simulate-no-mock.ts` を作り、(a) 全滅→和文で throw (b) 20中3失敗→`stockResults.length === 17` と `excludedSymbols` 3件 (c) 決定的な日足→結果 JSON のスナップショット一致、を assert
31. **`/simulate` の日付の対応付けが「割合」で、日付で揃えていない**（同 reviewer S4・変更前から）: `lib/simulation.ts:153,192,223,248` の `cutoff = floor(symBars.length * pct)`。11本を超えたが参照銘柄より本数が少ない銘柄（取得元が途中までしか返さなかった日・上場直後）は、**実データだが別の日の価格で売買される**。`time` による対応付けに
32. **`/api/simulate` の想定外の例外が英語のまま画面の見出しに出る**（同 reviewer S5・builder 範囲外1と同件）: `app/api/simulate/route.ts:36` の catch はモデル内部の TypeError 等の英語もそのまま `error` に載せ、`page.tsx:107` がそれを見出しに出す。既定文 `'Simulation failed'` と `Unknown investor: …` も英語。route で和文の固定文にし、原文は `console.error` へ（スライス1 W1 と同じ流儀）。502 化も `/api/signals` に揃えて
33. **`/simulate` の結果表示が DESIGN 移行前のまま**（スライス4 builder 報告）: 損益・札の色が `text-green-700`・`bg-red-50` の直書き、`rounded-xl`、`MiniChart` が暗色テーマの固定色（`#94a3b8`・`#1e293b`）で `components/chartTheme.ts` を使っていない（DESIGN §6-14）。ナビ外の補助機能なので優先度は低い
34. **開発サーバーで `yahoo2.ts` のメモリキャッシュが効いていない可能性**（スライス4 builder 観測・確度低）: 2秒差の2回目も 4.7秒かかり結果が動いた（HISTORY は5分キャッシュのはず）。Turbopack のモジュール分離か、yahoo2 が失敗して無キャッシュの yahoodirect に落ちたか。本番挙動は未確認 → data-engineer の調査候補
35. **決算データの空の結果が1時間残る**（2026-09-17 architect・範囲外で発見）: `lib/market/providers/yahoo2.ts:481` の `getEarnings` は、2つの取得が両方失敗した空の結果を1時間キャッシュし、earnings の route でも CDN に1時間保存される。画面は「取得できませんでした」と正直に出すので、害は古い表示が残ることだけ。積み残し19（空の財務の30分キャッシュ）と同じ形
36. **決算書の欠けた結果が24時間残る**（同上）: `yahoo2.ts:344-351` 付近で、3つの取得の一部が一時的に失敗しても、その欠けた結果を24時間キャッシュする
37. **銘柄検索とニュースの空の結果を10分覚える**（2026-09-18 ①の builder 報告）: `yahoo2.ts:285`（`yf2Search`）・`:313`（`yf2GetNews`）が空配列 `[]` を10分キャッシュし、「本当に0件」と「取りこぼし」が区別できない。重要度は低め。35・36 と一緒に「取れなかった結果を覚えない」の横展開として扱う
38. **一部だけ取れた財務も30分キャッシュされる**（2026-09-18 ① MC レビュー）: ①で「空は覚えない」にしたが、`marketCap` だけのような**一部だけの結果は覚える**（受け取る側 `index.ts:119` の条件と揃えた結果で、①より前から同じ挙動＝今回の変更で悪化はしていない）。ただし**積み残し18（財務が一部だけのとき4人が「様子見」と本物に見える判断を返す）と組み合わさると、その判定が30分続く**。18 を直すときに「一部だけの結果を覚えてよいか」も一緒に決めること
39. **セッション id が同じミリ秒で衝突しうる**（2026-09-18 ② builder 報告）: `lib/ai-trader/engine.ts` の `startSession` は id を `session_${Date.now()}` で作るので、同じミリ秒に2回呼ぶと同じ id になり、保存で前のセッションが上書きされる（検査で3回連続で呼んで実際に衝突した）。作成は運営者だけ（`app/api/ai-session/route.ts` の POST）なので実害は低いが、連打で起こりうる。`crypto.randomUUID()` の一部を足すなどで直せる
40. **SPY を1回の tick で2回問い合わせている**（同上）: `lib/ai-trader/universe.ts:18` の `UNIVERSE` に SPY が入っているため、候補の走査で1回、ベンチマークの比較点で1回取りに行く。取得元のキャッシュでほぼ実害は無い
41. **ファイル store が読み取り失敗を「記録なし」にする**（2026-09-18 軽い API の reviewer W1）: `lib/ai-trader/store.ts:14-23` の `loadFileStore` は `data/sessions.json` の読み取り失敗・JSON 破損を `catch { return new Map() }` で握りつぶすので、`listSessions()` は例外を投げずに `[]` を返す。すると `/api/ai-session/latest` は「記録なし（200）」を60秒キャッシュで返し、トップは「まだ記録がありません」と出す。**踏むのは Supabase の環境変数が無いとき（ローカル開発、または本番で環境変数が抜けたとき）だけ**で、通常の本番（Supabase 経路）は失敗を必ず throw する。直し方: 「ファイルが無い→空／ファイルはあるが読めない・壊れている→throw」に分ける
42. 🟡 **旧記録の「AI の返事が打ち切られ」が事実と違う回がある**（2026-09-18 ③ builder 調査・**オーナー判断待ち**）: 再生画面は `stopReason:'empty'` の回に「AI の返事が打ち切られ」と出すが、`engine.ts` の `askClaude` で `'empty'` になるのは (i) 返事から判断を1件も取り出せない（`raw.length === 0`）と (ii) 取り出したが分析対象に無い銘柄ばかりで0件（`returned === 0`）の2か所で、(i) の原因は「材料0件で呼んだ（AI は `[]` を返す）」「本当に上限で打ち切られた（max_tokens）」「書式崩れ・JSON でない返事」のどれもありうる。**画面の文が事実に合うのは max_tokens の打ち切りのときだけ**。③で今後の「材料0件」の回は `'skipped'` になり正しく出るが、**過去の記録は変わらない**。見分ける手掛かりは記録の中にある: `ai.decisionsExpected === 0` なら材料0件で呼んだ回、段 'ai' の note の `stop=max_tokens` なら本当の打ち切り、`stop=end_turn`／`stop=cli` なら打ち切りではない。直すなら段6の文をこの2つで分ける（**保存値は書き換えず、表示の文だけ変える**＝9/16 スライスB と同じ考え方）。本番で何件が該当するかは未確認（手元の `data/sessions.json` は 8/31 のもので ticks 無し） → **2026-09-18 に表示の文を出し分けて解消（DECISIONS 2026-09-18「旧記録の『AI の返事が打ち切られ』を…」）**
43. **再生画面に英語や不自然な文が残る箇所**（2026-09-18 ③b builder・MC レビュー）: (a) `components/watch/replay/ReplayStages.tsx` の `stopReasonLabel` は timeout／error／max_tokens のラベルが括弧の英語つき（`（timeout）` など）のまま（③b は「`'empty'` 以外の表示を1文字も変えない」決まりで据え置き）。(b) CLI 経路の回は段5「モデル」行に `cli` と英語で出る（`TickAI.model:'cli'`）。(c) `decisionsExpected===0` の旧記録は段5の見出しが「0銘柄分の材料をまとめて、1回で AI に渡す」と出る（事実だが不自然）。(d) 「対象外の銘柄ばかり（`returned===0`）」かつ `stop=max_tokens` のまれな回に「判断を1件も読めなかった」と出る（実際は読めたが対象外）。(e) 根本: `TickAI` に元の stop_reason の構造化項目が無く、note の文字列だけが手掛かり → engine で `TickAI.replyStopReason` を足せば note の解析が要らなくなる（engine の動作変更）。直すときは `scripts/check-replay-model.ts` J節の `BASELINE_COMMIT`（7979c39）の更新が要る（意図して表示を変えると J節が赤くなる設計）

### 🔴 調査が要る問題（2026-09-09〜10 に実データで発見）

- **✅ 2026-09-15 00:33 JST 確認: 本番に過程の記録（ticks）が入った**。GitHub Actions の auto-tick は 9/14 に3回とも success（19:34Z・20:57Z・22:44Z。予定時刻から数時間遅れて実行）。本番 `/api/ai-session`（1回だけ取得、426KB・2.3秒、`scratchpad/ai-session-0915.json` に保存）で tickCount 74→77、`ticks` 3件。各回の段の所要: 候補 0.8〜1.0秒・材料 0.3〜0.4秒・知識 0.1秒・**AI 21.9〜24.4秒**・売買 0.2秒。universe 40/40 取得。contexts に MA20・RSI の数値あり。→ 再生画面は 9/14 の回から「記録から」の数字で動く。
- **🔴 同じ記録で発見: AI の返事が3回とも上限で打ち切り**（`ai.stopReason: max_tokens`、出力 2,500/2,500 トークン、返事 3,568〜3,674 文字）。**判断の抜け: 7/9、6/8、8/8**。過去の「72回中42回が判断0件」の原因もこれとほぼ確定。単純に上限を上げると出力速度（約110トークン/秒）から 4,000 トークンで約36秒となり、AI の打ち切り 35秒・cron の 50秒枠にぶつかる → **architect 設計（9/15）: 推奨は S4-1＝(b) 数字の再掲を削る・字数の上限・1件1行の JSON（項目名は変えず過去記録と読み取りは互換）＋(a) `DECISION_MAX_TOKENS` 2,500→3,500・AI の打ち切り 35→40秒（cron 50秒枠: 前段約2秒＋AI 最大40秒＋失敗時の保存5秒＝47秒）**。原因: 1判断 約310〜385トークン、9銘柄で約2,800〜3,500必要。長い理由は字数の上限が無く「FCF・営業利益率」などを判断理由とファンダの文で二重に書き、さらに `engine.ts:677` が数値表を後ろに付けて三重。却下: (c) 2回に分けて並列（2つの AI が同じ現金で二重に買いうる・記録形式が変わる）、(d) 候補 4→3（8銘柄でも切れている・保有は減らせない）。(e) ストリーミング救出は ai.ms>33秒 か timeout が出たら次のスライス。変更: `engine.ts` 576〜594行（出力形式の指示）・482行の注釈、`ai-config.ts`、`ReplayStages.tsx:128`（timeout 表示から秒数を外す）、`scripts/check-decision-parse.ts`。**A の出荷後に着手**。合格条件: 本番の3回で `stopReason:end_turn`・`decisionsReturned==decisionsExpected`・`ms<33000`、`outputTokens÷decisionsReturned` を前後比較。費用 最大 約+0.75円/回。**9/15 オーナー承認（4点とも推奨案）: 数字の繰り返しを削ってよい／費用増（最大 約0.75円/回・月約50円）よい／「今すぐ判断」の待ちが最大40秒でよい／A の公開後に S4-1 を進める**。
- **A（前日比の修正）は 9/15〜16 に実装完了・未コミット**。実測: 新計算と quote の基準が **40/40 一致**（AAPL +1.75%・7203.T −0.20%・SPY +0.85%）、変化率は 38/40 が ±0.01pt 以内（差の2件は東証の取引時間中の数秒の値動き）。**上位4は新 COIN・9984.T・INTC・ADBE／旧 ORCL・NVDA・META・BAC で重なり0**（＝これまでの候補選びは誤った基準だった）。`check-*.ts` 29本 PASS（check-previous-close 78件・check-markets 80件）、tsc 0・build 成功。**reviewer「出荷可」**（warning: `engine.ts` 983・1152・1170 の allowMock 既定 true は今回の範囲外だが原則9の観点で次スライス候補／suggestion: yahoo2 の change と changePercent のフォールバックを揃える・DECISIONS の影響ファイルから ReplayStages を外す（訂正済み）・yahoo2 経路は静的検査のみ）。**→ 9/16 オーナー承認で A をコミット `9015cf1`・公開済み（GitHub commit status「Deployment has completed」01:03Z）。今夜の自動判断から正しい前日比で候補を選ぶ。** **S4-1（打ち切り対策）は 9/16 実装完了・未コミット**: `ai-config.ts` を 3,500トークン・40秒に（cron 50秒枠の内訳 2＋40＋5＝47秒を注釈に）、プロンプトの【返し方】に字数上限（reasoning 80字・fundSignal 60字・techSignal/newsInfluence 各50字）と「数値の再掲禁止」（ファンダと価格はコードが後ろに一覧を付けるため。techSignal だけ RSI か移動平均を1つ可）を追加、項目名・順序・判断基準は不変。`ReplayStages.tsx:130` の打ち切り表示から秒数を外す（過去の回は35秒時代）。`check-decision-parse` 14→24 PASS・`check-*.ts` 29本 PASS・tsc 0・build 成功。**見積り: 1判断 約310〜385→約238トークン（約3割減）、9銘柄で約2,150＝上限の6割・所要 約19〜22秒**。出力の実測はローカルに API キーが無く未実施 → **本番の次の3回で `stopReason:end_turn`・`decisionsReturned==decisionsExpected`・`ms<33,000` を確認**。**reviewer「出荷可」**（critical/warning 0。時間の内訳 47秒 < cron 50秒 < maxDuration 60秒、手動 tick も同枠、`auto.ts` のロック5分と無関係。`ReplayStages.tsx:635` の「今の設定」は定数参照で 128行の秒数除去と矛盾なし）。**suggestion 2件（次の engine 触りのスライスで対応）**: (1) `engine.ts:33,103` に 2026-07-30 当時の「35秒・合計45秒」の見積りが残り、40秒化後の 47秒と食い違って読める → 「現在の内訳は ai-config.ts 参照」と1行添える。(2) `engine.ts:680` の `technicals: r.techSignal ?? sd.technicals` は AI の一文が計算済みの指標文を丸ごと置き換える（既存挙動）。techSignal に50字上限を入れたことで、数値なしの一文が返ると画面から RSI・移動平均の実測値が消える場合が増えうる → fundamentals と同じ「AI の文 | 計算値」の併記に寄せるか検討（原則11）。→ **9/16 オーナー承認でコミット `e78859f`・公開済み（GitHub commit status「Deployment has completed」06:54Z）**。→ **B（過去記録の注記）は 9/16 実装完了・未コミット**（印の無い記録にだけ、段1の変化率の行の直後と判断カードの変化率の下に1行注記。0.00% には「取得できなかった可能性」も。保存値は書き換えない）。検査 112→（本番複製つき）120 PASS、本番複製は回35・印なし35＝全回に注記、画面は 1280/390 で注記8件・12px・横はみ出し0・console error 0。**reviewer「出荷可」**（warning: 印の照合が ±60秒の窓だけで、同じ銘柄が120秒以内に2回判断されると2つの回に一致しうる → 最も近い1件を選ぶ形に／suggestion: `DECIDED_AT_TOLERANCE_MS` のコメントが実値60秒と食い違う・段1の注記を「変化率が1つでも表示されている回」に限定）→ 3点を修正（印の照合を「最も近い回だけが採る」に、許容幅は実測（判断時刻のずれ2ms以内・同銘柄の最短間隔33秒）にもとづき60秒→5秒、数字が1つも出ていない回には注記を出さない）。検査 122件（本番複製つき130件）PASS、旧ロジックに戻すと新設2件が FAIL することも確認。**9/16 オーナー承認でコミット `3b736e4`・公開済み（GitHub commit status「Deployment has completed」07:55Z）**。**【修正前の基準値・2026-09-16 15:35Z に本番から1回取得】** tickCount 80・`ticks` 6件。9/15 の3回（18:26Z・20:17Z・22:26Z、いずれも修正公開前のコード `40dde63`）は**3回とも `stopReason: max_tokens`・出力 2,500/2,500**で、判断は **7/9・5/9・7/9** と欠けていた（所要 27.0〜28.3秒）。`changeBasis` はどの tick・判断にも無し＝全部が旧基準。候補は COIN・9984.T・ORCL・NFLX など。universe は 40/40 取得。保存先: `scratchpad/ai-session-0916.json`。**9/16 の auto-tick はまだ実行されていない**（GitHub Actions の定時実行は数時間ずれることがあり、9/14 は予定 14:37Z → 実際 19:34Z、9/15 は 18:26Z 開始）。**次の tick の後に本番へ1回だけアクセスして確認する項目**: ai.stopReason が end_turn か、decisionsReturned == decisionsExpected か、ai.ms < 33,000 か、outputTokens ÷ decisionsReturned が旧（約310〜385）からどれだけ減ったか、候補の顔ぶれ（新しい前日比で選ばれているか）、universe[].ok:false の出方、changeBasis:'prev-close-v1' が付いているか。**公開後の確認（1回だけ本番へ）**: 新しい候補の顔ぶれ、`ticks[].universe` の `ok:false` の出方、`changeBasis:'prev-close-v1'` の有無、`ai.stopReason`。**9/16 オーナー承認で /learn の3本（`401ec4a`・`ea6d409`・`6b218fd`）を公開**（比較ページ https://claude.ai/code/artifact/f3286a12-7133-4d0e-9fe0-af720895d8d1 ）。
- **A の申し送り（MC 判断・未着手）**: `engine.ts` 983（開始時の SPY）・1149（評価額）・1167（ベンチマーク）は `allowMock` 既定 true のまま／前日比が1銘柄も取れず保有も無い回は分析0件のまま AI を呼ぶ（費用だけかかる。飛ばすか要設計）／出来高はまだ `?? 0`・`|| 0`。
- **B（過去記録の注記）の材料**: `changeBasis` が無い記録は旧基準。quote で取れた回は正しく、予備経路に落ちた回は数日分でも後から区別できない。旧 `?? 0`・`|| 0` のため「0.00%」は実は取得失敗の可能性、旧 tick の `universe` は乱数だった可能性。注記の候補箇所は DecisionCard の「当日」の横・`ReplayStages.tsx:293`・335〜337（ProcessReplay 側で印を渡す変更が要る）。S4-0 の却下 (a)「実測なしに上限を上げない」は、実測がそろったので見直す。
- **⚠️ 前日比の修正（A）の builder は 9/14 に作業を進めた後で停止**（開始直後ではなかった。`lib/market/previous-close.ts`・`scripts/check-previous-close.ts` 新規、providers 3つ・`app/api/markets/route.ts`・`types/index.ts`・`engine.ts`・`tick-record.ts`・`lib/report/prompt.ts`・`DecisionCard.tsx`・`RealtimeQuote.tsx`・`app/trade/page.tsx` が変更済み・未コミット）。MC が一度「ファイルは変わっていない」と誤って伝えたが、すぐ訂正し「今の状態から続ける・上書きしない」で再開中。

- **🔴 2026-09-14 data-engineer 調査: 個別銘柄の前日比のずれは実在**。AAPL（9/11 引け後）の本当の前日比 +1.75%（326.57→332.27）に対し、`lib/market/providers/yahoodirect.ts:108-115`（基準 `chartPreviousClose`＝9/3 の終値）は +1.24%、`yahoo2.ts` の予備経路 108-118（7日前から取得）は +3.84%。`yahoo2` の本経路 `quote()` 145-155 は `regularMarketChangePercent` で正しいが、本番の Vercel では弾かれやすく予備経路に落ちた回が混ざると推測。`twelvedata.ts:91` は正しい。**影響**: 候補選び `engine.ts:296-313`（画面は「当日の変化率が大きい上位4」`ReplayStages.tsx:346`）、AI への前日比 `engine.ts:549`・`lib/report/prompt.ts:305`、記録 `engine.ts:672`（AIDecision.change）・301（TickRecord.universe）、画面 `DecisionCard.tsx:105-106`・`RealtimeQuote.tsx:43-55`・`app/trade/page.tsx:309-311`・`ReplayStages.tsx:293,335-337`。**原則9**: `engine.ts:296,343` は allowMock 既定 true で、取得元が全部失敗すると `mock.ts:272` の乱数の変化率で候補を選ぶ／`yahoodirect.ts:112-113`・`yahoo2.ts:115,118,150,151`・`twelvedata.ts:90-92`・`engine.ts:671-672` が 0 や価格で埋める。**計画**: A 取得の修正（`app/api/markets/route.ts` の `previousClose()` を `lib/market/previous-close.ts` の純関数に移し全経路で共用、yahoo2 本経路は `regularMarketChangePercent`→`regularMarketPreviousClose`→null、予備経路は14日取得、`types/index.ts:6` の change/changePercent を `number|null`、null は候補の順位から外す・AI に「前日比: 取得できず」・画面は「—」、`engine.ts:296,343` を allowMock:false、新しい AIDecision/TickRecord に `changeBasis` の印）→ B 過去記録の注記（書き換えず、印の無い記録に「計算の不具合で最大約5営業日分の変化の可能性」）。**9/14 オーナー承認（4点とも推奨案）: 候補は当日の値動き／過去の記録は書き換えず注記／全部失敗した回は偽の値を使わず候補を減らす／A→レビュー→B の計画で進める** → A を Opus の builder に依頼中（本番アクセス禁止・Yahoo は5回まで）。決定は DECISIONS.md 2026-09-14 に記載。同時に 3c-2（/learn 結果部分）は実装完了（Playwright 87 PASS・3c-1 の 110 PASS 再実行）、**reviewer「出荷可」**（warning: DECISIONS の rounded-full の説明を「成立/参加条件なし/不成立の3状態で同じ札の形」に訂正／`scripts/verify-learn-3c1.mjs` がエラー検出に旧クラス `div.bg-red-50` を使っていて、3c-2 でエラー表示が `role="alert"`＋`bg-danger-tint` になったため今後エラー経路では「時間切れ」で FAIL する → **積み残し: 3c-1 検証スクリプトのロケータを `[role="alert"]` に更新**。suggestion: 結果の見出し `text-xl`→`text-body font-semibold` の階層を designer が最終確認／詳細の帯どうしの間隔 `space-y-6`（24px、§6-6 は 8px）の扱いを 3d で決める）。3c-2 は DECISIONS の訂正後にコミット `ea6d409`。**3c-3（実測カード）も 9/15 実装完了**（Playwright 89 PASS・AI 生成 0回、reviewer 確認中・未コミット）→ **/learn の囲い撤去3本の実装がそろった**。3c-3 のレビュー後にコミット → /learn の変更前後の比較写真 → オーナー承認 → 公開（3c-1 `401ec4a`・3c-2 `ea6d409`・3c-3）。**3c-3 は reviewer「出荷可」**（suggestion: `components/analyze/ExecutionPlanCard.tsx:54` の `ruleDescription` に `font-medium`＝太さ500 が残る。MetricStrip には無い形）。**3d の積み残し**: /learn の表に残る `font-mono`・`font-medium`（§5-2 違反、MetricStrip・ExecutionPlanCard の実測表と往復一覧・`ExecutionPlanCard.tsx:54`・「実行した条件」）を一括で直す／画面検証スクリプトは `next dev` だと開発用ツールの影で「右端の色」が誤 FAIL するので、本番ビルドで測るか開発用ツールを隠す

- **🔴🔴🔴 2026-09-14 10:09 UTC〜 本番の全パスが 403「Vercel Security Checkpoint」（`X-Vercel-Mitigated: challenge`）**。/、/watch、/api/ai-session、/api/markets、/api/cron/tick すべて。ヘッドレス Edge は「ブラウザの確認に失敗しました コード 21」、別ネットワーク（WebFetch）からも 403。**公開自体は成功**（GitHub commit status: Vercel success「Deployment has completed」09:58:34Z、`6216ed2`）。経緯: 07:58Z は API 取得可、09:45Z ごろ Playwright で本番 /watch を開けた、09:52Z〜 MC が公開完了の確認で本番 /watch を15秒ごとに10分ポーリング → 10:09Z に 403。原因は未確定（MC のポーリングによる自動緩和／Attack Challenge Mode／Bot Protection のどれか）。**影響の懸念: GitHub Actions の auto-tick（次は 14:37Z＝23:37 JST、`curl -f`）が 403 で失敗すると ticks が記録されない**（直近の auto-tick は 9/11 まで全部 success）。**オーナーのいつものブラウザでは普通に開ける**（人の閲覧は可）。researcher 調査（Vercel 公式）: 症状は **Attack Challenge Mode（Firewall → Bot Management → Attack Mode）**が有効なときと一致。Attack Mode 中は Firewall のカスタム Bypass ルールより Attack Mode が優先され**効かない**（vercel/community Discussion #7221）。**Vercel Cron Jobs（vercel.json）は自アカウント内の内部リクエストとして素通し、GitHub Actions のような外部 cron は止められる**。Hobby は Custom Rules 3個まで。恒久策の候補: Attack Mode を使わず、守りたい画面パスだけに Challenge のカスタムルールを置き `/api/*` は対象外、または cron を Vercel Cron Jobs に移す（Hobby の cron 回数制限に注意・未確認）。**オーナー確認（9/14）: Attack Mode はオフ（Enable 表示）、Bot Protection は Off か Log、Firewall の Overview に DDoS／Mitigation の記録あり → 原因は Vercel の DDoS 自動緩和（System Mitigation）**。時刻からみて MC の本番への連続アクセス（09:45 の Playwright、09:52〜10:02 の15秒ごとのポーリング、10:09 以降の確認）が引き金になった可能性が高い。自動緩和は通常一定時間で解除される。**9/14 11:00Z ごろのオーナー確認でも Overview の Mitigation は「続いている（Active）」**、Pause のボタンは見当たらず。**今夜 14:37Z（23:37 JST）の auto-tick は 403 で失敗する可能性がある**（壊れるものは無く、ticks が1回分入らないだけ）。**取り戻し方: 緩和が解けた後、GitHub の Actions → auto-tick → 「Run workflow」（workflow_dispatch）で手動実行**（オーナーの操作。MC は gh が無く実行できない）。解けたかの確認は MC が本番へ**1回だけ**アクセスして行う（連続アクセス禁止）。**→ 9/14 11:42Z の1回のアクセスで `/api/ai-session` が HTTP 200・`X-Vercel-Mitigated` なし＝解除を確認**（作動 10:09Z ごろ〜解除 11:42Z までの間）。今夜 14:37Z の auto-tick は通常どおり動く見込み。14:37Z 以降に1回だけ `/api/ai-session` の `tickCount`（74 のまま？）と `ticks[0]` を確認すること。**以後 MC は本番へ連続アクセスしない**（公開完了は GitHub の commit status で確認）。**教訓: 本番へのポーリングは15秒間隔でも避ける。公開完了は GitHub の commit status（`api.github.com/repos/.../commits/<sha>/status`）で確かめる**

- **🔴🔴 2026-09-14 MC 発見・原則9違反（本番で表示中）: 「いまの相場」が架空の固定値**。本番の `GET /api/markets` が `S&P 500 5428 / NASDAQ 17397 / ダウ 39308 / VIX 18.5 / 10年債 4.28、change・changePercent すべて 0` を返しており、これは `app/api/markets/route.ts` 17〜21行に直書きされた値。同じ時刻に開発版（:3000）は本物（S&P 7,656.98 −1.17% 等）を返す＝**Vercel のサーバーからの指数の取得が失敗し、黙って固定値に切り替わっている**と推定。さらに `buffettIndicator`（value 192.5・marketCap 56200・gdp 29200・「著しく割高」）は本番・開発版とも同じ固定値。/watch の冒頭（「いまの相場」の帯）とトップに実データのように表示されている。**原因（route.ts を MC が読んで確認）**: `fetchIndex` は Yahoo の chart API を直接叩き、失敗すると `catch` で `FALLBACKS[symbol]` を**印なしで**返す（45行）。バフェット指標は `^W5000` の価格を「時価総額（十億ドル）」とみなし、GDP は `29200`（2024年）を直書き（55行）。`^W5000` の取得も失敗して固定値 56200 になるため、開発版でも常に 192.5%。**比較写真の「変更後」に本物の指数が写っているのは開発版で取得に成功しているだけで、公開しても本番は固定値のまま**。→ 直し方の候補: 取得失敗時は固定値を返さず「取得できませんでした」（DESIGN §6-12・原則9）、バフェット指標は出どころと時点を示すか、実データが無いなら出さない。「著しく割高」の文言は legal-compliance の指摘（RULES §4）もある。**→ 9/14 修正・公開済み（`40dde63`、GitHub commit status「Deployment has completed」11:17Z）。同日 3c-1（/learn 設定部分）もコミット `401ec4a`（未公開）、3c-2（結果部分）を builder に依頼、`lib/market/providers` の約5営業日ずれの疑いを data-engineer が調査中、HISTORY.md 第13章を追記**。**9/14 オーナー決定:「取れない時は『取得できず』と出す」**（固定値を削除し失敗は `ok:false`・null、成功分に時点、バフェット指標は本物の時価総額・GDP を取る仕組みが無いのでいったん表示をやめる。本番でも取れるようにする調査はその後）→ Opus の builder に依頼中（/learn の builder とビルドが衝突しないよう、tsc と `scripts/check-markets.ts` だけで検証。画面の確認とビルドは MC が後でまとめて。DECISIONS.md は MC が書く）。同じ日に比較ページ https://claude.ai/code/artifact/209b0ebb-d6b4-4c2d-90e4-45e7fc97eb96 を見たオーナーが /watch の変更を「今すぐ公開する」と承認（人間ゲート②）

- **日本株（`.T`）の時価総額・FCF に `$` を付けて保存している**（`engine.ts:308-309`）。Yahoo の値は円建てのはず。原則10（通貨は実単位）に触れる。過去の判断文字列に `$` 表記が残る
- **D/E が「49倍」と保存されている銘柄がある**。Yahoo の debtToEquity は%表記らしく、倍率としてそのまま保存している疑い。AI に渡していた数字の単位が誤っていた可能性 → data-engineer に確認
- **390px で NavBar の損益表示（`+$18,298.82 (+18.30%)`・`whitespace-nowrap`）がページ本体を 455px に広げている**。`2bd216a` と同種。`sm:` 以上でのみ表示か `overflow-x-auto` で1行で直る
- **chart API が `getHistory(symbol, '3mo')` のため MA50 は右端 ~13本分しか描けない**。`6mo` に広げれば解消
- `TradingChart.tsx` / `ReferencePanel.tsx` は使用ゼロ。削除するなら2ファイルまとめて別スライス

- **最新tick(#67)が、分析銘柄を選ぶところまで進んだのに AIの判断を1件も記録していない。** engine は「対象を選ぶ→保存→AIに問う」の順なので、AI呼び出しが空を返した回にこうなる。本番でも起きているか Vercel のログで確認が要る。ローカルは API キー無しで CLI フォールバックのため再現条件が違う
- `AIDecision` に時刻が無く tick 境界が記録されていない。`tickId` / `decidedAt` を持たせるスライスを検討
- **2026-09-11 本番API実測: 72回のうち42回は判断の記録が0件**（`equityHistory` と `tickCount` にだけ痕跡）。`askClaude` の API タイムアウトは捕まえておらず、`runTick` 全体が例外で止まって保存に届かない回もある（`engine.ts` 397-512・932。Explore 調査）→ architect
- **「AIの判断の過程を再生」（/watch・オーナー選択 2026-09-11）に足りない記録**: tick の開始時刻と各段の所要時間／候補40銘柄の変化率と順位／MA・RSI・MACD・BB の数値（`techDetail` は作っているのに捨てている `engine.ts:296`）／ニュース3〜5件目／モデル名・トークン数・stop_reason。今は再生の一部を「記録なし」「同じ取得元から再計算」と明記して見せるしかない → S2（`decidedAt` 追加）と同じスライスで記録を足すか検討
- 既存タブ（運用成績・売買履歴・保有銘柄）が日本株 `.T` にも `$` を付けている。新しい `DecisionCard` は円建てで正しい

### 積み残し・後で相談すること

- ~~**デザインの変更の相談**（オーナーが「あとでしたい」と明言・2026-09-08）~~ → 2026-09-11 `DESIGN.md` v1 として定義済み。残りは実装の移行（§10）
- LPデザイン内の古い記述: `/ai-session`（現在は `/watch`）、「Claude API」（内部の仕組み名は利用者に出さない）
- 「5人の有名投資家」は正しい（`lib/investors/` に buffett/dalio/graham/lynch/soros が実在）が、`/learn` のスクリーニングは3人だけ。表現を合わせる必要がある
- クイックプリセットの条件を1→2に増やす案（strategist 提案・オーナーは「今は触らない」）
- Step 3（スマホ実機点検）は未実施のまま。S1・S2 の後にまとめて行うのが効率的
- **【保留・2026-09-17 オーナー判断「焦らず今はやらない」】Duolingo 風の日々の進歩の記録**。MC の案（未承認・設計未着手）: 数えるのは「考えた」回数（理由つき売買／理由つき見送り／答え合わせ）で**売買回数は数えない**（数えると売買のしすぎを育てる）／**週単位**で1日休んでも途切れない／炎・XP・順位表・紙吹雪なし（`DESIGN.md` §1-4「煽らない」）／自分の過去とだけ比べる／卒業を認める（`JOURNEY.md` S7）。最初の形は `/review` に「週ごとの記録の帯」1本。**再開の目安**: 実利用者が出て `marketing/CORE.md` 先行指標3（別の日に戻って2件目を記録した人の割合）を測れるようになったとき

---

## 3. 次のセッションでの再開手順

1. このファイルを読む
2. `git status` と `git log --oneline origin/main..HEAD` で、Step 2 が済んだかを確認
3. 未着手の最初のステップから始める
4. Step 1 と Step 4 の一部は**オーナーの手作業**なので、そこで止まっていたらオーナーに依頼する

**いまの最初の一手（2026-09-19 更新・架空データ対策の会話）**:
1. **オーナー**: 別の会話（投資家「ルールブック」）で **S2 の公開を承認**する。S2 に「トップページを軽い API（`/api/ai-session/latest`・公開済み `7806869`）へ切り替え＋失敗を『記録が無い』でなく正直に出す＋再読み込み」が入っている＝**オーナーの友だちが LINE で開いてトップの一覧が取得できなかった件の残り**。公開後に友だちにもう一度開いてもらい、開けなければスクショをもらう（原因は未確定）
2. **S2 の公開後に MC**: 7b（比べる起点の画面の注記。設計は DECISIONS.md「2026-09-17: 取れなかった結果を覚えない・0銘柄なら AI を呼ばない・比べる起点に実データの印」）→ `/simulate` の負債資本比率の単位ずれ（%のまま渡しダリオがほぼ全銘柄で「過剰」）＋積み残し29 → スライス5（`allowMock` 引数の削除。`DESIGN.md:628` の行番号訂正も。触る前に別の会話へ一声かける）
3. **いつでも着手可**: 積み残し 35〜37・39・41・43
4. 並行作業中は、保存のたびに「HEAD＋自分の行だけ」を index に載せる（PROGRESS.md 2026-09-18 と DECISIONS.md の同日エントリ「並行作業の作法」）

（以下は 2026-09-03 時点の記述: Step 1（Supabaseに 0003〜0006 を適用）。これはオーナーにしかできない。— 済んだかどうかはこの会話では未確認）

---

## 4. 未確定・要判断の論点

- 新しいドメイン名をどうするか（独自ドメイン購入 or Vercelプロジェクト名変更）— Step 4 で決める
- 未コミット26ファイルのスライス単位 — Step 2b で棚卸しが必要
- Step 5 と Step 6 のどちらを先にするか — 現案は 5→6。オーナーが「言葉のほうが先」と判断するなら入れ替え可
- `/report` と `/learn` の重複をどう畳むか — Step 7 で決める
- 自動進捗記録の hook（`.claude/hooks/session-start.sh` / `session-stop.sh`）が **Windows PC では `jq` 不在のため一度も動いていない**（2026-09-09 判明）。直し方は2択: (a) jq 部分を Node に置き換える（音声秘書 `voice-summary.mjs` と同じやり方・推奨）、(b) オーナーが jq をインストールする。決まったら builder に渡す
- 音声秘書の声（2026-09-09 オーナー要望・2026-09-10 完了・出荷済み）: 標準音声 Haruka が機械的だったのを、無料でクレジットカード登録も不要な VOICEVOX（ローカル動作）へ更新済み。既定の声は青山龍星（オーナー指定）。エンジンが無い・失敗したときは Haruka に自動で戻る。詳細は DECISIONS.md「2026-09-10: 音声秘書の声を VOICEVOX へ」。reviewer 済み（critical 無し）。**残作業（2026-09-10 オーナー判断＝直さずこのまま使い始め、次回対応）**:
  - W1: 音声エンジンの自動起動に失敗すると、失敗したプロセス（約300MB）の後片付けがされず残ることがある（`startEngine` に kill 処理が無い）。あわせて「忙しいだけのエンジン」を1.5秒1回の判定で「死んでいる」と誤判定し二重起動する経路もある（判定をリトライ2〜3回に）
  - W2: `fetchWithTimeout`（`voice-summary.mjs`）が通信の「最初の返事」までしかタイムアウトを効かせておらず、まれに「返事の続き」で止まると無制限に待つ経路が理論上ある。`consume` 関数を渡して本文読み取りまで同じ signal で打ち切る形に直す
  - W3: 「次の指示で音声を止める」処理（`stopSpeaking`）が、PCのスリープ直後などPIDが使い回されるまれな状況で、別の無関係なプロセスを誤って止める可能性が理論上ある。殺す前に `tasklist` でイメージ名が `powershell.exe` か確認する
  - S1: 2026-09-10 の実機テストで「初回の合成が設定の20秒ではなく約120秒かかった」謎の遅延が1回だけ発生し原因未特定。`fetchWithTimeout` のタイマー発火時刻をログに1行足せば、再発時に原因を切り分けられる
  - 直すときは architect 不要（reviewer の指摘がそのまま仕様）、builder に上記4点を渡して reviewer で再確認するだけでよい
- コミット時の注意（2026-09-10 reviewer 指摘）: 作業ツリーに本スライス（音声秘書）と無関係な `/watch` 関連の変更（`components/AITradeChart.tsx` 等）が混在している。コミットする際は DECISIONS.md「影響ファイル」欄の7件だけをステージして分けること
