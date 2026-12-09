# Comprehensive Technical, Structural & UX Audit (`docs/audit1.md`)

**Tanggal Audit:** 2026-12-09  
**Mode:** Read-Only Inspection (tidak ada file kode aplikasi yang diubah atau dihapus)  
**Cakupan:** `app/`, `components/`, `components/ui/`, `lib/`, dan `public/`

---

## 1. Critical Bugs & Broken Links

1. **Duplicate `id="home"` & Broken `#hero` Anchor Link**
   - **Lokasi:**
     - `app/page.tsx:13` (`<main id="home" ...>`)
     - `components/HeroSection.tsx:181` (`<div id="home" ...>`)
     - `components/ContactSection.tsx:137` (`<a href="#hero">Overview</a>`)
   - **Masalah:**
     - Atribut `id="home"` dideklarasikan dua kali pada parent (`<main>`) dan child (`<div>`), yang tidak valid secara spesifikasi HTML.
     - Footer pada `ContactSection.tsx` mengarah ke `#hero`, padahal tidak ada elemen dengan `id="hero"` di seluruh halaman—sehingga link **Overview** di footer tidak berfungsi saat diklik.

2. **Konflik Smooth Scrolling: `lib/scroll.ts` (Lenis) Tidak Dipakai & Anchor Native Berbenturan dengan GSAP Pin**
   - **Lokasi:**
     - `lib/scroll.ts:14-22` (`scrollToSection`)
     - `components/Navbar.tsx:38-41` (`target.scrollIntoView({ behavior: "smooth" })`)
     - `components/HeroSection.tsx:176` (`document.querySelector(selector)?.scrollIntoView({ behavior: "smooth" })`)
     - `components/AboutSection.tsx:186` (`document.querySelector(href)?.scrollIntoView({ behavior: "smooth" })`)
     - `components/ContactSection.tsx:137-155` (plain `<a href="#...">` tanpa handler)
   - **Masalah:**
     - `SmoothScrollProvider.tsx:35` mendaftarkan instance Lenis ke `setLenis(lenis)`, dan `lib/scroll.ts` menyediakan `scrollToSection()` agar navigasi anchor memakai `lenisInstance.scrollTo(el, { duration: 1.3 })`. Namun `scrollToSection()` **tidak di-import di mana pun**.
     - `Navbar`, `HeroSection`, dan `AboutSection` memanggil native `scrollIntoView({ behavior: "smooth" })`, sedangkan `ContactSection` memakai anchor jump biasa. Hal ini memicu konflik sinkronisasi posisi scroll antara Lenis, native scroll, dan `ScrollTrigger` (khususnya saat melompat keluar dari `ContactSection` yang di-`pin: true`).

3. **Dead `liveUrl: "#"` pada Project Showcase**
   - **Lokasi:** `components/ProjectsSection.tsx:69` (`Editorial Brand Experiences`) & `components/ProjectsSection.tsx:405-417`
   - **Masalah:** Item `"Editorial Brand Experiences"` memiliki `liveUrl: "#"`, yang dirender di drawer sebagai `<a href="#" target="_blank" rel="noopener noreferrer">Live Site</a>`—membuka tab baru ke halaman yang sama.

4. **Bug Timing pada `PilotHalftoneStage.tsx` (`u_turn` 17.0 vs Atlas 8-Frame)**
   - **Lokasi:** `components/PilotHalftoneStage.tsx:45-54`, `187`, dan `358-375`
   - **Masalah:**
     - Shader `sampleAtlas()` melakukan clamp `turnFrame` ke `[0.0, 7.0]` dan membagi dengan `8.0` (sesuai atlas `/foto.jpg` yang berisi 8 frame).
     - Namun, JavaScript timeline di baris `358-374` masih meng-animasikan `turnVal` dari `0.0` ke `17.0` (sisa konfigurasi atlas 18-frame lama). Akibatnya, frame `7.0` tercapai lebih cepat di sekitar ~45% durasi fase rotasi, lalu kepala tampak **diam/membeku** di frame terakhir selama ~0,37 detik sebelum gelombang reveal RGB dimulai pada `1.42s`.
     - Pada baris `187`, `sampleAtlas(cUv, 17.0)` juga masih mengoper `17.0` (yang akan di-clamp ke `7.0`).

