"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import Navbar from "./Navbar";
import StepCurtainPreloader from "./StepCurtainPreloader";
import PilotHalftoneStage from "./PilotHalftoneStage";
import { useTheme } from "./ThemeProvider";
import { InteractiveVerticalMarquee } from "./ui/InteractiveVerticalMarquee";

gsap.registerPlugin(ScrollTrigger);

export default function HeroSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [isCurtainActive, setIsCurtainActive] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [sequenceId, setSequenceId] = useState(0);
  const [gridMetrics, setGridMetrics] = useState({
    size: 34,
    posX: 0,
    posY: 0,
  });

  const sectionRef = useRef<HTMLElement | null>(null);

  // Pointer parallax refs (inner layers)
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const marqueeWrapperRef = useRef<HTMLDivElement | null>(null);

  // GSAP scroll parallax refs (outer layers — terpisah agar tidak bentrok dengan pointer)
  const dotGridParallaxRef = useRef<HTMLDivElement | null>(null);
  const marqueeParallaxRef = useRef<HTMLDivElement | null>(null);
  const stageParallaxRef = useRef<HTMLDivElement | null>(null);
  const copyParallaxRef = useRef<HTMLDivElement | null>(null);

  const rectRef = useRef({ left: 0, top: 0, width: 1, height: 1 });
  const pointerRafRef = useRef(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const updateLayout = () => {
      const rect = el.getBoundingClientRect();
      rectRef.current = {
        left: rect.left,
        top: rect.top,
        width: rect.width || window.innerWidth,
        height: rect.height || window.innerHeight,
      };

      const w = rectRef.current.width;
      const h = rectRef.current.height;
      const scale = Math.max(w / 1920, h / 1196);
      const virtW = 1920 * scale;
      const virtH = 1196 * scale;
      const offX = (w - virtW) * 0.5;
      const offY = (h - virtH) * 0.5;
      const pitch = 34 * scale;
      const posX = (((offX + (272 + 4.25) * scale) % pitch) + pitch) % pitch;
      const posY = (((offY + (64 + 4.25) * scale) % pitch) + pitch) % pitch;
      setGridMetrics({ size: pitch, posX, posY });
    };

    updateLayout();
    const ro = new ResizeObserver(updateLayout);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (pointerRafRef.current) cancelAnimationFrame(pointerRafRef.current);
    };
  }, []);

  // GSAP + Lenis Scroll Parallax untuk HeroSection
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const baseTrigger = {
        trigger: section,
        start: "top top",
        end: "bottom top",
        scrub: true,
      };

      if (dotGridParallaxRef.current) {
        gsap.to(dotGridParallaxRef.current, {
          y: -48,
          ease: "none",
          scrollTrigger: baseTrigger,
        });
      }

      if (marqueeParallaxRef.current) {
        gsap.to(marqueeParallaxRef.current, {
          y: -115,
          opacity: 0.35,
          ease: "none",
          scrollTrigger: baseTrigger,
        });
      }

      if (stageParallaxRef.current) {
        gsap.to(stageParallaxRef.current, {
          y: 0,
          scale: 1.03,
          ease: "none",
          scrollTrigger: baseTrigger,
        });
      }

      if (copyParallaxRef.current) {
        gsap.to(copyParallaxRef.current, {
          y: -76,
          opacity: 0.16,
          ease: "none",
          scrollTrigger: baseTrigger,
        });
      }
    }, section);

    return () => ctx.revert();
  }, []);

  const handleRevealStart = useCallback(() => {
    setRevealed(true);
    setSequenceId((s) => s + 1);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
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
    if (stageWrapperRef.current) {
      stageWrapperRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
    if (marqueeWrapperRef.current) {
      marqueeWrapperRef.current.style.transform = "translate3d(0px, 0px, 0)";
    }
  }, []);

  const scrollToTarget = (
    e: React.MouseEvent<HTMLAnchorElement>,
    selector: string
  ) => {
    e.preventDefault();
    document.querySelector(selector)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div
      id="home"
      className="relative h-dvh w-full overflow-hidden bg-[#F3F2EE] dark:bg-[#0B0B0B]"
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
        className="relative flex h-dvh w-full flex-col justify-end overflow-hidden bg-[#F4F3EF] px-0 pt-24 pb-7 text-[#111111] select-none lg:justify-center lg:py-0 dark:bg-[#111111] dark:text-white"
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
            backgroundSize: `${gridMetrics.size}px ${gridMetrics.size}px`,
            backgroundPosition: `${gridMetrics.posX}px ${gridMetrics.posY}px`,
          }}
        />

        {/* Interactive Monumental Vertical Japanese Katakana ("アドリアント") BEHIND Portrait (z-10 < z-20) */}
        <div
          ref={marqueeParallaxRef}
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden will-change-transform"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={revealed ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.9, delay: revealed ? 0.55 : 0 }}
            className="pointer-events-none absolute inset-y-0 right-4 w-[clamp(10rem,22vw,22rem)] lg:right-[12%]"
          >
            <div
              ref={marqueeWrapperRef}
              style={{
                transition: "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="flex h-full w-full items-stretch justify-center will-change-transform"
            >
              <InteractiveVerticalMarquee text="アドリアント" baseSpeed={54} />
            </div>
          </motion.div>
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

        {/* Soft Bottom Gradient Fade into About Section */}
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
            <motion.h1
              key={`h1-${sequenceId}`}
              initial={{ opacity: 0, y: 14 }}
              animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              transition={{
                duration: 0.55,
                delay: revealed ? 0.1 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="text-[clamp(2rem,6.5vw,3.15rem)] font-normal leading-[1.06] tracking-[-0.035em] text-[#111111] lg:text-[clamp(2rem,3vw,3.15rem)] dark:text-white"
            >
              Crafting precise
              <br />
              digital systems.
            </motion.h1>

            <motion.p
              key={`sub-${sequenceId}`}
              initial={{ opacity: 0, y: 10 }}
              animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{
                duration: 0.58,
                delay: revealed ? 0.65 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-3 max-w-[330px] text-[clamp(0.9rem,3.6vw,1.1rem)] font-normal leading-[1.45] tracking-[-0.01em] text-neutral-700 lg:mt-4 lg:text-[clamp(0.92rem,1.02vw,1.1rem)] dark:text-white/65"
            >
              Full-Stack Developer focused on resilient backend architecture and
              expressive, high-craft web interfaces.
            </motion.p>

            {/* Quick Action Pills */}
            <motion.div
              key={`cta-${sequenceId}`}
              initial={{ opacity: 0, y: 10 }}
              animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{
                duration: 0.55,
                delay: revealed ? 0.95 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-5 flex flex-wrap items-center gap-3 lg:mt-6"
            >
              <a
                href="#about"
                onClick={(e) => scrollToTarget(e, "#about")}
                className="group inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-[13px] font-medium tracking-[-0.01em] text-white transition-all duration-200 hover:bg-neutral-800 active:scale-95 dark:bg-[#F3F3F3] dark:text-[#111111] dark:hover:bg-white dark:hover:shadow-[0_0_24px_rgba(255,255,255,0.2)]"
              >
                <span>About Me</span>
                <ArrowDown
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </a>

              <a
                href="#projects"
                onClick={(e) => scrollToTarget(e, "#projects")}
                className="group inline-flex items-center gap-2 rounded-full border border-black/15 bg-white/80 px-4 py-2.5 text-[13px] text-neutral-800 backdrop-blur-md transition-all duration-200 hover:border-black/35 hover:bg-white dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-white/80 dark:hover:border-white/30 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <span>View Works</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-neutral-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-black dark:text-white/50 dark:group-hover:text-white"
                  aria-hidden="true"
                />
              </a>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}