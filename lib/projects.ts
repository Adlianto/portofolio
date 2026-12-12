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
    id: "pos-accounting-suite",
    slug: "pos-accounting-suite",
    index: "01",
    title: "POS & Accounting Engine",
    category: "Full-Stack System",
    year: "2026",
    role: "Full-Stack Architecture & Ledger Design",
    scope: "Transactional Retail & Finance Suite",
    featured: true,
    summary:
      "Point-of-Sale system integrated with a full double-entry accounting module—covering Chart of Accounts, General Journal, Ledger, and real-time Trial Balance.",
    overview:
      "Designed to eliminate manual reconciliation between cashier operations and financial reporting. Every completed sale, refund, and stock adjustment dispatches atomic database transactions that keep inventory counts and double-entry ledger balances strictly synchronized.",
    architecture: [
      "Automated double-entry journal posting on every completed checkout transaction.",
      "Inertia.js and React SPA flow backed by strict server-side validation in Laravel.",
      "Indexed relational schema for instant balance sheet aggregation and stock audits.",
    ],
    metrics: [
      { label: "Ledger Integrity", value: "Atomic ACID" },
      { label: "Report Aggregation", value: "< 45ms" },
      { label: "Core Modules", value: "POS + COA + GL" },
    ],
    stack: ["Laravel", "Inertia.js", "React", "Tailwind CSS", "PostgreSQL"],
    imageSrc: "/project/1086141635192446507.jpg",
    repoUrl: "https://github.com/Adlianto",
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
    id: "host-monitoring",
    slug: "host-monitoring",
    index: "02",
    title: "Infrastructure Monitor",
    category: "Telemetry & Ops",
    year: "2026",
    role: "Backend Telemetry & Ops UX",
    scope: "Internal Host & Incident Platform",
    featured: true,
    summary:
      "Internal server and host telemetry dashboard featuring scheduled temporary alert muting so ops teams avoid notification noise during maintenance windows.",
    overview:
      "Built for operations teams managing multi-node workloads where planned maintenance often triggers false-positive alert storms. Operators can schedule granular mute windows with automatic re-arming, audit trails, and real-time health recovery checks.",
    architecture: [
      "Time-window alert suppression with automatic unmute scheduling.",
      "Low-latency state synchronization across host tables, incident logs, and health checks.",
      "Role-based access control separating operator and administrator permissions.",
    ],
    metrics: [
      { label: "Alert Noise Reduction", value: "-84%" },
      { label: "Sync Cadence", value: "Real-Time" },
      { label: "Access Tiers", value: "RBAC 2-Tier" },
    ],
    stack: ["Laravel", "React", "TypeScript", "PostgreSQL", "REST API"],
    imageSrc: "/project/1122451907171013964.jpg",
    repoUrl: "https://github.com/Adlianto",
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
    id: "interactive-brand-web",
    slug: "interactive-brand-web",
    index: "03",
    title: "Editorial Brand Experiences",
    category: "Interactive Web",
    year: "2026",
    role: "Creative Frontend & Motion Direction",
    scope: "WebGL & Scroll-Choreographed Web",
    featured: true,
    summary:
      "Interactive company profile websites built with editorial typography, calibrated GSAP ScrollTrigger choreography, and lightweight 3D scenes.",
    overview:
      "Focused on uniting Swiss-inspired editorial clarity with tactile motion. Every transition runs exclusively on GPU-composited transforms and custom shaders so dramatic visual storytelling never compromises responsiveness or readability.",
    architecture: [
      "ScrollTrigger timelines synced cleanly with GSAP ticker at a locked 60fps.",
      "GPU-accelerated transform and opacity layers to eliminate layout thrashing.",
      "Responsive, minimal-footprint architecture without heavy UI bloat.",
    ],
    metrics: [
      { label: "Frame Budget", value: "60 FPS Locked" },
      { label: "Motion Pipeline", value: "GSAP + WebGL" },
      { label: "Layout Shift", value: "0.00 CLS" },
    ],
    stack: ["Next.js", "GSAP", "Three.js", "Tailwind CSS"],
    imageSrc: "/project/545076361149159500.jpg",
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
  {
    id: "cek-ai-rust",
    slug: "cek-ai-rust",
    index: "04",
    title: "cek-ai Stylometric Analyzer",
    category: "CLI & Local Tooling",
    year: "2026",
    role: "Systems Programming & Heuristic Engine",
    scope: "Offline Rust CLI + Local Web Inspector",
    summary:
      "Offline Rust utility with both CLI and local Web UI for stylometric analysis and AI-text pattern diagnostics tailored to Indonesian prose.",
    overview:
      "Processes documents completely offline without external API latency or privacy leakage. Evaluates sentence-length variance, lexical entropy, clause repetition, and Indonesian discourse markers through a fast native Rust pipeline.",
    architecture: [
      "Native Rust core engine for millisecond-level offline text processing.",
      "Calibrated burstiness, lexical entropy, and sentence-rhythm heuristics.",
      "Dual interface: concise CLI for batch checks and local Web UI for deep inspection.",
    ],
    metrics: [
      { label: "Analysis Latency", value: "< 12ms / doc" },
      { label: "Privacy Model", value: "100% Offline" },
      { label: "Interfaces", value: "CLI + Web UI" },
    ],
    stack: ["Rust", "CLI", "TypeScript", "Web UI"],
    imageSrc: "/project/582934745524393288.jpg",
    repoUrl: "https://github.com/Adlianto",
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
    id: "blackhole-raymarcher",
    slug: "blackhole-raymarcher",
    index: "05",
    title: "Gravitational Lensing Sim",
    category: "Graphics / R&D",
    year: "2026",
    role: "Graphics Engineering & Numerical Physics",
    scope: "Relativistic C++ Ray-Marching Engine",
    summary:
      "Lightweight C++ ray-marching simulation rendering relativistic accretion disk visuals and Schwarzschild geodesic light bending.",
    overview:
      "An experimental graphics renderer exploring photon trajectories near a non-rotating Schwarzschild black hole. Integrates curved ray paths step-by-step to produce photon rings, gravitational lensing distortion, and relativistic Doppler beaming.",
    architecture: [
      "Custom ray-marching integrator built in zero-dependency C++.",
      "Accretion disk temperature gradient & Doppler shift approximation.",
      "High-contrast frame output pipeline for offline visualization.",
    ],
    metrics: [
      { label: "External Deps", value: "Zero-Dep C++" },
      { label: "Metric Model", value: "Schwarzschild" },
      { label: "Solver", value: "Geodesic Step" },
    ],
    stack: ["C++", "Ray Marching", "Graphics"],
    imageSrc: "/project/931822979147576832.jpg",
    repoUrl: "https://github.com/Adlianto",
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
    id: "great-sage-daemon",
    slug: "great-sage-daemon",
    index: "06",
    title: "Great Sage System Monitor",
    category: "Desktop Utility",
    year: "2026",
    role: "Desktop Daemon & Win32 Integration",
    scope: "Background Power & Voice Telemetry",
    summary:
      "Windows background daemon monitoring battery thresholds and power state transitions with localized voice cues and tray controls.",
    overview:
      "Engineered as a featherweight background companion on Windows laptops. Separates the always-on Win32 power event listener from the configuration UI so idle memory and CPU usage remain virtually invisible.",
    architecture: [
      "Decoupled background engine and GUI controller executables.",
      "Low-overhead Win32 power broadcast event listeners.",
      "Standalone binary packaging via PyInstaller.",
    ],
    metrics: [
      { label: "Idle Footprint", value: "Ultra-Low RAM" },
      { label: "Event Hook", value: "Win32 Broadcast" },
      { label: "Distribution", value: "Standalone EXE" },
    ],
    stack: ["Python", "Win32 API", "PyInstaller"],
    imageSrc: "/project/Dimensi_ 1200 x 740_.jpg",
    repoUrl: "https://github.com/Adlianto",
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
    id: "local-upscaler",
    slug: "local-upscaler",
    index: "07",
    title: "ONNX Anime Upscaler",
    category: "Local AI",
    year: "2026",
    role: "Local Inference Pipeline & Comparison UI",
    scope: "Super-Resolution Web Workstation",
    summary:
      "Local super-resolution web interface running RealESRGAN and AnimeSharp ONNX models for line-art restoration.",
    overview:
      "Brings high-resolution illustration upscaling to consumer hardware without cloud GPU queues. Splits large inputs into overlapping tiles with seamless feathered blending to prevent seam artifacts under strict memory ceilings.",
    architecture: [
      "Tile-based inference pipeline to stay within constrained RAM/VRAM budgets.",
      "Side-by-side detail comparison viewer in browser.",
      "Python backend orchestrating ONNX Runtime execution providers.",
    ],
    metrics: [
      { label: "Scale Factor", value: "4× Line-Art" },
      { label: "Memory Strategy", value: "Tiled Overlap" },
      { label: "Runtime", value: "ONNX Local" },
    ],
    stack: ["Python", "ONNX", "JavaScript"],
    imageSrc: "/project/guineapocalypse!!!.jpg",
    repoUrl: "https://github.com/Adlianto",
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
    id: "sortir-gudang",
    slug: "sortir-gudang",
    index: "08",
    title: "Sortir Gudang Dashboard",
    category: "Inventory Web",
    year: "2026",
    role: "Frontend Architecture & Performance",
    scope: "Warehouse Sorting & Stock Interface",
    summary:
      "Static inventory management dashboard featuring unified admin/operator panes, custom alert states, and a 100 desktop Lighthouse score.",
    overview:
      "Crafted for rapid warehouse floor scanning and zero-latency stock sorting. Avoids heavy framework overhead in favor of clean modular primitives, instant keyboard-driven filtering, and crisp status hierarchy.",
    architecture: [
      "Zero-bloat DOM structure engineered for instant first contentful paint.",
      "Role-aware workspace switching without full page reloads.",
      "Custom modal and toast notification primitives.",
    ],
    metrics: [
      { label: "Lighthouse Desktop", value: "100 / 100" },
      { label: "Workspace Switch", value: "0ms Instant" },
      { label: "Bundle Overhead", value: "Zero-Bloat" },
    ],
    stack: ["HTML", "Tailwind CSS", "JavaScript"],
    repoUrl: "https://github.com/Adlianto",
    imageSrc: "/project/download.jpg",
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
