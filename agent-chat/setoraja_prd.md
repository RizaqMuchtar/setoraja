# Product Requirements Document (PRD): SetorAja

## 1. Executive Summary & Document Control
* **Project Name**: SetorAja (Community Waste Bank Management System)
* **Target Environment**: RW06 Neighbourhood Deployment
* **Academic/Development Context**: Asia e University (School of Science and Technology / School of Artificial Intelligence and Digital Technologies) – CPP400/CPP401 Project Proposal
* **Author / Developer**: Muhammad Rizaq Athallah Muchtar (Student ID: C30109230059)
* **Supervisor**: Mr. Amran Khairuddin
* **Target Delivery Timeline**: 14 Weeks (Iterative Agile Development)
* **Core Paradigm**: Pure transactional digital ledger and unified point utility system (**strictly without gamification, badges, or social pressure leaderboards**).

---

## 2. Product Overview & Problem Statement

### 2.1 Background
Conventional community-based waste banks (*Bank Sampah*) in Indonesia, particularly in the RW06 neighborhood, suffer from critical drops in resident participation due to reliance on manual, paper-based recording books and fragmented operational models. Residents deposit recyclable materials, but tracking is slow, opaque, error-prone, and reliant on manual ledger books handled by administrative staff.

### 2.2 Core Problems Solved
1. **Manual and Opaque Recording Systems**:
   - Physical logbooks cause significant administrative friction, delays, data loss risks, and calculation errors.
   - Residents cannot independently check transaction histories or accumulated balances without physically consulting waste bank officers.
2. **Rigid and Fragmented Target Requirements**:
   - Previous systems forced residents to meet isolated volume quotas per waste type (e.g., used cooking oil quotas completely separated from plastic bottle quotas) before receiving incentives.
   - Average households producing mixed recyclable waste could not reach these separate thresholds easily.
3. **Delayed Gratification & Administrative Friction**:
   - Long waiting times to verify balances or receive rewards discourage regular deposits.
   - SetorAja solves this by replacing manual books with an automated digital ledger, unifying point conversions into a single virtual balance, and allowing flexible redemptions for immediate daily household goods.

---

## 3. Product Vision & Objectives

1. **Automate Administrative & Recording Workflows**: Replace physical logbooks with a centralized, real-time relational database that instantly credits points upon deposit verification.
2. **Unify the Point & Economic Framework**: Convert all accepted waste streams into a single universal virtual point currency based on configurable rates, eliminating segregated material quotas.
3. **Maximize Transaction Transparency**: Provide 24/7 self-service access via mobile-friendly web interfaces for residents to audit their balances, deposit histories, and redemptions.
4. **Enable Flexible Reward Redemptions**: Integrate a dynamic, inventory-tracked catalog where accumulated points can be exchanged directly for essential daily commodities (e.g., cooking oil, sugar, rice, soap, detergent) or physical cash.

---

## 4. User Personas & Roles

### 4.1 Community Resident (`Resident` / `Warga`)
* **Role Code**: `resident`
* **Profile**: Local RW06 household member who deposits recyclables.
* **Needs**:
  - View personal unique Resident ID / Barcode / QR identification for fast drop-off identification.
  - Transparently see current point balance.
  - View real-time deposit and redemption transaction logs.
  - Browse reward catalog, add items to a redemption cart, and submit redemption orders.
  - Manage personal profile and password.

### 4.2 Waste Bank Officer (`Officer` / `Petugas / Admin`)
* **Role Code**: `officer`
* **Profile**: Administrative personnel operating the physical drop-off center in RW06.
* **Needs**:
  - Operational dashboard showing aggregated neighborhood statistics (total waste collected, active residents, low inventory alerts, weekly deposit charts).
  - Quick lookup/scanning of resident accounts via Resident ID or Name.
  - Fast deposit intake form: select waste category, enter weight/volume in kg/liters, automatically calculate points, and confirm the transaction.
  - Full CRUD control over accepted Waste Categories and point conversion rates.
  - Full CRUD control over the Reward Inventory (item photo, title, point cost, stock quantity, supplier information).
  - Queue management for resident reward redemptions (mark as collected/handed over).
  - Resident management (view list, search, reset password modal, block/unblock resident account).

