"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { VelocityMarquee } from "../ui/VelocityMarquee";
import { useTheme } from "../ui/ThemeProvider";

const GithubContributionsSection = dynamic(
  () => import("./GithubContributionsSection")
);
const StackSection = dynamic(() => import("./StackSection"));


gsap.registerPlugin(ScrollTrigger);

const PILLARS = [
  {
    title: "Backend & Systems",
    detail:
      "Predictable APIs, normalized relational schemas, and low-overhead architecture built to stay fast under load.",
  },
  {
    title: "Interface & Motion",
    detail:
      "Typographic hierarchy, 60fps scroll choreography, and tactile interactions without unnecessary visual noise.",
  },
];

export default function AboutSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const sectionRef = useRef<HTMLElement | null>(null);
  const dotGridRef = useRef<HTMLDivElement | null>(null);

  const leftColParallaxRef = useRef<HTMLDivElement | null>(null);
  const rightColParallaxRef = useRef<HTMLDivElement | null>(null);

  const photoCardRef = useRef<HTMLDivElement | null>(null);
  const photoImgRef = useRef<HTMLDivElement | null>(null);
  const copyColRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const ios: IntersectionObserver[] = [];

    // 1. Portrait frame entrance (native IO -> zero ScrollTrigger forced reflow on mobile)
    const photoEl = photoCardRef.current;
    if (photoEl) {
      gsap.set(photoEl, { opacity: 0, y: 36, scale: 0.97 });
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          gsap.to(photoEl, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.85,
            ease: "power3.out",
          });
          io.disconnect();
        },
        { threshold: 0.12 }
      );
      io.observe(photoEl);
      ios.push(io);
    }

    // 2. Staggered editorial typography reveal (native IO)
    const copyEl = copyColRef.current;
    if (copyEl) {
      const blocks = copyEl.querySelectorAll(".about-reveal");
      gsap.set(blocks, { opacity: 0, y: 24 });
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          gsap.to(blocks, {
            opacity: 1,
            y: 0,
            duration: 0.8,
            stagger: 0.08,
            ease: "power3.out",
          });
          io.disconnect();
        },
        { threshold: 0.12 }
      );
      io.observe(copyEl);
      ios.push(io);
    }

    // 3. Desktop-only scrub parallax (zero ScrollTrigger on mobile!)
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

      if (photoImgRef.current && photoCardRef.current) {
        gsap.fromTo(
          photoImgRef.current,
          { yPercent: -5, scale: 1.07 },
          {
            yPercent: 5,
            scale: 1.01,
            ease: "none",
            scrollTrigger: {
              trigger: photoCardRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          }
        );
      }
    });

    mm.add("(min-width: 1024px)", () => {
      if (leftColParallaxRef.current) {
        gsap.fromTo(
          leftColParallaxRef.current,
          { y: 20 },
          {
            y: -20,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.85,
            },
          }
        );
      }

      if (rightColParallaxRef.current) {
        gsap.fromTo(
          rightColParallaxRef.current,
          { y: 40 },
          {
            y: -12,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.95,
            },
          }
        );
      }
    });

    return () => {
      ios.forEach((io) => io.disconnect());
      mm.revert();
    };
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative w-full overflow-hidden bg-[#F3F2EE] pt-0 pb-24 text-[#111111] lg:pb-32 dark:bg-[#0B0B0B] dark:text-white"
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

      {/* Velocity-Aware Kinetic Marquee Bridge */}
      <div className="relative z-10 mb-16 border-y border-black/[0.07] bg-white/35 lg:mb-24 dark:border-white/[0.06] dark:bg-white/[0.015]">
        <VelocityMarquee />
      </div>

      {/* Main Editorial Split */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-10">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* LEFT: Clean Framed Portrait */}
          <div
            ref={leftColParallaxRef}
            className="will-change-transform lg:col-span-5"
          >
            <div
              ref={photoCardRef}
              className="relative aspect-[4/4.8] w-full overflow-hidden rounded-xl border border-black/[0.09] bg-[#EAE8E1] dark:border-white/[0.09] dark:bg-[#131313]"
            >
              {/* Studio radial backdrop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: isDark
                    ? "radial-gradient(ellipse 75% 68% at 46% 36%, rgba(56,56,56,0.55) 0%, rgba(18,18,18,0.96) 72%, #0e0e0e 100%)"
                    : "radial-gradient(ellipse 75% 68% at 46% 36%, rgba(255,255,255,0.98) 0%, rgba(235,233,227,0.95) 72%, #e4e1d9 100%)",
                }}
              />

              {/* Subtle dot texture */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-55"
                style={{
                  backgroundImage: isDark
                    ? "radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1.2px)"
                    : "radial-gradient(circle, rgba(17,17,17,0.09) 1px, transparent 1.2px)",
                  backgroundSize: "24px 24px",
                }}
              />

              <div
                ref={photoImgRef}
                className="relative z-10 h-full w-full will-change-transform"
              >
                <Image
                  src={isDark ? "/pilot-portrait.webp" : "/foto2.webp"}
                  alt="Adlianto"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover object-top"
                />
              </div>
            </div>
          </div>

          {/* RIGHT: Editorial Typography & 1px Grid */}
          <div
            ref={rightColParallaxRef}
            className="will-change-transform lg:col-span-7 lg:pl-4"
          >
            <div ref={copyColRef} className="flex flex-col items-start">
              <h2 className="about-reveal text-[clamp(2rem,3.4vw,3.25rem)] font-bold leading-[1.02] tracking-[-0.045em] text-[#111111] dark:text-white">
                I’m Adlianto a full-stack developer{" "}
                <span className="text-neutral-500 dark:text-white/45">
                  building fast, structured systems and deliberate web
                  interfaces.
                </span>
              </h2>

              <p className="about-reveal mt-7 max-w-xl text-[clamp(0.96rem,1.06vw,1.1rem)] leading-[1.7] text-neutral-600 dark:text-white/60">
                Based in Indonesia, I handle the entire lifecycle of web software from designing well-structured database 
                architectures using Laravel, React, and PostgreSQL, to building responsive and dynamic front-end interfaces 
                with Next.js, TypeScript, and WebGL.
              </p>

              {/* Two-Column Architectural Pillars */}
              <div className="about-reveal mt-10 grid w-full grid-cols-1 gap-8 border-t border-black/[0.09] pt-8 sm:grid-cols-2 dark:border-white/[0.09]">
                {PILLARS.map((pillar) => (
                  <div key={pillar.title}>
                    <h3 className="text-[15px] font-medium tracking-[-0.015em] text-[#111111] dark:text-white">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-[1.6] text-neutral-600 dark:text-white/55">
                      {pillar.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Section Flow: About -> GitHub Activity -> Core Stack */}
      <GithubContributionsSection embedded />
      <StackSection embedded />
    </section>
  );
}
