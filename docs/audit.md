# Audit Project — `my-app`

**Tanggal Audit:** 2026-12-07  
**Cakupan:** Seluruh file workspace (`app/`, `components/`, `lib/`, `public/`, dan root) di luar `node_modules/`, `.next/`, dan `.git/`.

---

## 1. Aman Dihapus (Tidak Terpakai / 0 Referensi)

File-file di bawah ini tidak di-import maupun direferensikan di mana pun dalam kode aplikasi dan aman untuk dihapus.

### A. Komponen Tidak Terpakai (`components/`)
| File | Ukuran | Alasan |
| --- | ---: | --- |
| `components/AutopilotLogo.tsx` | 747 B | Ikon setir Autopilot lama; sudah dihapus dari `Navbar.tsx` dan `StepCurtainPreloader.tsx`. |
| `components/ui/Chess.tsx` | 13,35 KB | Komponen mini-game catur yang tidak di-import di halaman/komponen mana pun. |

### B. Catatan / Dokumentasi Sementara
| File | Ukuran | Alasan |
| --- | ---: | --- |
| `komponenNavbar.md` | 26,73 KB | File catatan/arsip kode navbar lama; tidak digunakan saat build maupun runtime. |

### C. Aset Publik Tidak Terpakai (`public/`) — Hemat ~5,39 MB
| File | Ukuran | Alasan |
| --- | ---: | --- |
| `public/foto1.png` | 3,87 MB | Sumber mentah potret dark mode; sudah digantikan oleh `public/pilot-portrait.webp` (96 KB). Jika ingin disimpan sebagai backup, pindahkan ke luar `public/` agar tidak ikut ter-deploy. |
| `public/foto.png` | 1,52 MB | Tidak direferensikan di komponen mana pun. |
| `public/file.svg` | 391 B | Aset bawaan template `create-next-app`, tidak dipakai. |
| `public/globe.svg` | 1,03 KB | Aset bawaan template `create-next-app`, tidak dipakai. |
| `public/next.svg` | 1,37 KB | Aset bawaan template `create-next-app`, tidak dipakai. |
| `public/vercel.svg` | 128 B | Aset bawaan template `create-next-app`, tidak dipakai. |
| `public/window.svg` | 385 B | Aset bawaan template `create-next-app`, tidak dipakai. |

### Perintah PowerShell Opsional untuk Menghapus Semua File di Atas
```powershell
Remove-Item @(
  "components/AutopilotLogo.tsx",
  "components/ui/Chess.tsx",
  "komponenNavbar.md",
  "public/foto1.png",
  "public/foto.png",
  "public/file.svg",
  "public/globe.svg",
  "public/next.svg",
  "public/vercel.svg",
  "public/window.svg"
)
```

---

## 2. Opsional / Perlu Diperhatikan

| File | Ukuran | Catatan |
| --- | ---: | --- |
| `tsconfig.tsbuildinfo` | 191,27 KB | Cache build inkremental TypeScript. Aman dihapus, tetapi akan otomatis dibuat ulang saat `tsc` dijalankan. |
| `README.md` | 1,45 KB | Masih berisi template bawaan `create-next-app`; sebaiknya diganti dengan deskripsi portofolio kamu atau dihapus jika tidak dipakai. |
| `components.json` | 569 B | Konfigurasi CLI `shadcn`. Pertahankan jika masih berencana menambah komponen lewat `shadcn add`; boleh dihapus jika sudah tidak menggunakan CLI tersebut. |
| `AGENTS.md` | 1,03 KB | **Jangan dihapus manual** — file ini otomatis dibuat ulang oleh `next dev` (`generate-agent-files.js`). |

---

## 3. Bonus: Dependensi `package.json` yang Tidak Terpakai

Berdasarkan pemindaian kode, paket berikut terpasang di `dependencies` namun tidak di-import di file mana pun:

- `@base-ui/react` (`^1.9.0`)
- `class-variance-authority` (`^0.7.1`)

Jika tidak berencana memakai komponen shadcn/base-ui tambahan, keduanya bisa dihapus dengan:
```powershell
pnpm remove @base-ui/react class-variance-authority
```
*(Catatan: `cn`, `shadcn`, dan `tw-animate-css` masih direferensikan oleh `lib/utils.ts`, `app/layout.tsx`, `app/globals.css`, dan `components.json`.)*

---

## 4. Ringkasan File Aktif (Jangan Dihapus)

- **App Router (`app/`)**: `layout.tsx`, `page.tsx`, `globals.css`, `favicon.ico`
- **Komponen (`components/`)**:
  - `HeroSection.tsx`, `Navbar.tsx`, `StepCurtainPreloader.tsx`, `PilotHalftoneStage.tsx`
  - `AboutSection.tsx`, `ProjectsSection.tsx`, `StackSection.tsx`, `ContactSection.tsx`
  - `SmoothScrollProvider.tsx`, `ThemeProvider.tsx`
  - `ui/AnimatedThemeToggler.tsx`, `ui/InteractiveVerticalMarquee.tsx`, `ui/VelocityMarquee.tsx`
- **Library (`lib/`)**: `projects.ts` (dipakai `ProjectsSection.tsx`), `scroll.ts` (dipakai `SmoothScrollProvider.tsx`), `utils.ts` (dipakai `app/layout.tsx`)
- **Aset Aktif (`public/`)**:
  - `pilot-portrait.webp` — dipakai `PilotHalftoneStage.tsx` & `AboutSection.tsx` (Dark Mode)
  - `foto2.png` — dipakai `PilotHalftoneStage.tsx` & `AboutSection.tsx` (Light Mode)
  - `foto.jpg` — dipakai `PilotHalftoneStage.tsx` (atlas rotasi halftone)
  - `download.jpg` — dipakai `ProjectsSection.tsx`
- **Konfigurasi Root**: `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `next-env.d.ts`, `.gitignore`
