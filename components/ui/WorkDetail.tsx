"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { ALL_PROJECTS, type ProjectItem } from "@/lib/projects";
import ProjectArtwork from "@/components/ui/ProjectArtwork";
import { useTheme } from "@/components/ui/ThemeProvider";
import { usePageTransition } from "@/components/ui/PageTransitionProvider";

interface WorkDetailProps {
  project: ProjectItem;
  nextProject: ProjectItem;
}

export default function WorkDetail({ project, nextProject }: WorkDetailProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const { navigateTo } = usePageTransition();

  const [inspectMode, setInspectMode] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);

  const scrollThumbRef = useRef<HTMLDivElement | null>(null);
  const overscrollAccRef = useRef(0);
  const overscrollTimerRef = useRef<number | null>(null);
  const navigatingRef = useRef(false);

  const totalStr = String(ALL_PROJECTS.length).padStart(2, "0");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    navigatingRef.current = false;
    overscrollAccRef.current = 0;
    router.prefetch(`/works/${nextProject.slug}`);

    const rafId = requestAnimationFrame(() => {
      setSheetVisible(true);
    });
    return () => cancelAnimationFrame(rafId);
  }, [project.slug, nextProject.slug, router]);

  const handleBackToProjects = useCallback(() => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    setSheetVisible(false);
    try {
      sessionStorage.setItem("skip_home_preloader", "1");
    } catch {
      // Ignore storage errors
    }
    window.setTimeout(() => {
      router.push("/#projects");
    }, 280);
  }, [router]);

  const handleOpenArchive3D = useCallback(() => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    navigateTo("/archive");
  }, [navigateTo]);

  const handleAdvanceToNext = useCallback(() => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    setSheetVisible(false);
    window.setTimeout(() => {
      router.push(`/works/${nextProject.slug}`);
    }, 280);
  }, [router, nextProject.slug]);

  // Escape key returns smoothly to /#projects
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleBackToProjects();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleBackToProjects]);

  // Right-edge scroll rail + "keep scrolling !" overscroll-to-next
  useEffect(() => {
    const updateScrollRail = () => {
      const thumb = scrollThumbRef.current;
      if (!thumb) return;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const scale = 0.14 + ratio * 0.86;
      thumb.style.transform = `scaleY(${scale.toFixed(3)})`;
    };

    const onWheel = (e: WheelEvent) => {
      if (navigatingRef.current) return;
      const atBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 10;

      if (atBottom && e.deltaY > 0) {
        overscrollAccRef.current += e.deltaY;
        if (overscrollTimerRef.current) {
          window.clearTimeout(overscrollTimerRef.current);
        }
        overscrollTimerRef.current = window.setTimeout(() => {
          overscrollAccRef.current = 0;
        }, 420);

        if (overscrollAccRef.current > 360) {
          overscrollAccRef.current = 0;
          handleAdvanceToNext();
        }
      }
    };

    updateScrollRail();
    window.addEventListener("scroll", updateScrollRail, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      if (overscrollTimerRef.current) {
        window.clearTimeout(overscrollTimerRef.current);
      }
      window.removeEventListener("scroll", updateScrollRail);
      window.removeEventListener("wheel", onWheel);
    };
  }, [handleAdvanceToNext]);

  const primaryUrl = project.liveUrl ?? project.repoUrl;
  const primaryLabel = project.liveUrl ? "visit live" : "see the code";

  return (
    <div
      className={`relative min-h-dvh w-full overflow-x-clip transition-colors duration-300 ${
        isDark ? "bg-[#0A0A0A] text-[#FAFAFA]" : "bg-[#F3F2EE] text-[#111111]"
      }`}
    >
      {/* Lightweight CSS Square Grid + Radial Vignette (replaces heavy SVG feGaussianBlur) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-65"
        style={{
          backgroundImage: isDark
            ? "linear-gradient(to right, rgba(255,255,255,0.065) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.065) 1px, transparent 1px)"
            : "linear-gradient(to right, rgba(17,17,17,0.075) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.075) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
          backgroundPosition: "center center",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: isDark
            ? "radial-gradient(ellipse 68% 68% at 50% 50%, rgba(10,10,10,0) 20%, rgba(10,10,10,0.72) 72%, rgba(10,10,10,0.98) 100%)"
            : "radial-gradient(ellipse 68% 68% at 50% 50%, rgba(243,242,238,0) 20%, rgba(243,242,238,0.72) 72%, rgba(243,242,238,0.98) 100%)",
        }}
      />

      {/* Main Content — identical sheet glide transition to /archive project-view */}
      <div
        className="relative z-10 will-change-transform"
        style={{
          opacity: sheetVisible ? 1 : 0,
          transform: sheetVisible
            ? "translateY(0px) scale(1)"
            : "translateY(60px) scale(0.97)",
          transition:
            "opacity 0.55s ease, transform 0.65s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        {/* 1. White Rounded Case-Study Sheet (exact match to /archive project-sheet) */}
        <article className="relative mx-2.5 mt-2.5 overflow-hidden rounded-[16px] bg-[#FAFAFA] text-[#0A0A0A] shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:mx-[22px] sm:mt-[18px] sm:rounded-[20px]">
          {/* Full-Width 16:9 Hero Stage */}
          <div
            onClick={() => setInspectMode((prev) => !prev)}
            className="group relative aspect-[16/9] max-h-[86vh] w-full cursor-pointer overflow-hidden bg-[#111111]"
          >
            <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.015]">
              {project.videoSrc ? (
                <video
                  src={project.videoSrc}
                  poster={project.imageSrc}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : (
                <ProjectArtwork
                  project={project}
                  variant="hero"
                  interactiveInspect={inspectMode}
                />
              )}
            </div>

            {/* Top-Right Circular Black Close Button (✕) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleBackToProjects();
              }}
              aria-label="Close project and return to Selected Works"
              className="absolute top-4 right-4 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#0A0A0A] text-[#FAFAFA] transition-transform duration-300 hover:scale-92 hover:rotate-90 sm:top-6 sm:right-6 sm:h-12 sm:w-12"
            >
              <svg width="12" height="12" viewBox="0 0 10 10" fill="none">
                <path
                  d="M9.73089 1.08866C9.82464 1.18241 9.82464 1.3344 9.73089 1.42815L6.42822 4.73082C6.33447 4.82457 6.33447 4.97656 6.42822 5.07031L9.73089 8.37298C9.82464 8.46673 9.82464 8.61872 9.73089 8.71247L8.71254 9.73082C8.61879 9.82457 8.4668 9.82457 8.37305 9.73082L5.07038 6.42815C4.97663 6.3344 4.82464 6.3344 4.73089 6.42815L1.42822 9.73082C1.33447 9.82457 1.18248 9.82457 1.08873 9.73082L0.0703806 8.71247C-0.0233686 8.61872 -0.0233686 8.46673 0.0703806 8.37298L3.37305 5.07031C3.4668 4.97656 3.4668 4.82457 3.37305 4.73082L0.0703806 1.42815C-0.0233686 1.3344 -0.0233686 1.18241 0.0703806 1.08866L1.08873 0.070312C1.18248 -0.0234372 1.33447 -0.0234372 1.42822 0.070312L4.73089 3.37298C4.82464 3.46673 4.97663 3.46673 5.07038 3.37298L8.37305 0.070312C8.4668 -0.0234372 8.61879 -0.0234372 8.71254 0.070312L9.73089 1.08866Z"
                  fill="currentColor"
                />
              </svg>
            </button>

            {/* Bottom-Left Pulse Pill Hint */}
            <div className="pointer-events-none absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-[#0A0A0A]/75 px-4 py-2.5 text-[13.5px] font-medium text-[#FAFAFA] backdrop-blur-md sm:bottom-6 sm:left-6">
              <span className="h-[7px] w-[7px] rounded-full bg-[#21FFC0]" />
              <span>
                {inspectMode ? "hide stack specs" : "click to inspect specs"}
              </span>
            </div>
          </div>

          {/* Two-Column Editorial Intro */}
          <div className="grid grid-cols-1 items-start gap-6 px-[6%] py-10 lg:grid-cols-2 lg:gap-10 lg:px-[8%] lg:py-[72px]">
            <div className="flex flex-col gap-3">
              <h1 className="text-[clamp(34px,4.2vw,60px)] font-medium leading-[1.02] tracking-[-0.045em] text-[#0A0A0A]">
                {project.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex w-fit items-center rounded-full bg-[#0A0A0A]/[0.06] px-3 py-1.5 text-[14px] font-medium text-[#0A0A0A]/55">
                  {project.year}
                </span>
                <span className="inline-flex w-fit items-center rounded-full bg-[#0A0A0A]/[0.06] px-3 py-1.5 text-[14px] font-medium text-[#0A0A0A]/55">
                  {project.category}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-start gap-7">
              <div className="max-w-[540px] space-y-4">
                <p className="text-[clamp(18px,1.45vw,23px)] font-normal leading-[1.38] tracking-[-0.025em] text-[#0A0A0A]">
                  {project.summary}
                </p>
                <p className="text-[15.5px] leading-[1.6] text-[#0A0A0A]/65">
                  {project.overview}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {primaryUrl && (
                  <a
                    href={primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2.5 rounded-full bg-[#0A0A0A] px-[18px] py-[13px] text-[17px] font-medium tracking-[-0.03em] text-[#FAFAFA] transition-transform duration-200 hover:scale-[1.03] active:scale-95"
                  >
                    <span>{primaryLabel}</span>
                    <span
                      aria-hidden="true"
                      className="h-[6px] w-[6px] rounded-full bg-[#FAFAFA]"
                    />
                  </a>
                )}

                <a
                  href="#project-architecture"
                  className={`inline-flex items-center gap-2.5 rounded-full px-[18px] py-[13px] text-[17px] font-medium tracking-[-0.03em] transition-all duration-200 hover:scale-[1.03] active:scale-95 ${
                    primaryUrl
                      ? "border-[1.5px] border-[#0A0A0A]/20 bg-transparent text-[#0A0A0A] hover:border-[#0A0A0A]"
                      : "bg-[#0A0A0A] text-[#FAFAFA]"
                  }`}
                >
                  <span>architecture</span>
                  <span
                    aria-hidden="true"
                    className={`h-[6px] w-[6px] rounded-full ${
                      primaryUrl ? "bg-[#0A0A0A]" : "bg-[#FAFAFA]"
                    }`}
                  />
                </a>
              </div>
            </div>
          </div>

          {/* Staggered Showcase Gallery & Architecture Breakdown */}
          <div
            id="project-architecture"
            className="flex flex-col gap-8 px-[6%] pt-2 pb-16 sm:gap-14 sm:px-[8%] sm:pb-24"
          >
            {/* Row 1 (Align Left): Visual Plate A */}
            <div className="flex w-full justify-start">
              <div className="w-full overflow-hidden rounded-[14px] bg-[#ECECEC] shadow-[0_10px_30px_rgba(0,0,0,0.06)] lg:w-[48%]">
                <div className="aspect-[16/9] w-full">
                  <ProjectArtwork
                    project={project}
                    variant="detail-a"
                    interactiveInspect
                  />
                </div>
              </div>
            </div>

            {/* Row 2 (Align Right): Key Engineering Decisions & Metrics */}
            <div className="flex w-full justify-end">
              <div className="w-full rounded-[14px] border border-[#0A0A0A]/[0.08] bg-white p-6 shadow-[0_10px_30px_rgba(0,0,0,0.05)] sm:p-8 lg:w-[54%]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0A0A0A]/[0.08] pb-5">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#0A0A0A]/45">
                      System Architecture
                    </span>
                    <h2 className="mt-1 text-[22px] font-medium tracking-[-0.03em] text-[#0A0A0A]">
                      {project.role}
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#0A0A0A]/45">
                    {project.index} / {project.scope}
                  </span>
                </div>

                <ul className="mt-6 space-y-4">
                  {project.architecture.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3.5 text-[15px] leading-[1.6] text-[#0A0A0A]/75"
                    >
                      <span className="mt-0.5 font-mono text-[12px] text-[#0A0A0A]/40">
                        0{idx + 1}
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                {/* Metrics Row */}
                <div className="mt-7 grid grid-cols-1 gap-3 border-t border-[#0A0A0A]/[0.08] pt-6 sm:grid-cols-3">
                  {project.metrics.map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-xl bg-[#F4F3EF] px-4 py-3.5"
                    >
                      <div className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0A0A0A]/45">
                        {metric.label}
                      </div>
                      <div className="mt-1 text-[17px] font-medium tracking-[-0.025em] text-[#0A0A0A]">
                        {metric.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 3 (Align Left): Visual Plate B + Tech Stack */}
            <div className="flex w-full justify-start">
              <div className="w-full space-y-5 lg:w-[48%]">
                <div className="overflow-hidden rounded-[14px] bg-[#ECECEC] shadow-[0_10px_30px_rgba(0,0,0,0.06)]">
                  <div className="aspect-[16/9] w-full">
                    <ProjectArtwork project={project} variant="detail-b" />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-[#0A0A0A]/[0.08] bg-white px-5 py-4">
                  <div className="flex flex-wrap gap-2">
                    {project.stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full bg-[#0A0A0A]/[0.06] px-3 py-1 text-[12.5px] font-medium text-[#0A0A0A]/80"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0A0A0A] transition-opacity hover:opacity-65"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* 2. Bottom Grid "next up..." + "keep scrolling !" Section */}
        <footer className="relative flex min-h-[92vh] flex-col items-center justify-between px-6 pt-14 pb-18">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBackToProjects}
              className={`cursor-pointer rounded-full px-[16px] py-[10px] text-[15.5px] font-medium transition-colors ${
                isDark
                  ? "text-[#FAFAFA]/70 hover:bg-white/[0.08] hover:text-white"
                  : "text-[#111111]/70 hover:bg-black/[0.08] hover:text-black"
              }`}
            >
              back to projects
            </button>
            <span
              aria-hidden="true"
              className={isDark ? "text-white/25" : "text-black/25"}
            >
              •
            </span>
            <button
              type="button"
              onClick={handleOpenArchive3D}
              className={`cursor-pointer rounded-full px-[16px] py-[10px] text-[15.5px] font-medium transition-colors ${
                isDark
                  ? "text-[#FAFAFA]/70 hover:bg-white/[0.08] hover:text-white"
                  : "text-[#111111]/70 hover:bg-black/[0.08] hover:text-black"
              }`}
            >
              view all in 3D ({totalStr})
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdvanceToNext}
            className="group my-auto flex cursor-pointer flex-col items-center gap-7"
          >
            <div className="relative aspect-[16/9] w-[clamp(290px,50vw,720px)]">
              <div className="h-full w-full overflow-hidden rounded-[18px] bg-[#171717] shadow-[0_24px_64px_rgba(0,0,0,0.55)]">
                <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.045]">
                  <ProjectArtwork project={nextProject} variant="card" />
                </div>
              </div>

              <span className="pointer-events-none absolute -bottom-3.5 -left-2 rotate-[8deg] rounded-full bg-[#FAFAFA] px-5 py-2.5 text-[clamp(16px,1.5vw,22px)] font-medium tracking-[-0.03em] text-[#0A0A0A] shadow-[0_12px_28px_rgba(0,0,0,0.35)] transition-transform duration-500 group-hover:scale-105 group-hover:rotate-[4deg] sm:-left-8">
                next up...
              </span>

              <span className="pointer-events-none absolute -top-4 -right-2 -rotate-[7deg] rounded-full bg-[#21FFC0] px-5 py-2.5 text-[clamp(16px,1.5vw,22px)] font-medium tracking-[-0.03em] text-[#0A0A0A] shadow-[0_12px_28px_rgba(33,255,192,0.22)] transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-[3deg] sm:-right-9">
                keep scrolling !
              </span>
            </div>

            <h2
              className={`text-[clamp(22px,2vw,28px)] font-medium tracking-[-0.03em] ${
                isDark ? "text-[#FAFAFA]" : "text-[#111111]"
              }`}
            >
              {nextProject.title}
            </h2>
          </button>

          <div className="h-6" />
        </footer>
      </div>

      {/* Right-Edge Vertical Scroll Progress Rail (matches Image 3) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed top-1/2 right-[22px] z-30 h-[46vh] w-[5px] -translate-y-1/2 overflow-hidden rounded-full ${
          isDark ? "bg-white/[0.14]" : "bg-black/[0.15]"
        }`}
      >
        <div
          ref={scrollThumbRef}
          className={`h-full w-full origin-top rounded-full transition-transform duration-100 ease-linear ${
            isDark ? "bg-[#FAFAFA]" : "bg-[#111111]"
          }`}
          style={{ transform: "scaleY(0.14)" }}
        />
      </div>
    </div>
  );
}
