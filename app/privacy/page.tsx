import type { Metadata } from 'next'
import { PRIVACY_REVISED_AT, PRIVACY_ESTABLISHED_AT, legalDateLine } from '@/lib/legal/dates'

/**
 * プライバシーポリシー（/privacy・2026-10-25 新設）。
 *
 *  - 本文の正は legal-compliance の文案（2026-10-25）。**一字も変えない**（見出し番号・太字・箇条書きも文案どおり）。
 *    変えたのは運営者の欄だけ（オーナー決定 2026-10-25「InvestSim 運営」）。ほかの【 】は穴のまま本文に出す。
 *    2026-11-10 オーナー回答で2つの穴を埋めた: 9章の IP の保存期間「記録した日から30日で消します。」
 *    （裏付けは lib/ai-usage/limit.ts の pruneOldUsage）と、11章「組織と人の面」の【要オーナー確認】の削除（前の文は残す）。
 *    2026-11-24 オーナー決定・legal-compliance 改訂案で公開前の仕上げ: 2章(4)（下の取り決め）・5章の表（Supabase Pte. Ltd.・
 *    関係する国・地域）・5章の取得先（検索欄に入力した語）・5章「外国での取扱いについて」（個人情報保護委員会のページへのリンク3本）・
 *    6章の例外（送るものの全部）・8章「ブラウザから外部に送られる情報」（Supabase・Google の2行）・9章の IP（委託先の控え）。
 *    本文の【 】はこれで無くなった（残る穴は lib/legal/dates.ts の公開日だけ）。
 *    9章の「30日」は、毎日の cron（app/api/cron/learn/route.ts・土日も発火）からも pruneOldUsage を呼んで守る。
 *    同日、reviewer の指摘と legal-compliance の最終の文で直した: 5章の見出し（関係する国）・5章の前置き（「あなたを特定できる
 *    情報は送りません」をやめ、「送るものは、それぞれの項目に書いたものだけです。」に）・5章の Google の箇条（8章への案内）・
 *    6章（一緒に送るものを全部書く: 市場全体の指標・過去の株価に当てた計算の結果・AI がまとめた教訓）・7章（銘柄の検索欄）・
 *    8章の Cookie（ログインの手続きにも使う＝@supabase/ssr の PKCE が sb-…-code-verifier を置く）・8章の Supabase の行。
 *  - **「学ぶ」を戻す日の取り決め**（lib/features.ts の SHOW_LAB_9983 を true にする日）: 同じコミットで、2章(4)に次の1行を戻す
 *    （「学ぶ」を見せていない間は、無い画面の話を本文に書かないので消してある。箇条は2つ → 3つに戻る）。
 *      「学ぶ」の画面のメモ欄に書いた文は、<strong>保存も送信もしません</strong>（その画面を閉じると消えます）。
 *  - サーバーコンポーネント・静的。cookies・headers・session・auth を読まない（誰が開いても同じ中身）。
 *  - robots を書かない（検索に載ってよい）。app/sitemap.ts に載せる。
 *  - 文字は 12px 以上・--muted より薄くしない・<details> で畳まない・半透明の面（--surface）に載せない（DESIGN.md §5-2・R11）。
 *  - 5章の表は 390px で横スクロールを出さないよう、md 未満では <dl> で出す。
 *  - アンカー: #operator（1章）・#ai（6章）・#requests（10章）。
 *  - 検査: scripts/check-legal-pages.ts
 */

export const metadata: Metadata = {
  title: 'プライバシーポリシー — InvestSim',
  description: 'InvestSim が集める情報、使う目的、外部の事業者、開示などの求め方。',
}

function H2({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-h2 text-ink text-balance mt-12 mb-4 scroll-mt-20">
      {children}
    </h2>
  )
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="text-h3 text-ink mt-8 mb-3">{children}</h3>
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-body text-ink mt-3">{children}</p>
}

function UL({ children }: { children: React.ReactNode }) {
  return <ul className="text-body text-ink list-disc pl-6 mt-3 space-y-1">{children}</ul>
}

function OL({ children }: { children: React.ReactNode }) {
  return <ol className="text-body text-ink list-decimal pl-6 mt-3 space-y-1">{children}</ol>
}

