"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { useTheme } from "../ui/ThemeProvider";
import { usePageTransition } from "../ui/PageTransitionProvider";
import {
  ALL_PROJECTS,
  FEATURED_PROJECTS,
  type ProjectItem,
} from "@/lib/projects";

gsap.registerPlugin(ScrollTrigger);

const LAB_EXPERIMENTS = ALL_PROJECTS.filter((p) => !p.featured).slice(0, 3);

function ProjectShowcaseItem({
  project,
  featured = false,
  teaser = false,
  onSelect,
  onPrefetch,
}: {
  project: ProjectItem;
  featured?: boolean;
  teaser?: boolean;
  onSelect: (p: ProjectItem) => void;
  onPrefetch?: (slug: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (teaser) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(project);
    }
  };

  return (
    <article
      role={teaser ? undefined : "button"}
      tabIndex={teaser ? -1 : 0}
      aria-label={teaser ? undefined : `Inspect case study: ${project.title}`}
      onClick={teaser ? undefined : () => onSelect(project)}
      onKeyDown={teaser ? undefined : handleKeyDown}
      onFocus={teaser ? undefined : () => onPrefetch?.(project.slug)}
      onMouseEnter={
        teaser
          ? undefined
          : () => {
              setHovered(true);
              onPrefetch?.(project.slug);
            }
      }
      onMouseLeave={
        teaser
          ? undefined
          : () => {
              setHovered(false);
              setVideoReady(false);
            }
      }
      className={`group flex flex-col rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 ${
        teaser ? "pointer-events-none" : "cursor-pointer"
      } ${featured ? "lg:col-span-2" : ""}`}
    >
      {/* Studio Matte Frame */}
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-black/[0.09] bg-[#E7E5DF] transition-colors duration-300 group-hover:border-black/30 dark:border-white/[0.09] dark:bg-[#131316] dark:group-hover:border-white/25 ${
          featured ? "aspect-[16/9] sm:aspect-[21/10]" : "aspect-[16/10]"
        }`}
      >
        {project.imageSrc && (
          <Image
            src={project.imageSrc}
            alt={project.title}
            fill
            sizes={
              featured
                ? "(max-width: 1024px) 100vw, 1200px"
                : "(max-width: 1024px) 100vw, 50vw"
            }
            className={`${
              teaser ? "" : "project-media-parallax "
            }object-cover object-top transition-transform duration-500 ease-out will-change-transform group-hover:scale-[1.02]`}
          />
        )}

        {!teaser && hovered && project.videoSrc && (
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
            <h3 className="text-[20px] font-semibold tracking-[-0.03em] text-[#111111] transition-opacity group-hover:opacity-70 sm:text-[23px] dark:text-white">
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
  const router = useRouter();
  const { navigateTo } = usePageTransition();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const prefetchedSlugsRef = useRef(new Set<string>());

  const prefetchProject = useCallback(
    (_slug: string) => {
      if (prefetchedSlugsRef.current.has("archive")) return;
      prefetchedSlugsRef.current.add("archive");
      router.prefetch("/archive");
    },
    [router]
  );

  const handleArchiveNavigation = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
      navigateTo("/archive", { label: "3D Archive" });
    },
    [navigateTo]
  );

  const sectionRef = useRef<HTMLElement | null>(null);
  const dotGridRef = useRef<HTMLDivElement | null>(null);

  const openProject = useCallback(
    (project: ProjectItem) => {
      navigateTo(`/archive?project=${encodeURIComponent(project.slug)}`, {
        label: project.title,
      });
    },
    [navigateTo]
  );

  // GSAP ScrollTrigger: desktop-only scrub parallax + lightweight lab row reveal
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px)", () => {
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
        ".project-media-parallax",
        section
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
    });

    // Lightweight native IO reveal for Lab rows (zero ScrollTrigger forced reflow on mobile)
    const labEl = section.querySelector<HTMLElement>("#lab");
    const labRows = gsap.utils.toArray<HTMLElement>(".lab-row", section);
    let labIo: IntersectionObserver | null = null;
    if (labEl && labRows.length > 0) {
      gsap.set(labRows, { opacity: 0, y: 18 });
      labIo = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          gsap.to(labRows, {
            opacity: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: "power3.out",
          });
          labIo?.disconnect();
        },
        { threshold: 0.12 }
      );
      labIo.observe(labEl);
    }

    return () => {
      mm.revert();
      labIo?.disconnect();
    };
  }, []);

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative w-full overflow-hidden bg-[#F3F2EE] py-16 text-[#111111] lg:py-24 dark:bg-[#0B0B0B] dark:text-white"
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
        <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:mb-16">
          <h2 className="text-[clamp(2.4rem,5.2vw,5.2rem)] font-extrabold leading-[0.94] tracking-[-0.06em] uppercase text-[#111111] dark:text-white">
            Selected{" "}
            <span
              className="text-transparent"
              style={{
                WebkitTextStroke: isDark
                  ? "1.5px #f3f2ee"
                  : "1.5px #111111",
              }}
            >
              Works.
            </span>
          </h2>
          <p className="max-w-sm text-[14px] leading-[1.6] text-neutral-600 dark:text-white/55">
            Production web applications, transactional backends, and interactive
            editorial builds.
          </p>
        </div>

        {/* Featured Top Card (Clickable -> /works/[slug]) */}
        {FEATURED_PROJECTS[0] && (
          <div className="grid grid-cols-1">
            <ProjectShowcaseItem
              project={FEATURED_PROJECTS[0]}
              featured
              onSelect={openProject}
              onPrefetch={prefetchProject}
            />
          </div>
        )}

        {/* 2-Column Teaser Row: Sharp Top -> Progressive Transparent Blur Dissolve + Glass "View All" Pill */}
        <div className="relative mt-14 lg:mt-16">
          <div
            aria-hidden="true"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, black 0%, black 24%, rgba(0,0,0,0.5) 58%, transparent 94%)",
              maskImage:
                "linear-gradient(to bottom, black 0%, black 24%, rgba(0,0,0,0.5) 58%, transparent 94%)",
            }}
            className="pointer-events-none grid grid-cols-1 gap-x-8 gap-y-14 select-none lg:grid-cols-2 lg:gap-x-10"
          >
            {FEATURED_PROJECTS.slice(1, 3).map((project) => (
              <ProjectShowcaseItem
                key={project.id}
                project={project}
                teaser
                onSelect={openProject}
              />
            ))}
          </div>

          {/* Progressive Transparent Blur Veil */}
          <div
            aria-hidden="true"
            style={{
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 14%, rgba(0,0,0,0.65) 48%, black 78%, transparent 100%)",
              maskImage:
                "linear-gradient(to bottom, transparent 14%, rgba(0,0,0,0.65) 48%, black 78%, transparent 100%)",
            }}
            className="pointer-events-none absolute inset-0 z-10 backdrop-blur-[10px]"
          />

          {/* Centered Translucent Glass "View All" Pill */}
          <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-center pb-14 sm:pb-20">
            <Link
              href="/archive"
              prefetch
              onClick={handleArchiveNavigation}
              className="pointer-events-auto group inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/20 bg-white/55 px-7 py-3 text-[14px] font-medium tracking-[-0.015em] text-[#111111] shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-xl transition-all duration-300 hover:scale-[1.03] hover:border-black hover:bg-[#111111] hover:text-white active:scale-95 dark:border-white/25 dark:bg-white/[0.07] dark:text-white dark:shadow-[0_10px_36px_rgba(0,0,0,0.45)] dark:hover:border-white dark:hover:bg-white dark:hover:text-[#111111]"
            >
              <span>View All</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* Lab & Experiments Hairline Subsection */}
        <div
          id="lab"
          className="mt-20 border-t border-black/[0.09] pt-14 lg:mt-24 lg:pt-20 dark:border-white/[0.09]"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-500 dark:text-white/45">
                R&amp;D / Tooling
              </span>
              <h3 className="mt-2.5 text-[clamp(1.7rem,2.7vw,2.45rem)] font-bold leading-[1.02] tracking-[-0.04em] text-[#111111] dark:text-white">
                Lab &amp; Experiments
              </h3>
              <p className="mt-3 max-w-xs text-[14px] leading-[1.65] text-neutral-600 dark:text-white/55">
                Low-level utilities, shader prototypes, and exploratory CLI
                tools built outside client production work.
              </p>
            </div>

            <div className="lg:col-span-8">
              <div className="border-t border-black/[0.09] dark:border-white/[0.09]">
                {LAB_EXPERIMENTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => prefetchProject(item.slug)}
                    onFocus={() => prefetchProject(item.slug)}
                    onClick={() => openProject(item)}
                    className="lab-row group flex w-full cursor-pointer flex-col justify-between gap-2 border-b border-black/[0.09] py-5 text-left transition-colors hover:bg-black/[0.02] sm:flex-row sm:items-baseline sm:gap-6 dark:border-white/[0.09] dark:hover:bg-white/[0.02]"
                  >
                    <div className="flex items-center gap-2 sm:w-64 sm:shrink-0">
                      <span className="text-[17.5px] font-semibold tracking-[-0.025em] text-[#111111] transition-opacity group-hover:opacity-75 dark:text-white">
                        {item.title}
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-neutral-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#111111] dark:text-white/40 dark:group-hover:text-white"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="flex-1 text-[13.5px] leading-[1.55] text-neutral-600 dark:text-white/55">
                      {item.summary}
                    </div>

                    <div className="flex items-center gap-3 font-mono text-[11.5px] text-neutral-400 sm:shrink-0 sm:flex-col sm:items-end sm:gap-0.5 dark:text-white/40">
                      <span>{item.category}</span>
                      <span className="tabular-nums">{item.year}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
