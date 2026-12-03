-- =====================================================================
-- SetorAja — Storage: bucket gambar hadiah
-- Bucket publik untuk menyimpan foto hadiah + RLS policy.
-- Jalankan di Supabase Dashboard > SQL Editor.
-- Aman dijalankan berulang (idempotent).
-- =====================================================================

insert into storage.buckets (id, name, public)
values ('reward-images', 'reward-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read reward-images"   on storage.objects;
drop policy if exists "Anon write reward-images"    on storage.objects;
drop policy if exists "Anon update reward-images"   on storage.objects;
drop policy if exists "Anon delete reward-images"   on storage.objects;

create policy "Public read reward-images"
on storage.objects for select using (bucket_id = 'reward-images');

create policy "Anon write reward-images"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'reward-images');

create policy "Anon update reward-images"
on storage.objects for update to anon, authenticated
using (bucket_id = 'reward-images');

create policy "Anon delete reward-images"
on storage.objects for delete to anon, authenticated
using (bucket_id = 'reward-images');

-- Wipe gambar eksisting (diisi manual lagi nanti).
update public.rewards set image_url = null where image_url is not null;
