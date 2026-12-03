# Perbaiki Update Stok Keranjang

> **Workspace:** d:\PORTOFOLIO\setorin

---

**User**

jangan ubah code dulu
kasih aja rancang/draft potongan code nya
kasih tau u bakal ngapain aja

terdapat bug pada  `d:\PORTOFOLIO\setorin\app\resident``d:\PORTOFOLIO\setorin\app\resident\(portal)\rewards\rewards-client.tsx`
saat user click btton "+ keranjang"
"sisa stock: " dan "di keranjang: " tidak langsung terupdate.
jika di refresh, baru terupdate.
seharusnya, tanpa refresh, "sisa stock: " dan "di keranjang: " langsung terupdate.

- mengapa hal ini terjadi? dan apa penyebabnya?
- menurut lu, sebaiknya seperti apa?
- bagaimana cara memperbaikinya?

**Assistant**

I'll investigate the relevant files to diagnose accurately before drafting anything.

Let me read the cart.ts and resident-portal.ts to understand the data model.

I found the architecture. Let me verify the `rewards` row type and check how the cart page handles the same data, to confirm the root cause.

Let me verify whether adding to cart modifies stock anywhere (DB trigger / RPC), since that decides what "Sisa stok" *should* do.

Let me check the SQL files to confirm whether adding to cart affects `stock_quantity` (this determines the correct behavior for "Sisa stok").

Found the root cause. Let me confirm with the TS diagnostics to strengthen the diagnosis.

Saya sudah menelusuri alurnya. Ini diagnosis lengkapnya.

## 1. Mengapa bug ini terjadi?

Ada **mismatch nama field (key)** antara `RewardItem` dan `CartLine`.

