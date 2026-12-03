# Ganti Input Gambar ke Upload Image

> **Workspace:** c:\Users\bdstd\Downloads\rm\setoraja

---

**User**

jangan ubah code dulu 
kasih aja rancang/draft potongan code nya 
kasih tau u bakal ngapain aja

pada `c:\Users\bdstd\Downloads\rm\setoraja\app\admin\rewards``c:\Users\bdstd\Downloads\rm\setoraja\app\admin\rewards\rewards-client.tsx`,
saya ingin ganti form imput gambar eksisting (link to image) menjadi upload image (by search file image dam drag and drop)

pasti, kita akan melakukan perubahan pada struktur table beserta penyimpanannya .
- apakah supabase bisa simpan image?
- jika ya, bagaimana cara untuk menampilkannya?
- perubahan nya dimana saja dan bagaimana perubahannya
- note: saya pakai supabase yg free jee

seluruh image yg udah ada isinya, kita wipe aja. nanti gw input manual

**Assistant**

I'll first explore the codebase to understand the current structure before drafting a plan. Let me read the related files.

Let me examine the rewards API layer, the Supabase client setup, and SQL files.

Let me read the rewards API layer and the Supabase client setup files.

Let me check the types definition for rewards, next config (image domains), and package.json.

Let me check the types.ts structure for rewards and the next.config.js.

Let me check where `image_url` is consumed elsewhere (resident side) so the plan covers all touchpoints.

Sudah saya telusuri. Berikut jawaban pertanyaanmu + rancangan (draft) perubahannya. **Belum ada file yang saya ubah** — ini murni rencana.

## 1. Apakah Supabase bisa simpan image?

**Ya.** Supabase punya **Storage** (di atas S3). Di **free tier**:
- Ukuran penyimpanan ± **1 GB** (gratis, naik pakai egress/bandwidth ± 5 GB/bulan).
- Batas per file default ± **50 MB** (bisa diatur di bucket settings).
- Karena aplikasimu pakai `anon key`, bucket harus di-set **public** dan diberi **RLS policy** agar bisa upload/read.

Kesimpulan: cukup banget untuk foto hadiah (resize/dikompres dulu idealnya).

## 2. Cara menampilkannya?

Bucket public → ambil URL publik lewat `getPublicUrl()`. Struktur DB tidak perlu berubah: kolom `image_url` tetap `text` tapi **isinya URL publik Supabase** (bukan link luar). Hasilnya:

- Admin (`<img>`) dan Warga [rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/rewards/rewards-client.tsx) sudah pakai tag `<img>`, **tidak perlu remotePatterns** di `next.config.js`.
- Karena tetap disimpan sebagai URL penuh, seluruh kode yang membaca `image_url` (cart, resident-portal, dashboard) **tidak perlu diubah**.

## 3. Perubahan di mana saja

| # | File | Aksi |
|---|------|------|
| 1 | `supabase/storage_rewards.sql` (baru) | Buat bucket + policy + wipe data lama |
| 2 | `app/admin/rewards/rewards-client.tsx` | Ganti input URL → upload (klik + drag & drop) + preview |
| 3 | `lib/api/rewards.ts` | Tambah helper `uploadRewardImage()` |
| 4 | `app/admin/rewards/actions.ts` | **Tetap** (`image_url` masih URL) — kemungkinan tanpa perubahan |
| 5 | `lib/supabase/types.ts` | **Tidak berubah** (`image_url: string \| null`) |

---

## Draft kode

### (1) SQL — `supabase/storage_rewards.sql`
```sql
-- Buat bucket publik
insert into storage.buckets (id, name, public)
values ('reward-images', 'reward-images', true)
on conflict (id) do nothing;

-- RLS policy (development: anon boleh baca & tulis)
create policy "Public read reward-images"
on storage.objects for select
using (bucket_id = 'reward-images');

create policy "Anon write reward-images"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'reward-images');

create policy "Anon update reward-images"
on storage.objects for update to anon, authenticated
using (bucket_id = 'reward-images');

create policy "Anon delete reward-images"
on storage.objects for delete to anon, authenticated
using (bucket_id = 'reward-images');

-- WIPE: kosongkan gambar eksisting (diisi manual lagi nanti)
update public.rewards set image_url = null;
```

### (2) Helper upload — tambahan di `lib/api/rewards.ts`
```ts
import { createClient } from "@/lib/supabase/client";

const BUCKET = "reward-images";

export async function uploadRewardImage(file: File): Promise<string> {
  const supabase = createClient();
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
  const path = `rewards/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type });

  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
