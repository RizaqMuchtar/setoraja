-- =====================================================================
-- SetorAja — RPC: redeem_reward
-- Fungsi atomik untuk penukaran hadiah oleh warga.
-- Jalankan di Supabase Dashboard > SQL Editor.
-- =====================================================================

create or replace function public.redeem_reward(
  p_resident_id uuid,
  p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resident    public.users%rowtype;
  v_reward      public.rewards%rowtype;
  v_item        jsonb;
  v_qty         integer;
  v_total       integer := 0;
  v_new_balance integer;
begin
  -- Validasi input
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('ok', false, 'message', 'Keranjang masih kosong.');
  end if;

  -- Lock baris warga supaya aman dari race condition
  select * into v_resident from public.users where id = p_resident_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', 'Akun warga tidak ditemukan.');
  end if;
  if v_resident.status <> 'active' then
    return jsonb_build_object('ok', false, 'message', 'Akun Anda dinonaktifkan. Hubungi pengurus RW06.');
  end if;

  -- Pass 1: validasi & hitung total poin
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_item->>'quantity')::integer, 0);
    if v_qty <= 0 then
      return jsonb_build_object('ok', false, 'message', 'Jumlah barang tidak valid.');
    end if;

    select * into v_reward from public.rewards where id = (v_item->>'reward_id')::uuid for update;
    if not found then
      return jsonb_build_object('ok', false, 'message', 'Barang tidak ditemukan.');
    end if;
    if not v_reward.is_active then
      return jsonb_build_object('ok', false, 'message', format('%s sudah tidak tersedia.', v_reward.item_name));
    end if;
    if v_reward.stock_quantity < v_qty then
      return jsonb_build_object('ok', false, 'message', format('Stok %s tidak mencukupi.', v_reward.item_name));
    end if;

    v_total := v_total + (v_reward.point_cost * v_qty);
  end loop;

  if v_resident.total_points < v_total then
    return jsonb_build_object('ok', false, 'message', 'Poin tidak mencukupi.');
  end if;

  -- Pass 2: terapkan perubahan
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    select * into v_reward from public.rewards where id = (v_item->>'reward_id')::uuid;

    insert into public.redemptions (resident_id, reward_id, quantity, points_spent, status)
    values (p_resident_id, v_reward.id, v_qty, v_reward.point_cost * v_qty, 'pending');

    update public.rewards
       set stock_quantity = stock_quantity - v_qty,
           updated_at = now()
     where id = v_reward.id;
  end loop;

  v_new_balance := v_resident.total_points - v_total;

  update public.users
     set total_points = v_new_balance,
         updated_at = now()
   where id = p_resident_id;

  return jsonb_build_object(
    'ok', true,
    'message', 'Penukaran berhasil diajukan.',
    'new_balance', v_new_balance,
    'points_spent', v_total
  );
end;
$$;

-- Izinkan pemanggilan dari client (anon key) selama fase development.
grant execute on function public.redeem_reward(uuid, jsonb) to anon, authenticated;
