"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import Navbar from "../ui/Navbar";
import StepCurtainPreloader from "../ui/StepCurtainPreloader";
import PilotHalftoneStage from "../ui/PilotHalftoneStage";
import { useTheme } from "../ui/ThemeProvider";
import { InteractiveVerticalMarquee } from "../ui/InteractiveVerticalMarquee";
import { scrollToSection } from "@/lib/scroll";

gsap.registerPlugin(ScrollTrigger);

export default function HeroSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [isCurtainActive, setIsCurtainActive] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [sequenceId, setSequenceId] = useState(0);

  const sectionRef = useRef<HTMLElement | null>(null);

  // Pointer parallax refs (inner layers)
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const marqueeWrapperRef = useRef<HTMLDivElement | null>(null);

  // GSAP scroll parallax refs (outer layers)
  const dotGridParallaxRef = useRef<HTMLDivElement | null>(null);
  const marqueeParallaxRef = useRef<HTMLDivElement | null>(null);
  const stageParallaxRef = useRef<HTMLDivElement | null>(null);
  const copyParallaxRef = useRef<HTMLDivElement | null>(null);

  // GSAP entrance refs
  const marqueeFadeRef = useRef<HTMLDivElement | null>(null);
  const h1Ref = useRef<HTMLHeadingElement | null>(null);
  const subRef = useRef<HTMLParagraphElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  const rectRef = useRef({ left: 0, top: 0, width: 1, height: 1 });
  const pointerRafRef = useRef(0);

  // Skip preloader ONLY on one-shot in-app return from /archive (via skip_home_preloader flag),
  // so fresh visits and F5 reloads always play StepCurtainPreloader normally.
  useEffect(() => {
    let skipFlag = false;
    try {
      skipFlag = sessionStorage.getItem("skip_home_preloader") === "1";
      if (skipFlag) {
        sessionStorage.removeItem("skip_home_preloader");
      }
    } catch {
      // Ignore storage errors
    }

    if (!skipFlag) return;

    const hash = window.location.hash;

    const rafId = requestAnimationFrame(() => {
      setIsCurtainActive(false);
      setRevealed(true);
    });

    let scrollTimer: number | null = null;
    if (hash) {
      scrollTimer = window.setTimeout(() => {
        const target = document.querySelector<HTMLElement>(hash);
        if (target) {
          target.scrollIntoView({
            behavior: "instant" as ScrollBehavior,
            block: "start",
          });
          ScrollTrigger.refresh();
        }
      }, 90);
    }

    return () => {
      cancelAnimationFrame(rafId);
      if (scrollTimer) window.clearTimeout(scrollTimer);
    };
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const applyDimensions = (w: number, h: number) => {
      rectRef.current = {
        left: 0,
        top: 0,
        width: w || window.innerWidth,
        height: h || window.innerHeight,
      };

      const width = rectRef.current.width;
      const height = rectRef.current.height;
      const scale = Math.max(width / 1920, height / 1196);
      const virtW = 1920 * scale;
      const virtH = 1196 * scale;
      const offX = (width - virtW) * 0.5;
      const offY = (height - virtH) * 0.5;
      const pitch = 34 * scale;
      const posX = (((offX + (272 + 4.25) * scale) % pitch) + pitch) % pitch;
      const posY = (((offY + (64 + 4.25) * scale) % pitch) + pitch) % pitch;

      if (dotGridParallaxRef.current) {
        dotGridParallaxRef.current.style.backgroundSize = `${pitch.toFixed(2)}px ${pitch.toFixed(2)}px`;
        dotGridParallaxRef.current.style.backgroundPosition = `${posX.toFixed(2)}px ${posY.toFixed(2)}px`;
      }
    };

    // Use ResizeObserver contentRect (eliminates synchronous forced reflow on mount!)
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        applyDimensions(rect.width, rect.height);
      }
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (pointerRafRef.current) cancelAnimationFrame(pointerRafRef.current);
    };
  }, []);

  // Coordinated GSAP Entrance Timeline triggered by onRevealStart
  useEffect(() => {
    if (!revealed) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const targets = [
      h1Ref.current,
      subRef.current,
      ctaRef.current,
      marqueeFadeRef.current,
    ].filter(Boolean);

    if (prefersReducedMotion) {
      gsap.set(targets, { opacity: 1, y: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      if (h1Ref.current) {
        tl.fromTo(
          h1Ref.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.55 },
          0.1
        );
      }

      if (marqueeFadeRef.current) {
        tl.fromTo(
          marqueeFadeRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.9 },
          0.55
        );
      }

      if (subRef.current) {
        tl.fromTo(
          subRef.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.58 },
          0.65
        );
      }

      if (ctaRef.current) {
        tl.fromTo(
          ctaRef.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.55 },
          0.95
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [revealed, sequenceId]);

  // Desktop-only GSAP Timeline ScrollTrigger Parallax (avoids mobile scroll scrub forced reflows)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      if (dotGridParallaxRef.current) {
        tl.to(dotGridParallaxRef.current, { y: -48, ease: "none" }, 0);
      }

      if (marqueeParallaxRef.current) {
        tl.to(
          marqueeParallaxRef.current,
          { y: -115, opacity: 0.35, ease: "none" },
          0
        );
      }

      if (stageParallaxRef.current) {
        tl.to(stageParallaxRef.current, { y: 0, scale: 1.03, ease: "none" }, 0);
      }

      if (copyParallaxRef.current) {
        tl.to(
          copyParallaxRef.current,
          { y: -76, opacity: 0.16, ease: "none" },
          0
        );
      }
    });

    return () => mm.revert();
  }, []);

  const handleRevealStart = useCallback(() => {
    setRevealed(true);
    setSequenceId((s) => s + 1);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse") return;
      const { left, top, width, height } = rectRef.current;
      const nx = ((e.clientX - left) / width - 0.5) * 2;
      const ny = ((e.clientY - top) / height - 0.5) * 2;

      if (pointerRafRef.current) return;
      pointerRafRef.current = requestAnimationFrame(() => {
        pointerRafRef.current = 0;
        if (stageWrapperRef.current) {
          stageWrapperRef.current.style.transform = `translate3d(${nx * 5}px, ${ny * 3.5}px, 0)`;
        }
        if (marqueeWrapperRef.current) {
          const shiftX = Math.max(0, nx * 6);
          marqueeWrapperRef.current.style.transform = `translate3d(${shiftX}px, ${ny * -4}px, 0)`;
        }
      });
    },
    []
  );

  const handlePointerLeave = useCallback(() => {
    if (pointerRafRef.current) {
      cancelAnimationFrame(pointerRafRef.current);
      pointerRafRef.current = 0;
    }
    if (stageWrapperRef.current) {
      stageWrapperRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
    if (marqueeWrapperRef.current) {
      marqueeWrapperRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
  }, []);

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    selector: string
  ) => {
    e.preventDefault();
    scrollToSection(selector);
  };

  return (
    <div
      id="home"
      className="relative h-svh w-full overflow-hidden bg-[#F3F2EE] md:h-dvh dark:bg-[#0B0B0B]"
    >
      {isCurtainActive && (
        <StepCurtainPreloader
          mode="initial"
          onRevealStart={handleRevealStart}
          onComplete={() => setIsCurtainActive(false)}
        />
      )}

      <Navbar revealed={revealed} />

      <section
        ref={sectionRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative flex h-svh w-full flex-col justify-end overflow-hidden bg-[#F3F2EE] px-0 pt-24 pb-7 text-[#111111] select-none md:h-dvh lg:justify-center lg:py-0 dark:bg-[#0B0B0B] dark:text-white"
      >
        {/* Atmospheric Radial Glow & Vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background: isDark
              ? "radial-gradient(ellipse 62% 58% at 50% 52%, rgba(42,42,42,0.5) 0%, rgba(17,17,17,0.96) 70%, #0d0d0d 100%)"
              : "radial-gradient(ellipse 62% 58% at 50% 52%, rgba(255,255,255,0.95) 0%, rgba(242,240,235,0.92) 70%, #ebe8e1 100%)",
          }}
        />

        {/* Harmonic 34px Dot-Matrix Grid (Scroll Parallax) */}
        <div
          ref={dotGridParallaxRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-12 inset-x-0 z-[1] will-change-transform"
          style={{
            backgroundImage: isDark
              ? "radial-gradient(circle, rgba(255,255,255,0.08) 1.15px, transparent 1.35px)"
              : "radial-gradient(circle, rgba(17,17,17,0.11) 1.15px, transparent 1.35px)",
            backgroundSize: "34px 34px",
            backgroundPosition: "0px 0px",
          }}
        />

        {/* Interactive Monumental Vertical Japanese Katakana ("アドリアント") BEHIND Portrait (z-10 < z-20) */}
        <div
          ref={marqueeParallaxRef}
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden will-change-transform"
        >
          <div
            ref={marqueeFadeRef}
            className="pointer-events-none absolute inset-y-0 right-4 w-[clamp(10rem,22vw,22rem)] opacity-0 lg:right-[12%]"
          >
            <div
              ref={marqueeWrapperRef}
              style={{
                transition: "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="flex h-full w-full items-stretch justify-center will-change-transform"
            >
              <InteractiveVerticalMarquee
                text="アドリアント"
                baseSpeed={54}
                active={revealed}
              />
            </div>
          </div>
        </div>

        {/* Centerpiece Halftone WebGL Portrait (z-20: sits IN FRONT of the z-10 Japanese vertical marquee) */}
        <div
          ref={stageParallaxRef}
          className="pointer-events-none absolute inset-0 z-20 will-change-transform"
        >
          <div
            ref={stageWrapperRef}
            style={{
              transition: "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            <PilotHalftoneStage
              active={revealed}
              sequenceId={sequenceId}
              theme={theme}
            />
          </div>
        </div>

        {/* Soft Bottom Gradient Fade */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[25] h-44 bg-gradient-to-t from-[#F3F2EE] via-[#F3F2EE]/75 to-transparent lg:h-28 lg:via-[#F3F2EE]/45 dark:from-[#0B0B0B] dark:via-[#0B0B0B]/80 lg:dark:via-[#0B0B0B]/45"
        />

        {/* Editorial Copy Block (Bottom on Mobile, Left-Center on Desktop) */}
        <div
          ref={copyParallaxRef}
          className="pointer-events-none relative z-[30] px-5 will-change-transform sm:px-10"
        >
          <div className="pointer-events-auto flex max-w-[420px] flex-col items-start">
            <h1
              ref={h1Ref}
              className="translate-y-3.5 text-[clamp(2.2rem,7vw,3.55rem)] font-bold leading-[0.96] tracking-[-0.045em] text-[#111111] opacity-0 lg:text-[clamp(2.35rem,3.4vw,3.55rem)] dark:text-white"
            >
              Crafting precise
              <br />
              digital systems.
            </h1>

            <p
              ref={subRef}
              className="mt-3 max-w-[330px] translate-y-2.5 text-[clamp(0.9rem,3.6vw,1.1rem)] font-normal leading-[1.45] tracking-[-0.01em] text-neutral-700 opacity-0 lg:mt-4 lg:text-[clamp(0.92rem,1.02vw,1.1rem)] dark:text-white/65"
            >
              Full-Stack Developer focused on resilient backend architecture and
              expressive, high-craft web interfaces.
            </p>

            {/* Works-First CTA Hierarchy: View Works (Primary) + About Me (Secondary) */}
            <div
              ref={ctaRef}
              className="mt-5 flex translate-y-2.5 flex-wrap items-center gap-3 opacity-0 lg:mt-6"
            >
              <a
                href="#projects"
                onClick={(e) => handleAnchorClick(e, "#projects")}
                className="group inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-[13px] font-medium tracking-[-0.01em] text-white transition-all duration-200 hover:bg-neutral-800 active:scale-95 dark:bg-[#F3F3F3] dark:text-[#111111] dark:hover:bg-white dark:hover:shadow-[0_0_24px_rgba(255,255,255,0.2)]"
              >
                <span>View Works</span>
                <ArrowDown
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </a>

              <a
                href="#about"
                onClick={(e) => handleAnchorClick(e, "#about")}
                className="group inline-flex items-center gap-2 rounded-full border border-black/15 bg-white/80 px-4 py-2.5 text-[13px] text-neutral-800 backdrop-blur-md transition-all duration-200 hover:border-black/35 hover:bg-white dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-white/80 dark:hover:border-white/30 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <span>About Me</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-neutral-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-black dark:text-white/50 dark:group-hover:text-white"
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
