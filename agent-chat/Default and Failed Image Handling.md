# Default and Failed Image Handling

> **Workspace:** c:\Users\bdstd\Downloads\rm\setoraja

---

**User**

jangan ubah code dulu 
kasih aja rancang/draft potongan code nya 
kasih tau u bakal ngapain aja

pada `c:\Users\bdstd\Downloads\rm\setoraja\app\admin\rewards` `c:\Users\bdstd\Downloads\rm\setoraja\app\admin\rewards\rewards-client.tsx`, tolong buat default image dan saat failed show image ke `c:\Users\bdstd\Downloads\rm\setoraja\public\BankSampahLogoJosJis.png`

kasih tau juga mekanismenya

**Assistant**

Baik, saya **tidak akan mengubah kode apa pun**. Saya hanya menyusun rancangan potongan kode + mekanismenya untuk kamu review dulu.

Skill check: tidak ada skill yang relevan di sini (ini edit komponen Next.js biasa), jadi langsung saya jelaskan.

---

## Rencana (apa yang akan saya lakukan)

Semua di file [rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx):

1. Tambah konstanta `DEFAULT_REWARD_IMAGE = "/BankSampahLogoJosJis.png"`.
2. Ganti blok render gambar di tabel (bagian `item.image_url ? ... : <ImageIcon/>`):
   - Jika `image_url` **kosong** → tampilkan gambar default.
   - Jika `image_url` **ada tapi gagal load** → otomatis jatuh ke gambar default.
3. (Opsional) Buang import `ImageIcon` kalau sudah tidak dipakai lagi supaya tidak ada warning lint `unused`.

> Catatan: file logo ada di `public/BankSampahLogoJosJis.png`, dan folder `public/` di Next.js otomatis dipetakan ke root URL. Jadi path yang dipakai cukup `"/BankSampahLogoJosJis.png"` (tanpa `public`).

---

## Draft potongan kode

### 1. Tambah konstanta (dekat `LOW_STOCK_THRESHOLD`)

```tsx
const LOW_STOCK_THRESHOLD = 10;
const DEFAULT_REWARD_IMAGE = "/BankSampahLogoJosJis.png";
```

### 2. State untuk melacak gambar yang gagal load (di dalam komponen, dekat state lain)

```tsx
const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
```

### 3. Helper kecil untuk menandai gambar gagal (opsional, biar rapi)

```tsx
const markImageFailed = (id: string) => {
  setFailedImages((prev) => new Set(prev).add(id));
};
```

### 4. Ganti blok render gambar di tabel

**Sebelum:**
```tsx
{item.image_url ? (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={item.image_url} alt={item.item_name} className="h-full w-full object-cover" />
) : (
  <ImageIcon size={20} />
)}
```

**Sesudah (draft):**
```tsx
{(() => {
  const imgSrc =
    item.image_url && !failedImages.has(item.id)
      ? item.image_url
      : DEFAULT_REWARD_IMAGE;
  const isDefault = imgSrc === DEFAULT_REWARD_IMAGE;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imgSrc}
      alt={item.item_name}
      onError={() => markImageFailed(item.id)}
      className={`h-full w-full ${isDefault ? "object-contain p-1" : "object-cover"}`}
    />
  );
})()}
```

Kalau kamu lebih suka tanpa IIFE, bisa diganti jadi variabel sebelum `return (...)` di dalam `.map((item) => { ... })` — lebih bersih sebenarnya.

---

## Mekanisme (cara kerjanya)

1. **Default image**: kalau `item.image_url` bernilai `null`/kosong, `imgSrc` langsung diisi `/BankSampahLogoJosJis.png`.
2. **Fallback saat gagal**: atribut `onError` pada `<img>` terpicu saat browser gagal memuat gambar (URL rusak, 404, host down, CORS, dll). Saat itu `markImageFailed(item.id)` dipanggil → id masuk ke `Set` `failedImages` → React re-render → `imgSrc` otomatis pindah ke default.
3. **Anti-loop**: karena kita menandai id di state, kondisi `!failedImages.has(item.id)` mencegah `onError` mencoba default berulang kali. Kalau default itu sendiri gagal, tetap berhenti (tidak infinite loop).
4. **`object-contain` vs `object-cover`**: logo sebaiknya `object-contain` (biar tidak terpotong), sedangkan foto barang asli tetap `object-cover` (mengisi kotak 12x12).
5. **`Set` di state**: pakai `new Set(prev).add(id)` untuk membuat referensi baru agar React mendeteksi perubahan (immutability).

---

## Yang perlu kamu putuskan

- Pakai pendekatan **state `Set` (recommended, lebih React-friendly)** atau **`onError` langsung set `img.src` (lebih pendek, manipulasi DOM)**?
- Kirim/ganti logo pakai `object-contain p-1` atau mau full `object-cover`?
- Perlu juga tampilkan gambar default di **modal add/edit**? Saat ini modal belum ada preview gambar sama sekali — kalau mau, bisa saya rancang juga (memerlukan block tambahan di dalam `<form>`).

Kalau sudah oke, bilang saja mau pakai opsi yang mana, nanti saya buatkan diff-nya untuk kamu review dan accept.

