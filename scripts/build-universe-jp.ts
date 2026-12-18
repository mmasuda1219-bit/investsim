// 記録できる日本株の一覧（東証の内国株式）の生成スクリプト（2026-12-10 出荷S2）。
//
// 実行: npx tsx scripts/build-universe-jp.ts --file <JPX の「東証上場銘柄一覧」の Excel（data_j.xlsx。.xls は不可）>
// 出力: data/universe-jp.json（git にコミットする。本番はこのファイルを読むだけ）
//
// 入力の Excel は **リポジトリに入れない**（JPX のサイト利用規約の二次利用の論点があるため。DATA-SOURCES.md §1.5）。
// オーナーが JPX のページからブラウザで保存したファイルの場所を --file で渡す。
// このスクリプトは JPX には取りに行かない（自動の取得は 403）。ネットワークに出るのは Yahoo の quote() だけ。
//
// 原則9（過去データは必ず実データ）:
//   ここに載る銘柄は「JPX の一覧に内国株式（プライム・スタンダード・グロース）として載っていて」かつ
//   「Yahoo が実際に円の値段を返した」ものだけ。値が取れなかった銘柄は落とし、件数とコードの例を出力する。
//   手打ちの銘柄・推測の値は1件も入れない。時価総額が無ければ入れない（0 を入れない）。
//
// 配布形式の変化に気づくため、次のときは **書き出さずに止める**:
//   - 見出しの列名が違う ／ 見たことのない「市場・商品区分」が出た ／ 内国株式の証券コードが4桁の形でない
//     （5桁で名前が優先株・社債型種類株式の行だけは、普通株でないので落として続ける。NON_COMMON_*）
//   - 一覧の日付が1つに決まらない ／ Yahoo への問い合わせが3回続けて失敗した（または返りが0件の）塊がある
//   - 値段が付かなかった銘柄が内国株式の 1% を超えた ／ xlsx の共有文字列の数が、ファイルに書いてある数と合わない
//
// 受けるのは xlsx だけ（古い形式の .xls は zip ではないので読めない。その場合は止まる。Excel で xlsx に保存し直す）。
// xlsx を読む部品は足さない（新しい依存を入れない）。xlsx は zip なので、zip の中央ディレクトリを自分で読み、
// xl/sharedStrings.xml と xl/worksheets/sheet1.xml だけを取り出す。
import fs from 'fs'
import path from 'path'
import zlib from 'zlib'
import type { UniverseJpFile, UniverseStock } from '../lib/market/universe-core'

/** Yahoo の quote() は配列を受ける。build-universe.ts と同じ刻み・同じ間隔。 */
const QUOTE_CHUNK = 300
const CHUNK_SPACING_MS = 1200
const CHUNK_RETRIES = 3
/** 値段が付かなかった銘柄がこの割合を超えたら止める（Yahoo の不調で一覧が黙って痩せるのを防ぐ。2026-12-16 の実測は 0件）。 */
const MAX_UNPRICED_RATIO = 0.01

/** 見出しの列名（この順。違っていたら止める）。 */
const HEADER = ['日付', 'コード', '銘柄名', '市場・商品区分', '33業種コード', '33業種区分', '17業種コード', '17業種区分', '規模コード', '規模区分'] as const

/** 残す区分（内国株式の3つ）→ 一覧に書く上場区分の名前。 */
const KEEP: Record<string, string> = {
  'プライム（内国株式）': '東証プライム',
  'スタンダード（内国株式）': '東証スタンダード',
  'グロース（内国株式）': '東証グロース',
}

/** 知っているが残さない区分（オーナー決定1: ETF・REIT・PRO Market・外国株は除く）。ここにも KEEP にも無い区分が出たら止める。 */
const SKIP = new Set([
  'ETF・ETN',
  'PRO Market',
  'REIT・ベンチャーファンド・カントリーファンド・インフラファンド',
  'プライム（外国株式）',
  'スタンダード（外国株式）',
  'グロース（外国株式）',
  '出資証券',
])

/** 内国株式の普通株の証券コード（4桁。2024年から「130A」のような英字入りがある）。 */
const CODE = /^[0-9][0-9A-Z]{3}$/

/**
 * 普通株でない株（優先株・社債型種類株式）。JPX の一覧では「プライム（内国株式）」に入っているが、
 * 証券コードが5桁（普通株の4桁＋1桁）で、名前に種類が書いてある（例: 25935 伊藤園第1種優先株式・94345 ソフトバンク第1回社債型種類株式）。
 * 米国の一覧（build-universe.ts）が優先株を落としているのと同じ扱いで、**一覧に入れない**。
 * 「5桁で、名前がこの形」の両方がそろった行だけを落とす。片方だけ（5桁なのに名前が違う・4桁なのに名前がこの形）は
 * 見たことのない形なので止める。
 */