---

## 5. Scope & Boundary Conditions

### 5.1 Geographic & Operational Boundaries
* Exclusively scoped for residents and administrative staff of **RW06 Neighbourhood**.
* Accepts designated standard recyclable categories: Plastic (*Plastik*), Used Cooking Oil (*Jelantah*), Cardboard (*Kardus Bekas*), Paper (*Kertas A4 / Buku*), Glass Bottles (*Botol Kaca*), Cans/Metal (*Kaleng / Besi / Logam*).

### 5.2 Explicit Anti-Features (Strictly Out of Scope)
* **NO GAMIFICATION**: Strictly exclude leaderboards, neighborhood rankings, social competition mechanics, badges, achievement levels, streaks, or stamp cards. Point accumulation is treated purely as a direct financial/utility ledger.
* **NO ON-DEMAND PICKUP FLEET**: Residents bring waste directly to the RW06 central drop-off station; this is not an on-demand courier system like Duitin.

---

## 6. System Architecture & Tech Stack

### 6.1 Technology Architecture
* **Frontend Framework**: Next.js (App Router) with TypeScript
* **Styling**: Tailwind CSS (clean, utility-focused, fully mobile-responsive UI)
* **Backend as a Service & Auth**: Supabase Auth (Email/Username session management, Role-Based Access Control)
* **Database**: PostgreSQL (managed via Supabase)
* **State Management & Data Fetching**: React Server Components + Client Hooks (TanStack Query / SWR / Server Actions)
* **Asset Storage**: Supabase Storage Buckets (for reward product photos and resident profile pictures)

### 6.2 System Constraints
* **Latency/Performance**: Balance updates and point conversions must complete in $< 2$ seconds.
* **Security**: Role-Based Access Control (RBAC) enforced at database level via PostgreSQL Row Level Security (RLS). Passwords securely hashed; no plaintext storage.
* **Compatibility**: Multi-platform web compatibility: Android 8.0+, iOS 12+, modern desktop browsers (Chrome, Firefox, Safari, Edge).
* **Network**: Requires active internet connectivity for real-time drop-off entry and ledger sync.

---

## 7. Data Models & Entity Relationship Specifications

### 7.1 Entity Relationship Diagram (ERD) Structure

```
+--------------------+            +---------------------------+            +---------------------+
|  WasteCategories   |            |           Users           |            |       Rewards       |
+--------------------+            +---------------------------+            +---------------------+
| CategoryID (PK)    |            | UserID (PK, UUID)         |            | RewardID (PK, UUID) |
| Name               |<----+      | Role (resident/officer)   |<----+      | ItemName            |
| Unit (kg/liter)    |     |      | Username                  |     |      | PointCost           |
| PointMultiplier    |     |      | Email                     |     |      | StockQuantity       |
| CreatedAt          |     |      | PasswordHash              |     |      | Supplier            |
+--------------------+     |      | FullName                  |     |      | ImageURL            |
                           |      | Address (RT/Blok)         |     |      | IsActive            |
                           |      | ResidentID (e.g. WRG-xxx) |     |      | CreatedAt           |
                           |      | TotalPoints (Integer)     |     |      +---------------------+
                           |      | Status (active/blocked)   |     |                 |
                           |      | CreatedAt                 |     |                 |
                           |      +---------------------------+     |                 |
                           |           | 1                          | 1               | 1
                           |           |                            |                 |
                           |           | N (Resident)               | N (Officer)     | N
                           |      +------------------------------------+              |
                           +----->|              Deposits              |              |
                                  +------------------------------------+              |
                                  | DepositID (PK, UUID)               |              |
                                  | ResidentID (FK -> Users.UserID)    |              |
                                  | OfficerID (FK -> Users.UserID)     |              |
                                  | CategoryID (FK -> WasteCategories) |              |
                                  | Weight (Decimal, 2 places)         |              |
                                  | PointsEarned (Integer)             |              |
                                  | DepositDate (Timestamp)            |              |
                                  +------------------------------------+              |
                                                                                      |
                                  +------------------------------------+              |
                                  |            Redemptions             |              |
                                  +------------------------------------+              |
                                  | RedemptionID (PK, UUID)            |              |
                                  | ResidentID (FK -> Users.UserID)    |<-------------+
                                  | RewardID (FK -> Rewards.RewardID)  |<-------------+
                                  | Quantity (Integer)                 |
                                  | PointsSpent (Integer)              |
                                  | Status (pending/completed/canceled)|
                                  | RedemptionDate (Timestamp)         |
                                  | FulfilledAt (Timestamp, Nullable)  |
                                  +------------------------------------+
```