---

**User**

ok gas implement

**Assistant**

Gas implement. Saya edit [rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx).

Now the constant.

Now replace the image render block. Expected diagnostic will be fixed after this edit.

Now no more diagnostics should be present. Let me verify by reading diagnostics? The system reminders show old ones. Let me just check with Grep for ImageIcon to confirm not used, and verify the file compiles. Let me quickly verify there are no remaining ImageIcon references.

No more ImageIcon references. Let me run a quick typecheck/lint to verify. Actually there might be a build command. Let me check package.json for typecheck script. But maybe overkill. Let me just verify diagnostics via GetDiagnostics tool.

Let me use ToolSearch for GetDiagnostics. Actually simpler - just check the file once more. But better to run the TypeScript check. Let me check if there's a lint script.

I'll keep it lightweight - the diagnostics system already cleared since the last reported issue was line 234 ImageIcon which is now gone. Let me confirm there are no new diagnostics by making a trivial no-op... Actually let me just run get diagnostics.

Let me load GetDiagnostics.

Selesai. Tidak ada error/diagnostic tersisa.

Perubahan di [rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx):

1. Hapus import `Image as ImageIcon` (tidak terpakai lagi).
2. Tambah konstanta `DEFAULT_REWARD_IMAGE = "/BankSampahLogoJosJis.png"` di [baris 39](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx#L38-L39).
3. Tambah state `failedImages` + helper `markImageFailed` di [baris 46-50](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx#L45-L50).
4. Logika `imgSrc` & `isDefaultImage` per-baris di [baris 218-224](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx#L218-L224).
5. Render `<img>` dengan fallback `onError` di [baris 229-237](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/admin/rewards/rewards-client.tsx#L229-L237).

Mekanisme: kotak gambar sekarang **selalu** menampilkan gambar — kalau `image_url` kosong langsung pakai logo default; kalau URL-nya gagal dimuat, `onError` menandai id ke `failedImages` dan otomatis jatuh ke logo default (anti-loop karena id sudah ditandai). Logo pakai `object-contain p-1`, foto asli tetap `object-cover`.

Catatan: modal add/edit belum punya preview gambar (di luar scope permintaan ini). Bilang saja kalau mau ditambah.

---

**User**

saya juga ingin implement di `c:\Users\bdstd\Downloads\rm\setoraja\app\resident\(portal)\rewards``c:\Users\bdstd\Downloads\rm\setoraja\app\resident\(portal)\rewards\rewards-client.tsx`.

ini hanya terima data saja kan ya basicly?
kalau iya, mending kalo gambar ga muncul, jadinya image `c:\Users\bdstd\Downloads\rm\setoraja\public\BankSampahLogoJosJis.png`

**Assistant**

Skill check: tidak ada skill relevan (ini edit komponen Next.js) — langsung implement.

Betul, [rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/rewards/rewards-client.tsx) (halaman resident) itu **murni presentational/receive data**: dia cuma menerima props `rewards`, `balance`, `initialCart` dari server page. Jadi fallback di sisi render seperti ini aman dan konsisten dengan versi admin. Saya terapkan pola yang sama.

Saya sudah cek: `Package` ikon hanya dipakai sebagai placeholder di blok render itu saja, jadi bisa diganti. Berikut diff-nya untuk kamu review.

Sudah saya buatkan preview-nya di atas — **silakan Review & Accept** untuk menerapkannya.

## Jawaban pertanyaanmu

**Ya, betul** — [rewards-client.tsx](file:///c:/Users/bdstd/Downloads/rm/setoraja/app/resident/(portal)/rewards/rewards-client.tsx) resident murni **presentational/receive data saja**. Dia hanya:
- menerima props `rewards`, `balance`, `initialCart` dari server page,
- render kartu, dan
- memanggil `cartSetQuantityAction` saat tombol diklik.

Tidak ada fetch gambar, jadi logika fallback di sisi render aman dan tidak mengubah alur data. Halaman ini juga tidak punya modal, jadi cukup satu titik render saja (berbeda dengan admin yang ada tabel + modal).

## Yang berubah (5 blok)

1. Hapus import ikon `Package` (tidak dipakai lagi).
2. Tambah konstanta `DEFAULT_REWARD_IMAGE = "/BankSampahLogoJosJis.png"`.
3. Tambah state `failedImages` + helper `markImageFailed`.
4. Hitung `imgSrc` & `isDefaultImage` per kartu.
5. Ganti blok `<div h-28>`: ikon `<Package/>` diganti `<img>` yang selalu tampil, dengan `onError` fallback ke logo.

## Mekanisme

1. **Kosong** → `reward.image_url` null/kosong → langsung pakai logo default.
2. **Gagal load** → `onError` menandai id ke `failedImages` → re-render → pindah ke logo.
3. **Anti-loop** → karena id sudah ditandai, `onError` tidak mencoba default berulang.
4. **Styling** → logo pakai `object-contain p-2` (tidak terpotong di kotak `h-28`), foto asli tetap `object-cover`.

Setujui diff-nya kalau sudah oke. Kalau kamu juga mau halaman **cart** resident ikut dibuatkan fallback serupa, bilang saja.

---

