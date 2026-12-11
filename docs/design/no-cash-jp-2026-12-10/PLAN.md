# 残高をなくす（S1）・日本株を足す（S2） 計画（2026-12-10 オーナー承認・人間ゲート①通過）

## オーナーの決定（2026-12-10・画面の言葉で確認済み）
1. 「書く」で東証の日本株も記録できる。対象は東証の全市場（プライム・スタンダード・グロースの内国株式）。ETF・REIT・PRO Market・外国株は除く。
2. 仮想資金（お金の残高）をすべてなくす。ドルの $100,000 も消す。「書く」は銘柄・買うか売るか・株数・その時の株価（$ と ¥ はそのまま）・理由を記録するだけ。「残高が足りません」で止まらない。
3. 持ち株の数は今までどおり数える。記録上の持ち株を超える売りは止める（insufficient_shares）。
4. 練習の売買（/trade・TradeModal）で日本株は100株単位。過去の取引の記録（backfill・record_past_trade）は自由。
5. 為替の換算はしない。ドルと円の金額はどこでも足し合わせない・比べない。
6. /review の「いまの仮想資金」は4つの数字（総資産・開始時からの増減・現金・開始時）だけ消す。持ち株の表は「記録上の持ち株」として残し、1行ずつその銘柄の通貨で出し、合計は出さない。
7. /learn・/simulate のバックテストの初期資金、/watch の AI の資金は今回は触らない（試算の条件であって利用者の残高ではない）。
8. 2回に分けて出す: S1「残高をなくす」（.T の ¥ 表示と100株単位を含む）→ S2「日本株を検索と一覧に足す」。

## MC の追加決定（2026-12-11・オーナーから「最低限にして自分で判断して」）
- 100株単位の例外: 売りで「記録上の持ち株を全部売る」ときは100の倍数でなくても通す（銘柄詳細の抜け道から端数の .T の持ち株が本番に入っている可能性があり、それが売れなくなるのを防ぐ。本番の件数確認をオーナーに頼まずに済む）。
- R8（株価の出どころと時刻）は S1 に前倒し。
- 規約は「先に告知（出荷N）→ 2026-12-18 に切り替え（出荷S1）」（オーナー決定）。詳細は LEGAL.md。
- COMPANY.md 原則10 を書き換え済み（オーナー承認）。

## S1 の作り方（architect 2026-12-10）

### migration 0011（`supabase/migrations/0011_trade_without_cash.sql`・新規）
- 新しい関数 `public.record_practice_trade`。引数は `execute_trade` と同じ7つ（p_user_id, p_symbol, p_name, p_action, p_shares, p_price, p_reason）。戻り値は `(ok boolean, error_code text, positions jsonb, trade_id uuid)`。cash を返さない。
- 中身は `execute_trade`（0006）から cash に関わるものを全部抜いた形。行ロック（for update）・加重平均の取得単価・全部売ったら持ち株から消す、は残す。返す誤りは `insufficient_shares` と `bad_input` だけ。update は positions と updated_at だけ。持ち株の行を作る `insert … on conflict do nothing` も残す。
- 100株単位の判定は SQL に入れない（市場の判定を TS と SQL の2か所に持たない）。
- `execute_trade`・`reset_portfolio`・`portfolios.cash` は 0011 では変えない（広げる→縮める の2段。縮めるのは S3）。
- `create or replace` だけで書き、何度貼っても同じ結果。冒頭の注釈に2段の理由と 0006・0007 とのつながり。権限は 0006 と同じ扱い（service_role だけが呼べる。0006 の grant/revoke を写す）。
- 本番の手順: オーナーが 0011 を SQL Editor に貼る → qa が `rpc('record_practice_trade', 誤った入力)` で `bad_input` が返ることを確かめる（表に1行も書かれない）→ 本番に出す。

