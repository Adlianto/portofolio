"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type Hls from "hls.js";
import {
  SPIRAL_PROJECTS,
  getMuxHlsUrl,
  getMuxPoster,
  getMuxThumb,
  getNextSpiralProject,
  type SpiralProject,
} from "@/lib/spiral-projects";
import Navbar from "@/components/ui/Navbar";
import { useTheme } from "@/components/ui/ThemeProvider";
import { usePageTransition } from "@/components/ui/PageTransitionProvider";
import { SpiralExperience } from "./SpiralExperience";
import styles from "./ArchiveExperience.module.css";

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function WiggleText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const lettersRef = useRef<(HTMLSpanElement | null)[]>([]);

  const triggerWiggle = useCallback(() => {
    lettersRef.current.forEach((el, idx) => {
      if (!el) return;
      const rot = (Math.random() * 24 - 12).toFixed(1);
      const sc = (1.12 + Math.random() * 0.22).toFixed(2);
      window.setTimeout(() => {
        if (el) el.style.transform = `rotate(${rot}deg) scale(${sc})`;
      }, idx * 18);
      window.setTimeout(() => {
        if (el) el.style.transform = "rotate(0deg) scale(1)";
      }, 180 + idx * 18);
    });
  }, []);

  return (
    <span
      className={className}
      onMouseEnter={triggerWiggle}
      style={{ display: "inline-flex" }}
    >
      {text.split("").map((ch, idx) => (
        <span
          key={idx}
          ref={(el) => {
            lettersRef.current[idx] = el;
          }}
          className={styles.letter}
        >
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </span>
  );
}

interface PlayerState {
  open: boolean;
  playbackId: string;
  posterUrl: string;
  startTime: number;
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
  const cursorTagWrapRef = useRef<HTMLDivElement | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const progressThumbsRef = useRef<HTMLDivElement | null>(null);
  const progressOverlayRef = useRef<HTMLDivElement | null>(null);

  const [hoveredProject, setHoveredProject] = useState<SpiralProject | null>(
    null
  );
  const [activeProject, setActiveProject] = useState<SpiralProject | null>(
    null
  );
  const [isProjectSheetVisible, setIsProjectSheetVisible] = useState(false);

  const [cursorTag, setCursorTag] = useState<{
    visible: boolean;
    label: string;
  }>({ visible: false, label: "close" });

  const [playerState, setPlayerState] = useState<PlayerState>({
    open: false,
    playbackId: "",
    posterUrl: "",
    startTime: 0,
  });
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [thumbTimes, setThumbTimes] = useState<number[]>([3, 8, 14, 20]);

  const activeProjectRef = useRef<SpiralProject | null>(null);
  const playerOpenRef = useRef(false);
  const overscrollAccRef = useRef(0);
  const overscrollTimerRef = useRef<number | null>(null);
  const transitioningProjectRef = useRef(false);

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);

  useEffect(() => {
    playerOpenRef.current = playerState.open;
  }, [playerState.open]);

  const nextProject = useMemo(() => {
    if (!activeProject) return SPIRAL_PROJECTS[0];
    return getNextSpiralProject(activeProject.slug);
  }, [activeProject]);

  const openProjectDetail = useCallback((project: SpiralProject) => {
    overscrollAccRef.current = 0;
    transitioningProjectRef.current = false;
    setHoveredProject(null);
    setActiveProject(project);

    requestAnimationFrame(() => {
      if (projectViewRef.current) {
        projectViewRef.current.scrollTop = 0;
      }
      if (scrollThumbRef.current) {
        scrollThumbRef.current.style.transform = "scaleY(0.140)";
      }
      setIsProjectSheetVisible(true);
    });

    window.setTimeout(() => {
      if (activeProjectRef.current?.slug === project.slug) {
        spiralRef.current?.pause();
      }
    }, 450);
  }, []);

  const closeProjectDetail = useCallback(() => {
    setCursorTag((prev) => ({ ...prev, visible: false }));
    setIsProjectSheetVisible(false);

    window.setTimeout(() => {
      setActiveProject(null);
      spiralRef.current?.revealProjects();
    }, 280);
  }, []);

  // Initialize WebGL 3D Spiral & cleanup safely on unmount (Strict Mode safe)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const experience = new SpiralExperience(canvas, SPIRAL_PROJECTS, {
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

  // Smooth mint-green cursor tag RAF loop (runs ONLY while detail sheet or video player is active)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!activeProject && !playerState.open) return;

    const tagPos = { x: -200, y: -200 };
    const tagTarget = { x: -200, y: -200 };
    let rafId = 0;

    const onMouseMove = (e: MouseEvent) => {
      tagTarget.x = e.clientX;
      tagTarget.y = e.clientY;
    };

    const tick = () => {
      tagPos.x = lerp(tagPos.x, tagTarget.x, 0.14);
      tagPos.y = lerp(tagPos.y, tagTarget.y, 0.14);
      if (cursorTagWrapRef.current) {
        cursorTagWrapRef.current.style.transform = `translate3d(${tagPos.x}px, ${tagPos.y}px, 0) translate(-50%, -140%)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      cancelAnimationFrame(rafId);
    };
  }, [activeProject, playerState.open]);

  // HLS Video Player lifecycle
  const closeVideoPlayer = useCallback(() => {
    if (!playerOpenRef.current) return;
    setCursorTag((prev) => ({ ...prev, visible: false }));
    setPlayerState((prev) => ({ ...prev, open: false }));

    const video = videoRef.current;
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  }, []);

  const openVideoPlayer = useCallback(
    (playbackId: string, posterUrl: string, startTime = 0) => {
      setThumbTimes([3, 8, 14, 20]);
      setIsVideoMuted(false);
      setIsVideoPlaying(true);
      if (progressOverlayRef.current) {
        progressOverlayRef.current.style.transform = "scaleX(1)";
      }
      setPlayerState({
        open: true,
        playbackId,
        posterUrl,
        startTime,
      });
      setCursorTag({ visible: true, label: "close" });
    },
    []
  );

  useEffect(() => {
    if (!playerState.open || !playerState.playbackId) return;
    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    video.poster = playerState.posterUrl;
    video.volume = 0.7;
    video.muted = false;

    const hlsUrl = getMuxHlsUrl(playerState.playbackId);
    const isAppleNative =
      Boolean(video.canPlayType("application/vnd.apple.mpegurl")) &&
      typeof navigator !== "undefined" &&
      Boolean(navigator.vendor?.includes("Apple"));

    let cancelled = false;

    const attachStream = async () => {
      if (isAppleNative) {
        video.src = hlsUrl;
        const onLoadedMeta = () => {
          if (cancelled) return;
          if (playerState.startTime > 0) {
            video.currentTime = playerState.startTime;
          }
          video.play().catch(() => {});
        };
        video.addEventListener("loadedmetadata", onLoadedMeta, { once: true });
        return;
      }

      const { default: HlsCtor } = await import("hls.js");
      if (cancelled) return;

      if (HlsCtor.isSupported()) {
        const hls = new HlsCtor({
          startLevel: -1,
          abrEwmaDefaultEstimate: 5e6,
          maxBufferLength: 30,
        });
        hls.loadSource(hlsUrl);
        hls.attachMedia(video);
        hls.on(HlsCtor.Events.MANIFEST_PARSED, () => {
          if (cancelled) return;
          if (playerState.startTime > 0) {
            video.currentTime = playerState.startTime;
          }
          video.play().catch(() => {
            video.muted = true;
            setIsVideoMuted(true);
            video.play().catch(() => {});
          });
        });
        hlsRef.current = hls;
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = hlsUrl;
        video.addEventListener(
          "loadedmetadata",
          () => {
            if (cancelled) return;
            if (playerState.startTime > 0) {
              video.currentTime = playerState.startTime;
            }
            video.play().catch(() => {});
          },
          { once: true }
        );
      }
    };

    void attachStream();

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [
    playerState.open,
    playerState.playbackId,
    playerState.posterUrl,
    playerState.startTime,
  ]);

  // Escape key handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (playerOpenRef.current) {
        closeVideoPlayer();
      } else if (activeProjectRef.current) {
        closeProjectDetail();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeProjectDetail, closeVideoPlayer]);

  // Trigger transition to next project in detail view
  const triggerNextProject = useCallback(() => {
    if (transitioningProjectRef.current || !activeProjectRef.current) return;
    transitioningProjectRef.current = true;
    const upcoming = getNextSpiralProject(activeProjectRef.current.slug);
    setIsProjectSheetVisible(false);

    window.setTimeout(() => {
      openProjectDetail(upcoming);
    }, 280);
  }, [openProjectDetail]);

  const handleProjectScroll = useCallback(() => {
    const el = projectViewRef.current;
    const thumb = scrollThumbRef.current;
    if (!el || !thumb) return;
    const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    const ratio = Math.min(1, Math.max(0, el.scrollTop / maxScroll));
    const scale = 0.14 + ratio * 0.86;
    thumb.style.transform = `scaleY(${scale.toFixed(3)})`;
  }, []);

  const handleProjectWheel = useCallback(
    (e: React.WheelEvent<HTMLElement>) => {
      if (!activeProjectRef.current || playerOpenRef.current) return;
      const el = projectViewRef.current;
      if (!el) return;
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

  // Sync Dark/Light theme with WebGL Spiral renderer & shader vignette
  useEffect(() => {
    isDarkRef.current = isDark;
    spiralRef.current?.setTheme(isDark);
  }, [isDark]);

  const handleNavbarMenuChange = useCallback((open: boolean) => {
    spiralRef.current?.setMenuOpened(open);
  }, []);

  // Top-left "back •" button handler -> smooth transition directly to Projects section on main page
  const handleBackToMain = useCallback(() => {
    navigateTo("/#projects", {
      label: "Selected Works",
      skipHomePreloader: true,
    });
  }, [navigateTo]);

  const handleToggleVideoPlay = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      const video = videoRef.current;
      if (!video) return;
      if (video.paused) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    },
    []
  );

  const handleToggleVideoMute = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      const video = videoRef.current;
      if (!video) return;
      video.muted = !video.muted;
      setIsVideoMuted(video.muted);
    },
    []
  );

  const handleSeekTimeline = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation();
      const video = videoRef.current;
      const bar = progressThumbsRef.current;
      if (!video || !video.duration || !bar) return;
      const rect = bar.getBoundingClientRect();
      const ratio = Math.min(
        1,
        Math.max(0, (e.clientX - rect.left) / rect.width)
      );
      video.currentTime = ratio * video.duration;
      if (progressOverlayRef.current) {
        progressOverlayRef.current.style.transform = `scaleX(${(
          1 - ratio
        ).toFixed(4)})`;
      }
    },
    []
  );

  const activePosterUrl = activeProject
    ? getMuxPoster(
        activeProject.playbackId,
        activeProject.thumbTime,
        1600,
        900
      )
    : "";

  return (
    <div
      className={`${styles.archiveRoot} ${
        !isDark ? styles.archiveRootLight : ""
      }`}
    >
      {/* 1. Lightweight CSS Square Grid + Radial Vignette (replaces heavy SVG feGaussianBlur) */}
      <div
        aria-hidden="true"
        className={styles.bgGrid}
        style={{
          backgroundImage: isDark
            ? "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)"
            : "linear-gradient(to right, rgba(17,17,17,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,17,17,0.09) 1px, transparent 1px)",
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

      {/* Top-Right Global Navbar (Theme Toggler + Menu) */}
      {!activeProject && (
        <Navbar revealed onMenuOpenChange={handleNavbarMenuChange} />
      )}

      {/* 2. Three.js 3D Spiral WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className={`${styles.webglCanvas} ${
          activeProject ? styles.webglCanvasHide : ""
        }`}
      />

      {/* 3. Fixed Overlay: Top-Left "back •" Pill (matched in size & alignment to Navbar Menu) */}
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
            className="inline-flex h-[36px] cursor-pointer items-center gap-2.5 rounded-full border border-black/10 bg-[#FAFAFA] px-4 text-[13.5px] font-medium tracking-[-0.01em] text-[#111111] shadow-[0_6px_20px_rgba(0,0,0,0.22)] transition-all duration-200 hover:scale-[1.03] hover:bg-white active:scale-95"
          >
            <WiggleText text="back" className={styles.backBtnText} />
            <span
              aria-hidden="true"
              className="h-[5px] w-[5px] shrink-0 rounded-full bg-[#111111]"
            />
          </button>
        </nav>
      </div>

      {/* 4. Bottom-Center Floating Hover Pill */}
      <div
        className={`${styles.projectHoverPill} ${
          hoveredProject && !activeProject ? styles.projectHoverPillVisible : ""
        }`}
        aria-hidden="true"
      >
        <div className={styles.pillInner}>
          {hoveredProject && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getMuxThumb(
                  hoveredProject.playbackId,
                  hoveredProject.thumbTime,
                  128
                )}
                alt={hoveredProject.title}
              />
              <h4>{hoveredProject.title}</h4>
            </>
          )}
        </div>
      </div>

      {/* 5. Project Detail View (White Sheet + Staggered Gallery + Next Up) */}
      <article
        ref={projectViewRef}
        onScroll={handleProjectScroll}
        onWheel={handleProjectWheel}
        className={`${styles.projectView} ${
          isProjectSheetVisible && activeProject ? styles.projectViewActive : ""
        }`}
        aria-label="Project details"
      >
        {activeProject && (
          <>
            <div className={styles.projectSheet}>
              <div
                className={styles.projectHero}
                onClick={() => {
                  openVideoPlayer(activeProject.playbackId, activePosterUrl);
                }}
                onMouseEnter={() => {
                  if (!playerState.open) {
                    setCursorTag({ visible: true, label: "watch film" });
                  }
                }}
                onMouseLeave={() => {
                  if (!playerState.open) {
                    setCursorTag((prev) => ({ ...prev, visible: false }));
                  }
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className={styles.projectHeroMedia}
                  src={activePosterUrl}
                  alt={activeProject.title}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeProjectDetail();
                  }}
                  onMouseEnter={() =>
                    setCursorTag((prev) => ({ ...prev, visible: false }))
                  }
                  onMouseLeave={() => {
                    if (!playerState.open) {
                      setCursorTag({ visible: true, label: "watch film" });
                    }
                  }}
                  className={styles.projectCloseBtn}
                  aria-label="Close project"
                >
                  <svg width="12" height="12" viewBox="0 0 10 10" fill="none">
                    <path
                      d="M9.73089 1.08866C9.82464 1.18241 9.82464 1.3344 9.73089 1.42815L6.42822 4.73082C6.33447 4.82457 6.33447 4.97656 6.42822 5.07031L9.73089 8.37298C9.82464 8.46673 9.82464 8.61872 9.73089 8.71247L8.71254 9.73082C8.61879 9.82457 8.4668 9.82457 8.37305 9.73082L5.07038 6.42815C4.97663 6.3344 4.82464 6.3344 4.73089 6.42815L1.42822 9.73082C1.33447 9.82457 1.18248 9.82457 1.08873 9.73082L0.0703806 8.71247C-0.0233686 8.61872 -0.0233686 8.46673 0.0703806 8.37298L3.37305 5.07031C3.4668 4.97656 3.4668 4.82457 3.37305 4.73082L0.0703806 1.42815C-0.0233686 1.3344 -0.0233686 1.18241 0.0703806 1.08866L1.08873 0.070312C1.18248 -0.0234372 1.33447 -0.0234372 1.42822 0.070312L4.73089 3.37298C4.82464 3.46673 4.97663 3.46673 5.07038 3.37298L8.37305 0.070312C8.4668 -0.0234372 8.61879 -0.0234372 8.71254 0.070312L9.73089 1.08866Z"
                      fill="currentColor"
                    />
                  </svg>
                </button>
                <div className={styles.projectHeroPlayHint}>
                  <span className={styles.pulseDot} />
                  <span>click to watch film</span>
                </div>
              </div>

              <div className={styles.projectIntro}>
                <div className={styles.projectTitleCol}>
                  <h1 className={styles.projectTitle}>{activeProject.title}</h1>
                  <span className={styles.projectYearTag}>
                    {activeProject.year}
                  </span>
                </div>
                <div className={styles.projectDescCol}>
                  <p className={styles.projectDescription}>
                    {activeProject.shortDescription}
                  </p>
                  <div className={styles.projectCtaGroup}>
                    {activeProject.behanceUrl && (
                      <a
                        href={activeProject.behanceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.solidButton} ${styles.solidButtonDark}`}
                      >
                        <WiggleText text="see the case" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        openVideoPlayer(
                          activeProject.playbackId,
                          activePosterUrl
                        );
                      }}
                      className={`${styles.solidButton} ${
                        activeProject.behanceUrl
                          ? styles.solidButtonOutlineDark
                          : styles.solidButtonDark
                      }`}
                    >
                      <WiggleText text="watch film" />
                    </button>
                  </div>
                </div>
              </div>

              <div className={styles.projectGallery}>
                {activeProject.styleframeTimes.map((timeSec, idx) => {
                  const alignClass =
                    idx % 2 === 0 ? styles.alignLeft : styles.alignRight;
                  const frameUrl = getMuxPoster(
                    activeProject.playbackId,
                    timeSec,
                    1280,
                    720
                  );
                  return (
                    <div
                      key={`${activeProject.slug}-frame-${timeSec}`}
                      className={`${styles.styleframeRow} ${alignClass}`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          openVideoPlayer(
                            activeProject.playbackId,
                            activePosterUrl,
                            timeSec
                          );
                        }}
                        className={styles.styleframeCard}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={frameUrl}
                          alt={`${activeProject.title} — styleframe ${idx + 1}`}
                          loading="lazy"
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <footer className={styles.projectNextSection}>
              <button
                type="button"
                onClick={closeProjectDetail}
                className={styles.backHomeLink}
              >
                back to archive
              </button>

              <button
                type="button"
                onClick={triggerNextProject}
                className={styles.nextProjectStage}
              >
                <div className={styles.nextCardWrap}>
                  <div className={styles.nextCardMediaBox}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getMuxPoster(
                        nextProject.playbackId,
                        nextProject.thumbTime,
                        1280,
                        720
                      )}
                      alt={nextProject.title}
                    />
                  </div>
                  <span className={styles.badgeNextUp}>next up...</span>
                  <span className={styles.badgeKeepScrolling}>
                    keep scrolling !
                  </span>
                </div>
                <h2 className={styles.nextProjectTitle}>{nextProject.title}</h2>
              </button>

              <div style={{ height: "24px" }} />
            </footer>
          </>
        )}
      </article>

      {/* Right-Edge Vertical Scroll Progress Rail */}
      <div
        className={`${styles.nextScrollRail} ${
          isProjectSheetVisible && activeProject
            ? styles.nextScrollRailVisible
            : ""
        }`}
        aria-hidden="true"
      >
        <div ref={scrollThumbRef} className={styles.nextScrollThumb} />
      </div>

      {/* 6. Fullscreen HLS Mux Video Player */}
      <div
        className={`${styles.playerWrapper} ${
          playerState.open ? styles.playerWrapperActive : ""
        }`}
        style={
          playerState.posterUrl
            ? { backgroundImage: `url("${playerState.posterUrl}")` }
            : undefined
        }
        role="dialog"
        aria-modal="true"
        aria-label="Video player"
      >
        <div
          className={styles.videoContainer}
          onClick={closeVideoPlayer}
          onMouseEnter={() => {
            if (playerState.open) {
              setCursorTag({ visible: true, label: "close" });
            }
          }}
          onMouseLeave={() => {
            if (playerState.open) {
              setCursorTag((prev) => ({ ...prev, visible: false }));
            }
          }}
        >
          <video
            ref={videoRef}
            className={styles.videoElement}
            playsInline
            loop
            disablePictureInPicture
            onPlay={() => setIsVideoPlaying(true)}
            onPause={() => setIsVideoPlaying(false)}
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (dur && Number.isFinite(dur)) {
                setThumbTimes([0.2, 0.4, 0.6, 0.8].map((p) => p * dur));
              }
            }}
            onTimeUpdate={(e) => {
              const dur = e.currentTarget.duration;
              if (!dur || !progressOverlayRef.current) return;
              const ratio = Math.min(
                1,
                Math.max(0, e.currentTarget.currentTime / dur)
              );
              progressOverlayRef.current.style.transform = `scaleX(${(
                1 - ratio
              ).toFixed(4)})`;
            }}
          />
        </div>

        <button
          type="button"
          onClick={closeVideoPlayer}
          className={styles.mobileClose}
          aria-label="Close video player"
        >
          <svg width="12" height="12" viewBox="0 0 10 10" fill="none">
            <path
              d="M9.73089 1.08866C9.82464 1.18241 9.82464 1.3344 9.73089 1.42815L6.42822 4.73082C6.33447 4.82457 6.33447 4.97656 6.42822 5.07031L9.73089 8.37298C9.82464 8.46673 9.82464 8.61872 9.73089 8.71247L8.71254 9.73082C8.61879 9.82457 8.4668 9.82457 8.37305 9.73082L5.07038 6.42815C4.97663 6.3344 4.82464 6.3344 4.73089 6.42815L1.42822 9.73082C1.33447 9.82457 1.18248 9.82457 1.08873 9.73082L0.0703806 8.71247C-0.0233686 8.61872 -0.0233686 8.46673 0.0703806 8.37298L3.37305 5.07031C3.4668 4.97656 3.4668 4.82457 3.37305 4.73082L0.0703806 1.42815C-0.0233686 1.3344 -0.0233686 1.18241 0.0703806 1.08866L1.08873 0.070312C1.18248 -0.0234372 1.33447 -0.0234372 1.42822 0.070312L4.73089 3.37298C4.82464 3.46673 4.97663 3.46673 5.07038 3.37298L8.37305 0.070312C8.4668 -0.0234372 8.61879 -0.0234372 8.71254 0.070312L9.73089 1.08866Z"
              fill="currentColor"
            />
          </svg>
        </button>

        <div className={styles.videoControls}>
          <div className={styles.videoControlsInner}>
            <button
              type="button"
              onClick={handleToggleVideoPlay}
              className={styles.ctrlBtn}
              aria-label={isVideoPlaying ? "Pause" : "Play"}
            >
              <div className={styles.ctrlBtnBg} />
              {!isVideoPlaying ? (
                <svg width="12" height="14" viewBox="0 0 12 14" fill="none">
                  <path
                    d="M1 1.5L11 7L1 12.5V1.5Z"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg width="12" height="14" viewBox="0 0 12 14" fill="none">
                  <rect
                    x="1.5"
                    y="1.5"
                    width="3"
                    height="11"
                    rx="1"
                    fill="currentColor"
                  />
                  <rect
                    x="7.5"
                    y="1.5"
                    width="3"
                    height="11"
                    rx="1"
                    fill="currentColor"
                  />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleVideoMute}
              className={styles.ctrlBtn}
              aria-label={isVideoMuted ? "Unmute" : "Mute"}
            >
              <div className={styles.ctrlBtnBg} />
              {!isVideoMuted ? (
                <svg width="15" height="13" viewBox="0 0 16 14" fill="none">
                  <path
                    d="M7.33333 2L4 4.66667H1.33333V9.33333H4L7.33333 12V2Z"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M10.36 4.64C10.985 5.265 11.336 6.113 11.336 6.997C11.336 7.88 10.985 8.728 10.36 9.353"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg width="15" height="13" viewBox="0 0 16 14" fill="none">
                  <path
                    d="M7.33333 2L4 4.66667H1.33333V9.33333H4L7.33333 12V2Z"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M14 5L10.5 8.5M10.5 5L14 8.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </button>

            <div
              ref={progressThumbsRef}
              onClick={handleSeekTimeline}
              className={styles.progressThumbs}
              role="slider"
              aria-label="Seek timeline"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={0}
              tabIndex={0}
            >
              {thumbTimes.map((t, idx) => (
                <div key={idx} className={styles.thumb}>
                  {playerState.playbackId && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={`https://image.mux.com/${
                        playerState.playbackId
                      }/thumbnail.webp?width=200&height=112&fit_mode=smartcrop&time=${Math.floor(
                        t
                      )}`}
                      alt=""
                    />
                  )}
                </div>
              ))}
              <div ref={progressOverlayRef} className={styles.progressOverlay} />
            </div>
          </div>
        </div>
      </div>

      {/* 7. Mint-Green Floating Cursor Tag ("close" / "watch film") */}
      <div
        ref={cursorTagWrapRef}
        className={styles.cursorWrapper}
        aria-hidden="true"
      >
        <div
          className={`${styles.cursorTag} ${
            cursorTag.visible ? styles.cursorTagVisible : ""
          }`}
        >
          {cursorTag.label}
        </div>
      </div>
    </div>
  );
}