### 7.2 Database Schema DDL (PostgreSQL)

```sql
-- 1. USERS PROFILE TABLE (Extends Supabase Auth)
CREATE TYPE user_role AS ENUM ('resident', 'officer');
CREATE TYPE account_status AS ENUM ('active', 'blocked');

CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    resident_code VARCHAR(50) UNIQUE NOT NULL, -- e.g., 'WRG-0421-RW06'
    full_name VARCHAR(150) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    address TEXT NOT NULL, -- RT / RW / Blok
    role user_role DEFAULT 'resident' NOT NULL,
    total_points INTEGER DEFAULT 0 CHECK (total_points >= 0),
    status account_status DEFAULT 'active' NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. WASTE CATEGORIES TABLE
CREATE TABLE public.waste_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    unit VARCHAR(20) DEFAULT 'kg' NOT NULL, -- 'kg', 'liter'
    point_multiplier NUMERIC(10, 2) NOT NULL CHECK (point_multiplier >= 0),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 3. REWARD CATALOGUE TABLE
CREATE TABLE public.rewards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_name VARCHAR(150) NOT NULL,
    point_cost INTEGER NOT NULL CHECK (point_cost > 0),
    stock_quantity INTEGER NOT NULL CHECK (stock_quantity >= 0),
    supplier VARCHAR(150),
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 4. DEPOSITS TRANSACTION TABLE
CREATE TABLE public.deposits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resident_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    officer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    category_id UUID NOT NULL REFERENCES public.waste_categories(id) ON DELETE RESTRICT,
    weight NUMERIC(10, 2) NOT NULL CHECK (weight > 0),
    points_earned INTEGER NOT NULL CHECK (points_earned >= 0),
    deposit_date TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 5. REDEMPTIONS TRANSACTION TABLE
CREATE TYPE redemption_status AS ENUM ('pending', 'completed', 'canceled');

CREATE TABLE public.redemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resident_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    reward_id UUID NOT NULL REFERENCES public.rewards(id) ON DELETE RESTRICT,
    quantity INTEGER DEFAULT 1 NOT NULL CHECK (quantity > 0),
    points_spent INTEGER NOT NULL CHECK (points_spent > 0),
    status redemption_status DEFAULT 'pending' NOT NULL,
    redemption_date TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    fulfilled_at TIMESTAMPTZ,
    fulfilled_by UUID REFERENCES public.users(id)
);
```

---

## 8. Functional Specifications & Module Requirements

### Module 1: Authentication & Access Control

#### 1.1 Splash Screen (`/`)
* **Display**: Central SetorAja logo, tagline *"Ubah Sampah Jadi Berkah"*, two clear primary action buttons:
  - `Masuk` (Link to `/login`)
  - `Daftar Akun Baru` (Link to `/register`)

