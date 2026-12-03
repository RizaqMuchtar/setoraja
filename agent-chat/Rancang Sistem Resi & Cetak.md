# Rancang Sistem Resi & Cetak

> **Workspace:** c:\Users\bdstd\Downloads\rm\setoraja

---

**User**

jangan ubah code dulu 
kasih aja rancang/draft potongan code nya 
kasih tau u bakal ngapain aja

di `c:\Users\bdstd\Downloads\rm\setoraja\app\admin\redemptions``c:\Users\bdstd\Downloads\rm\setoraja\app\admin\redemptions\redemptions-client.tsx`
saya ingin membuat sistem reciept/struk yang dapat langsung di print ke printer/pdf. ya something to send to the resident.

kalau dilihat dari yang sudah ada/eksisting, jika ingin dibuatkan reciept, tampaknya tidak effisien jika hadiah diserahkan satu persatu

jadi, yang pertama kita lakukan adalah
- merancang sistem/business reciept nya
- merancang bentuk recieptnya
- melihat dan merevisi sistem eksisting

jangan ragu untuk brainstorming lagi dan tanya2 lagi ke saya untuk mendapatkan konteks lebih

**Assistant**

I'll gather context first before designing anything. Let me look at the existing redemption files and check for prior project context.

Let me explore the API layer, schema, and existing patterns for printing/PDF before drafting.

Excellent — there's an existing print pattern in the reports module. Let me study it and the schema so my draft follows existing conventions.

Let me read the schema details and the existing "new deposit" flow to understand patterns for issuing documents.

I've reviewed the existing code, schema, and the print pattern already used in Reports. Here's my analysis and draft plan. **No code will be changed** — these are drafts for discussion.

## 1. Findings from the existing system

