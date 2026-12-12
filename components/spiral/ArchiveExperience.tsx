"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { ALL_PROJECTS, getProjectBySlug, type ProjectItem } from "@/lib/projects";
import Navbar from "@/components/ui/Navbar";
import { useTheme } from "@/components/ui/ThemeProvider";
import { usePageTransition } from "@/components/ui/PageTransitionProvider";
import { SpiralExperience } from "./SpiralExperience";
import styles from "./ArchiveExperience.module.css";

function getNextProject(slug: string): ProjectItem {
  const idx = ALL_PROJECTS.findIndex((p) => p.slug === slug);
  if (idx === -1) return ALL_PROJECTS[0];
  return ALL_PROJECTS[(idx + 1) % ALL_PROJECTS.length];
}

export default function ArchiveExperience() {
  const { navigateTo } = usePageTransition();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const isDarkRef = useRef(isDark);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spiralRef = useRef<SpiralExperience | null>(null);
  const projectViewRef = useRef<HTMLElement | null>(null);
  const scrollThumbRef = useRef<HTMLDivElement | null>(null);

  const [hoveredProject, setHoveredProject] = useState<ProjectItem | null>(
    null
  );
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [isDetailVisible, setIsDetailVisible] = useState(false);

  const activeProjectRef = useRef<ProjectItem | null>(null);
  const overscrollAccRef = useRef(0);
  const overscrollTimerRef = useRef<number | null>(null);
  const transitioningRef = useRef(false);

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);

  const nextProject = useMemo(() => {
    if (!activeProject) return ALL_PROJECTS[0];
    return getNextProject(activeProject.slug);
  }, [activeProject]);

  const openProjectDetail = useCallback((project: ProjectItem) => {
    overscrollAccRef.current = 0;
    transitioningRef.current = false;
    activeProjectRef.current = project;
    setHoveredProject(null);
    setActiveProject(project);

    try {
      window.history.replaceState(
        null,
        "",
        `/archive?project=${encodeURIComponent(project.slug)}`
      );
    } catch {
      // Ignore history errors
    }

    requestAnimationFrame(() => {
      if (projectViewRef.current) {
        projectViewRef.current.scrollTop = 0;
      }
      if (scrollThumbRef.current) {
        scrollThumbRef.current.style.transform = "scaleY(0.140)";
      }
      setIsDetailVisible(true);
    });

    window.setTimeout(() => {
      if (activeProjectRef.current?.slug === project.slug) {
        spiralRef.current?.pause();
      }
    }, 450);
  }, []);

  const closeProjectDetail = useCallback(() => {
    setIsDetailVisible(false);
    try {
      window.history.replaceState(null, "", "/archive");
    } catch {
      // Ignore history errors
    }
    window.setTimeout(() => {
      setActiveProject(null);
      spiralRef.current?.revealProjects();
    }, 260);
  }, []);

  // Auto-open project detail when arriving via /archive?project=<slug> from homepage
  useEffect(() => {
    if (typeof window === "undefined") return;
    const slug = new URLSearchParams(window.location.search).get("project");
    if (!slug) return;
    const matched = getProjectBySlug(slug);
    if (matched) {
      openProjectDetail(matched);
    }
  }, [openProjectDetail]);

  // Initialize Three.js 3D Spiral with ALL_PROJECTS from lib/projects.ts
  useEffect(() => {
    if (typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const experience = new SpiralExperience(canvas, ALL_PROJECTS, {
      onHover: (project) => {
        setHoveredProject(project);
      },
      onSelect: (project) => {
        setHoveredProject(null);
        experience.hideProjects();
        window.setTimeout(() => {
          openProjectDetail(project);
        }, 120);
      },
      onReady: () => {
        if (!activeProjectRef.current) {
          experience.revealProjects();
        }
      },
    });

    experience.setTheme(isDarkRef.current);
    spiralRef.current = experience;

    return () => {
      experience.destroy();
      spiralRef.current = null;
    };
  }, [openProjectDetail]);

  // Sync WebGL background with Dark/Light mode
  useEffect(() => {
    isDarkRef.current = isDark;
    spiralRef.current?.setTheme(isDark);
  }, [isDark]);

  // Escape key closes detail view
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeProjectRef.current) {
        closeProjectDetail();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeProjectDetail]);

  const handleBackToMain = useCallback(() => {
    navigateTo("/#projects", {
      label: "Projects",
      skipHomePreloader: true,
    });
  }, [navigateTo]);

  const handleNavbarMenuChange = useCallback((open: boolean) => {
    spiralRef.current?.setMenuOpened(open);
  }, []);

  const triggerNextProject = useCallback(() => {
    if (!activeProjectRef.current || transitioningRef.current) return;
    transitioningRef.current = true;
    const targetNext = getNextProject(activeProjectRef.current.slug);
    setIsDetailVisible(false);

    window.setTimeout(() => {
      openProjectDetail(targetNext);
    }, 260);
  }, [openProjectDetail]);

  const handleProjectScroll = useCallback(
    (e: React.UIEvent<HTMLElement>) => {
      const el = e.currentTarget;
      const maxScroll = el.scrollHeight - el.clientHeight;
      const ratio =
        maxScroll > 0 ? Math.min(1, Math.max(0, el.scrollTop / maxScroll)) : 0;
      const scale = 0.14 + ratio * 0.86;
      if (scrollThumbRef.current) {
        scrollThumbRef.current.style.transform = `scaleY(${scale.toFixed(3)})`;
      }
    },
    []
  );

  const handleProjectWheel = useCallback(
    (e: React.WheelEvent<HTMLElement>) => {
      if (!activeProjectRef.current || transitioningRef.current) return;
      const el = e.currentTarget;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 6;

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
          triggerNextProject();
        }
      }
    },
    [triggerNextProject]
  );

  const activeIdx = activeProject
    ? ALL_PROJECTS.findIndex((p) => p.slug === activeProject.slug) + 1
    : 0;
  const totalStr = String(ALL_PROJECTS.length).padStart(2, "0");

  return (
    <div
      className={`${styles.archiveRoot} ${
        !isDark ? styles.archiveRootLight : ""
      }`}
    >
      {/* Atmospheric Square Grid + Soft Radial Vignette (Matches Reference) */}
      <div
        aria-hidden="true"
        className={styles.bgGrid}
        style={{
          backgroundImage: isDark
            ? "linear-gradient(to right, rgba(255,255,255,0.085) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.085) 1px, transparent 1px)"
            : "linear-gradient(to right, rgba(17,17,17,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.09) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          backgroundPosition: "center center",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: isDark
            ? "radial-gradient(ellipse 68% 68% at 50% 50%, rgba(11,11,11,0) 18%, rgba(11,11,11,0.72) 72%, rgba(11,11,11,0.98) 100%)"
            : "radial-gradient(ellipse 68% 68% at 50% 50%, rgba(243,242,238,0) 18%, rgba(243,242,238,0.72) 72%, rgba(243,242,238,0.98) 100%)",
        }}
      />

      {/* Global Top-Right Navbar (Theme Toggler + Menu) */}
      {!activeProject && (
        <Navbar revealed onMenuOpenChange={handleNavbarMenuChange} />
      )}

      {/* Three.js 3D Spiral WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className={`${styles.webglCanvas} ${
          activeProject ? styles.webglCanvasHide : ""
        }`}
      />

      {/* Top-Left Clean "Back" Button */}
      <div
        className={`${styles.homeOverlay} ${
          activeProject ? styles.homeOverlayHide : ""
        }`}
      >
        <nav
          className="fixed top-5 left-5 z-40 sm:top-7 sm:left-10"
          aria-label="Archive navigation"
        >
          <button
            type="button"
            onClick={handleBackToMain}
            className="inline-flex h-[36px] cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-[#FAFAFA] px-4 text-[13px] font-medium tracking-[-0.01em] text-[#111111] shadow-[0_6px_20px_rgba(0,0,0,0.18)] transition-all duration-200 hover:scale-[1.03] hover:bg-white active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
        </nav>
      </div>

      {/* Bottom-Center Clean Thumbnail + Title Hover Pill (Matches Reference) */}
      <div
        className={`${styles.hoverCaption} ${
          hoveredProject && !activeProject ? styles.hoverCaptionVisible : ""
        }`}
        aria-hidden="true"
      >
        {hoveredProject && (
          <div className={styles.hoverCaptionInner}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={hoveredProject.imageSrc || "/project/download.jpg"}
              alt={hoveredProject.title}
              className={styles.hoverThumb}
            />
            <span className={styles.hoverTitle}>{hoveredProject.title}</span>
          </div>
        )}
      </div>

      {/* Simple, Readable Project Process Detail View */}
      <article
        ref={projectViewRef}
        onScroll={handleProjectScroll}
        onWheel={handleProjectWheel}
        className={`${styles.projectView} ${
          isDetailVisible && activeProject ? styles.projectViewActive : ""
        }`}
        aria-label="Project process details"
      >
        {activeProject && (
          <div className={styles.detailPage}>
            {/* Sticky Minimal Top Bar */}
            <header className={`font-mono ${styles.topBar}`}>
              <button
                type="button"
                onClick={closeProjectDetail}
                className={styles.topBarBtn}
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Archive</span>
              </button>

              <span className={styles.topBarCount}>
                {String(activeIdx).padStart(2, "0")} / {totalStr}
              </span>

              <button
                type="button"
                onClick={closeProjectDetail}
                className={styles.topBarBtn}
                aria-label="Close detail"
              >
                <span>Close</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </header>

            {/* Focused Single-Column Readable Container */}
            <div className={styles.contentWrap}>
              {/* 1. Header & Context */}
              <section className={styles.heroBlock}>
                <div className={`font-mono ${styles.eyebrow}`}>
                  <span>{activeProject.category}</span>
                  <span>{activeProject.year}</span>
                </div>

                <h1 className={styles.title}>{activeProject.title}</h1>
                <p className={styles.summary}>{activeProject.summary}</p>

                {/* Role / Scope / Links */}
                <dl className={styles.metaGrid}>
                  <div className={styles.metaCell}>
                    <dt className="font-mono">Role</dt>
                    <dd>{activeProject.role}</dd>
                  </div>
                  <div className={styles.metaCell}>
                    <dt className="font-mono">Scope</dt>
                    <dd>{activeProject.scope}</dd>
                  </div>
                  <div className={styles.metaCell}>
                    <dt className="font-mono">Stack</dt>
                    <dd>{activeProject.stack.join(", ")}</dd>
                  </div>
                </dl>

                {(activeProject.repoUrl || activeProject.liveUrl) && (
                  <div className={styles.linkRow}>
                    {activeProject.liveUrl && (
                      <a
                        href={activeProject.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.primaryLink}
                      >
                        <span>Live Preview</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                    {activeProject.repoUrl && (
                      <a
                        href={activeProject.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.secondaryLink}
                      >
                        <span>Source / GitHub</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )}
              </section>

              {/* 2. Overview — Background & Goal */}
              <section className={styles.sectionBlock}>
                <h2 className={`font-mono ${styles.sectionLabel}`}>
                  01 — Overview
                </h2>
                <p className={styles.prose}>{activeProject.overview}</p>
              </section>

              {/* 3. Key Metrics */}
              {activeProject.metrics.length > 0 && (
                <section className={styles.sectionBlock}>
                  <h2 className={`font-mono ${styles.sectionLabel}`}>
                    02 — Key Highlights
                  </h2>
                  <div className={styles.metricsGrid}>
                    {activeProject.metrics.map((m) => (
                      <div key={m.label} className={styles.metricItem}>
                        <span className={`font-mono ${styles.metricLabel}`}>
                          {m.label}
                        </span>
                        <span className={styles.metricValue}>{m.value}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. Architecture & Build Process */}
              <section className={styles.sectionBlock}>
                <h2 className={`font-mono ${styles.sectionLabel}`}>
                  03 — How It Was Built
                </h2>
                <ol className={styles.processList}>
                  {activeProject.architecture.map((step, idx) => (
                    <li key={idx} className={styles.processRow}>
                      <span className={`font-mono ${styles.processNum}`}>
                        0{idx + 1}
                      </span>
                      <p className={styles.processText}>{step}</p>
                    </li>
                  ))}
                </ol>
              </section>

              {/* 5. Dummy Visual Preview (Ready to Replace with Real Screenshots) */}
              <section className={styles.sectionBlock}>
                <h2 className={`font-mono ${styles.sectionLabel}`}>
                  04 — Visual Preview
                </h2>
                <figure className={styles.previewFigure}>
                  <div className={styles.previewFrame}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeProject.imageSrc || "/project/download.jpg"}
                      alt={`${activeProject.title} preview`}
                      className={styles.previewImg}
                    />
                  </div>
                  <figcaption className={`font-mono ${styles.previewCaption}`}>
                    Dummy preview — {activeProject.slug}
                  </figcaption>
                </figure>
              </section>

              {/* 6. Simple Next Project Bar */}
              <footer className={styles.nextFooter}>
                <button
                  type="button"
                  onClick={triggerNextProject}
                  className={styles.nextBtn}
                >
                  <div className={styles.nextLeft}>
                    <span className={`font-mono ${styles.nextLabel}`}>
                      Next Project ({nextProject.index} / {totalStr})
                    </span>
                    <span className={styles.nextTitle}>
                      {nextProject.title}
                    </span>
                  </div>
                  <ArrowRight
                    className={`h-5 w-5 ${styles.nextArrow}`}
                    aria-hidden="true"
                  />
                </button>
              </footer>
            </div>
          </div>
        )}
      </article>

      {/* Ultra-Thin Scroll Progress Indicator */}
      <div
        className={`${styles.scrollRail} ${
          isDetailVisible && activeProject ? styles.scrollRailVisible : ""
        }`}
        aria-hidden="true"
      >
        <div ref={scrollThumbRef} className={styles.scrollThumb} />
      </div>
    </div>
  );
}