#### 1.2 Resident Registration (`/register`)
* **Inputs**:
  - Full Name (`Nama Lengkap`) – text, required
  - Address (`Alamat (RT/Blok)`) – text, required (must belong to RW06)
  - Username or Email – unique, required
  - Password (`Kata Sandi`) – minimum 6 characters, masked
* **System Action**: Creates user in Auth and generates unique Resident Code format: `WRG-[RANDOM_4_DIGIT]-RW06`.
* **Redirect**: Directs user to `/home`.

#### 1.3 Resident Login (`/login`)
* **Inputs**:
  - Email or Username
  - Password
* **Controls**: Link `Lupa Kata Sandi?`, footer contact notice `Belum terdaftar? Hubungi Petugas RW06`.
* **Validation**: Verify credentials, check `status == active`. If blocked, show error banner: *"Akun Anda telah dinonaktifkan. Silakan hubungi pengurus RW06."*
* **Role Check**: If role is `resident`, route to `/resident/home`.

#### 1.4 Officer / Admin Login (`/admin/login`)
* **Display**: Desktop-tailored centered login card labeled **Portal Petugas SetorAja**.
* **Inputs**: Email / Username, Password with visibility toggle.
* **Role Check**: Must strictly verify `users.role == 'officer'`. Unauthenticated or resident roles are denied with 403 Forbidden.
* **Redirect**: Directs officer to `/admin/dashboard`.

---

### Module 2: Resident (User) Mobile Portal

#### 2.1 Resident Dashboard (`/resident/home`)
* **Header**: User Avatar, greeting *"Selamat datang, Halo, [Nama Warga]!"*, notification bell icon.
* **Point Summary Card**: High-contrast card showing `Total Poin Aktif: [X] Poin`.
* **Resident ID Barcode / QR Card**:
  - Center graphic with unique identification code (e.g. `WRG-0421-RW06`).
  - Text prompt: *"Tunjukkan kode ini saat mau setor"*.
* **Quick Navigation Action Cards**:
  - `Katalog Hadiah` (links to `/resident/rewards`)
  - `Riwayat Transaksi` (links to `/resident/history`)
* **Bottom Navigation Bar**: Fixed footer tabs: `Home`, `Katalog`, `Riwayat`, `Profil`.

#### 2.2 Dynamic Reward Catalog (`/resident/rewards`)
* **Header**: Title **Katalog Hadiah**, Cart Icon with item badge counter, Sticky Banner displaying: `Saldo Anda: [X] Poin`.
* **Product Grid**: Responsive 2-column card view displaying:
  - Product Image thumbnail placeholder.
  - Item Name (e.g., *Minyak Goreng 1L*, *Gula Pasir 1kg*, *Beras Premium 2kg*, *Telur Ayam 1 Lusin*, *Sabun Cuci 500ml*, *Pasta Gigi 75g*).
  - Price in points (e.g., `500 Poin`).
  - Out-of-stock badge if `stock_quantity == 0`.
  - Button `Tambah ke Keranjang`.

#### 2.3 Reward Checkout & Cart (`/resident/cart`)
* **Header**: Back navigation arrow, Title **Keranjang Tukar**.
* **Cart List**:
  - Thumbnail, Item Name, Point Price.
  - Stepper quantity modifier (`-`, `Quantity`, `+`).
* **Summary Footer**:
  - `Total Biaya: [Y] Poin`.
  - Primary button `Konfirmasi Penukaran`.
* **Validation Flow**:
  1. Check if `Total Biaya <= user.total_points`.
  2. Check if all items have `quantity <= stock_quantity`.
  3. If check fails, show clear error toast (e.g., *"Poin tidak mencukupi"* or *"Stok barang tidak tersedia"*).
  4. If successful, deduct user points, decrease catalog stock, insert record to `redemptions` table with status `pending`, show success notification, and redirect to `/resident/history?tab=tukar`.

