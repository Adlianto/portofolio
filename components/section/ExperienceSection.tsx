"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Plus } from "lucide-react";
import { useTheme } from "../ui/ThemeProvider";
import styles from "./ExperienceSection.module.css";

gsap.registerPlugin(ScrollTrigger);

type EntryType = "experience" | "education";
type FilterTab = "all" | EntryType;

interface JourneyEntry {
  id: string;
  index: string;
  type: EntryType;
  typeLabel: string;
  period: string;
  role: string;
  organization: string;
  summary: string;
  highlights: string[];
  tags: string[];
}

const JOURNEY_ENTRIES: JourneyEntry[] = [
  {
    id: "batik-uiux",
    index: "01",
    type: "experience",
    typeLabel: "Internship",
    period: "Nov — Dec 2025",
    role: "UI/UX Designer",
    organization: "PT Batik Sukses Sejahtera",
    summary:
      "Designed structured user interfaces, layout systems, and user flows to elevate digital product experiences.",
    highlights: [
      "Crafted responsive UI layouts and reusable interface components with clear visual hierarchy.",
      "Translated business goals into interactive prototypes ready for engineering handoff.",
    ],
    tags: ["UI Design", "UX Flow", "Prototyping", "Design Systems"],
  },
  {
    id: "bengkel-web-fullstack",
    index: "02",
    type: "experience",
    typeLabel: "Internship",
    period: "Aug — Sep 2025",
    role: "Full-Stack Developer",
    organization: "PT Bengkel Web Indonesia",
    summary:
      "Engineered full-stack web features spanning responsive frontend interfaces and relational backend workflows.",
    highlights: [
      "Developed end-to-end web modules integrating backend APIs, database schemas, and UI views.",
      "Collaborated on feature debugging, performance tuning, and maintainable code structure.",
    ],
    tags: ["Full-Stack", "Laravel", "Frontend", "Database"],
  },
  {
    id: "batik-graphic",
    index: "03",
    type: "experience",
    typeLabel: "Internship",
    period: "Jul — Nov 2025",
    role: "Graphic Designer",
    organization: "PT Batik Sukses Sejahtera",
    summary:
      "Produced brand visuals, promotional campaigns, and editorial assets with disciplined typography and composition.",
    highlights: [
      "Designed visual campaign materials aligned with brand identity and print/digital specifications.",
      "Maintained visual consistency across marketing collateral and digital communication assets.",
    ],
    tags: ["Graphic Design", "Typography", "Brand Visuals", "Layout"],
  },
  {
    id: "smkn-kedawung-dkv",
    index: "04",
    type: "education",
    typeLabel: "Education",
    period: "Vocational · DKV",
    role: "Desain Komunikasi Visual (DKV)",
    organization: "SMK Negeri Kedawung",
    summary:
      "Built a strong foundation in visual communication, graphic composition, typography, and digital media design.",
    highlights: [
      "Trained in visual hierarchy, branding fundamentals, and digital layout systems.",
      "Combined visual design discipline with self-driven full-stack software engineering.",
    ],
    tags: ["Visual Communication", "Typography", "Digital Media"],
  },
];

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: "all", label: "All" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
];

