# /trade（書く）作り直しの仕様（designer 2026-12-04・オーナー決定反映）

**ゴール**: /trade を「必要な入力欄だけを上から下へ埋める1列の画面」にする。トップと同じ奥行き（光の玉・面の重なり）と、Apple 風の字組みを付ける。

## 0. オーナー決定（2026-12-04）
- 対象は「書く」（/trade）。残すのは、銘柄の検索欄・選んだ銘柄の今の株価の1行・買う／売る・株数・理由の欄3つ・記録ボタンだけ。消すのは、上の説明文・AAPL などのチップ・検索欄の下の説明・ページ下の注意書き。法務の一文はページの一番下に小さく1行で置く。
- **D1 = 空で始める**: `?symbol=` が無いときは空で始め、株価の行を出さない。
- **D2 = パソコンの標準書体に替える（/trade の中だけ）**: `.page` に `font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Segoe UI", "Yu Gothic UI", "Meiryo", system-ui, sans-serif`。入力欄・ボタン・textarea も `font-family: inherit` でそろえる。他の画面とヘッダー・フッターは今の書体（Geist＋Noto Sans JP）のまま。
- 次のスライスで「銘柄を増やす・横の幅を広げる」をやるので、今回は横幅を広げやすい作りにしておく。

## 1. UX の問題点（優先度順）
| 優先 | 問題 | 改善 |
|---|---|---|
| P1 | パソコン幅でも、最初の入力欄（検索）が y≈450px にある | h1 の直後に入力欄を置く。説明・チップ・注記は消す |
| P1 | ログインしていない人が「売る」を選ぶと、すぐ赤字で「保有は0株です」と出る（**論理の不具合**） | 保有株数の判定は、保有の一覧（`portfolio`）が読めたときだけ行う |
| P1 | 理由の欄に「問い・ヒント・入力例」が3層ある | ヒントは画面から隠し、読み上げには残す。書き方の手本は入力例（placeholder）が担う |
| P1 | チップと最初の AAPL が「推奨」に見える | チップを消す。最初は空にする（D1） |
| P2 | ログインの案内が注意色（黄） | 地の上の静かな1行と、副ボタンにする |
| P2 | 株価の行に「時間外・保有0株」が混ざっている | 保有は「売る」のとき、株数欄の下へ移す |
| P2 | 画面が平らに見える | §3 の奥行きを付ける |
| P3 | ヘッダーの検索とページ内の検索が2つある | 今回は触らない（銘柄を増やすスライスで扱う） |
| P3 | 株価の直下に出所と時刻が無い（DESIGN R8・以前からの欠け） | 今回は範囲外 |

## 2. 画面構成（上から順）
器は2本。見出しの帯（最大幅 960px・中央）と、入力の列（最大幅 `--col` 680px・中央）。

### パソコン幅
1. 上の余白 72px
2. 光の玉（h1 の後ろだけ）
3. h1「買う理由を書いて、残す」: clamp で最大 56px・中央
4. ログインしていないときだけ、24px 下に1行で「記録を残すときは、ログインが要ります。」（14px）と「ログイン」の副ボタン（高さ 44px）
5. 56px 下に **面①**（`aria-label="銘柄"`・内側の余白 40px）
   - ラベル「銘柄」
   - その 12px 下に検索欄（高さ 48px）
   - その 20px 下に株価の行
6. 24px 下に **面②**（`aria-label="あなたの判断"`・内側の余白 40px・中のまとまりの間は 32px）
   - ▲買う／▼売る（高さ 48px）
   - 株数（128px の欄と、補助の1行）
   - 理由の欄3つ（売るときは2つ）
   - 記録ボタン（全幅・高さ 56px・白いピル）
   - ボタンの 12px 下に、押せない理由か記録の成否を1行
7. 40px 下に法務の1行（12px・中央）