#### 2.4 Transaction History Ledger (`/resident/history`)
* **Header**: Back button, Title **Riwayat Transaksi**.
* **Tab Switcher**:
  - Tab 1: `Riwayat Setor` (Waste Deposit Ledger)
  - Tab 2: `Riwayat Tukar` (Reward Redemption Ledger)
* **Tab 1 Item Cards**:
  - Icon: Recyclable box symbol.
  - Title: Category Name and Quantity (e.g. `Botol Plastik - 2.5 kg`, `Kardus Bekas - 5 kg`, `Botol Kaca - 3.5 kg`).
  - Date: e.g. `15 Agustus 2026`.
  - Positive balance increment: `+250 Poin` (highlighted in bold green/black).
* **Tab 2 Item Cards**:
  - Icon: Shopping bag symbol.
  - Title: Item redeemed (e.g. `Tukar Minyak Goreng`, `Tukar Sabun Cuci`).
  - Date: e.g. `12 Agustus 2026`.
  - Negative balance deduction: `-500 Poin` (highlighted in bold red/black).

#### 2.5 Resident Profile (`/resident/profile`)
* **Display**: Large circular avatar, resident Full Name (`Budi Santoso`), unique ID (`ID: W-06-8921` / `WRG-0421-RW06`).
* **Menu Options**:
  - `Edit Data Diri` (Modal / form to edit full name and address).
  - `Ganti Kata Sandi` (Modal to update account password).
  - `Bantuan & Laporan` (Contact info of RW06 waste bank operational desk).
  - `Keluar` (Session logout with confirmation prompt).

---

### Module 3: Officer (Admin) Desktop Console

#### 3.1 Admin Layout & Navigation
* Fixed Sidebar:
  - Brand Logo & Header: **SetorAja**
  - Navigation Links:
    1. `Beranda` (`/admin/dashboard`)
    2. `Input Setoran` (`/admin/deposits/new`)
    3. `Antrean Penukaran` (`/admin/redemptions`)
    4. `Kelola Hadiah` (`/admin/rewards`)
    5. `Data Warga` (`/admin/residents`)
    6. `Laporan` (`/admin/reports`)
  - Version identifier footer (`v1.0`).
* Top Navbar: Global search input, officer profile badge (*Petugas RW06 / Administrator*).

#### 3.2 Admin Dashboard (`/admin/dashboard`)
* **Metric Stat Cards**:
  - `Sampah Terkumpul (Bulan Ini)`: Numeric count with waste icon (e.g., `2,845 kg`).
  - `Total Warga Aktif`: Numeric count with residents icon (e.g., `156`).
  - `Peringatan Stok`: Count of low inventory items (`<= 3 units`) with alert icon (e.g., `3`).
* **Analytical Visuals**:
  - `Grafik Setoran Mingguan`: Bar chart showing daily total weight over the last 7 days.
* **Activity Feed (`Aktivitas Terakhir`)**:
  - Real-time log showing recent transactions (e.g., *"Budi Santoso - Input Setoran - 5 menit lalu"*, *"Admin RW06 - Kelola Hadiah - 1 jam lalu"*).

#### 3.3 New Waste Deposit Intake (`/admin/deposits/new`)
* Two-column split layout:
  - **Left Card (`Pindai / Cari ID Warga`)**:
    - Search input field: accepts Resident ID or Resident Name with `Cari` action.
    - Verified resident details card showing: Avatar, Name (`Budi Santoso`), ID (`RW06-001`), and real-time point balance (`Poin Saat Ini: 245`).
  - **Right Card (`Data Setoran`)**:
    - Dropdown: `Pilih Kategori Sampah` (dynamically loaded from `waste_categories`). Quick link to `Kelola Kategori`.
    - Input: `Berat / Volume (Kg atau Liter)` – numeric decimal input.
    - Calculated Output: `Poin Didapat: [Calculated Value] Poin` (calculated instantly via: $\text{Weight} \times \text{point\_multiplier}$).
    - Submit Button: `Konfirmasi Setoran`.
