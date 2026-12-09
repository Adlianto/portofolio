/**
 * Project data for the "Selected works" section.
 * Ganti isi array ini dengan project asli kamu (judul, deskripsi, stack, link, dll).
 * Isi `image` dengan path screenshot di /public (mis. "/projects/pos.webp")
 * untuk mengganti preview mockup bawaan.
 */

export type PreviewKind = "pos" | "accounting" | "monitoring" | "booking" | "web";

export interface Project {
  id: string;
  index: string;
  title: string;
  tagline: string;
  category: string;
  year: string;
  role: string;
  description: string;
  highlights: string[];
  stack: string[];
  kind: PreviewKind;
  accent: string;
  image?: string;
  liveUrl?: string;
  repoUrl?: string;
}

export const CONTACT_EMAIL = "halo@example.com";

export const PROJECTS: Project[] = [
  {
    id: "nusantara-pos",
    index: "01",
    title: "Nusantara POS",
    tagline: "Kasir multi-cabang dengan stok dan laporan penjualan real-time.",
    category: "Business System",
    year: "2025",
    role: "Full-Stack Developer",
    description:
      "Sistem point of sale untuk usaha retail dengan beberapa cabang. Transaksi, stok, dan laporan tersinkron otomatis sehingga pemilik bisa memantau performa tiap cabang dari satu dashboard.",
    highlights: [
      "Sinkronisasi stok antar cabang setiap transaksi",
      "Laporan harian, shift kasir, dan margin per produk",
      "Hak akses berbasis peran untuk owner, admin, dan kasir",
    ],
    stack: ["Laravel", "PostgreSQL", "React", "Tailwind CSS"],
    kind: "pos",
    accent: "#10B981",
  },
  {
    id: "ledger-suite",
    index: "02",
    title: "Ledger Suite",
    tagline: "Akuntansi double-entry dengan laporan keuangan otomatis.",
    category: "Finance",
    year: "2025",
    role: "Backend & UI",
    description:
      "Aplikasi pembukuan yang mencatat jurnal secara double-entry lalu menyusun neraca, laba rugi, dan arus kas secara otomatis tanpa perlu spreadsheet manual.",
    highlights: [
      "Jurnal umum, buku besar, dan neraca saldo otomatis",
      "Laporan laba rugi dan arus kas per periode",
      "Ekspor laporan ke PDF dan Excel",
    ],
    stack: ["Laravel", "MySQL", "Alpine.js", "Chart.js"],
    kind: "accounting",
    accent: "#6366F1",
  },
  {
    id: "pulse-monitor",
    index: "03",
    title: "Pulse Monitor",
    tagline: "Dashboard pemantauan server dan perangkat secara real-time.",
    category: "Monitoring",
    year: "2024",
    role: "Full-Stack Developer",
    description:
      "Dashboard yang menampilkan kondisi server dan perangkat secara langsung: penggunaan CPU, memori, latensi, serta peringatan ketika ada layanan yang bermasalah.",
    highlights: [
      "Data streaming lewat WebSocket tanpa reload",
      "Peringatan otomatis saat ambang batas terlampaui",
      "Riwayat metrik tersimpan untuk analisis tren",
    ],
    stack: ["Next.js", "TypeScript", "WebSocket", "Redis"],
    kind: "monitoring",
    accent: "#F59E0B",
  },
  {
    id: "klinik-queue",
    index: "04",
    title: "Klinik Queue",
    tagline: "Reservasi dan antrean pasien online dengan notifikasi.",
    category: "Booking Platform",
    year: "2024",
    role: "Full-Stack Developer",
    description:
      "Platform reservasi untuk klinik: pasien memilih dokter dan jadwal, lalu memantau nomor antrean dari ponsel sehingga waktu tunggu di lokasi berkurang.",
    highlights: [
      "Kalender jadwal dokter dan slot yang tersedia",
      "Nomor antrean live yang bisa dipantau pasien",
      "Panel admin untuk mengatur jadwal dan layanan",
    ],
    stack: ["Laravel", "Next.js", "PostgreSQL", "Tailwind CSS"],
    kind: "booking",
    accent: "#0EA5E9",
  },
  {
    id: "halftone-portfolio",
    index: "05",
    title: "Halftone Portfolio",
    tagline: "Portofolio interaktif dengan WebGL halftone dan motion presisi.",
    category: "Interactive Web",
    year: "2026",
    role: "Design & Development",
    description:
      "Website ini sendiri: potret halftone berbasis shader WebGL2, transisi tema View Transitions, smooth scroll Lenis, serta animasi GSAP dan Motion yang tetap ringan.",
    highlights: [
      "Shader WebGL2 untuk efek halftone dan reveal kromatik",
      "Dark dan light mode dengan transisi lingkaran",
      "Scroll halus dengan parallax yang menghormati reduced motion",
    ],
    stack: ["Next.js", "WebGL2", "GSAP", "Motion", "Lenis"],
    kind: "web",
    accent: "#F43F5E",
  },
];