const NON_COMMON_CODE = /^[0-9][0-9A-Z]{3}[0-9]$/
const NON_COMMON_NAME = /優先株式|種類株式/

function fail(message: string): never {
  console.error(`\n中止: ${message}`)
  console.error('data/universe-jp.json は書き換えていません。')
  process.exit(1)
}

// ── zip（xlsx）から1ファイルを取り出す ─────────────────────────────────
// 末尾の「中央ディレクトリの終わり」→ 中央ディレクトリ → 各ファイルの位置、の順に読む。
// 圧縮は 0（無圧縮）と 8（deflate）だけに対応する。それ以外・ZIP64 は止める。
function readZipEntries(buf: Buffer, names: string[]): Map<string, string> {
  const EOCD = 0x06054b50
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === EOCD) { eocd = i; break }
  }
  if (eocd < 0) fail('zip（xlsx）の形をしていません（中央ディレクトリの終わりが見つからない）。古い形式の .xls は読めません。Excel で xlsx に保存し直してください')
  const total = buf.readUInt16LE(eocd + 10)
  let p = buf.readUInt32LE(eocd + 16)
  if (total === 0xffff || p === 0xffffffff) fail('ZIP64 の xlsx には対応していません')

  const out = new Map<string, string>()
  for (let n = 0; n < total; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) fail('zip の中央ディレクトリが読めません')
    const method = buf.readUInt16LE(p + 10)
    const compSize = buf.readUInt32LE(p + 20)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    const localOffset = buf.readUInt32LE(p + 42)
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen)
    if (names.includes(name)) {
      if (buf.readUInt32LE(localOffset) !== 0x04034b50) fail(`zip の中の ${name} の位置が読めません`)
      const dataStart = localOffset + 30 + buf.readUInt16LE(localOffset + 26) + buf.readUInt16LE(localOffset + 28)
      const data = buf.subarray(dataStart, dataStart + compSize)
      if (method === 0) out.set(name, data.toString('utf8'))
      else if (method === 8) out.set(name, zlib.inflateRawSync(data).toString('utf8'))
      else fail(`${name} の圧縮方式（${method}）には対応していません`)
    }
    p += 46 + nameLen + extraLen + commentLen
  }
  for (const name of names) if (!out.has(name)) fail(`xlsx の中に ${name} がありません（配布形式が変わった可能性）`)
  return out
}