```

### (3) Draft dropzone di `rewards-client.tsx`
Ganti state `imageUrl` + input URL dengan:
```tsx
const [imageFile, setImageFile] = useState<File | null>(null);
const [imagePreview, setImagePreview] = useState("");   // objectURL / URL lama
const [isDragging, setIsDragging] = useState(false);

const applyFile = (file: File) => {
  if (!file.type.startsWith("image/")) return setModalError("File harus berupa gambar.");
  if (file.size > 5 * 1024 * 1024) return setModalError("Maksimal 5MB.");
  setImageFile(file);
  setImagePreview(URL.createObjectURL(file));
};
```
`handleSubmit`: sebelum kirim, kalau ada `imageFile` → `const url = await uploadRewardImage(imageFile)`, pakai itu sebagai `image_url`; kalau tidak, pakai `imagePreview` lama (atau `null`).

UI dropzone (ringkas):
```tsx
<div
  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
  onDragLeave={() => setIsDragging(false)}
  onDrop={(e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files?.[0]; if (f) applyFile(f); }}
  onClick={() => fileInputRef.current?.click()}
  className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer ${isDragging ? "border-green-500 bg-green-50" : "border-gray-300"}`}
>
  {imagePreview
    ? <img src={imagePreview} className="mx-auto h-24 w-24 object-cover rounded" />
    : <p className="text-sm text-gray-500">Tarik & lepas gambar, atau klik untuk pilih file</p>}
  <input ref={fileInputRef} type="file" accept="image/*" hidden
    onChange={(e) => { const f = e.target.files?.[0]; if (f) applyFile(f); }} />
</div>
```

---

## Yang akan saya lakukan (rencana eksekusi)
1. Buat tabel bucket + policy + statement wipe di SQL.
2. Tambah `uploadRewardImage()` di lapisan API.
3. Ubah form modal: hapus input "URL Gambar", tambah dropzone + preview + validasi tipe/ukuran.
4. Simpan hasil upload ke `image_url` (URL publik) — kode lain tak tersentuh.

Sebelum mulai, saya butuh 2 keputusan:

Oke, keputusanmu tercatat: **hapus gambar lama otomatis** + **limit 2 MB**. Sekarang saya jelaskan dulu perbedaan kedua metode upload biar kamu bisa pilih dengan mantap.

## Client-side vs Server Action

**1. Client-side (upload dari browser langsung ke Supabase)**

Alurnya:
```
Browser → pilih file → upload LANGSUNG ke Supabase Storage → dapat publicUrl → kirim cuma string URL ke server action → simpan ke DB
```

- Pakai `createClient()` dari [client.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/supabase/client.ts) (browser client).
- **Kelebihan:** bisa menampilkan **progress bar**, preview instan, tidak membebani server Next.js (file besar tidak lewat server), lebih cepat.
- **Kekurangan:** `anon key` terpapar di browser — siapa pun yang buka DevTools bisa lihat key itu dan (karena policy kita terbuka untuk anon) mengupload file. Untuk fase development ini masih OK.
- Butuh policy Storage yang mengizinkan `anon`/`authenticated` insert.

**2. Server Action (file dikirim ke server dulu)**

Alurnya:
```
Browser → pilih file → kirim File via FormData ke Server Action → server upload ke Supabase Storage → simpan URL ke DB
```

- Pakai `createClient()` dari [server.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/supabase/server.ts) (server client).
- **Kelebihan:** lebih aman (validasi tipe & ukuran bisa dipaksa di server yang tak bisa diakali browser), kredensial/token tidak sepenuhnya bergantung browser.
- **Kekurangan:** **tidak ada progress bar** (Server Action tidak expose progress), file besar "muter" lewat server Next.js dulu, dan ada limit payload body Server Action (default ~1 MB, perlu naikkan `bodySizeLimit` di `next.config.js` karena limit kita 2 MB).

## Rekomendasi untuk kasusmu

Karena kamu pakai **free tier** dan ingin **sederhana + ada preview + progress**, **Client-side** lebih pas. Server Action kebanyakan ribet di sini (harus naikkan bodySizeLimit + tidak ada progress), padahal keamanan ekstra-nya tidak terlalu penting untuk panel admin internal.

Mari saya konfirmasi pilihanmu:

Mantap, semua keputusan **final**: Server Action (FormData) + hapus gambar lama otomatis + limit 2 MB. Karena kamu minta **jangan ubah code dulu**, saya tidak pakai diff — ini murni draft & rencana.

## Ringkasan jawaban