/** 5章の表の中身（表と <dl> の両方で同じものを使う。文言は1か所） */
const ENTRUSTED: readonly { name: string; task: string; info: string; region: string }[] = [
  {
    name: 'Supabase Pte. Ltd.',
    task: 'データベース・ログインの仕組み',
    info: '2章(1)〜(3)のすべて',
    region:
      'シンガポール共和国（事業者の所在地）・ドイツ連邦共和国（情報を保存するサーバー。フランクフルト）・アメリカ合衆国（事業者がさらに任せている先の一部）',
  },
  {
    name: 'Vercel Inc.',
    task: '本サービスの配信と、サーバーでの処理',
    info: '通信の記録、処理の途中で通る情報',
    region:
      'アメリカ合衆国（事業者の所在地。サーバーでの処理は、初期設定ではワシントン D.C.。配信は世界各地の拠点を通ります）',
  },
]

const ENTRUSTED_HEAD = ['任せている事業者', '任せていること', '扱う情報', '関係する国・地域'] as const

export default function PrivacyPage() {
  return (
    <article className="max-w-[42rem] mx-auto pb-8">
      <h1 className="text-h1 text-ink">プライバシーポリシー</h1>

      <p className="text-small text-ink-2 mt-2">{legalDateLine(PRIVACY_REVISED_AT, PRIVACY_ESTABLISHED_AT)}</p>

      <P>InvestSim（以下「本サービス」）が、利用者の情報をどう集め、何に使い、どう守るかを説明します。</P>

      <H2 id="operator">1. 運営者</H2>
      <UL>
        <li>運営者: InvestSim 運営</li>
        <li>連絡先: mmasuda1219@gmail.com</li>
        <li>住所: お問い合わせいただければ、遅滞なくお知らせします。</li>
      </UL>

      <H2>2. 集める情報</H2>

      <H3>(1) Google でログインしたときに受け取る情報</H3>
      <P>本サービスは Google アカウントでのログインを使っています。ログインすると、Google から次の情報を受け取り、保存します。</P>
      <UL>
        <li>メールアドレス</li>
        <li>お名前</li>
        <li>プロフィール画像の URL（Google 側で設定している場合）</li>
        <li>あなたの Google アカウントを見分けるための番号</li>
        <li>登録した日時と、最後にログインした日時</li>
      </UL>
      <P>パスワードは受け取りません。</P>

      <H3>(2) あなたが書いて保存したもの（ログインしている場合だけ）</H3>
      <UL>
        <li>
          <strong>売買の記録</strong>: 日時、銘柄コード、銘柄名、買いか売りか、株数、値段、そして<strong>あなたが書いた理由の文</strong>（見立て・注目・降りる条件・売る理由・変化の各欄）
        </li>
        <li>
          <strong>それが練習場での売買か、あなたが過去に実際に行った取引をあとから記録したものかの区別</strong>
        </li>
        <li>
          <strong>仮想の資金の残高と持ち株</strong>（実際のお金ではありません）
        </li>
        <li>
          <strong>「1件のふりかえり」で表示した出どころの一覧</strong>（発行会社が公的機関に出した書類の見出し・日付・URL）
        </li>
      </UL>
      <P>「過去の取引」として入力したものは、あなたが実際に行った取引の記録です。入力するかどうかは、あなたが決められます。</P>

      <H3>(3) 自動で残る記録</H3>
      <UL>
        <li>
          <strong>AIレポートの回数の記録</strong>: 「くらべる」の AIレポートは1日に使える回数を決めています。数えるために、<strong>接続元の IP アドレス</strong>（インターネット上の住所にあたる番号）と、その日の回数を保存します。
        </li>
        <li>
          <strong>ログインの記録</strong>: データベースと認証の委託先（Supabase）の仕組みとして、ログインなどの操作の日時・接続元の IP アドレス・ブラウザの種類が記録されます。
        </li>
        <li>
          <strong>配信の記録</strong>: 本サービスを配信している委託先（Vercel）の側で、接続の日時・接続元の IP アドレスなどの記録が一定期間残ります。
        </li>
      </UL>

      <H3>(4) 集めていないもの</H3>
      <UL>
        <li>
          アクセス解析（訪問者の行動を測る道具）や、広告のための追跡は<strong>入れていません</strong>。
        </li>
        <li>銀行口座・証券口座・クレジットカードの情報を受け取る仕組みはありません。</li>
      </UL>

      <H2>3. 何に使うか（利用目的）</H2>
      <P>集めた情報は、次の目的に限って使います。</P>
      <OL>
        <li>
          <strong>本サービスを提供するため</strong>: ログインした状態を保ち、あなたの記録を保存し、あなた自身の画面に表示するため。
        </li>
        <li>
          <strong>あなたの記録を照らし合わせ、点を付けて表示するため</strong>: あなたが記録した売買の理由・条件・売買の記録と、公表されている株価を、決まった規則で照らし合わせます。そして記録の中で多かったこと、書いた欄の内容だけから決まった規則で付けた点（判断プロセス点）、その点と結果の組み合わせによる分け方を、あなた自身の画面に表示するために利用します。点は株価や損益を使わずに付けます。照らし合わせた結果と点は、あなた以外の人には表示しません。第三者への提供や広告には使いません。
        </li>
        <li>
          <strong>公開されている書類を探すため</strong>: 記録した銘柄のコードと日付を使い、発行会社が公的機関（米国 SEC・金融庁 EDINET）に出した書類の一覧を探して表示するため。探すときに、あなたを特定できる情報は送りません。
        </li>
        <li>
          <strong>使いすぎと不正な利用を防ぐため</strong>: AIレポートの回数の上限を守るため、また不正なアクセスを見つけて止めるため。
        </li>
        <li>
          <strong>お問い合わせや、6章・10章の求めに答えるため</strong>
        </li>
        <li>
          <strong>不具合を調べ、安全に動かすため</strong>
        </li>
        <li>
          <strong>法令にもとづく対応のため</strong>
        </li>
      </OL>
      <P>これ以外の目的に使うときは、使う前にこのページを改め、お知らせします。</P>

      <H2>4. 第三者への提供</H2>
      <P>法令で認められた場合を除き、あなたの同意なく個人情報を第三者に提供しません。名簿として売ることもしません。</P>

      <H2>5. 外部の事業者に任せていること（委託）と、関係する国</H2>

      {/* 広い画面は表。390px の画面で横スクロールを出さないため、md 未満は <dl>（文言は ENTRUSTED の1か所） */}
      <table className="hidden md:table w-full mt-4 border-collapse text-left align-top">
        <thead>
          <tr>
            {ENTRUSTED_HEAD.map(h => (
              <th key={h} scope="col" className="text-small font-semibold text-ink border-b border-border py-2 pr-3 align-bottom">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ENTRUSTED.map(r => (
            <tr key={r.name}>
              <th scope="row" className="text-small font-semibold text-ink border-b border-border py-3 pr-3 align-top">
                {r.name}
              </th>
              <td className="text-small text-ink border-b border-border py-3 pr-3 align-top">{r.task}</td>
              <td className="text-small text-ink border-b border-border py-3 pr-3 align-top">{r.info}</td>
              <td className="text-small text-ink border-b border-border py-3 align-top">{r.region}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="md:hidden mt-4 space-y-4">
        {ENTRUSTED.map(r => (
          <dl key={r.name} className="bg-card border border-border rounded-xl p-4 space-y-2">
            <div>
              <dt className="text-small font-semibold text-ink">{ENTRUSTED_HEAD[0]}</dt>
              <dd className="text-body text-ink break-words">{r.name}</dd>
            </div>
            <div>
              <dt className="text-small font-semibold text-ink">{ENTRUSTED_HEAD[1]}</dt>
              <dd className="text-body text-ink break-words">{r.task}</dd>
            </div>
            <div>
              <dt className="text-small font-semibold text-ink">{ENTRUSTED_HEAD[2]}</dt>
              <dd className="text-body text-ink break-words">{r.info}</dd>
            </div>
            <div>
              <dt className="text-small font-semibold text-ink">{ENTRUSTED_HEAD[3]}</dt>
              <dd className="text-body text-ink break-words">{r.region}</dd>
            </div>
          </dl>
        ))}
      </div>

      <P>
        このほか、本サービスは次の相手とも通信します。送るものは、それぞれの項目に書いたものだけです。
      </P>
      <UL>
        <li>
          <strong>株価・企業情報の取得先</strong>（Yahoo Finance・Twelve Data・J-Quants・米国 SEC・金融庁 EDINET）: 本サービスのサーバーから、銘柄コードと日付（銘柄を検索したときは、検索欄に入力した語）だけを送って取得します。
        </li>
        <li>
          <strong>Google</strong>: ログインの手続きは、あなたと Google との間で行われます。画面右上のプロフィール画像は、あなたのブラウザが Google から直接読み込みます。このときにあなたのブラウザから送られる情報は、8章のとおりです。
        </li>
      </UL>
      <P>
        <strong>外国での取扱いについて</strong>: 上の表の国は、すべて日本の外にあります。それぞれの国の個人情報の保護に関する制度を把握したうえで、11章の安全管理の措置をとっています。表の事業者は、それぞれが公表している規約とデータの保護の方針にもとづいて情報を扱っています。ドイツ連邦共和国は EU（欧州連合）の加盟国で、EU は、個人情報保護委員会が日本と同等の水準の制度を持つ地域として指定しています（<a href="https://www.ppc.go.jp/enforcement/cooperation/cooperation/310123/" className="text-brand underline">日EU間の相互の円滑な個人データ移転を図る枠組み発効</a>）。シンガポール共和国とアメリカ合衆国の制度の概要は、個人情報保護委員会が公表している外国の制度の調査結果（<a href="https://www.ppc.go.jp/enforcement/infoprovision/laws/offshore_report_singapore/" className="text-brand underline">外国制度（シンガポール共和国）</a>・<a href="https://www.ppc.go.jp/enforcement/infoprovision/laws/offshore_report_america/" className="text-brand underline">外国制度（アメリカ合衆国）</a>）で確認できます。
      </P>

      <H2 id="ai">6. AI（人工知能）への送信について</H2>
      <UL>
        <li>
          <strong>あなたが書いた文と、保存した記録は、現在、外部の AI に送っていません。</strong>
        </li>
        <li>
          <strong>例外</strong>: 「くらべる」で「AIレポート生成」を押したときは、レポートを作るために、<strong>選んだ銘柄・選んだ条件・入力した仮想の初期資金の額と、任意の4つの質問（投資期間など）で選んだ答え</strong>を、次の情報と一緒に、外部の AI（Anthropic, PBC・アメリカ合衆国）に送ります: その銘柄の公開されている株価・決算・ニュースの見出し、市場全体の指標（S&P500・VIX・米国の金利など）、選んだ条件を過去の株価に当てた計算の結果、このサイトの AI の売買の記録と、そこから AI がまとめた教訓。これらは、あなたについての情報ではありません。お名前・メールアドレス・アカウントの番号・IP アドレス・あなたが書いた文は送りません。この機能はログインしなくても使え、あなたのアカウントとは結び付けていません。
        </li>
        <li>
          <strong>将来、あなたが書いた文を AI に送る機能を作る場合</strong>は、送る前に次のことを守ります。
          <ol className="list-decimal pl-6 mt-1 space-y-1">
            <li>このページを改め、送る先の国の名前、その国の個人情報の保護に関する制度、送る先がとっている保護の措置を示します。</li>
            <li>
              画面で<strong>あなたが同意の操作をしたときだけ</strong>送ります（初めは「送らない」になっています）。
            </li>
            <li>同意しなくても、ほかの機能はこれまでどおり使えます。</li>
          </ol>
        </li>
      </UL>

      <H2>7. 入力欄についてのお願い</H2>
      <P>
        理由などを書く欄や、銘柄の検索欄には、<strong>ご自身や他人のお名前・住所・電話番号・口座番号など、人を特定できることを書かないでください。</strong>
      </P>

      <H2>8. Cookie などについて</H2>
      <UL>
        <li>
          <strong>Cookie</strong>（ブラウザに小さな記録を残す仕組み）は、<strong>ログインの手続きと、ログインした状態を保つためのものだけ</strong>を使っています（名前が <code className="font-mono">sb-</code> で始まるもの）。広告や行動の追跡には使っていません。ブラウザの設定で Cookie を止めることはできますが、その場合はログインできません。
        </li>
        <li>一部の画面では、表示の設定（自動で更新するかどうか等）を、あなたのブラウザの中だけに保存します。この記録は送信しません。</li>
        <li>
          <strong>ブラウザから外部に送られる情報</strong>: 本サービスの画面では、あなたのブラウザが次の相手と直接通信します。どちらも本サービスを提供するために使っているもので、広告や解析のための送信はありません。
          <ul className="list-disc pl-6 mt-1 space-y-1">
            <li>
              <strong>Supabase</strong>（5章の表の事業者）: ログインを始めるとき、ログインした状態を確かめるとき、ログアウトするとき。送られるのは、ログインのための情報（ログインの Cookie に入っている番号など）と、通信に必ず伴う情報（IP アドレス・ブラウザの種類など）です。
            </li>
            <li>
              <strong>Google</strong>（Google LLC・アメリカ合衆国）: ログインしているとき、画面右上にプロフィール画像を表示するため。送られるのは、画像の URL と、通信に必ず伴う情報（IP アドレス・ブラウザの種類など）です。どの画面から読み込んだか（参照元）は送らない設定にしています。
            </li>
          </ul>
        </li>
      </UL>

      <H2>9. どのくらい保存するか</H2>
      <UL>
        <li>
          <strong>アカウントと記録</strong>: アカウントがある間、保存します。アカウントを消すと、記録もすべて消えます。
        </li>
        <li>
          <strong>AIレポートの回数の記録（IP アドレス）</strong>: 記録した日から30日で消します（委託先の控え（バックアップ）に残った分は、委託先が定める期間で消えます）。
        </li>
        <li>
          <strong>ログイン・配信の記録</strong>: 委託先（Supabase・Vercel）が定める期間、保存されます。
        </li>
      </UL>

      <H2 id="requests">10. あなたの情報を見る・直す・消す・止める（開示などの求め）</H2>

      <H3>ご自身でできること</H3>
      <UL>
        <li>「過去の取引」として記録したものは、画面から1件ずつ消せます。</li>
        <li>練習場の売買の記録は、「リセット」でまとめて消せます。このとき、「過去の取引」として記録したものは消えません。</li>
        <li>
          画面から<strong>アカウントそのものを消す機能は、今はありません</strong>。下の窓口にご連絡ください。
        </li>
      </UL>

      <H3>窓口に求められること</H3>
      <P>次のことを、1章の連絡先に求められます。</P>
      <UL>
        <li>利用目的を知らせること</li>
        <li>保存している情報を見せること（開示。原則として電子データでお送りします）</li>
        <li>内容を直す・足す・消すこと（訂正など）</li>
        <li>使うのをやめること・消すこと（利用の停止など）</li>
        <li>第三者への提供をやめること</li>
        <li>アカウントと、すべての記録を消すこと</li>
      </UL>
      <P>
        <strong>求め方</strong>: 本サービスのログインに使っている Google アカウントのメールアドレスから、1章の連絡先へメールをお送りください。ご本人であることを確かめたうえで、遅滞なく対応します。手数料はかかりません。求めに応じられない場合は、その理由をお知らせします。
      </P>

      <H2>11. 安全管理のための措置</H2>
      <UL>
        <li>
          <strong>基本方針</strong>: 法令とガイドラインを守ること、問い合わせと苦情の窓口（1章）を設けることを基本方針としています。
        </li>
        <li>
          <strong>取扱いの決まり</strong>: 集める・使う・保存する・消すの各段階で、扱い方と責任者を決めています。責任者は運営者です。
        </li>
        <li>
          <strong>組織と人の面</strong>: 個人情報を扱うのは運営者だけです。
        </li>
        <li>
          <strong>物の面</strong>: 管理に使う端末は、運営者以外が使えないように管理しています。
        </li>
        <li>
          <strong>技術の面</strong>:
          <ul className="list-disc pl-6 mt-1 space-y-1">
            <li>あなたの記録が入ったデータベースには、利用者のブラウザから直接さわれない設定にしています。読み書きできるのは本サービスのサーバーだけで、サーバーはログインしている本人の記録だけを扱います。</li>
            <li>通信は暗号化（HTTPS）しています。</li>
            <li>管理用の鍵はサーバーの中だけに置き、画面には出しません。</li>
            <li>運営に使うアカウント（Supabase・Vercel・GitHub・Google）には、2段階認証を設定しています。</li>
          </ul>
        </li>
        <li>
          <strong>外国での取扱い</strong>: 5章のとおりです。
        </li>
      </UL>

      <H2>12. 苦情・お問い合わせの窓口</H2>
      <P>1章の連絡先にお送りください。</P>

      <H2>13. このページの改定</H2>
      <P>内容を改めるときは、このページを書き換え、上の「最終改定日」を改めます。利用目的を変えるときや、外部の AI への送信を始めるときなどの大事な変更は、効力が生じる前に本サービスの画面でもお知らせします。</P>

      <H2>14. 準拠法</H2>
      <P>このページは、日本の法令（個人情報の保護に関する法律など）にもとづいて定めています。</P>
    </article>
  )
}