/** XML の文字参照を戻す。数値の参照（&#12354; と &#x3042;）も。&amp; は最後（&amp;lt; を < にしない）。 */
const unesc = (s: string) =>
  s.replace(/&#x([0-9a-fA-F]+);/g, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')

/** 1つの文字列の要素（<si>・<is>）の中身から文字を取る。ふりがな（<rPh>…</rPh>）は先に取り除く（名前の後ろに読みが付いてしまう）。 */
const textOf = (inner: string) =>
  unesc([...inner.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(x => x[1]).join(''))

/** シートを「行 × 列」の文字列の表にする（共有文字列・インライン文字列・数値）。 */
function readSheet(file: string): string[][] {
  const SHARED = 'xl/sharedStrings.xml'
  const SHEET = 'xl/worksheets/sheet1.xml'
  const entries = readZipEntries(fs.readFileSync(file), [SHARED, SHEET])
  const sharedXml = entries.get(SHARED)!
  // 空の要素（<si/>）も1件に数える（落とすと、その後ろの番号が全部ずれて別の銘柄の名前が付く）
  const shared = [...sharedXml.matchAll(/<si\s*\/>|<si>([\s\S]*?)<\/si>/g)].map(m => textOf(m[1] ?? ''))
  const declared = sharedXml.match(/<sst\b[^>]*\buniqueCount="(\d+)"/)?.[1]
  if (declared === undefined) fail('xlsx の共有文字列に uniqueCount がありません（配布形式が変わった可能性）')
  if (Number(declared) !== shared.length) fail(`xlsx の共有文字列の数が合いません（ファイルに書いてある数 ${declared}・読めた数 ${shared.length}）。読み方がずれている可能性があります`)
  const colIdx = (ref: string) => {
    let n = 0
    for (const c of ref.match(/^[A-Z]+/)![0]) n = n * 26 + c.charCodeAt(0) - 64
    return n - 1
  }
  return [...entries.get(SHEET)!.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map(r => {
    const out: string[] = []
    for (const c of r[1].matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const t = (c[2].match(/t="(\w+)"/) || [])[1]
      const v = c[3] ? (c[3].match(/<v>([\s\S]*?)<\/v>/) || [])[1] : undefined
      const value = t === 's' ? shared[Number(v)] : t === 'inlineStr' ? textOf(c[3] ?? '') : unesc(v ?? '')
      if (t === 's' && value === undefined) fail(`xlsx のセル ${c[1]} が、無い共有文字列（${v}）を指しています`)
      out[colIdx(c[1])] = (value ?? '').trim()
    }
    return out
  })
}

interface Row { symbol: string; name: string; exchange: string; industry?: string }

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

async function main() {
  const at = process.argv.indexOf('--file')
  const file = at >= 0 ? process.argv[at + 1] : undefined
  if (!file) fail('使い方: npx tsx scripts/build-universe-jp.ts --file <JPX の data_j.xlsx>')
  if (!fs.existsSync(file)) fail(`ファイルがありません: ${file}`)

  console.log(`JPX の一覧を読み込み中… ${file}`)
  const table = readSheet(file)
  const header = table[0] ?? []
  const headerOk = HEADER.every((h, i) => header[i] === h)
  if (!headerOk) fail(`見出しの列名が想定と違います。想定: ${HEADER.join(', ')} ／ 実際: ${header.join(', ')}`)

  const body = table.slice(1).filter(r => r.some(c => c))
  const counts: Record<string, number> = {}
  const dates = new Set<string>()
  const rows: Row[] = []
  const nonCommon: string[] = []
  for (const r of body) {
    const [date, code, name, market, , industry] = r
    counts[market] = (counts[market] ?? 0) + 1
    if (!(market in KEEP)) {
      if (!SKIP.has(market)) fail(`見たことのない「市場・商品区分」があります: 「${market}」（コード ${code}）。残すか除くかを決めて KEEP か SKIP に足してください`)
      continue
    }
    const plainName = (name ?? '').normalize('NFKC')
    if (NON_COMMON_CODE.test(code) && NON_COMMON_NAME.test(plainName)) { nonCommon.push(`${code} ${plainName}`); continue }
    if (NON_COMMON_NAME.test(plainName)) fail(`証券コードは4桁なのに、名前が優先株・種類株式の形の行があります: コード「${code}」・${name}`)
    if (!CODE.test(code)) fail(`内国株式なのに証券コードが4桁の形でない行があります: コード「${code}」・${name}・${market}`)
    if (!name) fail(`銘柄名が空の行があります: コード ${code}`)
    dates.add(date)
    rows.push({
      symbol: `${code}.T`,
      // 表示用にそろえる（全角の英数字 → 半角、半角カタカナ → 全角）。名前そのものは JPX の一覧のまま
      name: name.normalize('NFKC').trim(),
      exchange: KEEP[market],
      industry: industry && industry !== '-' ? industry : undefined,
    })
  }
  console.log('市場・商品区分ごとの件数:')
  for (const [k, v] of Object.entries(counts)) console.log(`  ${k in KEEP ? '残す' : '除く'}  ${v}  ${k}`)

  console.log(`普通株でないので除く（優先株・社債型種類株式）: ${nonCommon.length}件${nonCommon.length ? `（${nonCommon.join(' / ')}）` : ''}`)

  if (dates.size !== 1) fail(`一覧の日付が1つに決まりません: ${[...dates].join(', ')}`)
  const rawDate = [...dates][0]
  if (!/^\d{8}$/.test(rawDate)) fail(`一覧の日付の形が想定と違います: ${rawDate}`)
  const listDate = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`

  const dup = rows.map(r => r.symbol).filter((s, i, a) => a.indexOf(s) !== i)
  if (dup.length) fail(`証券コードが重複しています: ${dup.slice(0, 5).join(', ')}`)
  console.log(`内国株式: ${rows.length}件（一覧の日付 ${listDate}）`)

  console.log(`Yahoo で実際に値が付くかを検証中（${QUOTE_CHUNK}件ずつ）…`)
  const { default: YahooFinance } = await import('yahoo-finance2')
  const yf = new YahooFinance({ suppressNotices: ['yahooSurvey'] })

  const verified: UniverseStock[] = []
  const unpriced: string[] = []
  const notJpy: string[] = []
  for (let i = 0; i < rows.length; i += QUOTE_CHUNK) {
    const chunk = rows.slice(i, i + QUOTE_CHUNK)
    let quotes: any[] | null = null
    let lastError = ''
    for (let attempt = 1; attempt <= CHUNK_RETRIES && !quotes; attempt++) {
      try {
        const got = await yf.quote(chunk.map(r => r.symbol), { return: 'array' } as any) as any[]
        // 返りが0件の塊は「全部値段が付かなかった」ではなく、問い合わせの失敗として扱う（やり直す）
        if (!Array.isArray(got) || got.length === 0) throw new Error('返りが0件')
        quotes = got
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e)
        console.warn(`  ! ${i}〜${i + chunk.length} の取得に失敗（${attempt}/${CHUNK_RETRIES}）: ${lastError.slice(0, 200)}`)
        await sleep(CHUNK_SPACING_MS * 4 * attempt)
      }
    }
    // 塊ごと落として続けると、300社が黙って一覧から消える。取れなかったら書き出さずに止める。
    if (!quotes) fail(`Yahoo への問い合わせが ${CHUNK_RETRIES} 回続けて失敗しました（${i}〜${i + chunk.length}）: ${lastError.slice(0, 300)}`)
    const bySymbol = new Map(quotes.map(q => [String(q.symbol).toUpperCase(), q]))
    for (const r of chunk) {
      const q = bySymbol.get(r.symbol)
      // 原則9: 価格が実際に返ってきた銘柄だけを「記録できる」と認める。
      const price = q?.regularMarketPrice
      if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) { unpriced.push(r.symbol); continue }
      if (q.currency !== 'JPY') { notJpy.push(`${r.symbol}(${q.currency ?? '通貨なし'})`); continue }
      const nameEn = String(q.longName || q.shortName || '').trim()
      const stock: UniverseStock = {
        symbol: r.symbol,
        name: r.name,
        ...(nameEn ? { nameEn } : {}),
        exchange: r.exchange,
        ...(r.industry ? { industry: r.industry } : {}),
        // 時価総額（円）。無ければ入れない（0 を入れない）。米国の一覧（ドル）とは比べない。
        ...(typeof q.marketCap === 'number' && q.marketCap > 0 ? { marketCap: q.marketCap } : {}),
        currency: 'JPY',
      }
      verified.push(stock)
    }
    process.stdout.write(`  ${Math.min(i + QUOTE_CHUNK, rows.length)}/${rows.length}\r`)
    await sleep(CHUNK_SPACING_MS)
  }

  if (unpriced.length > rows.length * MAX_UNPRICED_RATIO) {
    fail(`値段が付かなかった銘柄が多すぎます（${unpriced.length}件・内国株式 ${rows.length}件の ${(MAX_UNPRICED_RATIO * 100).toFixed(0)}% を超えた）。Yahoo の不調の可能性があります。例: ${unpriced.slice(0, 10).join(', ')}`)
  }

  verified.sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0) || a.symbol.localeCompare(b.symbol))

  const out: UniverseJpFile = {
    // 出典と鮮度をデータ自身に持たせる。
    source: 'JPX 東証上場銘柄一覧（data_j.xlsx）の内国株式（プライム・スタンダード・グロース）',
    listDate,
    builtAt: new Date().toISOString(),
    priceVerifiedBy: 'yahoo-finance2 quote()',
    count: verified.length,
    stocks: verified,
  }
  const outPath = path.join(process.cwd(), 'data', 'universe-jp.json')
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, JSON.stringify(out, null, 0) + '\n')

  const byExchange: Record<string, number> = {}
  for (const s of verified) byExchange[s.exchange] = (byExchange[s.exchange] ?? 0) + 1
  console.log(`\n完了: ${verified.length}件を data/universe-jp.json に書き出しました（一覧の日付 ${listDate}）`)
  console.log(`  ${Object.entries(byExchange).map(([k, v]) => `${k} ${v}`).join(' / ')}`)
  console.log(`  普通株でなく除外（優先株・社債型種類株式）: ${nonCommon.length}件`)
  console.log(`  値段が付かず除外: ${unpriced.length}件${unpriced.length ? `（例: ${unpriced.slice(0, 10).join(', ')}）` : ''}`)
  console.log(`  通貨が円でなく除外: ${notJpy.length}件${notJpy.length ? `（例: ${notJpy.slice(0, 10).join(', ')}）` : ''}`)
  console.log(`  時価総額あり: ${verified.filter(s => typeof s.marketCap === 'number').length}件 / 英語名あり: ${verified.filter(s => s.nameEn).length}件`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
