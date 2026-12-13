-- 練習の売買から «お金の残高» をなくす（2026-12-10 オーナー決定・出荷S1・本番は 2026-12-18）。
--
-- 背景: 「書く」（/trade）と銘柄詳細の窓（TradeModal）は、これまで execute_trade（0006）で
--   仮想の現金 $100,000 を増減させていた。オーナー決定で残高そのものをやめ、
--   「銘柄・買うか売るか・株数・その時の株価・理由」を記録するだけにする。
--   持ち株の数は今までどおり数え、記録上の持ち株を超える売りは止める（insufficient_shares）。
--
-- このファイルがすること: 残高を見ない新しい関数 record_practice_trade を **足すだけ**。
--
-- なぜ2段（広げる → 縮める）で進めるか:
--   このファイルでは execute_trade・reset_portfolio・portfolios.cash の列を **変えない・消さない**。
--   (a) SQL を貼る時刻と、新しいコードを本番に出す時刻は必ずずれる。先に関数を足しておけば、
--       古いコード（execute_trade を呼ぶ）も新しいコード（record_practice_trade を呼ぶ）も動く。
--   (b) 新しいコードに不具合があって古い版に戻しても、execute_trade と cash が残っているので壊れない。
--       ただし古い版に戻した場合、その間に新しいコードで記録した売買は残高（cash）に反映されていない
--       （画面は落ちないが、残高の数字は記録と合わない）。
--   (c) cash の列と execute_trade を消す（縮める）のは、あとの出荷S3（/privacy の改定と同じ日）で行う。
--   それまで portfolios.cash には古い数字が残るが、新しいコードは読まないし書かない。
--
-- 0006・0007 とのつながり:
--   0006 execute_trade      … 残したまま。新しいコードからは呼ばれなくなる（S3 で消す）。
--   0006 reset_portfolio    … そのまま使う（持ち株と練習の記録を消す。cash を 100000 に戻す処理も残るが、どこにも出さない）。
--   0007 record_past_trade  … 過去の取引の記録。持ち株を動かさないのは今までどおり（このファイルでは触らない）。
--   trades.source           … record_practice_trade は列を指定しないので、0007 の既定値 'practice' が入る（execute_trade と同じ）。
--
-- 100株単位（東証の銘柄）の判定はここに入れない。市場の判定を TypeScript と SQL の2か所に持つと
--   いつか食い違うので、lib/market/universe-core.ts の lotOf と lib/portfolio/server.ts の1か所で行う。
--
-- 権限: 管理用の鍵（service_role）だけが呼べるようにする（ファイルの末尾の revoke・grant の2行。2026-12-13 レビュー W4）。
--   Supabase では public スキーマの関数は、何もしないと anon・authenticated（ブラウザから届く鍵）にも実行の権限が付く。
--   portfolios・trades は RLS が有効でポリシーが無く、関数は呼んだ人の権限で動く（security definer にしない）ので、
--   これまでも表には書けなかったが、関数そのものを呼べないようにして二重に守る。
--   0006・0007 の関数には grant・revoke が書かれていない（このファイルでは触らない。そろえるのは S3）。
--
-- 貼る手順（本番）:
--   1. オーナーが Supabase Dashboard → SQL Editor にこのファイルの中身を全部貼って実行する。
--      create or replace と revoke・grant だけなので、何度貼っても同じ結果になる（表・列・データには触らない）。
--   2. qa が rpc('record_practice_trade', わざと誤った入力) を呼び、ok=false・error_code='bad_input' が返ることを確かめる
--      （誤った入力は表に1行も書かずに返る）。
--   3. そのあとで新しいコードを本番に出す。順番を逆にしない（関数が無いと「書く」の記録が全部失敗する）。

/**
 * 練習の売買を1回記録する。成立すれば持ち株と取引記録を不可分に更新する。**お金の残高は見ない・動かさない。**
 *
 * 引数は execute_trade（0006）と同じ7つ。
 *
 * 戻り値:
 *   ok         … 記録できたか
 *   error_code … 'insufficient_shares' | 'bad_input'（ok時はnull）
 *   positions  … 記録後の持ち株（失敗時は現在値）
 *   trade_id   … 記録した取引のid（失敗時はnull）
 *
 * 持ち株の形は lib/portfolio.ts の Position[] のまま:
 *   [{"symbol":"AAPL","name":"Apple Inc.","shares":10,"avgCost":100}]
 */
