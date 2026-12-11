"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type gsap from "gsap";
import { useTheme } from "./ThemeProvider";

interface NavigateOptions {
  label?: string;
  skipHomePreloader?: boolean;
}

interface PageTransitionContextValue {
  navigateTo: (href: string, options?: NavigateOptions) => void;
  isTransitioning: boolean;
}

const PageTransitionContext = createContext<PageTransitionContextValue>({
  navigateTo: () => {},
  isTransitioning: false,
});

// 16 filmstrip bars clipped inside the concave anamorphic lens silhouette
const BAR_COUNT = 16;
const BAR_STEP = 38;
const BAR_WIDTH = 28;
const STRIP_START = 500 - ((BAR_COUNT - 1) * BAR_STEP + BAR_WIDTH) / 2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Builds the concave anamorphic viewport portal path:
 * - Desktop (landscape): 1000x600 viewBox, closes horizontally with concave top/bottom lens curves
 * - Mobile  (portrait):  600x1000 viewBox, closes vertically with concave left/right lens curves
 */
function buildPortalPath(p: number, vertical: boolean): string {
  if (vertical) {
    if (p >= 0.995) {
      return "M 300 500 L 300 500 Z";
    }

    const heightP = Math.pow(p, 1.15);
    const widthP = Math.pow(p, 0.9);

    const halfW = lerp(320, 62, widthP);
    const halfH = lerp(520, 0, heightP);

    const x0 = 300 - halfW;
    const x1 = 300 + halfW;
    const y0 = 500 - halfH;
    const y1 = 500 + halfH;

    const curve = Math.sin(p * Math.PI) * 52;

    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} L ${x1.toFixed(1)} ${y0.toFixed(
      1
    )} Q ${(x1 - curve).toFixed(1)} 500 ${x1.toFixed(1)} ${y1.toFixed(
      1
    )} L ${x0.toFixed(1)} ${y1.toFixed(1)} Q ${(x0 + curve).toFixed(
      1
    )} 500 ${x0.toFixed(1)} ${y0.toFixed(1)} Z`;
  }

  if (p >= 0.995) {
    return "M 500 300 L 500 300 Z";
  }

  // Smooth non-linear portal contraction matching the reference lens shutter
  const widthP = Math.pow(p, 1.15);
  const heightP = Math.pow(p, 0.9);

  const halfW = lerp(520, 0, widthP);
  const halfH = lerp(320, 62, heightP);

  const x0 = 500 - halfW;
  const x1 = 500 + halfW;
  const y0 = 300 - halfH;
  const y1 = 300 + halfH;

  // Concave lens pinch peaks cleanly mid-transition (like 00:02 & 00:04 in the video)
  const curve = Math.sin(p * Math.PI) * 52;

  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} Q 500 ${(y0 + curve).toFixed(
    1
  )} ${x1.toFixed(1)} ${y0.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(
    1
  )} Q 500 ${(y1 - curve).toFixed(1)} ${x0.toFixed(1)} ${y1.toFixed(1)} Z`;
}

