"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useTheme } from "../ui/ThemeProvider";

gsap.registerPlugin(ScrollTrigger);

interface CoreSkill {
  id: string;
  name: string;
  domain: string;
  summary: string;
}

const CORE_SKILLS: CoreSkill[] = [
  {
    id: "laravel",
    name: "Laravel",
    domain: "Backend & Full-Stack",
    summary: "Structured web applications, relational workflows, and Inertia.js systems.",
  },
  {
    id: "nextjs",
    name: "Next.js",
    domain: "Frontend & Web",
    summary: "App Router, interactive company profiles, and modern React architecture.",
  },
  {
    id: "react-ts",
    name: "React & TypeScript",
    domain: "UI Engineering",
    summary: "Typed component state, clean UI architecture, and responsive layouts.",
  },
  {
    id: "php",
    name: "PHP",
    domain: "Backend",
    summary: "Server-side logic, APIs, and database-driven web systems.",
  },
  {
    id: "postgresql",
    name: "PostgreSQL",
    domain: "Database",
    summary: "Relational schemas, transactional integrity, and structured data.",
  },
  {
    id: "python",
    name: "Python",
    domain: "Scripting & Local AI",
    summary: "Automation scripts, background utilities, and local model tooling.",
  },
  {
    id: "go",
    name: "Go",
    domain: "Services & CLI",
    summary: "Fast backend utilities and lightweight command-line tools.",
  },
  {
    id: "rust",
    name: "Rust",
    domain: "Systems & CLI",
    summary: "High-speed local text diagnostics and native command-line tools.",
  },
  {
    id: "gsap-three",
    name: "GSAP & Three.js",
    domain: "Motion & WebGL",
    summary: "Scroll choreography, smooth transitions, and interactive shaders.",
  },
];

export default function StackSection({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const sectionRef = useRef<HTMLElement | null>(null);
  const dotGridRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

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
          { yPercent: -4 },
          {
            yPercent: 4,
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

      if (listRef.current) {
        const rows = listRef.current.querySelectorAll(".stack-row");
        gsap.fromTo(
          rows,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.05,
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

    const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      cancelAnimationFrame(refreshId);
      ctx.revert();
    };
  }, []);

  return (
    <div
      id="stack"
      ref={sectionRef as React.RefObject<HTMLDivElement>}
      className={
        embedded
          ? "relative z-10 mt-20 lg:mt-28"
          : "relative w-full overflow-hidden border-t border-black/[0.08] bg-[#F3F2EE] py-24 text-[#111111] lg:py-32 dark:border-white/[0.06] dark:bg-[#0B0B0B] dark:text-white"
      }
    >
      {/* Harmonic 34px Dot-Matrix Background (only when standalone) */}
      {!embedded && (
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
      )}

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* LEFT: Clean Editorial Heading */}
          <div className="lg:col-span-4">
            <h2 className="text-[clamp(2rem,3.4vw,3.2rem)] font-bold leading-[0.98] tracking-[-0.045em] text-[#111111] dark:text-white">
              Core Stack
            </h2>
            <p className="mt-4 max-w-sm text-[14.5px] leading-[1.65] text-neutral-600 dark:text-white/55">
              Primary technologies I use to build structured backends, tools, and
              interactive web interfaces.
            </p>
          </div>

          {/* RIGHT: Clean Hairline Index */}
          <div ref={listRef} className="lg:col-span-8">
            <div className="border-t border-black/[0.09] dark:border-white/[0.09]">
              {CORE_SKILLS.map((skill) => {
                const isDimmed = hoveredId !== null && hoveredId !== skill.id;
                return (
                  <div
                    key={skill.id}
                    onMouseEnter={() => setHoveredId(skill.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className={`stack-row flex flex-col justify-between gap-1.5 border-b border-black/[0.09] py-5 transition-opacity duration-200 sm:flex-row sm:items-baseline sm:gap-6 dark:border-white/[0.09] ${
                      isDimmed ? "opacity-35" : "opacity-100"
                    }`}
                  >
                    <div className="sm:w-48 sm:shrink-0">
                      <span className="text-[18px] font-semibold tracking-[-0.025em] text-[#111111] dark:text-white">
                        {skill.name}
                      </span>
                    </div>

                    <div className="flex-1 text-[13.5px] leading-[1.55] text-neutral-600 dark:text-white/60">
                      {skill.summary}
                    </div>

                    <div className="font-mono text-[11.5px] text-neutral-400 sm:text-right dark:text-white/40">
                      {skill.domain}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}