### スマホ幅（390px）
- 上の余白は 40px。h1 は 30.5px（`.phrase` で「買う理由を書いて、」と「残す」の境目でだけ折り返す）。
- 光の玉は藍だけ。
- ログインの行は2段にする。
- h1 から面①までは 40px。面どうしの間は 16px。面の内側の余白は 20px。
- 株価の行は2段にする。
- 法務は2行にする（1文ずつ `inline-block`）。

### 横幅を広げやすい作り
- 2枚の面は `.grid`（`grid-template-columns:minmax(0,1fr)`）に入れる。列の幅は `.page` の局所変数 `--col:680px` で持つ。
- 株価の行は、コンテナクエリ（`.face{container-type:inline-size}`・`@container (min-width:480px)`）で1行の格子にする。
- 子の要素に固定幅を書かない。例外は株数欄の w-32 だけ。

## 3. 見た目
### 文字（Apple の様式を和文に置き換えたもの）
| 役割 | 大きさ | 行間 | 太さ | 字間 | 色 |
|---|---|---|---|---|---|
| h1 | `clamp(30px, 3.2vw + 18px, 56px)` | 1.1 | 700 | −0.02em（`palt`・`text-wrap:balance`） | `--ink` |
| 欄のラベル（銘柄・株数・理由の問い） | 17px | 1.5 | 600 | 0 | `--ink` |
| （必須）／（任意） | 14px | 継承 | 400 | 0 | 部品のまま |
| 入力欄の文字・▲▼・記録ボタン | 16px | — | ボタンは 600 | 0 | |
| 株価 | 28px | 1.15 | 600 | −0.01em（tabular-nums） | `--ink` |
| ティッカー | 17px | — | 600 | 0 | `--ink` |
| 社名 | 14px | — | 400 | 0 | `--ink-2`（省略記号で切る） |
| 前日比 | 14px | — | 600 | 0 | `--ink`（ゼロのときは `--muted`） |
| 補助 | 14px | 1.5 | 400 | 0 | `--muted` |
| 誤り・成否 | 14px | 1.5 | 400 | 0 | `text-danger`／`text-success` |
| 法務の1行 | 12px | 1.6 | 400 | 0 | `--ink-2` |

大きさは h1・28・17・16・14・12 の6段だけを使う。

### 奥行き（遠い順に4層）
1. **地** `#000`
2. **光の玉**: `.titleGlow::before/::after`。トップの `.heroGlow` と同じ作り方で、値を少し弱める。
   - 藍（`::before`）
     - 位置と大きさ: 中心 left 50%・translateX(-50%)・幅 `min(720px,150vw)`
     - 上下: 上端 `calc(-1*(var(--top-pad) + 20px))`、下端 `bottom:0`
     - 中身: `radial-gradient(ellipse closest-side, …)`。濃さは .40 → .30（25%）→ .16（50%）→ .06（70%）→ .02（85%）→ 0
   - 水色（`::after`）
     - 1024px 以上のときだけ出す
     - 位置と大きさ: left 72%・幅 `min(440px,40vw)`・bottom 30%
     - 濃さは .16 → .12 → .06 → .02 → .01 → 0
   - 光の玉の上に置くのは h1 だけにする。
3. **面（2枚）**:
   - `--card`＋1px `--border`＋角丸 20px
   - 光沢: `background: linear-gradient(to bottom, color-mix(in srgb, var(--ink) 5%, transparent) 0, transparent 160px), var(--card)`
   - 影とすりガラスは使わない。
4. **くぼみ**: 入力欄は `bg-background`（黒）にする。
5. **最前面**: 記録ボタン（白いピル）1つだけ。

- `--orb-indigo: 94 92 230`・`--orb-cyan: 100 210 255` は新しいモジュールに同じ値で写す。`home.module.css` は読み込みも編集もしない。`globals.css` に `--orb-` を置かない（check-entry が見ている）。
- 動きは付けない。`prefers-reduced-motion` のときは transition を .01ms にする。`forced-colors` のときは光の玉を非表示にする。