* **Execution**: Atomic database transaction inserting row into `deposits` and incrementing `users.total_points`. Shows immediate success modal with option to add another deposit for the same resident or print/finish.
* Top right actions: Quick button links to `Daftar Setoran` and `Kelola Kategori & Poin`.

#### 3.4 Deposit Ledger Table (`/admin/deposits`)
* Table columns:
  - `Tanggal & Waktu` (e.g. `2024-12-15 09:14`)
  - `ID Transaksi` (e.g. `TRX-2024-001`)
  - `Nama Warga` (e.g. `Budi Santoso`)
  - `Kategori Sampah` (e.g. `Plastik`, `Jelantah`, `Kardus`, `Kaleng`, `Kaca`, `Logam`, `Kertas`)
  - `Berat (Kg)` (e.g. `2.5`, `3.0`)
  - `Poin Diberikan` (e.g. `500`, `400`)
  - `Aksi` (Edit icon, Delete icon)
* Search input filter (`Cari ID Transaksi / Nama`) and pagination controls (`Menampilkan 1-8 dari 48 data`).

#### 3.5 Waste Category & Multiplier Manager (`/admin/categories`)
* **Category List Table (`Kelola Kategori Sampah`)**:
  - Header button: `+ Tambah Kategori`.
  - Columns: `Nama Kategori`, `Satuan` (Kg / Liter), `Poin per Satuan`, `Aksi` (Edit, Delete).
  - Defaults:
    - Plastik: 2 Poin/Kg
    - Jelantah: 1 Poin/Liter
    - Kardus: 1.5 Poin/Kg
    - Kaca: 2.5 Poin/Kg
    - Kaleng: 3 Poin/Kg
    - Kertas: 1 Poin/Kg
    - Logam: 3.5 Poin/Kg
* **Add New Category Sub-Page / Modal (`Tambah Kategori Baru`)**:
  - Input: `Nama Kategori` (e.g., text)
  - Input: `Satuan` (e.g., `Kg`, `Liter`)
  - Input: `Poin per Satuan` (e.g., `2.5`)
  - Action buttons: `Batal`, `Simpan Kategori`

#### 3.6 Reward Redemptions Queue (`/admin/redemptions`)
* Table header: **Daftar Antrean Penukaran Hadiah** (*Kelola permintaan penukaran hadiah dari warga*).
* Columns:
  - `Tanggal` (e.g., `2025-01-15`)
  - `ID & Nama Warga` (e.g., `RW06-001 - Budi Santoso`)
  - `Barang Ditukar` (e.g., `Minyak Goreng 1L`, `Beras 5kg`, `Deterjen Cair 1L`)
  - `Total Poin` (e.g., `500`, `800`)
  - `Status` badge: `Menunggu Diambil`
  - `Aksi` button: `Serahkan Barang` (updates status to `completed` and records officer UUID).

#### 3.7 Reward Catalog & Inventory Management (`/admin/rewards`)
* Header: **Katalog & Stok Hadiah**, Header Action: `+ Tambah Barang Baru`.
* Table Columns:
  - `Foto` (Thumbnail image)
  - `Nama Barang` (e.g., *Minyak Goreng 1L*, *Beras 5kg*, *Deterjen Cair 1L*, *Garam 1kg*)
  - `Harga (Poin)` (e.g., `500 Poin`)
  - `Sisa Stok` (e.g., `12`, `3 [Stok Menipis]`, `8`, `1 [Stok Menipis]`)
  - `Aksi` (Edit, Delete)
* **Add Reward Page (`Tambah Hadiah Baru`)**:
  - File Dropzone: `Unggah Foto Barang` (Drag & drop or click).
  - Input: `Nama Barang`
  - Input: `Harga (Poin)`
  - Input: `Jumlah Stok Awal`
  - Buttons: `Batal`, `Simpan Barang`

