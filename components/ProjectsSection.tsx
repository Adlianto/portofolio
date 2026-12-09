"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, X } from "lucide-react";
import { useTheme } from "./ThemeProvider";

gsap.registerPlugin(ScrollTrigger);

interface ProjectItem {
  id: string;
  title: string;
  year: string;
  summary: string;
  architecture: string[];
  stack: string[];
  imageSrc: string;
  videoSrc?: string;
  repoUrl?: string;
  liveUrl?: string;
}

const PROJECTS: ProjectItem[] = [
  {
    id: "pos-accounting-suite",
    title: "POS & Accounting Engine",
    year: "2026",
    summary:
      "Point-of-Sale system integrated with a full double-entry accounting module—covering Chart of Accounts, General Journal, Ledger, and real-time Trial Balance.",
    architecture: [
      "Automated double-entry journal posting on every completed checkout transaction.",
      "Inertia.js and React SPA flow backed by strict server-side validation in Laravel.",
      "Indexed relational schema for instant balance sheet aggregation and stock audits.",
    ],
    stack: ["Laravel", "Inertia.js", "React", "Tailwind CSS", "PostgreSQL"],
    imageSrc: "/download.jpg",
    repoUrl: "https://github.com/Adlianto",
  },
  {
    id: "host-monitoring",
    title: "Infrastructure Monitor",
    year: "2026",
    summary:
      "Internal server and host telemetry dashboard featuring scheduled temporary alert muting so ops teams avoid notification noise during maintenance windows.",
    architecture: [
      "Time-window alert suppression with automatic unmute scheduling.",
      "Low-latency state synchronization across host tables, incident logs, and health checks.",
      "Role-based access control separating operator and administrator permissions.",
    ],
    stack: ["Laravel", "React", "TypeScript", "PostgreSQL", "REST API"],
    imageSrc: "/download.jpg",
    repoUrl: "https://github.com/Adlianto",
  },
  {
    id: "interactive-brand-web",
    title: "Editorial Brand Experiences",
    year: "2026",
    summary:
      "Interactive company profile websites built with editorial typography, calibrated GSAP ScrollTrigger choreography, and lightweight 3D scenes.",
    architecture: [
      "ScrollTrigger timelines synced with Lenis smooth scrolling at a locked 60fps.",
      "GPU-accelerated transform and opacity layers to eliminate layout thrashing.",
      "Responsive, minimal-footprint architecture without heavy UI bloat.",
    ],
    stack: ["Next.js", "GSAP", "Motion", "Three.js", "Lenis"],
    imageSrc: "/download.jpg",
    liveUrl: "#",
  },
  {
    id: "cek-ai-rust",
    title: "cek-ai — Stylometric Analyzer",
    year: "2026",
    summary:
      "Offline Rust utility with both CLI and local Web UI for stylometric analysis and AI-text pattern diagnostics tailored to Indonesian prose.",
    architecture: [
      "Native Rust core engine for millisecond-level offline text processing.",
      "Calibrated burstiness, lexical entropy, and sentence-rhythm heuristics.",
      "Dual interface: concise CLI for batch checks and local Web UI for deep inspection.",
    ],
    stack: ["Rust", "CLI", "TypeScript", "Web UI"],
    imageSrc: "/download.jpg",
    repoUrl: "https://github.com/Adlianto",
  },
];