## 4. 数字の見せ方
- 数字は株価1つだけ。チャートや小さな折れ線は置かない。
- 前日比は、色ではなく符号で示す。
- 株価の行に `aria-live="polite"` を付ける。

## 5. 消すもの・残すもの
**消す**
- 段ラベル「書く」
- リードの文
- 黄色い帯
- h2「銘柄」「あなたの判断」（見た目から消し、名前は `section` の `aria-label` で残す）
- `PRESET` とチップ
- 「米国の主要取引所…」の注記
- 株価の行の「・保有 N株」
- 残高の行
- 下の3文の注意書き
- 理由の欄のヒント（画面から隠すだけ。読み上げには残す）

**状態ごとの表示**
- **常に出すもの**: h1、面①（ラベル「銘柄」と検索欄）、面②、法務の1行
- **検索欄**:
  - 見える `<label htmlFor="trade-symbol">銘柄</label>` を付け、`aria-label` は外す
  - placeholder は「銘柄名かティッカーで検索」
  - 候補・「検索中…」・「見つからない」の表示は今のまま
- **銘柄をまだ選んでいない**: 株価の行を出さない
- **株価を取得中**: 枠の最小の高さ 64px（スマホは 72px）で「価格を取得中…」と出す
- **株価がある**: ティッカー・社名・株価・前日比・取引時間中／時間外
- **一覧に無いティッカー**: `text-danger` の太字 600 で見出しを出し、今の説明文を添える
- **データ源の失敗**: `text-warning-ink` の見出しと、今の文
- **ログインしていない**: `LOGIN_NOTE`（`@/lib/entry/home-text`）と `LoginLink`（SECONDARY・min-h-11）。注意色は使わない
- **買う**: 株数の下に「概算 $X」
- **売る**:
  - 保有の一覧が読めたときだけ、株数の下に「保有 N株・概算 $X」を出す
  - 保有を超えたら欄を赤にし、補助の行を「保有はN株です」（`#shares-err`）に替える
- **売る・ログインしていない**: 保有の判定をしない（`portfolio === null` なら株数は足りている扱い）
- **ボタンが押せない**: ボタンの下に理由を1行出す（`id="trade-block"`・`aria-describedby`）。理由は先に当てはまるものを1つだけ出す:
  1. 「銘柄を選ぶと記録できます。」
  2. 「株数を1以上にすると記録できます。」
  3. 「必須の問いを埋めると記録できます。理由のない取引は記録しません。」
- **記録できた**: `role="status"`・`text-success` で今の文を出し、文字リンク `{labelOf('/review')} →` を添える
- **記録できなかった**: `role="status"`・`text-danger` で今の文を出す
- **法務の1行**: 「仮想資金による練習で、実際の証券口座・決済とは一切連携しません。」と「このページは特定の銘柄の売買を推奨するものではありません。」（2026-12-04 オーナー選択＝legal-compliance 案B。「連携しません」は /trade が注文画面にいちばん似ているので残す）

## 6. builder 向け
- **変えるファイル**: `app/trade/page.tsx`
- **新しく作るファイル**: `app/trade/trade.module.css`
- **CSS のクラス**:
  - 全体: `.page`（局所変数 `--top-pad:40px`／768px 以上で 72px・`--col:680px`・`--head-max:960px`・`--r-card:20px`・`--orb-*`。書体は D2）
  - 見出しまわり: `.head`、`.titleGlow`、`.title`、`.phrase`、`.login`
  - 面: `.grid`、`.face`（`overflow:hidden`・`box-shadow`・`transform`・`isolation` を付けない）、`.pick`（z-index 2）、`.decide`（z-index 1）
  - 面の中: `.stack`、`.label`、`.aux`、`.quote`、`.submit`、`.note`
  - その他: `.legal`、`.reason`