export function PageTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  // Inverted high-contrast palette:
  // Dark mode  -> light editorial background (#F3F2EE) + dark bars (#111111)
  // Light mode -> cinema black background (#0A0A0A) + white bars (#FAFAFA)
  const shutterBg = isDark ? "#F3F2EE" : "#0A0A0A";
  const barFill = isDark ? "#111111" : "#FAFAFA";
  const crosshairClass = isDark ? "text-[#111111]/55" : "text-white/55";

  const [isActive, setIsActive] = useState(false);
  const [isVertical, setIsVertical] = useState(false);
  const isVerticalRef = useRef(false);

  const portalPathRef = useRef<SVGPathElement | null>(null);
  const filmstripRef = useRef<SVGGElement | null>(null);
  const barsTrackRef = useRef<SVGGElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);

  const phaseRef = useRef<"idle" | "covering" | "waiting" | "revealing">(
    "idle"
  );
  const targetPathnameRef = useRef<string | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const revealDelayTimerRef = useRef<number | null>(null);
  const activeTlRef = useRef<gsap.core.Timeline | null>(null);
  const rollTweenRef = useRef<gsap.core.Tween | null>(null);
  const gsapRef = useRef<typeof gsap | null>(null);

  const loadGsap = useCallback(async () => {
    if (gsapRef.current) return gsapRef.current;
    const mod = await import("gsap");
    gsapRef.current = mod.default;
    return mod.default;
  }, []);

  const clearTimers = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (revealDelayTimerRef.current !== null) {
      window.clearTimeout(revealDelayTimerRef.current);
      revealDelayTimerRef.current = null;
    }
  }, []);

  const stopRoll = useCallback(() => {
    rollTweenRef.current?.kill();
    rollTweenRef.current = null;
  }, []);

  const applyShutterFrame = useCallback(
    (p: number, stripOpacity: number, stripScale: number) => {
      if (portalPathRef.current) {
        portalPathRef.current.setAttribute(
          "d",
          buildPortalPath(p, isVerticalRef.current)
        );
      }

      if (filmstripRef.current) {
        filmstripRef.current.style.opacity = stripOpacity.toFixed(3);
        filmstripRef.current.style.transform = `scale(${stripScale.toFixed(
          4
        )})`;
      }
    },
    []
  );

  const runReveal = useCallback(async () => {
    if (phaseRef.current === "revealing" || phaseRef.current === "idle") return;
    phaseRef.current = "revealing";
    clearTimers();
    activeTlRef.current?.kill();
    stopRoll();

    const gsap = await loadGsap();
    const state = { p: 1, stripOpacity: 1, stripScale: 1 };

    const tl = gsap.timeline({
      onUpdate: () => {
        applyShutterFrame(state.p, state.stripOpacity, state.stripScale);
      },
      onComplete: () => {
        phaseRef.current = "idle";
        targetPathnameRef.current = null;
        setIsActive(false);
      },
    });

    if (hudRef.current) {
      tl.to(
        hudRef.current,
        {
          opacity: 0,
          duration: 0.22,
          ease: "power2.in",
        },
        0
      );
    }

    // Curved filmstrip fades out cleanly first, then the concave portal opens over the NEW page
    tl.to(
      state,
      {
        stripScale: 1.32,
        stripOpacity: 0,
        duration: 0.24,
        ease: "power3.in",
      },
      0
    ).to(
      state,
      {
        p: 0,
        duration: 0.58,
        ease: "power4.inOut",
      },
      0.18
    );

    activeTlRef.current = tl;
  }, [applyShutterFrame, clearTimers, loadGsap, stopRoll]);

  // Trigger reveal once the destination pathname has mounted
  useEffect(() => {
    if (phaseRef.current !== "waiting") return;
    if (targetPathnameRef.current && pathname === targetPathnameRef.current) {
      clearTimers();
      // Brief hold so WebGL canvas or /#projects hash scroll settles behind the closed shutter
      revealDelayTimerRef.current = window.setTimeout(() => {
        runReveal();
      }, 240);
    }
  }, [pathname, clearTimers, runReveal]);

  useEffect(() => {
    return () => {
      clearTimers();
      activeTlRef.current?.kill();
      stopRoll();
    };
  }, [clearTimers, stopRoll]);

  const navigateTo = useCallback(
    (href: string, options?: NavigateOptions) => {
      if (typeof window === "undefined") return;

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      const cleanTargetPath = href.split("#")[0].split("?")[0] || "/";

      if (options?.skipHomePreloader) {
        try {
          sessionStorage.setItem("skip_home_preloader", "1");
        } catch {
          // Ignore storage errors
        }
      }

      if (prefersReducedMotion) {
        router.push(href);
        return;
      }

      if (phaseRef.current !== "idle") return;

      const verticalMode =
        window.innerWidth < 768 || window.innerHeight > window.innerWidth;
      isVerticalRef.current = verticalMode;
      setIsVertical(verticalMode);

      phaseRef.current = "covering";
      targetPathnameRef.current = cleanTargetPath;
      setIsActive(true);
      router.prefetch(href);

      loadGsap().then((gsap) => {
        requestAnimationFrame(() => {
          activeTlRef.current?.kill();
          stopRoll();

          const state = { p: 0, stripOpacity: 0, stripScale: 1.38 };
          applyShutterFrame(0, 0, 1.38);

          if (barsTrackRef.current) {
            gsap.set(barsTrackRef.current, { x: 0, y: 0 });
          }
          if (hudRef.current) {
            gsap.set(hudRef.current, { opacity: 0 });
          }

          const tl = gsap.timeline({
            onUpdate: () => {
              applyShutterFrame(state.p, state.stripOpacity, state.stripScale);
            },
            onComplete: () => {
              phaseRef.current = "waiting";

              // Subtle filmstrip roll while destination page prepares (vertical on mobile, horizontal on desktop)
              if (barsTrackRef.current) {
                rollTweenRef.current = gsap.to(
                  barsTrackRef.current,
                  verticalMode
                    ? {
                        y: -BAR_STEP,
                        duration: 0.75,
                        ease: "none",
                        repeat: -1,
                      }
                    : {
                        x: -BAR_STEP,
                        duration: 0.75,
                        ease: "none",
                        repeat: -1,
                      }
                );
              }

              router.push(href);

              const maxWait = cleanTargetPath === pathname ? 260 : 8000;
              fallbackTimerRef.current = window.setTimeout(() => {
                runReveal();
              }, maxWait);
            },
          });

          // 1. Concave panoramic shutter closes inward
          tl.to(
            state,
            {
              p: 1,
              duration: 0.56,
              ease: "power4.inOut",
            },
            0
          )
            // 2. Curved filmstrip contracts cleanly into center focus
            .to(
              state,
              {
                stripOpacity: 1,
                stripScale: 1,
                duration: 0.36,
                ease: "power3.out",
              },
              0.24
            );

          if (hudRef.current) {
            tl.to(
              hudRef.current,
              {
                opacity: 1,
                duration: 0.28,
                ease: "power2.out",
              },
              0.22
            );
          }

          activeTlRef.current = tl;
        });
      });
    },
    [applyShutterFrame, loadGsap, pathname, router, runReveal, stopRoll]
  );

  return (
    <PageTransitionContext.Provider
      value={{ navigateTo, isTransitioning: isActive }}
    >
      {children}

      {/* Conditionally mount Curved Panoramic Shutter ONLY during active transitions (zero idle DOM) */}
      {isActive && (
        <div
          aria-hidden="true"
          className="pointer-events-auto fixed inset-0 z-[120] overflow-hidden"
        >
        <svg
          viewBox={isVertical ? "0 0 600 1000" : "0 0 1000 600"}
          preserveAspectRatio="none"
          className="h-full w-full block"
        >
          <defs>
            {/* Portal mask: white = opaque shutter frame, black = live webpage portal */}
            <mask id="anamorphic-portal-mask">
              <rect
                x="0"
                y="0"
                width={isVertical ? 600 : 1000}
                height={isVertical ? 1000 : 600}
                fill="white"
              />
              <path
                ref={portalPathRef}
                d={
                  isVertical
                    ? "M -20 -20 L 620 -20 L 620 1020 L -20 1020 Z"
                    : "M -20 -20 L 1020 -20 L 1020 620 L -20 620 Z"
                }
                fill="black"
              />
            </mask>

            {/* Concave anamorphic lens silhouette clipping the filmstrip bars */}
            <clipPath id="anamorphic-lens-clip">
              <path
                d={
                  isVertical
                    ? "M 190 228 L 410 228 Q 358 500 410 772 L 190 772 Q 242 500 190 228 Z"
                    : "M 228 190 Q 500 242 772 190 L 772 410 Q 500 358 228 410 Z"
                }
              />
            </clipPath>
          </defs>

          {/* Shutter Frame with Concave Portal Cutout */}
          <rect
            x="0"
            y="0"
            width={isVertical ? 600 : 1000}
            height={isVertical ? 1000 : 600}
            fill={shutterBg}
            mask="url(#anamorphic-portal-mask)"
          />

          {/* Center Curved Panoramic Filmstrip (Vertical on mobile, Horizontal on desktop) */}
          <g
            ref={filmstripRef}
            style={{
              transformOrigin: isVertical ? "300px 500px" : "500px 300px",
              opacity: 0,
            }}
          >
            <g clipPath="url(#anamorphic-lens-clip)">
              <g ref={barsTrackRef}>
                {Array.from({ length: BAR_COUNT + 2 }).map((_, i) =>
                  isVertical ? (
                    <rect
                      key={i}
                      x="175"
                      y={STRIP_START + i * BAR_STEP}
                      width="250"
                      height={BAR_WIDTH}
                      rx="2"
                      fill={barFill}
                    />
                  ) : (
                    <rect
                      key={i}
                      x={STRIP_START + i * BAR_STEP}
                      y="175"
                      width={BAR_WIDTH}
                      height="250"
                      rx="2"
                      fill={barFill}
                    />
                  )
                )}
              </g>
            </g>
          </g>
        </svg>

        {/* Registration Crosshairs (+) at 4 Corners */}
        <div
          ref={hudRef}
          className="pointer-events-none absolute inset-0 opacity-0"
        >
          <span
            className={`absolute top-4 left-4 font-mono text-[13px] leading-none sm:top-6 sm:left-6 ${crosshairClass}`}
          >
            +
          </span>
          <span
            className={`absolute top-4 right-4 font-mono text-[13px] leading-none sm:top-6 sm:right-6 ${crosshairClass}`}
          >
            +
          </span>
          <span
            className={`absolute bottom-4 left-4 font-mono text-[13px] leading-none sm:bottom-6 sm:left-6 ${crosshairClass}`}
          >
            +
          </span>
          <span
            className={`absolute right-4 bottom-4 font-mono text-[13px] leading-none sm:right-6 sm:bottom-6 ${crosshairClass}`}
          >
            +
          </span>
        </div>
      </div>
      )}
    </PageTransitionContext.Provider>
  );
}

export function usePageTransition() {
  return useContext(PageTransitionContext);
}