- **Supabase bisa simpan image?** Ya, via **Storage** (bucket). Free tier ±1 GB, cukup untuk foto hadiah.
- **Cara menampilkan?** Bucket dibuat **public**, ambil URL pakai `getPublicUrl()`. Kolom `image_url` tetap `text` tapi isinya URL publik Supabase → seluruh kode lain (cart, resident portal, dashboard) **tidak perlu diubah**.

## Dampak perubahan

| File | Aksi |
|------|------|
| `supabase/storage_rewards.sql` | **Baru** — bucket + RLS policy + wipe `image_url` |
| `next.config.js` | Naikkan `bodySizeLimit` ke `3mb` (file 2 MB + overhead) |
| `lib/api/rewards.ts` | Tambah helper `getRewardById()` (untuk ambil gambar lama sebelum hapus) |
| `app/admin/rewards/actions.ts` | Ubah signature → terima `FormData`, upload + hapus gambar lama |
| `app/admin/rewards/rewards-client.tsx` | Ganti input URL → dropzone (klik + drag & drop) + preview |
| `lib/supabase/types.ts` | **Tidak berubah** |

---

## Draft kode

### (1) `supabase/storage_rewards.sql` (baru)
```sql
insert into storage.buckets (id, name, public)
values ('reward-images', 'reward-images', true)
on conflict (id) do nothing;

create policy "Public read reward-images"
on storage.objects for select using (bucket_id = 'reward-images');

create policy "Anon write reward-images"
on storage.objects for insert to anon, authenticated
with check (bucket_id = 'reward-images');

create policy "Anon update reward-images"
on storage.objects for update to anon, authenticated using (bucket_id = 'reward-images');

create policy "Anon delete reward-images"
on storage.objects for delete to anon, authenticated using (bucket_id = 'reward-images');

-- WIPE gambar eksisting (diisi manual lagi nanti)
update public.rewards set image_url = null;
```

### (2) `next.config.js`
```js
const nextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
  },
};
```

### (3) `lib/api/rewards.ts` — tambah helper
```ts
export async function getRewardById(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rewards").select("image_url").eq("id", id).single();
  if (error) throw error;
  return data;
}
```

### (4) `app/admin/rewards/actions.ts` — inti logika
```ts
const BUCKET = "reward-images";
const MAX_SIZE = 2 * 1024 * 1024;

function pathFromUrl(url: string | null) {
  if (!url) return null;
  const m = `/object/public/${BUCKET}/`;
  const i = url.indexOf(m);
  return i === -1 ? null : url.slice(i + m.length);
}

async function uploadImage(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("File harus berupa gambar.");
  if (file.size > MAX_SIZE) throw new Error("Ukuran gambar maksimal 2MB.");
  const supabase = await createClient();
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
  const path = `rewards/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET)
    .upload(path, file, { contentType: file.type });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

async function removeImage(url: string | null) {
  const path = pathFromUrl(url);
  if (!path) return;
  const supabase = await createClient();
  await supabase.storage.from(BUCKET).remove([path]);
}

// createRewardAction / updateRewardAction kini terima FormData:
// - baca item_name, point_cost, stock_quantity, supplier, is_active
// - file = formData.get("image") as File | null
// - CREATE: image_url = file ? await uploadImage(file) : null
// - UPDATE: ambil gambar lama via getRewardById(id); kalau ada file baru → upload baru lalu removeImage(lama)
```

### (5) `rewards-client.tsx` — dropzone
```tsx
const [imageFile, setImageFile] = useState<File | null>(null);
const [imagePreview, setImagePreview] = useState(""); // URL lama / objectURL
const [isDragging, setIsDragging] = useState(false);
const fileInputRef = useRef<HTMLInputElement>(null);

const applyFile = (file: File) => {
  if (!file.type.startsWith("image/")) return setModalError("File harus berupa gambar.");
  if (file.size > 2 * 1024 * 1024) return setModalError("Maksimal 2MB.");
  setImageFile(file);
  setImagePreview(URL.createObjectURL(file));
};

// handleSubmit: rakit FormData
const fd = new FormData();
fd.set("item_name", itemName);
fd.set("point_cost", pointCost);
fd.set("stock_quantity", stock);
fd.set("supplier", supplier);
fd.set("is_active", String(isActive));
if (imageFile) fd.set("image", imageFile);
// lalu panggil updateRewardAction(editing.id, fd) / createRewardAction(fd)
```

UI dropzone (ganti blok "URL Gambar"):
```tsx
<div
  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
  onDragLeave={() => setIsDragging(false)}
  onDrop={(e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files?.[0]; if (f) applyFile(f); }}
  onClick={() => fileInputRef.current?.click()}
  className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer ${isDragging ? "border-green-500 bg-green-50" : "border-gray-300"}`}
>
  {imagePreview
    ? <img src={imagePreview} alt="Preview" className="mx-auto h-24 w-24 object-cover rounded" />
    : <p className="text-sm text-gray-500">Tarik &amp; lepas gambar, atau klik untuk pilih file (maks 2MB)</p>}
  <input ref={fileInputRef} type="file" accept="image/*" hidden
    onChange={(e) => { const f = e.target.files?.[0]; if (f) applyFile(f); }} />
</div>
```