| Layer | Current behavior | Implication for receipts |
|---|---|---|
| [page.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/page.tsx) | server component, fetch all redemptions | fine |
| [redemptions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/redemptions.ts#L22-L39) | `fulfillRedemption(id)` updates **one row** → `completed` | forces one-by-one |
| [actions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/actions.ts#L7-L15) | server action wraps single fulfill | same |
| [types.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/supabase/types.ts#L82-L103) | `redemptions` row = **one reward** (`reward_id` singular) | ⚠️ no way to group items from the same checkout |
| [report-document.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/reports/report-document.tsx#L41-L55) | `window.open` + inline HTML + `print()` | ✅ reuse this exact pattern for the receipt |

**The core problem:** `redeem_reward` RPC accepts an array `p_items` (a cart checkout with multiple items), but stores them as **separate rows with no shared ID**. So there is currently *no transaction/order concept* — which is exactly why a receipt "per item" feels inefficient.

## 2. Business design of the receipt (the key decision)

A receipt must represent **one checkout = one transaction**. That needs a grouping key. Three options:

- **A. No schema change** — group by `resident_id` + `redemption_date` window. Fragile (two separate checkouts on the same minute merge wrongly). ❌
- **B. New `transactions` table** — cleanest but heavy. 
- **C. Add `batch_id uuid` to `redemptions`** (my recommendation) — `redeem_reward` stamps one `batch_id` per checkout; receipt = batch; admin fulfills the whole batch at once. Minimal change, also fixes the efficiency complaint. ✅

Draft migration + note:

```sql -- supabase/migrations/xxxx_add_redemption_batch.sql
alter table public.redemptions
  add column if not exists batch_id uuid;

create index if not exists redemptions_batch_id_idx
  on public.redemptions (batch_id);
```

> ⚠️ To be truly reliable, `redeem_reward` (the SQL function) must be updated to generate one `batch_id` and stamp every inserted row with it. I don't have its body yet — I'd need to read it before drafting that part.

Receipt document numbering draft (human-readable): `STR/{YYYYMMDD}/{resident_code}-{short batch}`.

## 3. Receipt form / layout

Two formats, both following the Reports print pattern (inline HTML in a popup, zero app-CSS dependency):

- **Thermal slip (80mm)** — for a real receipt printer. `@page { size: 80mm auto; margin: 0; }`, monospace, itemized, dashed separators, points summary + remaining balance, pickup status, officer name, timestamp, footer thank-you.
- **A4 / PDF** — reuse the existing A4 styling from `report-document.tsx`.

Sketch of the thermal template (draft only):

```tsx
// draft: generateReceiptHtml(batch) -> string
`<style>
  @page { size: 80mm auto; margin: 0; }
  body { font-family: 'Courier New', monospace; font-size: 11px; width: 76mm; }
  .center { text-align: center; }
  .sep { border-top: 1px dashed #000; margin: 6px 0; }
</style>
<div class="center"><b>SetorAja</b><br/>Bank Sampah Digital RW06</div>
<div class="sep"></div>
Warga : {resident.full_name} ({resident_code})
Tgl   : {formatDate(batch.date)}
No    : {receiptNo}
<div class="sep"></div>
{items.map(i => `<div>${i.item_name} x${i.quantity} .... -${i.points_spent} pts</div>`)}
<div class="sep"></div>
<div>Total Poin    : -{totalSpent}</div>
<div>Sisa Saldo    : {remainingBalance}</div>
<div class="sep"></div>
<div>Status: {completed ? 'SUDAH DIAMBIL' : 'MENUNGGU DIAMBIL'}</div>
<div>Petugas: {officer}</div>
<div class="center">Terima kasih 🌱</div>`
```

I'd implement it as a new component `redemption-receipt.tsx` mirroring `ReportDocument` (preview modal + `Printer` button).

## 4. Revisions to the existing system (what I'd change & why)

1. **`redemptions.ts`** — add `fulfillRedemptionBatch(batchId, officerId)` (bulk update by `batch_id`) and a grouping helper returning items per batch.
2. **`actions.ts`** — add `fulfillRedemptionBatchAction(batchId)`.
3. **`redemptions-client.tsx`** — group the table by **resident/batch** instead of flat rows: expandable group, a "Serahkan Semua" button per group, checkboxes for multi-select, a "Cetak Struk" action (after/ together with fulfill), and batch selection toolbar. This is where the one-by-one inefficiency is removed.

Draft client skeleton (grouping + bulk + print hook):

```tsx
// group pending rows into batches
const batches = useMemo(() => groupByBatch(initialRedemptions), [initialRedemptions]);

// bulk fulfill + optional print
const handleFulfillBatch = (batch) => startTransition(async () => {
  await fulfillRedemptionBatchAction(batch.batchId);
  setReceiptBatch(batch);          // open receipt preview
  router.refresh();
});
```

Draft API addition:

```ts
export async function fulfillRedemptionBatch(batchId: string, officerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("redemptions")
    .update({ status: "completed", fulfilled_at: new Date().toISOString(), fulfilled_by: officerId })
    .eq("batch_id", batchId)
    .eq("status", "pending")
    .select();
  if (error) throw error;
  return data;
}
```

## 5. Open questions before I write real code

I need a few decisions from you — some block the design:

Good — your answers reshape the design nicely. Before finalizing, let me check the resident-side app and any SQL functions/migrations so the `transactions` table fits the real code.

The `redeem_reward.sql` is the key file — it defines how checkouts are stored. Let me read it, plus find the resident-facing pages.

Now I understand the full flow. Let me check the resident history/cart pages where the e-receipt would appear for warga.

Sekarang saya sudah punya gambaran penuh (termasuk file SQL inti [redeem_reward.sql](file:///c:/Users/bdstd/Downloads/rm/setoraja/supabase/redeem_reward.sql#L66-L81) dan sisi warga di [history-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/history/history-client.tsx#L97-L123)). Berikut penjelasan + rancangan lengkapnya. **Belum ada kode yang saya ubah.**

---

## A. Penjelasan opsi "bulk fulfill" (yang tadi ditanya)

Konteknya: saat ini [actions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/actions.ts#L7-L15) hanya bisa menyelesaikan **1 baris = 1 hadiah**. Kalau warga menukar 4 barang, admin harus klik 4x. Opsi:

- **Opsi A — "Serahkan Semua" per transaksi/warga.** Setelah ada tabel `transactions`, satu penukaran = satu transaksi berisi banyak item. Admin klik **sekali** → semua item dalam transaksi itu jadi `completed`, lalu struk muncul. Ini yang paling menyelesaikan keluhan inefisiensi. ✅ *(rekomendasi)*
- **Opsi B — multi-select beberapa transaksi.** Admin centang beberapa transaksi (misalnya 5 warga sekaligus) → proses massal. Berguna kalau ada acara penyerahan besar, tapi UI lebih kompleks.
- **Opsi C — tetap satu-per-satu.** Hanya menambah fitur struk, alur fulfill tidak diubah. Tidak menyelesaikan masalah efisiensi.

Karena kamu memilih **tabel `transactions` baru**, transaksinya jadi "batch" alami → **Opsi A otomatis** berlaku, dan Opsi B bisa ditambahkan nanti tanpa desain ulang.

---

## B. Arsitektur bisnis (tabel `transactions`)

Satu checkout → satu `transactions` (header/struk) → banyak baris `redemptions` (item).

```sql supabase/transactions.sql
create table public.transactions (
  id                 uuid primary key default gen_random_uuid(),
  receipt_number     text unique not null,          -- STR/20261203/0001
  resident_id        uuid not null references public.users(id),
  status             text not null default 'pending'
                       check (status in ('pending','completed','canceled')),
  total_points       integer not null default 0,
  transaction_date   timestamptz not null default now(),
  fulfilled_at       timestamptz,
  fulfilled_by       uuid references public.users(id)
);
create index transactions_resident_idx on public.transactions(resident_id);

-- redemptions jadi BARIS ITEM, mengarah ke header
alter table public.redemptions
  add column transaction_id uuid references public.transactions(id);
```

Perubahan inti di [redeem_reward](file:///c:/Users/bdstd/Downloads/rm/setoraja/supabase/redeem_reward.sql#L66-L81): buat **1 header** dulu, lalu semua `insert ... redemptions` ikut menyertakan `transaction_id` + `receipt_number`. Draft potongan (bukan final):

```sql
-- di dalam redeem_reward, sebelum Pass 2:
insert into public.transactions (receipt_number, resident_id, total_points)
values (
  'STR/' || to_char(now(),'YYYYMMDD') || '/' ||
    lpad((select count(*)+1 from public.transactions
          where transaction_date::date = now()::date)::text, 4, '0'),
  p_resident_id, v_total
) returning id into v_tx_id;

-- di dalam loop Pass 2:
insert into public.redemptions (resident_id, reward_id, quantity, points_spent, status, transaction_id)
values (p_resident_id, v_reward.id, v_qty, v_reward.point_cost * v_qty, 'pending', v_tx_id);
```

> Catatan: `redeem_reward` versi lama juga menulis `redemptions` tanpa `transaction_id`, jadi harus ada migrasi data untuk baris lama (opsional: backfill 1 transaksi per baris lama).

---

## C. Desain struk (satu format, dual-use)

Sesuai permintaanmu: **satu komponen** yang dipakai baik untuk cetak fisik (thermal 80mm) **maupun e-receipt** di app warga. Pendekatannya sama seperti pola print di [report-document.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/reports/report-document.tsx#L41-L55) — HTML inline, tanpa bergantung CSS app.

**Komponen baru: `components/receipt/redemption-receipt.tsx`** (draft struktur):

```tsx components/receipt/redemption-receipt.tsx
type ReceiptData = {
  receipt_number: string;
  transaction_date: string;
  resident: { full_name: string; resident_code: string; address?: string };
  items: { item_name: string; quantity: number; points_spent: number }[];
  total_points: number;
  remaining_balance: number;   // total_points warga setelah transaksi
  status: "pending" | "completed" | "canceled";
  fulfilled_at?: string | null;
  officer_name?: string | null;
};

// <ReceiptPreview data={...} />  -> tampilan on-screen (dipakai admin & warga)
// printReceipt(data)             -> window.open + inline HTML (thermal 80mm)
```

Template thermal (draft, `@page { size: 80mm auto }`, monospace, garis putus-putus):

```tsx (di dalam generateReceiptHtml)
`<style>
  @page { size: 80mm auto; margin: 2mm; }
  body { font-family: 'Courier New', monospace; font-size: 11px; width: 72mm; }
  .c { text-align: center; } .sep { border-top:1px dashed #000; margin:6px 0; }
  table { width:100%; } td.r { text-align:right; }
</style>
<div class="c"><b>SetorAja</b><br/>Bank Sampah Digital RW06</div>
<div class="sep"></div>
No   : ${d.receipt_number}<br/>
Warga: ${d.resident.full_name} (${d.resident.resident_code})<br/>
Tgl  : ${fmt(d.transaction_date)}
<div class="sep"></div>
<table>${d.items.map(i =>
  `<tr><td>${i.item_name} x${i.quantity}</td><td class="r">-${i.points_spent}</td></tr>`
).join("")}</table>
<div class="sep"></div>
<table>
  <tr><td>Total Poin</td><td class="r">-${d.total_points}</td></tr>
  <tr><td>Sisa Saldo</td><td class="r">${d.remaining_balance}</td></tr>
</table>
<div class="sep"></div>
<div class="c">${d.status==='completed' ? '✔ SUDAH DIAMBIL' : '⏳ MENUNGGU DIAMBIL'}</div>
<div class="sep"></div>
Petugas: ${d.officer_name ?? '-'}<br/>
<div class="c">Terima kasih 🌱</div>`
```

Karena komponennya berbagi, **warga** bisa membuka struk ini dari [history-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/history/history-client.tsx#L97-L123) (modal "Lihat Struk" + tombol print/save PDF), dan **admin** membukanya otomatis setelah fulfill.

---

## D. Revisi sistem eksisting (ringkasan yang akan diubah)

| File | Perubahan |
|---|---|
| `supabase/transactions.sql` **(baru)** | tabel `transactions` + kolom `transaction_id` di `redemptions` |
| [redeem_reward.sql](file:///c:/Users/bdstd/Downloads/rm/setoraja/supabase/redeem_reward.sql) | buat header transaksi + nomor struk, isi `transaction_id` |
| [lib/api/redemptions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/redemptions.ts#L22-L39) | `getTransactions()` (grouped) + `fulfillTransaction(id, officerId)` (bulk) |
| [redemptions/actions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/actions.ts) | `fulfillTransactionAction(id)` |
| [redemptions-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/redemptions-client.tsx) | tabel di-*group* per transaksi, tombol "Serahkan Semua", tombol "Cetak Struk" |
| [resident-portal.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/resident-portal.ts#L59-L74) | `getResidentTransactions()` untuk e-receipt |
| [history-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/history/history-client.tsx) | tombol "Lihat Struk" → komponen struk |
| `components/receipt/redemption-receipt.tsx` **(baru)** | komponen struk dual-use |

---

## E. Yang masih perlu kupastikan sebelum mulai koding

Beberapa detail final agar desain tidak salah arah:

Mantap, semua keputusan sudah jelas. Berikut **rancangan final yang terkunci** (belum ada file yang saya ubah — ini draft untuk review).

---

## Arsitektur Final (terkonfirmasi)

```
Warga checkout → RPC redeem_reward
   └─ buat 1 baris  transactions   (header/struk: receipt_number, total, status)
   └─ buat N baris  redemptions    (item, FK transaction_id)

Admin "Serahkan Semua" → update semua item 1 transaksi → status completed
   └─ struk muncul otomatis (thermal 80mm / save PDF)

Warga "Riwayat Tukar" → klik transaksi → Modal struk (e-receipt) + tombol print
```

- **Bulk fulfill**: Opsi A (per transaksi) ✅
- **Data lama**: backfill — tiap baris redemption lama dibuatkan 1 transaksi sendiri ✅
- **E-receipt warga**: modal dari Riwayat Tukar ✅
- **Struk**: 1 komponen dual-use (thermal 80mm fisik + tampilan e-receipt)

---

## 1. Migrasi skema (draft)

```sql supabase/transactions.sql
create table public.transactions (
  id               uuid primary key default gen_random_uuid(),
  receipt_number   text unique not null,
  resident_id      uuid not null references public.users(id),
  status           text not null default 'pending'
                     check (status in ('pending','completed','canceled')),
  total_points     integer not null default 0,
  transaction_date timestamptz not null default now(),
  fulfilled_at     timestamptz,
  fulfilled_by     uuid references public.users(id)
);
create index transactions_resident_idx on public.transactions(resident_id);

alter table public.redemptions
  add column transaction_id uuid references public.transactions(id);
create index redemptions_transaction_idx on public.redemptions(transaction_id);
```

**Backfill data lama** (dijalankan setelah tabel dibuat, sekali):

```sql supabase/backfill_transactions.sql
-- Tiap redemption lama -> satu transaksi (1 item)
with old as (
  select r.*, row_number() over (order by r.redemption_date) as rn
  from public.redemptions r
  where r.transaction_id is null
),
ins as (
  insert into public.transactions
    (receipt_number, resident_id, status, total_points, transaction_date, fulfilled_at, fulfilled_by)
  select
    'STR/' || to_char(o.redemption_date,'YYYYMMDD') || '/' || lpad(o.rn::text,4,'0'),
    o.resident_id, o.status, o.points_spent, o.redemption_date, o.fulfilled_at, o.fulfilled_by
  from old o
  returning id, receipt_number
)
select 1; -- (lihat catatan: mapping balik ke redemptions perlu CTE berurutan)
```

> ⚠️ Backfill ini butuh pemetaan `redemptions ↔ transactions` 1:1; cara paling aman adalah bikin kolom sementara atau loop PL/pgSQL. Saya akan tulis versi finalnya (loop) saat implementasi — draft ini hanya memperlihatkan arahnya.

**Nomor struk & race condition:** pendekatan `count(*)+1 per hari` bisa bentrok saat 2 checkout bersamaan. Saat implementasi saya usulkan pakai **sequence harian** atau `select ... for update` pada counter. Ini poin teknis yang akan saya finalkan.

## 2. Perubahan RPC (potongan draft)

```sql (di redeem_reward.sql, sebelum Pass 2)
insert into public.transactions (receipt_number, resident_id, total_points)
values (
  'STR/' || to_char(now(),'YYYYMMDD') || '/' ||
  lpad(nextval('receipt_daily_seq')::text, 4, '0'),
  p_resident_id, v_total
) returning id, receipt_number into v_tx_id, v_receipt_no;

-- di dalam loop Pass 2:
insert into public.redemptions
  (resident_id, reward_id, quantity, points_spent, status, transaction_id)
values
  (p_resident_id, v_reward.id, v_qty, v_reward.point_cost * v_qty, 'pending', v_tx_id);

-- di return jsonb: tambahkan 'receipt_number', v_receipt_no
```

## 3. Komponen struk dual-use (draft struktur)

```tsx components/receipt/redemption-receipt.tsx
export type ReceiptData = {
  receipt_number: string;
  transaction_date: string;
  resident: { full_name: string; resident_code: string; address?: string };
  items: { item_name: string; quantity: number; points_spent: number }[];
  total_points: number;
  remaining_balance: number;
  status: "pending" | "completed" | "canceled";
  fulfilled_at?: string | null;
  officer_name?: string | null;
};

// <ReceiptModal data={...} />  -> tampil on-screen (admin & warga)
// printReceipt(data)           -> window.open + HTML inline thermal 80mm
function generateReceiptHtml(d: ReceiptData): string { /* @page size:80mm auto */ }
```

Kunci: pakai pola yang sudah ada di [report-document.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/reports/report-document.tsx#L41-L55) (`window.open` + HTML inline + `print()`) sehingga tidak bergantung stylesheet app.

## 4. Daftar file & perubahan

| File | Aksi |
|---|---|
| `supabase/transactions.sql` | **baru** — tabel + kolom + idx |
| `supabase/backfill_transactions.sql` | **baru** — migrasi data lama |
| [redeem_reward.sql](file:///c:/Users/bdstd/Downloads/rm/setoraja/supabase/redeem_reward.sql) | edit — buat header + `transaction_id` + nomor struk |
| [types.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/supabase/types.ts) | edit — tambah tipe `transactions` |
| [lib/api/redemptions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/redemptions.ts) | edit — `getTransactions()`, `fulfillTransaction(id, officerId)` |
| [redemptions/actions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/actions.ts) | edit — `fulfillTransactionAction` |
| [redemptions-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/redemptions-client.tsx) | edit — group per transaksi + "Serahkan Semua" + "Cetak Struk" |
| `components/receipt/redemption-receipt.tsx` | **baru** — komponen struk dual-use |
| [resident-portal.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/resident-portal.ts) | edit — `getResidentTransactions()` |
| [history-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/history/history-client.tsx) | edit — tombol "Lihat Struk" → modal |

## 5. Urutan implementasi yang saya sarankan

1. Migrasi DB (`transactions` + backfill) — **paling dulu**, karena semua bergantung ini.
2. Update RPC `redeem_reward` + `types.ts`.
3. Layer API & server action (admin + resident).
4. Komponen struk dual-use.
5. Integrasi admin (group + bulk fulfill + auto-print).
6. Integrasi warga (modal e-receipt).

---

Satu hal yang saya masih ragu dan sebaiknya kamu putuskan: **sumber data `remaining_balance` (sisa saldo) di struk**. Itu bisa (a) saldo warga **saat transaksi dibuat** (perlu kolom snapshot di `transactions`), atau (b) saldo warga **saat ini** (ambil live dari `users.total_points`). Opsi (a) lebih akurat historis, opsi (b) lebih sederhana.

Rencana ini sudah lengkap dan sesuai keputusanmu. Kalau setuju, tinggal bilang — nanti saya lanjut implement bertahap. Mau saya lanjut tulis versi final file SQL migrasi dulu sebagai langkah pertama?

---

**User**

ok, sebelum di implement, kita akan main sql nya dulu.
gw bakal main sql di SQL Editor supabase

kasih gw query dan urutan execute nya

**Assistant**

Sebelum menyusun query, saya cek dulu konvensi file SQL yang sudah ada biar konsisten.

Baik, kita siapkan database dulu sebelum sentuh TypeScript. Saya sudah cek konvensi file SQL kamu di [cart_items.sql](file:///c:/Users/bdstd/Downloads/rm/setoraja/supabase/cart_items.sql) — jadi saya ikut gaya: `disable row level security` + `notify pgrst`.

**Urutan eksekusi (jalankan satu per satu, jangan digabung):**

1. Skema tabel `transactions` + kolom `transaction_id`
2. Fungsi penomoran struk (`next_receipt_number`)
3. Backfill data lama (1 baris lama → 1 transaksi)
4. Verifikasi
5. Update fungsi `redeem_reward`

> ⚠️ Penting: **Step 2 harus jalan sebelum Step 5**, karena `redeem_reward` memanggil `next_receipt_number()`. Dan **Step 5 terakhir**, supaya checkout baru langsung pakai skema baru.

---

### Step 1 — Skema

```sql
-- Header transaksi/struk. 1 checkout = 1 baris di sini.
create table if not exists public.transactions (
  id               uuid primary key default gen_random_uuid(),
  receipt_number   text unique not null,
  resident_id      uuid not null references public.users(id) on delete cascade,
  status           text not null default 'pending'
                     check (status in ('pending','completed','canceled')),
  total_points     integer not null default 0,
  transaction_date timestamptz not null default now(),
  fulfilled_at     timestamptz,
  fulfilled_by     uuid references public.users(id)
);

create index if not exists transactions_resident_idx
  on public.transactions (resident_id);

-- redemptions jadi baris item yang menunjuk ke header.
alter table public.redemptions
  add column if not exists transaction_id uuid
    references public.transactions(id) on delete cascade;

create index if not exists redemptions_transaction_idx
  on public.redemptions (transaction_id);

-- Konsisten dengan tabel lain selama development.
alter table public.transactions disable row level security;

notify pgrst, 'reload schema';
```

---

### Step 2 — Fungsi penomoran struk

Pakai `pg_advisory_xact_lock` per tanggal supaya aman dari race condition (2 checkout bersamaan tidak dapat nomor sama).

```sql
create or replace function public.next_receipt_number()
returns text
language plpgsql
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_count integer;
begin
  -- Serialisasi per hari: kunci dilepas otomatis di akhir transaksi.
  perform pg_advisory_xact_lock(hashtext('receipt_' || v_today::text));

  select count(*) + 1 into v_count
  from public.transactions
  where (transaction_date at time zone 'Asia/Jakarta')::date = v_today;

  return 'STR/' || to_char(v_today, 'YYYYMMDD') || '/'
         || lpad(v_count::text, 4, '0');
end;
$$;

grant execute on function public.next_receipt_number() to anon, authenticated;
```

> Format: `STR/20261203/0001`. Timezone `Asia/Jakarta` (WIB) — bilang kalau mau pakai UTC.

---

### Step 3 — Backfill data lama

Setiap `redemptions` lama yang belum punya `transaction_id` dibuatkan satu transaksi (1 item). Nomor struk ikut tanggal `redemption_date` masing-masing.

```sql
do $$
declare
  r        record;
  v_today  date;
  v_count  integer;
  v_tx_id  uuid;
begin
  for r in
    select * from public.redemptions
    where transaction_id is null
    order by redemption_date, id
  loop
    v_today := (r.redemption_date at time zone 'Asia/Jakarta')::date;

    perform pg_advisory_xact_lock(hashtext('receipt_' || v_today::text));

    select count(*) + 1 into v_count
    from public.transactions
    where (transaction_date at time zone 'Asia/Jakarta')::date = v_today;

    insert into public.transactions
      (receipt_number, resident_id, status, total_points,
       transaction_date, fulfilled_at, fulfilled_by)
    values (
      'STR/' || to_char(v_today, 'YYYYMMDD') || '/'
        || lpad(v_count::text, 4, '0'),
      r.resident_id, r.status, r.points_spent,
      r.redemption_date, r.fulfilled_at, r.fulfilled_by
    )
    returning id into v_tx_id;

    update public.redemptions
       set transaction_id = v_tx_id
     where id = r.id;
  end loop;
end $$;
```

---

### Step 4 — Verifikasi

Pastikan tidak ada redemption yatim & jumlah cocok.

```sql
-- Harus 0 (tidak ada redemption tanpa transaksi)
select count(*) as orphan_redemptions
from public.redemptions
where transaction_id is null;

-- Jumlah transaksi seharusnya = jumlah redemption lama
select
  (select count(*) from public.transactions) as total_transactions,
  (select count(*) from public.redemptions)  as total_redemptions;

-- Contoh isi struk
select t.receipt_number, t.status, t.total_points, t.transaction_date,
       u.full_name
from public.transactions t
join public.users u on u.id = t.resident_id
order by t.transaction_date desc
limit 10;
```

---

### Step 5 — Update `redeem_reward`

Ini mengganti seluruh body fungsi lama ([redeem_reward.sql](file:///c:/Users/bdstd/Downloads/rm/setoraja/supabase/redeem_reward.sql)). Perubahan: buat header transaksi dulu → `transaction_id` di setiap item → kembalikan `receipt_number`.

```sql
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
  v_tx_id       uuid;
  v_receipt_no  text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('ok', false, 'message', 'Keranjang masih kosong.');
  end if;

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

  -- Buat header transaksi (struk)
  v_receipt_no := public.next_receipt_number();
  insert into public.transactions (receipt_number, resident_id, total_points)
  values (v_receipt_no, p_resident_id, v_total)
  returning id into v_tx_id;

  -- Pass 2: terapkan perubahan
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    select * into v_reward from public.rewards where id = (v_item->>'reward_id')::uuid;

    insert into public.redemptions
      (resident_id, reward_id, quantity, points_spent, status, transaction_id)
    values
      (p_resident_id, v_reward.id, v_qty, v_reward.point_cost * v_qty, 'pending', v_tx_id);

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
    'points_spent', v_total,
    'receipt_number', v_receipt_no
  );
end;
$$;

grant execute on function public.redeem_reward(uuid, jsonb) to anon, authenticated;
```

---

### Catatan penting

- **Bulk fulfill belum ada di sini.** Update status per transaksi (admin) akan lewat `update public.transactions set status='completed', ...` dari aplikasi — bukan SQL manual. Kita bahas nanti saat implement.
- **Idempotensi:** Step 1 aman diulang (`if not exists`). Step 3 **jangan diulang** — kalau dijalankan 2x akan bikin transaksi dobel untuk sisa yang belum ke-backfill (tapi yang sudah keisi `transaction_id` otomatis di-skip, jadi aman; hanya baris null yang diproses).
- **Rollback** kalau perlu reset saat testing:
  ```sql
  alter table public.redemptions drop column if exists transaction_id;
  drop table if exists public.transactions;
  drop function if exists public.next_receipt_number();
  ```

Kalau Step 1–4 sudah kamu jalankan, bilang hasil verifikasinya (jumlah orphan & total). Setelah itu baru saya susun bagian TypeScript-nya. Mau saya lanjut ke situ sekarang, atau kamu tes checkout dulu setelah Step 5?

---

**User**

mmm, abis step 1-4 gw langsung ke 5 
aman kah? apa dampaknya?

**Assistant**

Aman. Bahkan urutan itu (1–4 → 5) justru yang **benar**. Yang berbahaya itu kebalikannya: jalankan Step 5 sebelum Step 1/2 (fungsi bakal error karena `transactions` dan `next_receipt_number()` belum ada). Selama 1 dan 2 sudah jalan, Step 5 kapan saja bisa.

## Kenapa aman — kompatibilitas mundur

Step 5 hanya *mengganti isi* fungsi `redeem_reward`. Bentuk tabel `redemptions` tidak berubah (cuma nambah kolom `transaction_id`), dan kembalian fungsi cuma nambah `receipt_number` — field ekstra itu diabaikan TypeScript. Jadi kode app lama tetap jalan:

| Yang dipakai app sekarang | Dampak Step 5 |
|---|---|
| `redeemReward()` → `{ok,message,new_balance,points_spent}` | aman, cuma dapat field tambahan |
| `getRedemptions()` (`select *`) | aman, `*` otomatis termasuk `transaction_id` |
| `fulfillRedemption(id)` update baris `redemptions` | tetap jalan |
| Sisi warga `getResidentRedemptions` | tidak terpengaruh |

## Dampak nyata setelah Step 5 tapi **sebelum** TS di-update

1. **Checkout baru langsung bikin header `transactions`** ✅ sudah mulai terisi sesuai rencana.
2. **Fitur struk belum muncul** — admin & warga masih tampil seperti sekarang (flat list, fulfill satu-satu).
3. **⚠️ Data drift:** admin masih fulfill lewat `fulfillRedemption(id)` yang hanya update baris `redemptions`. Header `transactions` miliknya **tidak ikut berubah** → statusnya tetap `'pending'` walau itemnya sudah `'completed'`.

Poin 3 ini yang perlu kamu sadari. Selama fase transisi belum masalah (belum ada yang baca header), tapi begitu kita bangun struk, header yang "stale" itu akan bikin struk nunjukin status salah.

## Saran

- Kalau bisa, **hindari klik "Serahkan"** dari admin di periode antara Step 5 dan update TypeScript — biar tidak ada header stale.
- Atau, saat update TS nanti, kita buat `fulfillTransaction` yang update **header + semua item sekaligus**, lalu sinkronkan status header. Header stale lama bisa dibereskan dengan satu query perbaikan:

```sql
-- sinkronkan status header dari item-nya (jalankan sekali setelah TS beres)
update public.transactions t
set status = 'completed',
    fulfilled_at = coalesce(t.fulfilled_at, now())
where exists (
  select 1 from public.redemptions r
  where r.transaction_id = t.id and r.status = 'completed'
)
and t.status = 'pending';
```

Kesimpulan: lanjutkan 1–4 → 5, aman. Cukup ingat soal data drift itu. Setelah Step 5, tes 1x checkout dari sisi warga untuk memastikan header transaksi + nomor struk ke-generate dengan benar.

---

**User**

  ok suda sa coba dan ada di tb.transaction.

kita lanjut

**Assistant**

Mantap, tabel `transactions` sudah terisi. Sebelum saya tulis kode TypeScript-nya, saya cek dulu semua pemakai fungsi redemption yang ada, biar tidak ada yang rusak.

Ada — tabel `transactions` sudah siap. Saya sudah petakan semua pemakai fungsi redemption yang ada. Sekarang saya mulai implementasi **bertahap**, dimulai dari **fondasi data layer** (TypeScript), sebelum menyentuh UI.

**Rencana fase implementasi:**

| Fase | Isi | Status |
|---|---|---|
| **A. Data layer** | `types.ts`, `redemptions.ts` (API), `actions.ts` | ← mulai sekarang |
| B. Komponen struk | `components/receipt/redemption-receipt.tsx` (dual-use) | nanti |
| C. Admin UI | group per transaksi + "Serahkan Semua" + auto-print | nanti |
| D. Warga UI | e-receipt modal di Riwayat Tukar | nanti |

Saya mulai Fase A. Berikut preview perubahannya:

Fondasi tipe siap. Sekarang **data layer API** — menambah konsep transaksi (header + item) sambil mempertahankan fungsi lama agar tidak ada yang rusak.

Sekarang **server action** — menambah aksi bulk fulfill transaksi.

Fase A selesai (3 file: tipe, API, action). Sekarang **Fase A-lanjutan** — server page mengambil data per-transaksi, bukan per-item.

Fase A beres. Sekarang **Fase B — komponen struk dual-use**. Ini file baru, jadi saya tulis langsung (mengikuti pola [report-document.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/reports/report-document.tsx): preview modal + `window.open` HTML inline thermal 80mm).

```tsx c:\Users\bdstd\Downloads\rm\setoraja\components\receipt\redemption-receipt.tsx
"use client";

import { X, Printer } from "lucide-react";

export type ReceiptItem = {
  item_name: string;
  quantity: number;
  points_spent: number;
};

export type ReceiptData = {
  receipt_number: string;
  transaction_date: string;
  resident: { full_name: string; resident_code: string; address?: string };
  items: ReceiptItem[];
  total_points: number;
  remaining_balance: number;
  status: "pending" | "completed" | "canceled";
  fulfilled_at?: string | null;
  officer_name?: string | null;
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatNumber(value: number) {
  return Number(value).toLocaleString("id-ID");
}

const STATUS_TEXT: Record<ReceiptData["status"], string> = {
  pending: "MENUNGGU DIAMBIL",
  completed: "SUDAH DIAMBIL",
  canceled: "DIBATALKAN",
};

export function printReceipt(data: ReceiptData) {
  const html = generateReceiptHtml(data);
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Pop-up diblokir. Izinkan pop-up untuk mencetak struk.");
    return;
  }
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 300);
}

export default function ReceiptModal({
  data,
  isOpen,
  onClose,
}: {
  data: ReceiptData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black bg-opacity-50 flex items-center justify-center overflow-y-auto p-4">
      <div className="bg-gray-100 rounded-lg shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col">
        <div className="bg-white px-4 py-3 border-b border-gray-200 flex items-center justify-between rounded-t-lg">
          <h3 className="font-semibold text-gray-800">Preview Struk</h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => printReceipt(data)}
              className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors"
            >
              <Printer size={16} className="mr-2" />
              Cetak / Simpan PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-200">
          <div className="bg-white mx-auto shadow-sm w-[80mm] p-4 text-gray-900 font-mono text-xs">
            <div className="text-center leading-tight">
              <p className="font-bold text-sm">SetorAja</p>
              <p className="text-[10px] text-gray-500">
                Bank Sampah Digital RW06
              </p>
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="space-y-0.5">
              <div className="flex justify-between">
                <span>No</span>
                <span>{data.receipt_number}</span>
              </div>
              <div className="flex justify-between">
                <span>Warga</span>
                <span>
                  {data.resident.full_name} ({data.resident.resident_code})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tgl</span>
                <span>{formatDate(data.transaction_date)}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="space-y-1">
              {data.items.map((item, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {item.item_name} x{item.quantity}
                  </span>
                  <span>-{formatNumber(item.points_spent)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="space-y-0.5">
              <div className="flex justify-between font-bold">
                <span>Total Poin</span>
                <span>-{formatNumber(data.total_points)}</span>
              </div>
              <div className="flex justify-between">
                <span>Sisa Saldo</span>
                <span>{formatNumber(data.remaining_balance)}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="text-center font-bold">
              {STATUS_TEXT[data.status]}
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="flex justify-between">
              <span>Petugas</span>
              <span>{data.officer_name ?? "-"}</span>
            </div>

            <div className="text-center mt-2 text-gray-500">
              Terima kasih 🌱
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function generateReceiptHtml(d: ReceiptData): string {
  const itemsHtml = d.items
    .map(
      (i) =>
        `<tr><td>${i.item_name} x${i.quantity}</td><td class="r">-${formatNumber(i.points_spent)}</td></tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${d.receipt_number}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Courier New', monospace; font-size: 11px; color: #000; width: 76mm; }
  .c { text-align: center; }
  .b { font-weight: bold; }
  .sep { border-top: 1px dashed #000; margin: 6px 0; }
  .row { display: flex; justify-content: space-between; }
  table { width: 100%; border-collapse: collapse; }
  td.r { text-align: right; }
  @page { size: 80mm auto; margin: 2mm; }
</style>
</head>
<body>
  <div class="c b">SetorAja</div>
  <div class="c">Bank Sampah Digital RW06</div>
  <div class="sep"></div>
  <div class="row"><span>No</span><span>${d.receipt_number}</span></div>
  <div class="row"><span>Warga</span><span>${d.resident.full_name} (${d.resident.resident_code})</span></div>
  <div class="row"><span>Tgl</span><span>${formatDate(d.transaction_date)}</span></div>
  <div class="sep"></div>
  <table>${itemsHtml}</table>
  <div class="sep"></div>
  <div class="row b"><span>Total Poin</span><span>-${formatNumber(d.total_points)}</span></div>
  <div class="row"><span>Sisa Saldo</span><span>${formatNumber(d.remaining_balance)}</span></div>
  <div class="sep"></div>
  <div class="c b">${STATUS_TEXT[d.status]}</div>
  <div class="sep"></div>
  <div class="row"><span>Petugas</span><span>${d.officer_name ?? "-"}</span></div>
  <div class="c" style="margin-top:8px;color:#555;">Terima kasih 🌱</div>
</body>
</html>`;
}
```

**Yang komponen ini lakukan:**
- `ReceiptData` — kontrak tunggal, dipakai admin **dan** warga.
- `ReceiptModal` — tampilan on-screen (preview batas `80mm`, persis seperti kertas struk).
- `printReceipt(data)` — buka jendela baru + HTML inline thermal 80mm, lalu `print()`. Pola sama dengan laporan, jadi konsisten.
- Status ditampilkan sebagai teks (MENUNGGU/SUDAH DIAMBIL), `remaining_balance` = snapshot saldo.

---

**Satu hal yang perlu keputusanmu** soal `remaining_balance`: seperti saya sebut sebelumnya, struk idealnya menampilkan **saldo saat transaksi** (histori akurat). Tapi tabel `transactions` yang kita buat **belum menyimpan snapshot saldo**. Dua pilihan:

Baik, kita tambah kolom snapshot dulu. Jalankan SQL berikut **berurutan** di SQL Editor, lalu tes — baru kita lanjut TypeScript.

---

### SQL 1 — Tambah kolom snapshot saldo

```sql
alter table public.transactions
  add column if not exists balance_after integer;

notify pgrst, 'reload schema';
```

---

### SQL 2 — Backfill saldo historis untuk data lama

Kita rekonstruksi saldo mundur dari saldo sekarang: `saldo_saat_itu = saldo_sekarang + penukaran_setelahnya − setoran_setelahnya`.

```sql
update public.transactions t
set balance_after = u.total_points
  + coalesce((
      select sum(r.points_spent)
      from public.redemptions r
      where r.resident_id = t.resident_id
        and r.redemption_date > t.transaction_date
    ), 0)
  - coalesce((
      select sum(d.points_earned)
      from public.deposits d
      where d.resident_id = t.resident_id
        and d.deposit_date > t.transaction_date
    ), 0)
from public.users u
where u.id = t.resident_id
  and t.balance_after is null;
```

> Catatan: rekonstruksi ini pakai `total_points` terkini. Kalau ada penukaran yang **dibatalkan** (poin dikembalikan) di data lama, angkanya bisa sedikit meleset — untuk data testing tidak masalah. Transaksi baru ke depannya akurat karena disimpan langsung.

---

### SQL 3 — Update `redeem_reward` (isi snapshot saat checkout)

Perubahan: pada `insert into transactions`, tambahkan `balance_after` = saldo setelah potong poin (kita sudah tahu `v_total` sebelum Pass 2).

```sql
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
  v_tx_id       uuid;
  v_receipt_no  text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('ok', false, 'message', 'Keranjang masih kosong.');
  end if;

  select * into v_resident from public.users where id = p_resident_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'message', 'Akun warga tidak ditemukan.');
  end if;
  if v_resident.status <> 'active' then
    return jsonb_build_object('ok', false, 'message', 'Akun Anda dinonaktifkan. Hubungi pengurus RW06.');
  end if;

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

  -- Saldo setelah transaksi (dihitung dari nilai yang sudah kita tahu)
  v_new_balance := v_resident.total_points - v_total;

  -- Header transaksi (struk) + snapshot saldo
  v_receipt_no := public.next_receipt_number();
  insert into public.transactions
    (receipt_number, resident_id, total_points, balance_after)
  values
    (v_receipt_no, p_resident_id, v_total, v_new_balance)
  returning id into v_tx_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    select * into v_reward from public.rewards where id = (v_item->>'reward_id')::uuid;

    insert into public.redemptions
      (resident_id, reward_id, quantity, points_spent, status, transaction_id)
    values
      (p_resident_id, v_reward.id, v_qty, v_reward.point_cost * v_qty, 'pending', v_tx_id);

    update public.rewards
       set stock_quantity = stock_quantity - v_qty,
           updated_at = now()
     where id = v_reward.id;
  end loop;

  update public.users
     set total_points = v_new_balance,
         updated_at = now()
   where id = p_resident_id;

  return jsonb_build_object(
    'ok', true,
    'message', 'Penukaran berhasil diajukan.',
    'new_balance', v_new_balance,
    'points_spent', v_total,
    'receipt_number', v_receipt_no
  );
end;
$$;

grant execute on function public.redeem_reward(uuid, jsonb) to anon, authenticated;
```

---

### SQL 4 — Verifikasi

```sql
-- Pastikan semua transaksi punya snapshot saldo (harus 0 null)
select count(*) as tanpa_saldo
from public.transactions
where balance_after is null;

-- Contoh isi struk
select receipt_number, status, total_points, balance_after, transaction_date
from public.transactions
order by transaction_date desc
limit 10;
```

---

Setelah SQL 1–4 beres, tes **1x checkout** dari sisi warga, lalu jalankan query verifikasi lagi — pastikan transaksi baru punya `balance_after` yang benar (saldo lama − total poin).

Kalau sudah aman, kabari saya. Nanti saya lanjut: **update `types.ts`** (tambah `balance_after`) lalu lanjut Fase C (admin UI) & Fase D (e-receipt warga).

---

**User**

ok aman,
kita lanjut

**Assistant**

Baik. Sebelum lanjut UI, saya cek dulu status file yang saya preview tadi — memastikan `balance_after` belum ada dan perubahan sebelumnya sudah diterapkan.

File-file itu ternyata masih versi lama (preview tadi belum di-accept). Saya terapkan ulang sekarang, sekaligus menambahkan `balance_after` ke tipe.

Sekarang terapkan ulang action + page (preview sebelumnya belum ke-accept).

Fondasi data sudah diterapkan ulang + `balance_after`. Sekarang **Fase C — admin UI**: tabel di-*group* per transaksi (struk), dengan "Serahkan Semua" + tombol "Cetak Struk". Saya ubah bertahap.

**Diff 1/3 — imports, tipe, dan handler:**

**Diff 2/3 — header tabel & body (group per transaksi):**

**Diff 3/3 — modal konfirmasi (per transaksi) + tambah modal struk:**

Fase C selesai (3 diff). Sekarang cek apakah komponen struk sudah kamu buat, lalu lanjut Fase D.

Komponen struk belum ada di folder (tadi masih berupa draft). Saya keluarkan lagi sebagai file baru + lanjut Fase D. **Buat file baru ini dulu:**

```tsx c:\Users\bdstd\Downloads\rm\setoraja\components\receipt\redemption-receipt.tsx
"use client";

import { X, Printer } from "lucide-react";

export type ReceiptItem = {
  item_name: string;
  quantity: number;
  points_spent: number;
};

export type ReceiptData = {
  receipt_number: string;
  transaction_date: string;
  resident: { full_name: string; resident_code: string; address?: string };
  items: ReceiptItem[];
  total_points: number;
  remaining_balance: number;
  status: "pending" | "completed" | "canceled";
  fulfilled_at?: string | null;
  officer_name?: string | null;
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatNumber(value: number) {
  return Number(value).toLocaleString("id-ID");
}

const STATUS_TEXT: Record<ReceiptData["status"], string> = {
  pending: "MENUNGGU DIAMBIL",
  completed: "SUDAH DIAMBIL",
  canceled: "DIBATALKAN",
};

export function printReceipt(data: ReceiptData) {
  const html = generateReceiptHtml(data);
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Pop-up diblokir. Izinkan pop-up untuk mencetak struk.");
    return;
  }
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
  }, 300);
}

export default function ReceiptModal({
  data,
  isOpen,
  onClose,
}: {
  data: ReceiptData | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black bg-opacity-50 flex items-center justify-center overflow-y-auto p-4">
      <div className="bg-gray-100 rounded-lg shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col">
        <div className="bg-white px-4 py-3 border-b border-gray-200 flex items-center justify-between rounded-t-lg">
          <h3 className="font-semibold text-gray-800">Preview Struk</h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => printReceipt(data)}
              className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors"
            >
              <Printer size={16} className="mr-2" />
              Cetak / Simpan PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-gray-200">
          <div className="bg-white mx-auto shadow-sm w-[80mm] p-4 text-gray-900 font-mono text-xs">
            <div className="text-center leading-tight">
              <p className="font-bold text-sm">SetorAja</p>
              <p className="text-[10px] text-gray-500">
                Bank Sampah Digital RW06
              </p>
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="space-y-0.5">
              <div className="flex justify-between">
                <span>No</span>
                <span>{data.receipt_number}</span>
              </div>
              <div className="flex justify-between">
                <span>Warga</span>
                <span>
                  {data.resident.full_name} ({data.resident.resident_code})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tgl</span>
                <span>{formatDate(data.transaction_date)}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="space-y-1">
              {data.items.map((item, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {item.item_name} x{item.quantity}
                  </span>
                  <span>-{formatNumber(item.points_spent)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="space-y-0.5">
              <div className="flex justify-between font-bold">
                <span>Total Poin</span>
                <span>-{formatNumber(data.total_points)}</span>
              </div>
              <div className="flex justify-between">
                <span>Sisa Saldo</span>
                <span>{formatNumber(data.remaining_balance)}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="text-center font-bold">
              {STATUS_TEXT[data.status]}
            </div>

            <div className="border-t border-dashed border-gray-400 my-2" />

            <div className="flex justify-between">
              <span>Petugas</span>
              <span>{data.officer_name ?? "-"}</span>
            </div>

            <div className="text-center mt-2 text-gray-500">
              Terima kasih 🌱
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function generateReceiptHtml(d: ReceiptData): string {
  const itemsHtml = d.items
    .map(
      (i) =>
        `<tr><td>${i.item_name} x${i.quantity}</td><td class="r">-${formatNumber(i.points_spent)}</td></tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${d.receipt_number}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Courier New', monospace; font-size: 11px; color: #000; width: 76mm; }
  .c { text-align: center; }
  .b { font-weight: bold; }
  .sep { border-top: 1px dashed #000; margin: 6px 0; }
  .row { display: flex; justify-content: space-between; }
  table { width: 100%; border-collapse: collapse; }
  td.r { text-align: right; }
  @page { size: 80mm auto; margin: 2mm; }
</style>
</head>
<body>
  <div class="c b">SetorAja</div>
  <div class="c">Bank Sampah Digital RW06</div>
  <div class="sep"></div>
  <div class="row"><span>No</span><span>${d.receipt_number}</span></div>
  <div class="row"><span>Warga</span><span>${d.resident.full_name} (${d.resident.resident_code})</span></div>
  <div class="row"><span>Tgl</span><span>${formatDate(d.transaction_date)}</span></div>
  <div class="sep"></div>
  <table>${itemsHtml}</table>
  <div class="sep"></div>
  <div class="row b"><span>Total Poin</span><span>-${formatNumber(d.total_points)}</span></div>
  <div class="row"><span>Sisa Saldo</span><span>${formatNumber(d.remaining_balance)}</span></div>
  <div class="sep"></div>
  <div class="c b">${STATUS_TEXT[d.status]}</div>
  <div class="sep"></div>
  <div class="row"><span>Petugas</span><span>${d.officer_name ?? "-"}</span></div>
  <div class="c" style="margin-top:8px;color:#555;">Terima kasih 🌱</div>
</body>
</html>`;
}
```

Sekarang **Fase D** — data layer warga + halaman riwayat:

**Diff Fase D (lanjutan) — `history-client.tsx`:** props, tombol "Lihat Struk", dan modal.

Semua fase selesai. Berikut ringkasan lengkap perubahan.

## Ringkasan Implementasi

**Fase A — Data layer**
- [types.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/supabase/types.ts) — tambah `transaction_id` di `redemptions`, tipe tabel `transactions` (termasuk `balance_after`), `receipt_number` di return RPC.
- [redemptions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/redemptions.ts) — tipe `Transaction`, `getTransactions()`, `fulfillTransaction()` (bulk: header + semua item).
- [actions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/actions.ts) — `fulfillTransactionAction`.
- [page.tsx (admin)](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/page.tsx) — ambil per transaksi.

**Fase B — Komponen struk** (file baru)
- `components/receipt/redemption-receipt.tsx` — `ReceiptModal` (preview 80mm) + `printReceipt()` (HTML inline thermal, `window.open`+`print`). Dual-use admin & warga.

**Fase C — Admin UI**
- [redemptions-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/redemptions-client.tsx) — tabel per transaksi (No. Struk, daftar item, Total Poin), tombol **"Serahkan Semua"** + **"Cetak Struk"**, auto-buka struk setelah fulfill.

**Fase D — Warga**
- [resident-portal.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/resident-portal.ts) — tipe `ResidentTransaction` + `getResidentTransactions()`.
- [history/page.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/history/page.tsx) + [history-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/history/history-client.tsx) — Riwayat Tukar kini per transaksi + tombol **"Lihat Struk"** → modal e-receipt.

## Yang perlu kamu lakukan
1. **Accept semua diff** yang muncul (ada ~8 preview).
2. **Buat file baru** `components/receipt/redemption-receipt.tsx` (kode lengkap sudah saya kasih di atas — salin manual atau klik apply).

## Catatan
- `getResidentRedemptions()` di [resident-portal.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/resident-portal.ts) sekarang tidak dipakai lagi (digantikan `getResidentTransactions`). Boleh dibiarkan atau dihapus — tidak error.
- `officer_name` di struk sementara `null` (data petugas belum di-join). Kalau mau nama petugas muncul, kita perlu join `users` via `fulfilled_by` — bilang kalau mau.
- Setelah semua di-accept, tes: **checkout warga → cek Riwayat Tukar (Lihat Struk) → admin Serahkan Semua → Cetak Struk**.

Mau saya lanjut mengisi `officer_name` (nama petugas asli) biar struk lebih lengkap?

---

**User**

ok gas implement

**Assistant**

Gas. Saya baca dulu kondisi terkini semua file biar edit-nya tepat.

File masih versi asli. Saya mulai apply semua. **1. types.ts** — tambah kolom + tabel + return RPC.

**2. lib/api/redemptions.ts** — tambah tipe Transaction + fungsi.

**3. actions.ts** — tambah `fulfillTransactionAction`.

**4. page.tsx (admin)** — ambil per transaksi.

**5. Buat komponen struk baru** `components/receipt/redemption-receipt.tsx`.

**6. redemptions-client.tsx** — imports, tipe, handler.

Sekarang body komponen — state, filter, handler.

Table header + placeholder pencarian.

Body tabel — group per transaksi.

Terakhir untuk file ini — modal konfirmasi + struk.

**7. lib/api/resident-portal.ts** — tambah `ResidentTransaction` + `getResidentTransactions`.

**8. history/page.tsx** — ambil transaksi + profil.

**9. history-client.tsx** — imports, props, tombol struk, modal.

Sekarang bagian tukar + modal struk.

Semua edit selesai. Sekarang verifikasi dengan typecheck.

Terminal sandbox gagal (error environment, bukan kode). Coba lagi.

Terminal tidak bisa dijalankan (error environment `win32 error 1920`, bukan dari kode). Saya pakai VS Code diagnostics sebagai gantinya.

Tidak ada error. Cek juga file-file yang saya ubah secara spesifik.

Semua bersih. Cek sisa file yang diubah.

Implementasi selesai dan bersih — semua file lolos diagnostics (0 error).

## Yang sudah diterapkan

**Data layer**
- [types.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/supabase/types.ts) — `transaction_id` di `redemptions`, tabel `transactions` (dengan `balance_after`), `receipt_number` di return RPC.
- [redemptions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/redemptions.ts) — tipe `Transaction`, `getTransactions()`, `fulfillTransaction()`.
- [actions.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/actions.ts) — `fulfillTransactionAction`.
- [page.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/page.tsx) — ambil per transaksi.

**Komponen struk** (baru)
- [redemption-receipt.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/components/receipt/redemption-receipt.tsx) — `ReceiptModal` + `printReceipt()` (thermal 80mm). Dipakai admin & warga.

**Admin UI**
- [redemptions-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/redemptions-client.tsx) — tabel per transaksi: No. Struk, daftar item, Total Poin. Tombol **Serahkan Semua** + **Cetak Struk**. Setelah fulfill, struk otomatis terbuka.

**Warga**
- [resident-portal.ts](file:///c:/Users/bdstd/Downloads/rm/setoraja/lib/api/resident-portal.ts) — `getResidentTransactions()`.
- [history/page.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/history/page.tsx) + [history-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/history/history-client.tsx) — Riwayat Tukar per transaksi + tombol **Lihat Struk** (modal e-receipt).

## Catatan
- `officer_name` di struk masih `null` (nama petugas belum di-join dari `fulfilled_by`).
- `getResidentRedemptions()` di resident-portal.ts kini tidak terpakai (digantikan `getResidentTransactions`) — saya biarkan agar tidak menghapus API publik; bisa dibersihkan kalau mau.
- Terminal untuk `tsc` gagal jalan karena error sandbox environment (`win32 error 1920`), jadi verifikasi pakai VS Code diagnostics — hasilnya 0 error.

Silakan tes end-to-end: **checkout warga → Riwayat Tukar (Lihat Struk) → admin Serahkan Semua → Cetak Struk**. Kalau mau saya isi `officer_name` (nama petugas asli) atau bersihkan fungsi lama, tinggal bilang.

---

**User**

kasih list full untuk test, inc directory dan page name

**Assistant**

Berikut checklist test lengkap, dipetakan ke direktori + nama halaman yang sebenarnya. Route group `(portal)` tidak muncul di URL.

## 0. Prasyarat (SQL — sudah selesai)
| Cek | Query |
|---|---|
| Tidak ada redemption yatim | `select count(*) from redemptions where transaction_id is null;` → **0** |
| Semua transaksi punya saldo | `select count(*) from transactions where balance_after is null;` → **0** |

---

## 1. Sisi Warga

| # | Halaman | Direktori | URL | Yang diverifikasi |
|---|---|---|---|---|
| R1 | Login Warga | [app/resident/login](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/login) | `/resident/login` | bisa masuk |
| R2 | Hadiah | [app/resident/(portal)/rewards/rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/rewards/rewards-client.tsx) | `/resident/rewards` | tambah 2–3 item ke keranjang |
| R3 | Keranjang & Checkout | [app/resident/(portal)/cart/cart-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/cart/cart-client.tsx) | `/resident/cart` | checkout → sukses, poin terpotong |
| R4 | Riwayat Transaksi | [app/resident/(portal)/history/history-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/history/history-client.tsx) | `/resident/history` | tab **Riwayat Tukar** |

**Verifikasi R4 (inti fitur baru):**
- Checkout multi-item tampil sebagai **1 kartu gabungan** (nama hadiah digabung `, `), bukan baris terpisah.
- Total poin = jumlah semua item.
- Tombol **Lihat Struk** muncul → modal e-receipt.
- Isi struk: No. struk (`STR/…`), nama+kode warga, daftar item, Total Poin, **Sisa Saldo**, status, tombol "Cetak / Simpan PDF".

---

## 2. Sisi Admin

| # | Halaman | Direktori | URL | Yang diverifikasi |
|---|---|---|---|---|
| A1 | Login Admin | [app/admin/login](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/login) | `/admin/login` | bisa masuk |
| A2 | Antrean Penukaran | [app/admin/redemptions/redemptions-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/redemptions/redemptions-client.tsx) | `/admin/redemptions` | fitur utama |
| A3 | Laporan Penukaran | [app/admin/reports/redemptions/redemptions-report-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/reports/redemptions/redemptions-report-client.tsx) | `/admin/reports/redemptions` | tidak regresi |

**Verifikasi A2 (inti fitur baru):**
- Kolom: **No. Struk**, Tanggal, Warga, **Item Hadiah** (multi-baris), **Total Poin**, Status, Waktu Penukaran, Aksi.
- Tombol **Serahkan Semua** → confirm modal menyebut no. struk + nama warga → klik → status jadi **Selesai**.
- ✨ **Struk otomatis terbuka** setelah fulfill (status "SUDAH DIAMBIL").
- Tombol **Cetak Struk** tersedia di baris pending **dan** completed (cetak ulang).
- Tab filter: Semua / Pending / Selesai.
- Pencarian: nama warga, kode warga, **no. struk**, nama barang.

---

## 3. Cetak / PDF

| # | Aksi | Yang diverifikasi |
|---|---|---|
| P1 | Klik **Cetak / Simpan PDF** di modal | pop-up window terbuka (izinkan pop-up!) |
| P2 | Dialog print | ukuran kertas **80mm** (thermal) terdeteksi |
| P3 | Pilih "Save as PDF" | hasil PDF rapi, garis putus-putus, teks tidak terpotong |
| P4 | Blokir pop-up dulu lalu klik cetak | muncul alert peringatan, tidak crash |

---

## 4. Edge case

| # | Skenario | Ekspektasi |
|---|---|---|
| E1 | Checkout **1 item** | tetap 1 transaksi, 1 struk |
| E2 | Checkout **banyak item** | 1 struk, banyak baris item |
| E3 | Data lama (hasil backfill) | tetap muncul sebagai transaksi dengan struk |
| E4 | Pending → Cetak Struk | struk tertulis **MENUNGGU DIAMBIL** |
| E5 | Hapus semua transaksi | tampil "Tidak ada permintaan penukaran." |
| E6 | Cari no. struk sebagian (mis. `20261203`) | baris cocok muncul |

---

## 5. Regresi (pastikan tidak rusak)

| # | Halaman | URL | Cek |
|---|---|---|---|
| G1 | Setor Baru (admin) | `/admin/deposits/new` | masih berfungsi |
| G2 | Dashboard | `/admin/dashboard` | total poin konsisten |
| G3 | Tab Riwayat Setor | `/resident/history` | daftar setoran tampil normal |

---

**Semua file yang berubah** (untuk referensi cepat):
`lib/supabase/types.ts`, `lib/api/redemptions.ts`, `lib/api/resident-portal.ts`, `app/admin/redemptions/{page.tsx, actions.ts, redemptions-client.tsx}`, `app/resident/(portal)/history/{page.tsx, history-client.tsx}`, dan file baru `components/receipt/redemption-receipt.tsx`.

Mau saya buatkan juga daftar test SQL untuk membuat data dummy (mis. beberapa transaksi multi-item) supaya testing lebih cepat?

---