5. **Scroll-Lock Modal/Preloader Tidak Menghentikan Lenis**
   - **Lokasi:** `components/StepCurtainPreloader.tsx:51-58` & `components/ProjectsSection.tsx:190-203`
   - **Masalah:** Kedua komponen hanya mengunci scroll via `document.body.style.overflow = "hidden"` tanpa memanggil `getLenis()?.stop()` / `start()` dan tanpa `data-lenis-prevent` pada `<aside>` drawer di `ProjectsSection.tsx:311`. Akibatnya, wheel/trackpad scroll masih dapat menggerakkan halaman di belakang drawer saat drawer terbuka.

6. **Unused Import di Entry Page**
   - **Lokasi:** `app/page.tsx:7` (`import { Contact } from "lucide-react";`)
   - **Masalah:** Import tidak digunakan sama sekali.

---

## 2. UX & Information Architecture Bottlenecks

1. **Urutan Section Memprioritaskan Biografi dibanding Bukti Karya (*About-First* vs *Works-First*)**
   - **Lokasi:** `app/page.tsx:16-20` (`HeroSection` → `AboutSection` → `ProjectsSection` → `StackSection` → `ContactSection`)
   - **Masalah:** Pengunjung (rekruter/klien) harus melewati `HeroSection` (100dvh), `VelocityMarquee` bridge, dan seluruh `AboutSection` sebelum melihat proyek nyata di `ProjectsSection`. Memindahkan `ProjectsSection` tepat setelah `HeroSection` (atau menambah teaser/highlight proyek) akan mempercepat *time-to-proof*.

2. **Redundansi Visual Potret di Dua Section Berurutan**
   - **Lokasi:** `components/HeroSection.tsx:260` (`PilotHalftoneStage`) dan `components/AboutSection.tsx:251` (`<img>`)
   - **Masalah:** `HeroSection` menampilkan potret penuh (`pilot-portrait.webp` / `foto2.png`). Begitu pengguna scroll ke `AboutSection` tepat di bawahnya, muncul lagi **foto yang sama persis** (`pilot-portrait.webp` / `foto2.png`) di kolom kiri. Transisi antar-section akan terasa jauh lebih segar jika `ProjectsSection` diletakkan di antara keduanya, atau `AboutSection` memakai foto/visual yang berbeda.

3. **Aksesibilitas Keyboard & Focus Management pada Drawer & Menu**
   - **Lokasi:** `components/Navbar.tsx:90-139` & `components/ProjectsSection.tsx:101-111`, `302-424`
   - **Masalah:**
     - **Project Cards (`ProjectsSection.tsx:101`):** Menggunakan `<article onClick={...}>` tanpa `role="button"`, `tabIndex={0}`, atau handler `Enter`/`Space`, sehingga kartu proyek tidak dapat dibuka via keyboard.
     - **Focus Trap & Restore:** Baik menu overlay `Navbar` maupun case-study drawer `ProjectsSection` belum memindahkan fokus ke dalam panel saat dibuka, tidak menjebak `Tab` di dalam dialog (`aria-modal="true"`), dan tidak mengembalikan fokus ke tombol pemicu saat ditutup (`Escape` atau klik tombol tutup).
     - `Navbar` juga tidak mengunci scroll halaman saat drawer menu terbuka.

4. **Touch Scroll Blocking pada Area Kanan Hero (Mobile)**
   - **Lokasi:** `components/ui/InteractiveVerticalMarquee.tsx:148` (`touch-none`) & `components/HeroSection.tsx:234`
   - **Masalah:** Area marquee vertikal di kanan memiliki `pointer-events-auto` dan `touch-none`. Pada layar mobile/sentuh yang sempit, menyentuh sisi kanan layar untuk menggulir halaman ke bawah akan tertangkap oleh drag handler marquee, sehingga menghalangi scroll vertikal halaman.

---

## 3. Performance & Animation Conflicts

1. **Shared `baseTrigger` Object Reference pada GSAP `HeroSection`**
   - **Lokasi:** `components/HeroSection.tsx:90-130`
   - **Masalah:** Satu objek `baseTrigger` yang sama persis dilewatkan ke 4 pemanggilan `gsap.to(..., { scrollTrigger: baseTrigger })`. GSAP memutasi properti di dalam objek konfigurasi `scrollTrigger` secara internal saat inisialisasi; berbagi satu referensi objek berpotensi menyebabkan konflik/overwrite antar-tween. Seharusnya menggunakan satu `gsap.timeline({ scrollTrigger: ... })` atau spread `{ ...baseTrigger }` di setiap tween.