---

## Yang akan saya lakukan (saat kamu setuju)

1. **Buat** `supabase/storage_rewards.sql` → kamu jalankan di Supabase SQL Editor (buat bucket + policy + wipe `image_url`).
2. **Ubah** `next.config.js` → naikkan `bodySizeLimit`.
3. **Tambah** `getRewardById()` di [rewards.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/rewards.ts).
4. **Ubah** [actions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/actions.ts) → terima `FormData`, upload ke Storage, hapus gambar lama otomatis.
5. **Ubah** [rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx) → ganti input URL jadi dropzone + preview.

Kalau draft ini sudah pas, bilang **"lanjut terapkan"** dan saya mulai dengan diff. Ada yang mau disesuaikan dulu? (misal nama bucket, atau hapus file lama juga dihapus saat hadiah di-delete)

---

**User**

(1)`supabase/storage_rewards.sql` (baru)

ini di sql editor supabase atau di `c:\Users\bdstd\Downloads\rm\setoraja\lib\supabase`ya?
kalau udah terlanjur di execute gimana? (udah gw execute jir)

**Assistant**

Santai, tenang — **tidak ada yang rusak**. Saya jawab satu-satu.

## 1. File SQL-nya ditaruh di mana?

Bukan di `lib/supabase`. Dua hal ini beda fungsi:

| Lokasi | Isi | Fungsi |
|--------|-----|--------|
| `lib/supabase/` | `client.ts`, `server.ts`, `types.ts` | **Kode TypeScript** aplikasi |
| `supabase/` (root proyek) | `cart_items.sql`, `redeem_reward.sql` | **Skrip SQL** — catatan/riwayat perubahan DB |