export default function ExperienceSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [expandedId, setExpandedId] = useState<string | null>("batik-uiux");

  const sectionRef = useRef<HTMLElement | null>(null);
  const topRuleRef = useRef<HTMLDivElement | null>(null);
  const progressRailRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const visibleEntries = useMemo(() => {
    if (activeTab === "all") return JOURNEY_ENTRIES;
    return JOURNEY_ENTRIES.filter((item) => item.type === activeTab);
  }, [activeTab]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // 1. Swiss top hairline draw
      if (topRuleRef.current) {
        gsap.fromTo(
          topRuleRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: section,
              start: "top 86%",
              once: true,
            },
          }
        );
      }

      // 2. Masked display headline rise
      const maskedLines = section.querySelectorAll(".exp-mask-line");
      if (maskedLines.length > 0) {
        gsap.fromTo(
          maskedLines,
          { yPercent: 112 },
          {
            yPercent: 0,
            duration: 0.9,
            stagger: 0.1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: section,
              start: "top 82%",
              once: true,
            },
          }
        );
      }

      // 3. Vertical scroll-scrubbed Swiss progress rail
      if (progressRailRef.current && listRef.current) {
        gsap.fromTo(
          progressRailRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: listRef.current,
              start: "top 78%",
              end: "bottom 65%",
              scrub: 0.5,
            },
          }
        );
      }

      // 4. Staggered row hairline draw & content entrance
      const rowRules = section.querySelectorAll(".exp-row-rule");
      const rows = section.querySelectorAll(".exp-row-item");

      if (rowRules.length > 0) {
        gsap.fromTo(
          rowRules,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.75,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: {
              trigger: listRef.current,
              start: "top 84%",
              once: true,
            },
          }
        );
      }

      if (rows.length > 0) {
        gsap.fromTo(
          rows,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: {
              trigger: listRef.current,
              start: "top 84%",
              once: true,
            },
          }
        );
      }
    }, section);

    return () => ctx.revert();
  }, []);

  const toggleRow = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const countForTab = (tab: FilterTab) => {
    if (tab === "all") return JOURNEY_ENTRIES.length;
    return JOURNEY_ENTRIES.filter((item) => item.type === tab).length;
  };

  return (
    <section
      id="experience"
      ref={sectionRef}
      aria-labelledby="experience-heading"
      className="relative w-full bg-[#F3F2EE] py-20 text-[#111111] lg:py-28 dark:bg-[#0B0B0B] dark:text-white"
    >
      {/* Harmonic 34px Dot-Matrix Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: isDark
            ? "radial-gradient(circle, rgba(255,255,255,0.055) 1px, transparent 1.2px)"
            : "radial-gradient(circle, rgba(17,17,17,0.085) 1px, transparent 1.2px)",
          backgroundSize: "34px 34px",
        }}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-10">
        {/* Swiss Top Hairline Rule */}
        <div
          ref={topRuleRef}
          className="mb-10 h-[1px] w-full origin-left bg-black/[0.14] lg:mb-14 dark:bg-white/[0.14]"
        />

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* LEFT: Sticky Swiss Editorial Header & Filter Tabs */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <div className="flex items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-neutral-500 dark:text-white/45">
                <span>Background</span>
                <span className="opacity-35">/</span>
                <span>2025 — Present</span>
              </div>

              <h2
                id="experience-heading"
                className="mt-4 text-[clamp(2.35rem,4.1vw,3.75rem)] font-bold leading-[0.94] tracking-[-0.05em] text-[#111111] dark:text-white"
              >
                <span className="block overflow-hidden pb-1">
                  <span className="exp-mask-line block">Experience</span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <span
                    className={`exp-mask-line block ${styles.outlineAccent}`}
                  >
                    &amp; Education.
                  </span>
                </span>
              </h2>

              <p className="mt-5 max-w-xs text-[14px] leading-[1.65] text-neutral-600 dark:text-white/55">
                Bridging visual communication from DKV with hands-on internships
                across graphic design, UI/UX, and full-stack development.
              </p>

              {/* Minimalist Swiss Underline Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter journey entries"
                className="mt-8 flex items-center gap-6 border-b border-black/[0.08] pb-2 dark:border-white/[0.08]"
              >
                {FILTER_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  const count = String(countForTab(tab.id)).padStart(2, "0");
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative cursor-pointer pb-2 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${
                        active
                          ? "text-[#111111] dark:text-white"
                          : "text-neutral-400 hover:text-[#111111] dark:text-white/40 dark:hover:text-white/80"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="ml-1.5 text-[9.5px] opacity-55 tabular-nums">
                        {count}
                      </span>
                      {active && (
                        <span className="absolute inset-x-0 -bottom-[9px] h-[1.5px] bg-[#111111] dark:bg-white" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Swiss Timeline Ledger with Scroll-Scrubbed Progress Rail */}
          <div ref={listRef} className="relative lg:col-span-8">
            {/* Vertical 1px Progress Rail on Desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-0 hidden w-[1px] bg-black/[0.08] sm:block dark:bg-white/[0.08]"
            >
              <div
                ref={progressRailRef}
                className="h-full w-full origin-top bg-[#111111] dark:bg-[#F3F2EE]"
              />
            </div>

            <div className="sm:pl-7">
              {visibleEntries.map((entry) => {
                const isOpen = expandedId === entry.id;
                return (
                  <article
                    key={entry.id}
                    className="exp-row-item relative"
                  >
                    {/* Top hairline per row */}
                    <div
                      aria-hidden="true"
                      className="exp-row-rule h-[1px] w-full origin-left bg-black/[0.1] dark:bg-white/[0.1]"
                    />

                    <button
                      type="button"
                      onClick={() => toggleRow(entry.id)}
                      aria-expanded={isOpen}
                      className={`${styles.rowButton} ${
                        isDark ? styles.rowDark : styles.rowLight
                      } ${
                        isOpen ? styles.rowExpanded : ""
                      } block w-full cursor-pointer px-3 py-6 text-left focus-visible:outline-none sm:px-5 sm:py-7`}
                    >
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-baseline sm:gap-4">
                        {/* Column 1: Index + Period */}
                        <div className="flex items-center justify-between sm:col-span-4 sm:block">
                          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.1em]">
                            <span className="text-neutral-400 tabular-nums dark:text-white/35">
                              {entry.index}
                            </span>
                            <span className="text-neutral-600 tabular-nums dark:text-white/65">
                              {entry.period}
                            </span>
                          </div>

                          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-400 sm:mt-1.5 sm:block dark:text-white/40">
                            {entry.typeLabel}
                          </span>
                        </div>

                        {/* Column 2: Role + Organization */}
                        <div className="sm:col-span-7">
                          <h3
                            className={`${styles.rowTitle} text-[clamp(1.25rem,1.9vw,1.65rem)] font-bold leading-tight tracking-[-0.03em] text-[#111111] dark:text-white`}
                          >
                            {entry.role}
                          </h3>
                          <p className="mt-1 font-mono text-[11.5px] tracking-[0.02em] text-neutral-500 dark:text-white/50">
                            {entry.organization}
                          </p>
                          <p className="mt-3 text-[13.5px] leading-[1.6] text-neutral-600 dark:text-white/60">
                            {entry.summary}
                          </p>
                        </div>

                        {/* Column 3: Expand Toggle (+) */}
                        <div className="hidden justify-end sm:col-span-1 sm:flex">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-black/[0.14] text-[#111111] dark:border-white/[0.16] dark:text-white"
                          >
                            <Plus
                              className={`h-3.5 w-3.5 ${styles.plusIcon} ${
                                isOpen ? styles.plusIconOpen : ""
                              }`}
                            />
                          </span>
                        </div>
                      </div>

                      {/* Smooth Expandable Details */}
                      <div
                        className={`${styles.expandWrap} ${
                          isOpen ? styles.expandOpen : ""
                        }`}
                      >
                        <div className={styles.expandInner}>
                          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-black/[0.07] pt-5 sm:grid-cols-12 dark:border-white/[0.07]">
                            <div className="sm:col-span-4">
                              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-400 dark:text-white/40">
                                Key Focus
                              </span>
                            </div>
                            <div className="sm:col-span-8">
                              <ul className="space-y-2 text-[13px] leading-[1.6] text-neutral-700 dark:text-white/70">
                                {entry.highlights.map((point, idx) => (
                                  <li
                                    key={idx}
                                    className="flex items-start gap-2.5"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="mt-2 inline-block h-1 w-1 shrink-0 rounded-full bg-[#111111]/55 dark:bg-white/55"
                                    />
                                    <span>{point}</span>
                                  </li>
                                ))}
                              </ul>

                              <div className="mt-4 flex flex-wrap gap-2">
                                {entry.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-full border border-black/[0.1] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-neutral-600 dark:border-white/[0.12] dark:text-white/60"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </button>
                  </article>
                );
              })}

              {/* Bottom Closing Hairline */}
              <div
                aria-hidden="true"
                className="h-[1px] w-full bg-black/[0.1] dark:bg-white/[0.1]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
