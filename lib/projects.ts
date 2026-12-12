export type ProjectMotif =
  | "orbit"
  | "pulse"
  | "editorial"
  | "matrix"
  | "lensing"
  | "daemon"
  | "upscale"
  | "blocks";

export interface ProjectTheme {
  bg: string;
  primary: string;
  secondary: string;
  accent: string;
  surface: string;
  ink: string;
  motif: ProjectMotif;
}

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  slug: string;
  index: string;
  title: string;
  category: string;
  year: string;
  role: string;
  scope: string;
  featured?: boolean;
  summary: string;
  overview: string;
  architecture: string[];
  metrics: ProjectMetric[];
  stack: string[];
  imageSrc: string;
  videoSrc?: string;
  repoUrl?: string;
  liveUrl?: string;
  theme: ProjectTheme;
}

export const ALL_PROJECTS: ProjectItem[] = [
  {
    id: "marketplace",
    slug: "marketplace",
    index: "01",
    title: "Multi-Origin Marketplace",
    category: "Full-Stack System",
    year: "2026",
    role: "Full-Stack Architecture & Database Design",
    scope: "E-Commerce, Split Checkout & Escrow",
    featured: true,
    summary:
      "Full-stack multi-vendor marketplace with multi-origin cart splitting, order lifecycle tracking, fulfillment workflows, and escrow release logic.",
    overview:
      "Engineered to handle complex multi-store e-commerce flows where a single customer checkout can span multiple store origins. Includes structured address relations, split order creation, fulfillment status transitions, and escrow fund release.",
    architecture: [
      "Multi-origin cart and split-checkout pipeline separating orders cleanly per store origin.",
      "Order lifecycle state machine covering payment, fulfillment, delivery, and escrow release.",
      "Typed React/TypeScript frontend paired with Laravel backend APIs and relational schemas.",
    ],
    metrics: [
      { label: "Checkout Flow", value: "Multi-Origin Split" },
      { label: "Core Stack", value: "Laravel + TS" },
      { label: "Commits", value: "35+ Iterations" },
    ],
    stack: ["Laravel", "TypeScript", "PHP", "React", "Tailwind CSS"],
    imageSrc: "/project/1086141635192446507.jpg",
    repoUrl: "https://github.com/Adlianto/marketplace",
    theme: {
      bg: "#0F1715",
      primary: "#B8FF57",
      secondary: "#2DD4BF",
      accent: "#F8FAFC",
      surface: "#162420",
      ink: "#09110E",
      motif: "orbit",
    },
  },
  {
    id: "streamin-anime",
    slug: "streamin-anime",
    index: "02",
    title: "StreaminAnime Platform",
    category: "Full-Stack Web",
    year: "2026",
    role: "Full-Stack Developer & UI Architecture",
    scope: "Media Catalog & Streaming Interface",
    featured: true,
    summary:
      "Full-stack anime streaming web application built with Laravel and TypeScript, focused on fast catalog browsing and clean episode playback UI.",
    overview:
      "Built as a structured media web platform combining a Laravel backend with a responsive TypeScript frontend. Organizes series metadata, episode lists, and home discovery views with minimal interface clutter.",
    architecture: [
      "Laravel routing and controller layer serving structured catalog and episode data.",
      "Strongly typed TypeScript frontend views with responsive media layout.",
      "Clean separation between backend storage, assets, and frontend presentation.",
    ],
    metrics: [
      { label: "Frontend", value: "67.6% TypeScript" },
      { label: "Backend", value: "29.5% PHP / Laravel" },
      { label: "Stage", value: "Beta Build" },
    ],
    stack: ["Laravel", "TypeScript", "PHP", "CSS"],
    imageSrc: "/project/1122451907171013964.jpg",
    repoUrl: "https://github.com/Adlianto/streaminAnime",
    theme: {
      bg: "#0B1324",
      primary: "#38BDF8",
      secondary: "#6366F1",
      accent: "#6EE7C8",
      surface: "#121E36",
      ink: "#070D1A",
      motif: "pulse",
    },
  },
  {
    id: "sortir-gudang",
    slug: "sortir-gudang",
    index: "03",
    title: "Sortir Gudang & Inventaris",
    category: "Inventory Web",
    year: "2025",
    role: "Full-Stack PHP & Database Design",
    scope: "Warehouse Sorting & Role-Based Inventory",
    featured: true,
    summary:
      "Role-based warehouse and lab inventory management web app with dedicated admin/user workspaces, authentication, profile editing, and SQL schema.",
    overview:
      "Built to streamline laboratory and warehouse stock sorting with clear separation between admin management and operator views. Backed by a custom relational SQL schema (`inventaris_lab.sql`) and clean PHP authentication.",
    architecture: [
      "Role-aware `admin/` and `user/` modules with dedicated authentication (`auth/`, login & register).",
      "Relational SQL database schema (`inventaris_lab.sql`) for structured inventory tracking.",
      "Lightweight PHP, CSS, and vanilla JavaScript frontend with zero heavy framework bloat.",
    ],
    metrics: [
      { label: "Backend", value: "45.4% PHP + SQL" },
      { label: "Access Control", value: "Admin & User Roles" },
      { label: "Architecture", value: "Zero-Bloat PHP" },
    ],
    stack: ["PHP", "SQL", "JavaScript", "CSS"],
    imageSrc: "/project/545076361149159500.jpg",
    repoUrl: "https://github.com/Adlianto/Sortir-Gudang",
    theme: {
      bg: "#ECECE8",
      primary: "#10B981",
      secondary: "#0EA5E9",
      accent: "#111111",
      surface: "#DFDFD9",
      ink: "#111111",
      motif: "blocks",
    },
  },
  {
    id: "cek-ai-rust",
    slug: "cek-ai-rust",
    index: "04",
    title: "CEK-AI — Forensic Text Auditor",
    category: "CLI & Local Tooling",
    year: "2026",
    role: "Systems Programming & Heuristic Engine",
    scope: "Offline Rust CLI + Local Web UI",
    summary:
      "Offline Rust utility with both CLI and local Web UI for forensic text analysis, stylometric diagnostics, and invisible watermark auditing.",
    overview:
      "Processes documents completely offline without external API latency or privacy leakage. Evaluates sentence-length variance, lexical entropy, clause repetition, and hidden watermark characters through a fast native Rust pipeline.",
    architecture: [
      "Native Rust core engine (`Cargo.toml`, `src/`, `tests/`) for millisecond-level offline text processing.",
      "Calibrated burstiness, lexical entropy, and watermark detection heuristics.",
      "Dual interface: concise CLI for batch checks and local HTML/JS Web UI for deep inspection.",
    ],
    metrics: [
      { label: "Core Engine", value: "51.2% Rust" },
      { label: "Privacy Model", value: "100% Offline" },
      { label: "Interfaces", value: "CLI + Web UI" },
    ],
    stack: ["Rust", "JavaScript", "HTML", "CSS"],
    imageSrc: "/project/582934745524393288.jpg",
    repoUrl: "https://github.com/Adlianto/AI-detector",
    theme: {
      bg: "#120F24",
      primary: "#3B82F6",
      secondary: "#F472B6",
      accent: "#A7F3D0",
      surface: "#1B1636",
      ink: "#090714",
      motif: "matrix",
    },
  },
  {
    id: "local-upscaler",
    slug: "local-upscaler",
    index: "05",
    title: "WebUpScale — Anime Upscaler",
    category: "Local AI",
    year: "2026",
    role: "Local Inference Pipeline & Web UI",
    scope: "Super-Resolution Web Workstation",
    summary:
      "Local web interface (`app.py`) running super-resolution models for anime illustration and line-art upscaling directly on consumer hardware.",
    overview:
      "Brings high-resolution illustration upscaling to local hardware without cloud GPU queues. Pairs a Python backend (`app.py` + `model/`) with a clean browser interface (`static/`) for fast image processing.",
    architecture: [
      "Python inference backend orchestrating local super-resolution model weights.",
      "Clean browser UI (`static/`) for uploading, processing, and inspecting upscaled outputs.",
      "Runs 100% locally without external cloud API dependencies.",
    ],
    metrics: [
      { label: "Runtime", value: "100% Local AI" },
      { label: "Backend", value: "Python (`app.py`)" },
      { label: "Frontend", value: "JS + HTML UI" },
    ],
    stack: ["Python", "JavaScript", "HTML", "CSS"],
    imageSrc: "/project/931822979147576832.jpg",
    repoUrl: "https://github.com/Adlianto/WebUpScale-img-Anime",
    theme: {
      bg: "#191122",
      primary: "#E879F9",
      secondary: "#38BDF8",
      accent: "#FDF4FF",
      surface: "#261A34",
      ink: "#100A17",
      motif: "upscale",
    },
  },
  {
    id: "great-sage-daemon",
    slug: "great-sage-daemon",
    index: "06",
    title: "Great Sage System Monitor",
    category: "Desktop Utility",
    year: "2025",
    role: "Desktop Tooling & Python Architecture",
    scope: "Background Power & Voice Assistant",
    summary:
      "Python desktop companion monitoring system battery and power states with localized voice cues, JSON configuration, and a dedicated GUI controller.",
    overview:
      "Engineered as a lightweight Windows desktop companion. Separates the core background watcher (`main.py`) from the configuration manager (`config_manager.py`, `config.json`) and desktop GUI (`gui.py`).",
    architecture: [
      "Decoupled background monitor (`main.py`) and GUI controller (`gui.py`).",
      "Persistent JSON configuration manager (`config_manager.py`) for thresholds and audio cues.",
      "Custom voice notification routing via local audio assets.",
    ],
    metrics: [
      { label: "Codebase", value: "100% Python" },
      { label: "Config", value: "JSON Driven" },
      { label: "Interface", value: "Desktop GUI + Voice" },
    ],
    stack: ["Python", "Desktop GUI", "Audio Cues"],
    imageSrc: "/project/Dimensi_ 1200 x 740_.jpg",
    repoUrl: "https://github.com/Adlianto/GreatSage",
    theme: {
      bg: "#0D161E",
      primary: "#22D3EE",
      secondary: "#A855F7",
      accent: "#E0F2FE",
      surface: "#152330",
      ink: "#070C12",
      motif: "daemon",
    },
  },
  {
    id: "erafone-scraper",
    slug: "erafone-scraper",
    index: "07",
    title: "Erafone Catalog & Scraper",
    category: "Data & Automation",
    year: "2025",
    role: "Python Scraper & Catalog Frontend",
    scope: "Automated Product Scraping & Web Viewer",
    summary:
      "Modular Python scraper (`scraper.py`, `parser.py`, `storage.py`) that extracts store product data into structured JSON and renders a browsable web catalog.",
    overview:
      "Designed as a clean separation between data acquisition and presentation. The Python pipeline scrapes, parses, and stores structured catalog JSON, which is then consumed directly by the static `web/` storefront viewer.",
    architecture: [
      "Modular Python pipeline split into `config.py`, `scraper.py`, `parser.py`, and `storage.py`.",
      "Automated JSON output generation ready for static catalog consumption.",
      "Dedicated `web/` catalog viewer for browsing scraped product listings.",
    ],
    metrics: [
      { label: "Pipeline", value: "52% Python" },
      { label: "Viewer", value: "48% HTML Catalog" },
      { label: "Output", value: "Structured JSON" },
    ],
    stack: ["Python", "HTML", "JSON", "Web Scraping"],
    imageSrc: "/project/guineapocalypse!!!.jpg",
    repoUrl: "https://github.com/Adlianto/ErafoneScraper",
    theme: {
      bg: "#16100B",
      primary: "#F59E0B",
      secondary: "#FB7185",
      accent: "#FEF3C7",
      surface: "#241911",
      ink: "#0E0906",
      motif: "lensing",
    },
  },
  {
    id: "manga-ln-reader",
    slug: "manga-ln-reader",
    index: "08",
    title: "Manga & LN Reader PWA",
    category: "Web App / PWA",
    year: "2025",
    role: "Frontend & PWA Engineering",
    scope: "Installable Offline-Ready Reader",
    summary:
      "Installable Progressive Web App (`manifest.json`) for reading manga and light novels with local storage persistence and distraction-free reading views.",
    overview:
      "Built as a lightweight, installable PWA deployed on GitHub Pages. Focuses on fast chapter navigation, clean typography for light novels, and smooth image paging for manga.",
    architecture: [
      "PWA manifest (`manifest.json`) enabling home-screen installation on mobile and desktop.",
      "Client-side `storage/` persistence for bookmarks and reading progress.",
      "Lightweight JavaScript, HTML, PHP, and CSS architecture deployed via GitHub Pages.",
    ],
    metrics: [
      { label: "Installable", value: "PWA Manifest" },
      { label: "Frontend", value: "52.3% JS + HTML" },
      { label: "Hosting", value: "GitHub Pages" },
    ],
    stack: ["JavaScript", "HTML", "PHP", "CSS", "PWA"],
    imageSrc: "/project/download.jpg",
    repoUrl: "https://github.com/Adlianto/Manga-LN-Reader",
    theme: {
      bg: "#F4F1EA",
      primary: "#FF7A3D",
      secondary: "#8B5CF6",
      accent: "#141414",
      surface: "#EAE4D8",
      ink: "#141414",
      motif: "editorial",
    },
  },
];

export const FEATURED_PROJECTS = ALL_PROJECTS.filter((p) => p.featured);

export function getProjectBySlug(slug: string): ProjectItem | undefined {
  return ALL_PROJECTS.find((p) => p.slug === slug || p.id === slug);
}

export function getNextProject(slug: string): ProjectItem {
  const idx = ALL_PROJECTS.findIndex((p) => p.slug === slug || p.id === slug);
  if (idx === -1) return ALL_PROJECTS[0];
  return ALL_PROJECTS[(idx + 1) % ALL_PROJECTS.length];
}