2. **Kesalahan Komentar & Layering `z-index` di `HeroSection`**
   - **Lokasi:** `components/HeroSection.tsx:225-266`
   - **Masalah:** Komentar di baris `225` menyatakan `BEHIND Portrait (z-10 < z-20)`, namun `marqueeParallaxRef` (baris `228`) dan `stageParallaxRef` (baris `251`) keduanya memakai `z-20`. Saat ini potret tetap berada di depan hanya karena `stageParallaxRef` muncul lebih belakangan di urutan DOM. Mengembalikan `marqueeParallaxRef` ke `z-10` membuat layering lebih eksplisit dan aman dari regresi.

3. **`VelocityMarquee` Tidak Memeriksa `prefers-reduced-motion`**
   - **Lokasi:** `components/ui/VelocityMarquee.tsx:69-84`
   - **Masalah:** `useAnimationFrame` terus menggerakkan `baseX` bahkan ketika pengguna mengaktifkan `prefers-reduced-motion: reduce`, berbeda dengan komponen animasi lainnya (`HeroSection`, `AboutSection`, `ProjectsSection`, `StackSection`, `ContactSection`, dan `InteractiveVerticalMarquee`) yang sudah menghormati preferensi tersebut.

4. **Redundant `ScrollTrigger.refresh()` & `overflow-x: hidden` pada `body`**
   - **Lokasi:**
     - `components/SmoothScrollProvider.tsx:18-20`
     - `components/AboutSection.tsx:173`, `components/ProjectsSection.tsx:256`, `components/StackSection.tsx:132`
     - `app/globals.css:90` (`overflow-x: hidden` pada `html, body`)
   - **Masalah:**
     - Empat komponen berbeda memanggil `ScrollTrigger.refresh()` secara terpisah saat mount/load.
     - `html, body { overflow-x: hidden; }` di `globals.css:90` diketahui dapat mengganggu kalkulasi `position: sticky` dan `ScrollTrigger` `pin: true` (`ContactSection`). Menggunakan `overflow-x: clip` jauh lebih aman.

5. **Token CSS Ganda & Self-Referential `--font-sans` di `app/globals.css`**
   - **Lokasi:** `app/globals.css:7-45` & `158-203`, serta `app/layout.tsx:33`
   - **Masalah:**
     - `app/globals.css` mendefinisikan blok `.dark`, `:root`, dan `body { @apply bg-background text-foreground; }` dari `shadcn`, sementara `layout.tsx` menggunakan utilitas warna eksplisit (`bg-[#F3F2EE] dark:bg-[#0B0B0B]`).
     - Di `@theme inline` (`globals.css:44`), `--font-sans: var(--font-sans);` bersifat self-referential, dan `body` (`line 89`) meng-hardcode `var(--font-inter)` meskipun `layout.tsx` juga memuat `Geist`.

6. **WebGL2 Texture Unit Setup di `PilotHalftoneStage.tsx`**
   - **Lokasi:** `components/PilotHalftoneStage.tsx:482-492`
   - **Masalah:** Kedua foto resolusi penuh (`/pilot-portrait.webp` dan `/foto2.png`) langsung di-decode dan di-upload ke GPU saat mount, dan `photoLightTex` di-upload di unit `2` padahal fragment shader hanya membaca `u_photoTex` (unit `1`). Meskipun `drawFrame` mengikat ulang tekstur aktif ke unit `1`, lazy-loading foto mode yang tidak aktif dapat menghemat memori GPU awal.

---

## 4. Placeholder & Production Readiness Checklist

- [ ] **Gambar Proyek (`components/ProjectsSection.tsx:38, 53, 68, 83`):** Keempat proyek masih memakai `imageSrc: "/download.jpg"`. Ganti dengan screenshot/video asli tiap proyek di `public/projects/`.
- [ ] **Email Placeholder (`components/ContactSection.tsx:10`):** `EMAIL = "abcdefgh.dev@example.com"` masih dummy—ganti dengan email asli.
- [ ] **Link Live Mati (`components/ProjectsSection.tsx:69`):** `liveUrl: "#"` pada *Editorial Brand Experiences*—isi URL live yang valid atau hapus properti `liveUrl`.
- [ ] **File Duplikat `lib/projects.ts`:** Berisi array `PROJECTS` lama dan `CONTACT_EMAIL = "halo@example.com"` yang tidak terpakai oleh `ProjectsSection.tsx` maupun `ContactSection.tsx`. Konsolidasikan ke satu sumber data saja atau hapus `lib/projects.ts`.
- [ ] **SEO & Social Metadata (`app/layout.tsx:22-26`):** `metadata` baru berisi `title` dan `description` singkat. Tambahkan `metadataBase`, `openGraph`, `twitter`, dan `robots` agar preview link saat dibagikan tampil rapi.
- [ ] **Aset `public/` Tidak Terpakai:** `foto1.png`, `foto.png`, dan 5 ikon SVG template (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) tidak direferensikan di kode.