- `RewardItem` (tipe baris tabel `rewards`) punya field **`id`**, bukan `rewardId` → [types.ts:L44-54](file:///d:/PORTOFOLIO/setorin/lib/supabase/types.ts#L44-L54)
- `CartLine` (baris keranjang) punya field **`rewardId`** → [cart.ts:L8-16](file:///d:/PORTOFOLIO/setorin/lib/api/cart.ts#L8-L16)

Di [rewards-client.tsx](file:///d:/PORTOFOLIO/setorin/app/resident/(portal)/rewards/rewards-client.tsx), state `lines` di-key pakai `rewardId`, tapi saat klik tombol kode memakai `reward.rewardId` (yang **`undefined`**), sementara saat render membaca `lines[reward.id]`:

```tsx
// baris 37 - handleAdd: menulis ke key yang SALAH (undefined)
const prev = lines[reward.rewardId] ?? 0;   // reward.rewardId = undefined
...
setLines((state) => ({ ...state, [reward.rewardId]: desired })); // key "undefined"

// baris 92 - render: membaca key yang BENAR (id)
const qty = lines[reward.id] ?? 0;          // selalu 0
```

Akibatnya:

1. **"Di keranjang: {qty}" tidak muncul** — karena tulisan masuk ke key `undefined`, sedangkan pembacaan memakai `reward.id` → selalu `0`.
2. **"Sisa stok" tidak berubah** — ada 2 lapis masalah:
   - Nilainya diambil langsung dari `reward.stock_quantity` (prop server). Prop ini **tidak ikut berubah** saat klik, karena menambah ke keranjang **tidak mengurangi stok** di DB. Stok baru berkurang saat *checkout* lewat RPC `redeem_reward` → [redeem_reward.sql:L71](file:///d:/PORTOFOLIO/setorin/supabase/redeem_reward.sql#L71). Jadi tanpa refresh, angka stok memang statis.
   - `atMax` (`qty >= reward.stock_quantity`) juga selalu `false`, jadi tombol pun tak pernah berubah jadi "Stok Maks".

**Kenapa setelah refresh jadi benar?** Karena `page.tsx` mengirim `initialCart` yang di-seed pakai `line.rewardId` (key benar) → [page.tsx](file:///d:/PORTOFOLIO/setorin/app/resident/(portal)/rewards/page.tsx) dan [rewards-client.tsx:L26-28](file:///d:/PORTOFOLIO/setorin/app/resident/(portal)/rewards/rewards-client.tsx#L26-L28). Setelah refresh, `lines[reward.id]` berisi nilai yang benar.

Catatan tambahan: TypeScript juga sudah menandai ini — ada error `Property 'rewardId' does not exist on type` di baris 37/43/50/58.

## 2. Sebaiknya seperti apa?

- **Kunci state harus konsisten.** Semua baca/tulis pakai `reward.id` (karena `rewards` memakai `id`, sedangkan `rewardId` hanya nama di `CartLine`).
- **"Sisa stok" perlu semantic yang jelas.** Karena menambah ke keranjang tidak mengurangi stok asli, ada 2 pilihan:
  - **(Opsi A – direkomendasikan)** Tampilkan "sisa stok" sebagai **stok tersedia = `stock_quantity − qty di keranjang`**. Maka kedua baris ("Sisa stok" & "Di keranjang") bergerak bersamaan saat klik, sesuai ekspektasi Anda.
  - **(Opsi B)** Biarkan "Sisa stok" = stok asli, tambahkan baris terpisah "Tersedia: X" yang berkurang. Kurang intuitif untuk user.

## 3. Cara memperbaiki (draft, belum diubah)

**Draft perubahan 1 — perbaiki key di `handleAdd`** (ganti `reward.rewardId` → `reward.id`):

```tsx
const handleAdd = (reward: RewardItem) => {
  const prev = lines[reward.id] ?? 0;
  const desired = Math.min(prev + 1, reward.stock_quantity);
  if (desired === prev) return;

  setError("");
  setAddedId(reward.id);
  setLines((state) => ({ ...state, [reward.id]: desired }));

  startTransition(async () => {
    const result = await cartSetQuantityAction(reward.id, desired);

    if (!result.ok) {
      setLines((state) => ({ ...state, [reward.id]: prev }));
      setError(result.message);
      return;
    }

    if (typeof result.quantity === "number" && result.quantity !== desired) {
      const finalQty = result.quantity;
      setLines((state) => ({ ...state, [reward.id]: finalQty }));
      setError(result.message);
    }

    setTimeout(() => {
      setAddedId((current) => (current === reward.id ? null : current));
    }, 1400);
  });
};
```

**Draft perubahan 2 — sisa stok jadi "tersedia" (Opsi A)** di blok render:

```tsx
const qty = lines[reward.id] ?? 0;
const outOfStock = reward.stock_quantity <= 0;
const atMax = qty >= reward.stock_quantity;
const remaining = Math.max(reward.stock_quantity - qty, 0);
const isAdded = addedId === reward.id;
...
<p className="mt-0.5 text-[11px] text-gray-400">
  Sisa stok: {remaining}
</p>
```

Dengan 2 perubahan ini:
- "Di keranjang: {qty}" langsung muncul & bertambah tanpa refresh.
- "Sisa stok" langsung berkurang bersamaan.
- Badge jumlah di ikon keranjang, serta state tombol "Stok Maks"/"Stok Habis", ikut benar.

**Opsional (kualitas kode, bukan bagian bug):** `startTransition(async () => {...})` memicu warning tipe React karena callback async mengembalikan Promise. Bisa dibereskan nanti dengan `void (async () => {...})()` di dalam transition, atau pola `useActionState`/`startTransition` dengan action non-async. Saya sarankan pisah dari fix bug ini agar fokus.

---

Sebelum saya buatkan diff final, 1 hal perlu Anda putuskan:

Baik, saya catat: **"Sisa stok" = stok tersedia** (`stock_quantity − qty di keranjang`). Sesuai permintaan Anda, **saya tidak mengubah file apa pun dulu** — ini rancangan finalnya.

## Ringkasan rencana

| # | Yang dilakukan | File |
|---|---|---|
| 1 | Ganti semua `reward.rewardId` → `reward.id` di `handleAdd` (key state jadi konsisten) | [rewards-client.tsx](file:///d:/PORTOFOLIO/setorin/app/resident/(portal)/rewards/rewards-client.tsx) |
| 2 | Tambah `remaining = stock_quantity − qty`, pakai untuk label "Sisa stok" | [rewards-client.tsx](file:///d:/PORTOFOLIO/setorin/app/resident/(portal)/rewards/rewards-client.tsx) |
| 3 | Bersihkan warning tipe `startTransition(async ...)` (opsional, terpisah dari bug) | [rewards-client.tsx](file:///d:/PORTOFOLIO/setorin/app/resident/(portal)/rewards/rewards-client.tsx) |

## Draft potongan kode

**Bagian 1 — `handleAdd` (perbaikan key):**

```tsx
const handleAdd = (reward: RewardItem) => {
  const prev = lines[reward.id] ?? 0;
  const desired = Math.min(prev + 1, reward.stock_quantity);
  if (desired === prev) return;

  setError("");
  setAddedId(reward.id);
  setLines((state) => ({ ...state, [reward.id]: desired }));

  startTransition(async () => {
    const result = await cartSetQuantityAction(reward.id, desired);

    if (!result.ok) {
      setLines((state) => ({ ...state, [reward.id]: prev }));
      setError(result.message);
      return;
    }

    if (typeof result.quantity === "number" && result.quantity !== desired) {
      const finalQty = result.quantity;
      setLines((state) => ({ ...state, [reward.id]: finalQty }));
      setError(result.message);
    }

    setTimeout(() => {
      setAddedId((current) => (current === reward.id ? null : current));
    }, 1400);
  });
};
```

**Bagian 2 — blok render kartu hadiah (stok tersedia):**

```tsx
const qty = lines[reward.id] ?? 0;
const outOfStock = reward.stock_quantity <= 0;
const atMax = qty >= reward.stock_quantity;
const remaining = Math.max(reward.stock_quantity - qty, 0);
const isAdded = addedId === reward.id;
```

**Bagian 3 — label "Sisa stok" di JSX:**

```tsx
<p className="mt-0.5 text-[11px] text-gray-400">
  Sisa stok: {remaining}
</p>
```

## Efek setelah diperbaiki

- Klik "+ Keranjang" → **"Di keranjang: n"** langsung muncul/bertambah, dan **"Sisa stok"** langsung berkurang bersamaan → **tanpa refresh**.
- Badge angka di ikon keranjang ikut ter-update.
- Tombol berubah ke **"Stok Maks"** saat `qty` mencapai stok (dulu tak pernah terjadi), dan **"Stok Habis"** tetap benar.
- Semua error TypeScript `Property 'rewardId' does not exist` hilang.

## Yang TIDAK saya sentuh (biar tetap fokus)

- Logika server (`actions.ts`, `cart.ts`, `redeem_reward.sql`) — sudah benar. Stok asli memang hanya berkurang saat checkout, sehingga "stok tersedia" dihitung di client adalah pendekatan yang tepat.
- Warning tipe `startTransition(async …)` (bagian 3) bersifat kosmetik; bisa dikerjakan terpisah bila Anda mau.

Kalau rancangan ini sudah sesuai, bilang saja **"lanjut terapkan"** — saya akan tampilkan diff-nya untuk Anda review & accept. Ada yang ingin disesuaikan dulu?

---

**User**

ok gas implement

**Assistant**

Saya terapkan sekarang.

Sekarang perbaiki blok render — tambah `remaining` dan pakai di label "Sisa stok".

Cek diagnostik untuk memastikan error `rewardId` sudah hilang.

Error `rewardId` (4 buah) sudah hilang. Sisa 2 error `Cannot find module` dan 1 error `startTransition(async …)` sudah ada **sebelum** perubahan — bukan akibat edit ini.

Verifikasi cepat tidak ada sisa `reward.rewardId`:

Selesai. Ringkasan implementasi di [rewards-client.tsx](file:///d:/PORTOFOLIO/setorin/app/resident/(portal)/rewards/rewards-client.tsx):

1. **`handleAdd` (L37–L59)** — semua `reward.rewardId` → `reward.id`. Key state sekarang konsisten dengan pembacaan di render.
2. **Blok render (L108)** — tambah `remaining = Math.max(stock_quantity − qty, 0)`.
3. **Label "Sisa stok" (L135–L137)** — dari `reward.stock_quantity` → `{remaining}`.

Hasilnya, klik "+ Keranjang" kini langsung memperbarui **"Sisa stok"** (berkurang) dan **"Di keranjang"** (muncul/bertambah) **tanpa refresh**, plus badge ikon keranjang dan state tombol "Stok Maks" ikut benar. Baris 28 (`line.rewardId`) memang benar karena itu milik `CartLine`.

Catatan: 2 error `Cannot find module 'next/link' / 'lucide-react'` dan 1 error tipe `startTransition(async …)` sudah ada sejak sebelum edit (item opsional #3 yang kita sepakati dipisah). Mau saya bereskan sekalian?

---