#### 3.8 Resident Data Management (`/admin/residents`)
* Header: **Daftar Warga Terdaftar**, Search Filter: `Cari Nama / ID Warga`.
* Table Columns:
  - `ID Warga` (e.g. `RW06001`)
  - `Nama Lengkap` (e.g. `Budi Santoso`, `Siti Nurhaliza`)
  - `Alamat (RT/Blok)` (e.g. `RT 01/Blok A`)
  - `Total Poin` (e.g. `2500`, `3200`, `0`)
  - `Status` badge (`Aktif` / `Diblokir`)
  - `Aksi` buttons:
    - `Reset Sandi` (Triggers password reset modal)
    - `Blokir Akun` / `Aktifkan` (Toggles status)
* **Reset Password Modal**:
  - Target info: `Target: Budi Santoso (RW06-001)`
  - Input: `Kata Sandi Baru`
  - Input: `Konfirmasi Kata Sandi`
  - Buttons: `Batal`, `Simpan Sandi Baru`

---

## 9. Comprehensive User Flowcharts & Process Workflows

```
                                [ Start: User Opens SetorAja ]
                                              |
                                     Has existing account?
                                     /                   \
                                   Yes                    No
                                   /                       \
                      [ Go to Login Page ]        [ Go to Register Page ]
                               |                             |
                       Enter Credentials             Fill Name, RT, User, Pwd
                               |                             |
                               +--------------+--------------+
                                              |
                                      Evaluate User Role
                                      /                \
                       Resident / Warga                Officer / Petugas
                              /                                \
             [ Resident Dashboard ]                    [ Admin Console ]
             - View Active Points                      - Review Monthly Metrics
             - Show Barcode / ID                       - Low-stock alerts
             - Browse Rewards / History                - View Weekly Trends
                     |                                         |
         +-----------+-----------+                 +-----------+-----------+
         |                       |                 |                       |
[ View History ]        [ Reward Catalog ]   [ Manage Data ]      [ Input Deposit ]
 - Deposit Logs          - Add to Cart        - Categories         - Search Resident ID
 - Redemption Logs       - Checkout Check     - Rewards Stock      - Select Category
                         - Validate Pts/Stock - User Block/Reset   - Enter Weight (kg)
                                 |                                 - Auto-calc Points
                     Pts & Stock sufficient?                       - Commit Transaction
                     /                     \                               |
                   Yes                      No                     [ Balance Updated ]
                   /                         \
         [ Deduct Points ]            [ Display Error ]
         [ Decrease Stock ]           - "Poin Tidak Cukup"
         [ Create Redemption ]        - "Stok Habis"
                   |
         [ Status: Menunggu ]
```

---

## 10. Non-Functional & Operational Requirements

| Requirement Category | Metric / Specification | Implementation Target |
| :--- | :--- | :--- |
| **Response Latency** | $\le 2.0$ seconds | Point calculation, deposit confirmation, and balance reflection under standard 4G/WiFi connections. |
| **Concurrent Load** | Peak community collection days | Handle simultaneous multi-officer input without locking the `users` table. |
| **Data Integrity** | ACID compliance | Database-level transactions ensure that a point deduction and stock decrease happen atomically or not at all. |
| **Security & Privacy** | Strict RBAC via PostgreSQL RLS | Residents can only `SELECT` their own records; only authenticated Officers can `INSERT` deposits or `UPDATE` points. |
| **Cross-Platform UX** | Responsive Design | Resident portal optimized for portrait mobile screens ($360\text{px} - 430\text{px}$); Admin console optimized for tablet/desktop ($1024\text{px}+$ viewports). |

---

## 11. Testing & Quality Assurance Plan

### 11.1 Verification Strategy
1. **White-Box Unit & Calculation Testing**:
   - Verify calculation: $\text{Points} = \text{round}(\text{Weight} \times \text{Multiplier})$.
   - Verify that points cannot drop below zero ($checking \ge 0$ constraint).