function ProjectShowcaseItem({
  project,
  featured = false,
  onSelect,
}: {
  project: ProjectItem;
  featured?: boolean;
  onSelect: (p: ProjectItem) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  return (
    <article
      onClick={() => onSelect(project)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setVideoReady(false);
      }}
      className={`group flex cursor-pointer flex-col ${
        featured ? "lg:col-span-2" : ""
      }`}
    >
      {/* Studio Matte Frame */}
{/* Border langsung nempel ke gambar tanpa gap */}
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-black/[0.09] bg-[#E7E5DF] transition-colors duration-300 group-hover:border-black/30 dark:border-white/[0.09] dark:bg-[#131316] dark:group-hover:border-white/25 ${
          featured ? "aspect-[16/9] sm:aspect-[21/10]" : "aspect-[16/10]"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={project.imageSrc}
          alt={project.title}
          loading="lazy"
          className="project-media-parallax h-full w-full object-cover object-top transition-transform duration-500 ease-out will-change-transform group-hover:scale-[1.02]"
        />

        {/* Optional lazy video on hover */}
        {hovered && project.videoSrc && (
          <video
            src={project.videoSrc}
            autoPlay
            muted
            loop
            playsInline
            onCanPlay={() => setVideoReady(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              videoReady ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
      </div>

      {/* Editorial Metadata Below Frame */}
      <div
        className={`mt-5 flex flex-col justify-between gap-4 ${
          featured ? "lg:flex-row lg:items-start" : ""
        }`}
      >
        <div className={featured ? "max-w-xl" : ""}>
          <div className="flex items-center gap-2.5">
            <h3 className="text-[19px] font-medium tracking-[-0.025em] text-[#111111] transition-opacity group-hover:opacity-70 sm:text-[21px] dark:text-white">
              {project.title}
            </h3>
            <ArrowUpRight
              className="h-4 w-4 text-neutral-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#111111] dark:text-white/40 dark:group-hover:text-white"
              aria-hidden="true"
            />
          </div>

          <p className="mt-2 text-[14px] leading-[1.6] text-neutral-600 dark:text-white/55">
            {project.summary}
          </p>
        </div>

        <div
          className={`flex items-center justify-between gap-6 font-mono text-[12px] text-neutral-500 dark:text-white/45 ${
            featured ? "lg:shrink-0 lg:flex-col lg:items-end lg:gap-1.5" : ""
          }`}
        >
          <span>{project.stack.join(" · ")}</span>
          <span className="tabular-nums">{project.year}</span>
        </div>
      </div>
    </article>
  );
}

export default function ProjectsSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );

  const sectionRef = useRef<HTMLElement | null>(null);
  const dotGridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!selectedProject) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProject(null);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedProject]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      if (dotGridRef.current) {
        gsap.fromTo(
          dotGridRef.current,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
            },
          }
        );
      }

      const mediaEls = gsap.utils.toArray<HTMLElement>(
        ".project-media-parallax"
      );
      mediaEls.forEach((el) => {
        const container = el.closest("article");
        if (!container) return;
        gsap.fromTo(
          el,
          { yPercent: -4, scale: 1.05 },
          {
            yPercent: 4,
            scale: 1.0,
            ease: "none",
            scrollTrigger: {
              trigger: container,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.75,
            },
          }
        );
      });
    }, section);

    const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      cancelAnimationFrame(refreshId);
      ctx.revert();
    };
  }, []);

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative w-full overflow-hidden border-t border-black/[0.08] bg-[#F3F2EE] py-16 text-[#111111] lg:py-24 dark:border-white/[0.06] dark:bg-[#0B0B0B] dark:text-white"
    >
      {/* Harmonic 34px Dot-Matrix Background */}
      <div
        ref={dotGridRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-y-12 inset-x-0 opacity-60 will-change-transform"
        style={{
          backgroundImage: isDark
            ? "radial-gradient(circle, rgba(255,255,255,0.055) 1px, transparent 1.2px)"
            : "radial-gradient(circle, rgba(17,17,17,0.085) 1px, transparent 1.2px)",
          backgroundSize: "34px 34px",
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-10">
        <h2 className="mb-12 text-[clamp(1.85rem,3.2vw,3rem)] font-normal leading-[1.08] tracking-[-0.035em] text-[#111111] lg:mb-16 dark:text-white">
          Selected Works
        </h2>

        {/* Featured Top + 2-Column Editorial Grid */}
        <div className="grid grid-cols-1 gap-x-8 gap-y-14 lg:grid-cols-2 lg:gap-x-10 lg:gap-y-16">
          {PROJECTS.map((project, idx) => (
            <ProjectShowcaseItem
              key={project.id}
              project={project}
              featured={idx === 0}
              onSelect={setSelectedProject}
            />
          ))}
        </div>
      </div>

      {/* Right Slide-Over Case Study Panel */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs dark:bg-black/75"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-drawer-title"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-xl flex-col justify-between overflow-y-auto border-l border-black/10 bg-[#F7F6F2] p-6 sm:p-10 dark:border-white/[0.1] dark:bg-[#0F0F12]"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3
                      id="project-drawer-title"
                      className="text-[24px] font-medium tracking-[-0.03em] text-[#111111] dark:text-white"
                    >
                      {selectedProject.title}
                    </h3>
                    <div className="mt-1 font-mono text-[12px] text-neutral-500 dark:text-white/45">
                      {selectedProject.year}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedProject(null)}
                    aria-label="Close panel"
                    className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/10 text-neutral-700 transition-colors hover:bg-black hover:text-white dark:border-white/10 dark:text-white/70 dark:hover:bg-white dark:hover:text-black"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Preview Media */}
                <div className="mt-7 aspect-[16/10] w-full overflow-hidden rounded-xl border border-black/[0.08] bg-neutral-900 dark:border-white/[0.08]">
                  {selectedProject.videoSrc ? (
                    <video
                      src={selectedProject.videoSrc}
                      poster={selectedProject.imageSrc}
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedProject.imageSrc}
                      alt={selectedProject.title}
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                </div>

                <p className="mt-7 text-[15px] leading-[1.7] text-neutral-700 dark:text-white/70">
                  {selectedProject.summary}
                </p>

                <ul className="mt-6 space-y-3 border-t border-black/[0.08] pt-6 dark:border-white/[0.08]">
                  {selectedProject.architecture.map((point, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 text-[14px] leading-[1.6] text-neutral-600 dark:text-white/60"
                    >
                      <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-neutral-400 dark:bg-white/40" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-black/[0.08] pt-6 dark:border-white/[0.08]">
                <div className="font-mono text-[12px] text-neutral-500 dark:text-white/45">
                  {selectedProject.stack.join(" · ")}
                </div>

                <div className="flex items-center gap-5">
                  {selectedProject.repoUrl && (
                    <a
                      href={selectedProject.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-1.5 text-[14px] font-normal text-[#111111] transition-opacity hover:opacity-65 dark:text-white"
                    >
                      <span>Source</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                  {selectedProject.liveUrl && (
                    <a
                      href={selectedProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-1.5 text-[14px] font-normal text-[#111111] transition-opacity hover:opacity-65 dark:text-white"
                    >
                      <span>Live Site</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}