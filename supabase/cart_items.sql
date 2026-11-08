-- Tabel keranjang warga (OpsI B: cart lintas device).
-- Unique (resident_id, reward_id) menjamin "1 akun = 1 cart" (item tidak bisa dobel).
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  resident_id uuid not null references public.users(id) on delete cascade,
  reward_id uuid not null references public.rewards(id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (resident_id, reward_id)
);

-- Konsisten dengan tabel lain selama tahap development.
alter table public.cart_items disable row level security;

-- Supaya PostgREST langsung mengenali tabel baru tanpa perlu restart.
notify pgrst, 'reload schema';