---

## 5. Content Positioning & Portfolio Strategy

Saat ini `ProjectsSection` menggabungkan 3 proyek sistem bisnis/web (`POS & Accounting Engine`, `Infrastructure Monitor`, `Editorial Brand Experiences`) dengan 1 proyek R&D/CLI (`cek-ai — Stylometric Analyzer`) dalam satu grid `"Selected Works"` dengan visual thumbnail yang seragam (`/download.jpg`).

**Rekomendasi Struktur:**
- **Selected Works (Production & Client/Business Systems):** Fokus pada 3 proyek web/sistem utama dengan screenshot UI asli, ringkasan arsitektur, dan *measurable impact* (mis. efisiensi operasional, integrasi modul akuntansi/monitoring).
- **Lab / R&D & Tooling:** Pisahkan proyek eksploratif dan CLI/systems tooling (seperti `cek-ai` berbasis Rust, eksperimen shader WebGL2, atau komponen interaktif) ke sub-blok atau tab terpisah di dalam `ProjectsSection` agar memperlihatkan kedalaman teknis tanpa mengaburkan fokus produk komersial.

---

## 6. Prioritized Action Plan (Menunggu Konfirmasi)

### P0 — Critical Fixes (Bug & Broken UX)
1. Perbaiki duplikasi `id="home"` (`app/page.tsx:13` vs `HeroSection.tsx:181`) dan perbaiki link `#hero` di `ContactSection.tsx:137` menjadi `#home`.
2. Hubungkan seluruh navigasi anchor (`Navbar`, `HeroSection`, `AboutSection`, `ContactSection`) ke `scrollToSection()` di `lib/scroll.ts` agar 100% sinkron dengan Lenis + GSAP `ScrollTrigger`.
3. Perbaiki `PilotHalftoneStage.tsx` agar `turnVal` berjalan di rentang `0.0 → 7.0` (bukan `17.0`) sehingga rotasi kepala mulus penuh hingga reveal RGB.
4. Hapus `liveUrl: "#"` di `ProjectsSection.tsx:69` dan unused `import { Contact }` di `app/page.tsx:7`.
5. Tambahkan `getLenis()?.stop()` / `start()` dan `data-lenis-prevent` pada drawer `ProjectsSection` (dan `Navbar`).

### P1 — High-Impact Architecture, Accessibility & Animation Fixes
1. Perbaiki shared `baseTrigger` di `HeroSection.tsx:90-130` menjadi `gsap.timeline({ scrollTrigger: ... })` atau spread terpisah, dan kembalikan `marqueeParallaxRef` ke `z-10`.
2. Evaluasi ulang urutan section di `app/page.tsx` menjadi *Works-First* (`Hero` → `Projects` → `About` → `Stack` → `Contact`) sekaligus menghilangkan duplikasi potret berurutan antara Hero dan About.
3. Tambahkan keyboard accessibility (`role="button"`, `tabIndex={0}`, `Enter`/`Space`) pada kartu proyek dan *focus management* pada drawer `Navbar` & `ProjectsSection`.
4. Tambahkan pengecekan `prefers-reduced-motion` pada `VelocityMarquee.tsx` dan ganti `overflow-x: hidden` pada `html, body` di `globals.css` menjadi `overflow-x: clip`.

### P2 — Polish & Production Readiness
1. Ganti seluruh placeholder (`/download.jpg`, `abcdefgh.dev@example.com`) dengan aset proyek dan kontak asli, serta konsolidasikan data proyek antara `lib/projects.ts` dan `ProjectsSection.tsx`.
2. Pisahkan proyek *Production Systems* vs *Lab / R&D Tooling* di `ProjectsSection`.
3. Lengkapi `metadata` SEO/OpenGraph di `app/layout.tsx` dan bersihkan CSS/aset `public/` yang tidak terpakai.