Lihat konvensi yang sudah ada: dua SQL sebelumnya ada di [supabase/](file:///c:/Users/bdstd/Downloads/rm/setoraja/supabase) (root), bukan di `lib/supabase`. Jadi file barunya ikut ke situ:

```
c:\Users\bdstd\Downloads\rm\setoraja\supabase\storage_rewards.sql
```

**Penting dipahami:** file `.sql` itu **cuma catatan/arsip** di repo. Yang benar-benar mengubah database adalah saat kamu **jalankan di Supabase Dashboard → SQL Editor**. Jadi:

- Taruh file di `supabase/storage_rewards.sql` → supaya perubahan ini terekam di git (kalau nanti setup ulang, tinggal jalanin lagi).
- Eksekusi → di SQL Editor Supabase.

## 2. Kamu sudah terlanjur execute — gimana?

**Tidak masalah.** Yang kamu jalankan tadi justru bagian yang seharusnya memang dijalankan di SQL Editor. Jadi statusnya sekarang:

- ✅ Bucket `reward-images` sudah terbentuk (public)
- ✅ RLS policy sudah terpasang
- ✅ Semua `image_url` di tabel `rewards` sudah jadi `NULL` (wipe — sesuai maumu)

Artinya **tujuan sudah tercapai**. File lokal cuma opsional untuk arsip.

### Cara cek sudah berhasil

Jalankan ini di SQL Editor:

```sql
-- bucket
select id, name, public from storage.buckets where id = 'reward-images';

-- policy
select policyname, cmd from pg_policies
where schemaname = 'storage' and tablename = 'objects'
  and policyname ilike '%reward-images%';

-- wipe
select count(*) as masih_ada_gambar from public.rewards where image_url is not null;
```

Harapan: bucket muncul, ada 4 policy, dan `masih_ada_gambar = 0`.

## 3. ⚠️ Satu jebakan: jangan execute script itu dua kali

Statement `create policy` **tidak idempotent** — kalau dijalankan ulang akan error:

```
ERROR: policy "Public read reward-images" for table "objects" already exists
```

Kalau kamu sewaktu-waktu perlu menjalankannya lagi (misal lupa sudah pernah), versi amannya pakai `drop policy if exists` dulu. Draft versi idempotent:

```sql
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

-- Wipe (aman diulang)
update public.rewards set image_url = null where image_url is not null;
```

**Kesimpulan:** kamu tak perlu mengulang apa-apa. Bucket + policy sudah siap, gambar sudah bersih. Yang tersisa tinggal isi file arsipnya di `supabase/storage_rewards.sql` (versi idempotent biar aman) — dan itu bagian dari rencana kode yang tadi (belum saya sentuh, sesuai permintaanmu).

Mau saya lanjut ke tahap penerapan kode (next.config, actions, dropzone) sekarang, atau kamu mau taruh file arsipnya dulu?

---

**User**

yowes, 
implement rancang yg tadi 

**Assistant**

Siap, mulai implementasi. Saya buat file SQL arsip dulu, lalu ubah config, API, actions, dan client.

Sekarang tambah helper `getRewardById()` di API layer.

Sekarang tulis ulang [actions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/actions.ts) supaya menerima `FormData`, upload ke Storage, dan hapus gambar lama otomatis.

Sekarang ubah [rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx) — ganti input URL jadi dropzone.

Now fix openCreate, openEdit, handleSubmit, and the UI. Let me read the relevant lines to get exact text.

openCreate currently:
```tsx
  const openCreate = () => {
    setEditing(null);
    setItemName("");
    setPointCost("");
    setStock("");
    setSupplier("");
    setImageUrl("");
    setIsActive(true);
    setModalError("");
    setIsModalOpen(true);
  };
```

openEdit:
```tsx
    setSupplier(reward.supplier ?? "");
    setImageUrl(reward.image_url ?? "");
    setIsActive(reward.is_active);
```

handleSubmit:
```tsx
    const payload: RewardInput = {
      item_name: itemName,
      point_cost: Number(pointCost),
      stock_quantity: Number(stock),
      supplier: supplier.trim() || null,
      image_url: imageUrl.trim() || null,
      is_active: isActive,
    };

    startTransition(async () => {
      try {
        if (editing) {
          await updateRewardAction(editing.id, payload);
        } else {
          await createRewardAction(payload);
        }
```

Let me edit each.

Sekarang ganti blok input URL jadi dropzone. Baca dulu bagian UI-nya.

Now replace lines 398-407 with the dropzone. I'll include a preview with a remove button.

Cek sisa referensi lama dan jalankan typecheck.

Sandbox error saat menjalankan perintah. Saya cek diagnostics lewat tool VS Code saja.

Diagnostics bersih untuk ketiga file. Coba jalankan typecheck sekali lagi (semoga sandbox sudah normal).

Sandbox terminal di environment ini sedang error (`win32 error 1920` — masalah peluncuran `pwsh.exe`, bukan kode kita). Saya andalkan diagnostics VS Code yang sudah **bersih**. Verifikasi terakhir saya baca ulang bagian yang diubah.

Selesai. Semua implementasi sudah diterapkan dan diagnostics bersih.

## Yang berubah

| File | Perubahan |
|------|-----------|
| [storage_rewards.sql](file:///c:/Users/bdstd/Downloads/rm/setoraja/supabase/storage_rewards.sql) | **Baru** — arsip bucket + policy + wipe (versi idempotent) |
| [next.config.js](file:///c:/Users/bdstd/Downloads/rm/setoraja/next.config.js) | `bodySizeLimit: "3mb"` untuk Server Action |
| [rewards.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/rewards.ts) | Tambah `getRewardById()` |
| [actions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/actions.ts) | Terima `FormData`, upload ke bucket `reward-images`, hapus gambar lama otomatis |
| [rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx) | Input URL → **dropzone** (klik + drag & drop) + preview + tombol hapus |

Alur simpan: file divalidasi di server (harus image, maks 2 MB) → diupload ke Storage → URL publik disimpan ke kolom `image_url`. Saat edit dengan gambar baru, gambar lama di Storage dihapus otomatis.

## Yang perlu kamu lakukan

1. **Restart dev server** — wajib, karena `next.config.js` berubah (perubahan config tidak hot-reload).
2. SQL-nya tadi sudah kamu execute, jadi bucket `reward-images` + policy sudah siap. File `.sql` yang saya buat hanya arsip.
3. Tes: buka halaman rewards admin → Tambah/Edit → drag gambar → Simpan.

## Catatan

- Hapus **hadiah** saat ini belum menghapus file gambar di Storage (kamu belum konfirmasi bagian itu). Kalau mau, tinggal bilang dan saya tambahkan 3 baris di `deleteRewardAction`.
- Terminal di environment ini error (`win32 error 1920`, gagal launch `pwsh.exe`), jadi saya tidak bisa jalankan `tsc`/build. Sebagai gantinya saya cek via diagnostics VS Code — ketiga file **tanpa error**. Kalau mau, jalankan manual: `npx tsc --noEmit`.

Mau saya tambahkan hapus gambar saat hadiah di-delete juga?

---