- **変えない定数**: `FIELD` `FIELD_OK` `FIELD_ERROR` `SECONDARY` `SELECTED` `FOCUS_RING` `REASON_SKIN` は一字も変えない（/review/backfill と照合している）。`FACE` と `PRESET` は消す。
- **検索欄と株数欄**:
  - 検索欄: `w-full min-w-0 h-12 ${FIELD} ${FIELD_OK}`
  - 株数欄: `w-32 h-12 tabular-nums ${FIELD} …`。株数のラベルは `<label htmlFor="shares" …>` の形にし、`htmlFor` を先頭に書く
- **▲▼**: `role="group" aria-label="買うか売るか"` で包む。
- **記録ボタン**: `aria-describedby` は `disabled` より前に書く。`disabled={!canTrade}` → `onClick={submit}` → `className` は、この順で隣り合わせにする。
- **銘柄と保有の論理**:
  - 最初の銘柄は `useState(handedOver || '')`。銘柄が空なら、株価を取る effect は状態を空に戻して return する。
  - `enoughShares = action === 'buy' || portfolio === null || held >= sharesNum`。`sharesShort` は `portfolio !== null` のときだけ真にする。
  - `params.get('symbol')` と `quote.changePercent == null` は残す（ほかの検査が見ている）。
- **凍結部品 `ReasonFields`**:
  - 部品そのものには触らない。外を `<div className={s.reason}><div className={REASON_SKIN}>…` で包む。
  - `.reason` の中の見た目:
    - `label` は 17px/1.5/600
    - `label span` は 14px/400
    - `label + p` は画面から隠す（`position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0`。`display:none` にはしない）
    - 欄の間は 32px 空ける
- **CSS モジュールの注意**:
  - モジュールは Tailwind より強いので、Tailwind のクラスが付いた要素に当てると黙って上書きする。
  - `@theme inline` の値は `var()` で読めない。
- **不変条件**:
  - 白い塗りは記録ボタン1つだけ
  - `-danger` は REASON_SKIN の外に4か所だけ
  - `opacity-`・`backdrop-`・`infinite` を使わない
  - 光の玉の中は h1 だけ
  - 法務の1行は 12px 以上・`--ink-2`

## 7. 直す検査
- **`scripts/check-theme.ts` の `tradeChecks`（441〜543行）**:
  - FACE → `s.face` とモジュールの値
  - `<section>` は2つ
  - チップの3項目を「`PRESET` が無い」に替える
  - 506・507 行の文字列
  - 532 行の黄色い帯を、`s.login`＋`LOGIN_NOTE` に替える
  - 890 行の backfill の照合から /trade のチップの参照を外す
- **`tradeChecks` に足す検査**:
  - `--orb-*` の値が home と同じ
  - 濃さの上限（藍 ≤ .40・水色 ≤ .16）
  - 疑似要素は `.titleGlow` だけで、`::before` は `bottom:0`
  - `filter`・`backdrop-filter`・`infinite` が無い
  - `.titleGlow` の中は h1 だけ
  - 12px 未満が無い
  - `label + p` は `clip-path` で隠し、`display:none` ではない
  - 法務の2文が一字そのままで、12px 以上・`--ink-2`
  - 消した文（「なぜそう判断したかを必ず書いてください」「米国の主要取引所（NYSE」）が無い
  - `s.reason` の包みが1つある
  - D2 の書体の並びが `.page` にある
- **`scripts/check-headings.ts`**:
  - §2: /trade の h1 の例外（`s.title`）
  - §6（247行）: 段ラベル「書く」が**無い**ことを見る形に反転する
- **壊さないもの**: check-signals-undecidable 406・check-previous-close 427・check-lab-9983 (f)・check-entry・check-features（`labelOf('/review')`）

## 8. 記録
- DECISIONS.md（2026-12-04 の項）: D1／D2、ヒントを隠す（2026-09-03 を /trade に限って覆す）、法務を2文・12px にする、光の玉を /trade の h1 にも許す
- DESIGN.md: §5-1・R5・§5-2・§6-9・§6-17