### コード
- `lib/market/universe-core.ts`: `marketOfSymbol(symbol): 'US'|'JP'`（`.T` で終われば JP）、`lotOf(symbol)`（JP 100・US 1）、`formatPrice(symbol, n)`（US は `$` と小数2桁、JP は `¥` と小数0〜1桁。0.1円刻みがあるので整数に丸めない）。通貨と単元の判定はここだけ。
- `lib/portfolio.ts`: `Portfolio.cash`・`INITIAL_CASH`・`getPortfolioValue` を消す。注釈の「残高」を「保有株数」に。
- `lib/portfolio/server.ts`: `INITIAL_CASH` を消す。`getPortfolio` は positions だけを読む。`executeTrade` は先に `lotOf` で判定し誤りなら `{ok:false, code:'bad_lot'}`、そのあと `record_practice_trade` を呼ぶ。**`TradeErrorCode` から `'insufficient_cash'` を消さない**（凍結中の `app/api/portfolio/trade/route.ts` が比べているので TS2367 になる。「もう返さない」と注釈）。`resetPortfolio` は cash を返さず `getPortfolio` で読み直して返す。
- `lib/trade/trade-state.ts`: 入力に `lot`。`validShares` は「正の数、かつ lot が 100 なら 100 の倍数」。押せない理由の文を足す（文は下の「文言」）。`scripts/check-trade-state.ts` に lot の組み合わせ表を足す。
- `app/trade/page.tsx`: `usd` を `formatPrice(symbol, …)` に（株価・概算の行）。`.T` は株数欄の min・step・既定値を 100 に（銘柄を選び直したとき株数欄が触られていなければ既定値に）。検索候補の「東証」の札は `marketOfSymbol(m.symbol)` で決める（API の market は信じない）。法務の1行を差し替え。
- `components/TradeModal.tsx`: 「残高」の行・`cashAfter` を消す。金額は `formatPrice`。`.T` は100株単位（step・既定値・事前の案内）。
- `app/review/page.tsx`: 「いまの仮想資金」の見出しと4つの数字を消す。`INITIAL_CASH`・`getPortfolioValue` の読み込みも消す。持ち株の表は残し、各行をその銘柄の通貨で、合計なし。見出しは「記録上の持ち株」相当（designer/法務の文に従う）。`JudgementNote` の買値・売値も `formatPrice`。
- `app/review/backfill/page.tsx`: 223〜224行の「仮想残高を動かしません／$100,000 とは別に」を差し替え。値段は `formatPrice`。100株単位は課さない。
- 法務の文言（legal-compliance の文を入れる）: `app/terms/page.tsx`（22・61行）、`app/layout.tsx`（25行）、`components/ui/Disclaimer.tsx`（16行）、`lib/entry/home-text.ts`（48・173行）、`app/(night)/page.tsx`（212行）。terms を変えたら `lib/legal/dates.ts` の `TERMS_REVISED_AT`。/privacy 118行は S3。
- 検査スクリプトの追従: `check-theme.ts`（655〜659行・888行の枠の数 7→6）、`check-review.ts`（392・431・441〜442行）、`check-entry.ts`（160〜162・298・311行）、`check-signals-undecidable.ts`（424〜425行）、`check-legal-pages.ts`（179行・日付）。

### 触らないもの
- `app/api/**`、`components/review/**`、`components/stocks/**`、`components/ReasonFields.tsx`、`lib/trade/reason.ts`、`next.config.ts`（check-lab-9983 (f) の凍結中）
- `app/study`、`components/lab/*`、`lib/lab/*`、`.claude/*`、`scripts/check-lab-9983.ts`（別の会話が作業中）
- /learn・/simulate・/watch の資金

### 凍結のため残るずれ（S3・凍結が解けたら）
- `app/api/portfolio/trade/route.ts` の「残高が足りません」の分岐と注釈、bad_lot の専用文
- `app/api/search/route.ts` の `market:'US'` 固定
- `app/api/portfolio/past-trade/route.ts` の注釈「仮想の現金」

## S2 の作り方（要点）
- `scripts/build-universe-jp.ts --file <JPX の Excel>` → `data/universe-jp.json`。Yahoo の quote() で値段が付き JPY のものだけ。name＝日本語、nameEn＝Yahoo、exchange＝東証プライム等、industry＝33業種、sector は入れない。見たことのない市場区分が出たら止める。
- `universe-core.ts`: `nameEn?`、検索の前ならし（NFKC・ひらがな→カタカナ）、米国と日本はランク→（同ランク内）米国の時価総額順→日本の時価総額順で合流。
- `universe.ts`: `findStock`・`searchUniverse` を日本株まで。`UNIVERSE`・`topByMarketCap`・`filterUniverse`・`UNIVERSE_META` は米国のまま。
- `types/index.ts` `StockQuote.source?`、`lib/market/index.ts` は実際に答えた取得元を入れ、JP は Twelve Data を飛ばす。
- `/trade`: 株価の下に「Yahoo Finance・12/10 14:32 時点（日本時間）」、.T は「・東証の値は約20分遅れです」（R8）。一覧に無いときの文を .T 用にも。記録する会社名は検索候補の名前を優先。
- `components/StockSearch.tsx` の札、`scripts/check-universe.ts` の日本株の検査。