create or replace function public.record_practice_trade(
  p_user_id uuid,
  p_symbol  text,
  p_name    text,
  p_action  text,
  p_shares  numeric,
  p_price   numeric,
  p_reason  text
)
returns table (ok boolean, error_code text, positions jsonb, trade_id uuid)
language plpgsql
as $$
declare
  v_positions jsonb;
  v_idx       integer;
  v_elem      jsonb;
  v_shares    numeric;
  v_avg       numeric;
  v_trade_id  uuid;
begin
  if p_action not in ('buy', 'sell')
     or p_shares is null or p_shares <= 0
     or p_price  is null or p_price  <= 0
     or p_symbol is null or p_symbol = '' then
    return query select false, 'bad_input'::text, '[]'::jsonb, null::uuid;
    return;
  end if;

  -- 初回はここで作る。作成と取得を分けると、同時実行で二重作成になる。
  insert into public.portfolios (user_id) values (p_user_id)
  on conflict (user_id) do nothing;

  -- 行ロック。これ以降この利用者の売買は直列化され、持ち株の判定と更新の間に
  -- 別の売買が割り込めなくなる（二重クリックで持ち株より多く売れてしまうのを防ぐ）。
  select p.positions into v_positions
    from public.portfolios p
   where p.user_id = p_user_id
     for update;

  -- 対象銘柄の現在の持ち株を探す（jsonb配列の何番目か）。
  select (t.idx - 1), t.elem into v_idx, v_elem
    from jsonb_array_elements(v_positions) with ordinality as t(elem, idx)
   where t.elem->>'symbol' = p_symbol
   limit 1;

  if p_action = 'buy' then
    if v_elem is null then
      v_positions := v_positions || jsonb_build_array(jsonb_build_object(
        'symbol', p_symbol, 'name', p_name, 'shares', p_shares, 'avgCost', p_price));
    else
      -- 加重平均で取得単価を引き直す（execute_trade と同じ計算）。
      v_shares := (v_elem->>'shares')::numeric + p_shares;
      v_avg    := ((v_elem->>'avgCost')::numeric * (v_elem->>'shares')::numeric
                   + p_price * p_shares) / v_shares;
      v_positions := jsonb_set(v_positions, array[v_idx::text],
        jsonb_build_object('symbol', p_symbol, 'name', v_elem->>'name',
                           'shares', v_shares, 'avgCost', v_avg));
    end if;

  else -- sell
    if v_elem is null or (v_elem->>'shares')::numeric < p_shares then
      return query select false, 'insufficient_shares'::text, v_positions, null::uuid;
      return;
    end if;
    v_shares := (v_elem->>'shares')::numeric - p_shares;

    if v_shares = 0 then
      -- 全部売ったら持ち株から取り除く（jsonb - integer は配列のn番目を削除）。
      v_positions := v_positions - v_idx;
    else
      -- 売っても平均取得単価は変えない（実現損益は取引記録から計算する）。
      v_positions := jsonb_set(v_positions, array[v_idx::text],
        jsonb_build_object('symbol', p_symbol, 'name', v_elem->>'name',
                           'shares', v_shares, 'avgCost', (v_elem->>'avgCost')::numeric));
    end if;
  end if;

  update public.portfolios
     set positions = v_positions, updated_at = now()
   where user_id = p_user_id;

  insert into public.trades (user_id, symbol, name, action, shares, price, reason)
  values (p_user_id, p_symbol, p_name, p_action, p_shares, p_price,
          nullif(btrim(coalesce(p_reason, '')), ''))
  returning id into v_trade_id;

  return query select true, null::text, v_positions, v_trade_id;
end;
$$;

-- 呼べるのは管理用の鍵（service_role）だけにする。引数の型は上の定義と同じ7つ。何度実行しても同じ結果。
revoke execute on function public.record_practice_trade(uuid, text, text, text, numeric, numeric, text) from public, anon, authenticated;
grant execute on function public.record_practice_trade(uuid, text, text, text, numeric, numeric, text) to service_role;