2. **Integration Testing**:
   - Officer commits a $2.5\text{ kg}$ plastic deposit $\to$ resident's total point balance reflects update instantly.
   - Resident redeems item $\to$ item stock decreases by redemption quantity $\to$ resident balance decreases by cost.
3. **User Acceptance Testing (UAT)**:
   - Run closed beta with RW06 officers and selected household representatives to measure usability versus manual logbooks.

### 11.2 Traceability Test Matrix

| ID | Test Scenario | Step / Action | Expected Result | Priority |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Role-Based Authentication Routing | Login with resident vs. officer credentials | Residents land on `/resident/home`; Officers land on `/admin/dashboard`. Unauthorized role access blocked. | Critical |
| **TC-02** | Automated Point Conversion Calculation | Officer inputs $2.5\text{ kg}$ with multiplier $2.0$ | Preview shows `5 Poin` or multiplier equivalent; balance increments accurately upon confirmation. | High |
| **TC-03** | Real-Time Digital Ledger Sync | Refresh resident dashboard after deposit | Transaction appears in `Riwayat Setor` tab with date, weight, and positive points. | High |
| **TC-04** | Valid Reward Redemption | Resident with $1,250$ points checks out items costing $650$ points | Balance updates to $600$ points; items decrement in stock; record created in `Antrean Penukaran` as `Menunggu Diambil`. | High |
| **TC-05** | Insufficient Balance Redemption | Resident with $250$ points attempts to redeem a $500$-point item | Submission button disabled or rejected with toast: *"Poin tidak mencukupi"*; no database state change. | High |
| **TC-06** | Out of Stock Safeguard | Resident attempts to check out item where `stock_quantity == 0` | Transaction blocked; UI displays out-of-stock badge. | High |
| **TC-07** | Inventory Stock Adjustment | Officer adds new reward or edits stock quantity | New quantities reflect instantly in both Admin Inventory table and Resident Catalog. | Medium |
| **TC-08** | Resident Password Reset by Admin | Officer enters new password for resident in admin modal | Password hash updated; resident can immediately log in with new password. | Medium |
| **TC-09** | Account Block Action | Officer toggles resident status to `Diblokir` | Resident session is terminated; subsequent login attempts are rejected with an account-disabled alert. | Medium |

---

## 12. Project Work Breakdown Structure (14-Week Roadmap)

```
[ Week 1 - 2 ]  : Project Planning, Architecture Design & Baseline Literature Review
[ Week 3 - 4 ]  : Stakeholder Requirements Finalization & System Modeling (DFD, Flowcharts)
[ Week 5 - 6 ]  : Relational Data Schema Setup (Supabase/PostgreSQL) & UI/UX Wireframing
[ Week 7 - 8 ]  : Frontend Development (Next.js App Router, Tailwind CSS, Auth flow)
[ Week 9 - 10 ] : Core Business Logic Implementation (Deposit ledger, point conversions, redemption cart)
[ Week 11 - 12 ]: Admin Management Modules (Categories, Inventory, Residents, Reports) & UAT Testing
[ Week 13 - 14 ]: Bug Fixes, Documentation, Final Consultation & Project Deployment
```

---

## 13. TRAE AI Implementation Guidance

When implementing this PRD inside **TRAE IDE**:
1. **Directory Organization**:
   - `app/(auth)/login`: User login page.
   - `app/(auth)/register`: User registration page.
   - `app/(resident)/home`, `/cart`, `/rewards`, `/history`, `/profile`: Mobile-first responsive user views.
   - `app/admin/(dashboard)`, `/deposits`, `/redemptions`, `/rewards`, `/residents`, `/categories`: Desktop-tailored admin layout.
   - `lib/supabase`: Database client, server actions, and type definitions generated from the schema in Section 7.2.
2. **Component Conventions**:
   - Use Lucide icons (`lucide-react`) for UI symbols (box, shopping bag, user, alert-circle, trash).
   - Enforce pure transactional utility throughout all UI labels; do not generate any rank, streak, or gamified badge components.