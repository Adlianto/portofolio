"use client";

import { useEffect, useRef } from "react";

interface VelocityMarqueeProps {
  items?: string[];
  baseVelocity?: number; // px per detik
  className?: string;
}

const DEFAULT_ITEMS = [
  "BUILT FROM SCRATCH",
  "SELECTED WORKS",
  "FULL-STACK SYSTEMS",
  "PRECISION & MOTION",
];

function wrapPx(min: number, max: number, value: number) {
  const range = max - min;
  if (range <= 0) return 0;
  return ((((value - min) % range) + range) % range) + min;
}

export function VelocityMarquee({
  items = DEFAULT_ITEMS,
  baseVelocity = 72,
  className = "",
}: VelocityMarqueeProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const rail = railRef.current;
    const firstTrack = trackRef.current;
    if (!wrapper || !rail || !firstTrack) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    // Zero-GSAP, zero-forced-reflow scroll velocity marquee (runs ONLY when in view)
    let loopWidth = 0;
    let baseX = 0;
    let direction = 1;
    let smoothVelocity = 0;
    let isInView = false;
    let rafId = 0;
    let prevTime = performance.now();
    let prevScrollY = window.scrollY;

    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0;
      if (w > 0) {
        loopWidth = w;
        baseX = wrapPx(-loopWidth, 0, baseX);
      }
    });
    ro.observe(firstTrack);

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!isInView || document.hidden) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const currentScrollY = window.scrollY;
      const rawVel = (currentScrollY - prevScrollY) / dt;
      prevScrollY = currentScrollY;

      const clampedVel = Math.max(-1800, Math.min(1800, rawVel));
      smoothVelocity += (clampedVel - smoothVelocity) * Math.min(1, dt * 10);

      const vf = (smoothVelocity / 1800) * 3.2;
      if (vf < -0.05) {
        direction = -1;
      } else if (vf > 0.05) {
        direction = 1;
      }

      if (loopWidth > 0) {
        const speed = baseVelocity * (1 + Math.abs(vf));
        baseX = wrapPx(-loopWidth, 0, baseX - direction * speed * dt);
        rail.style.transform = `translate3d(${baseX.toFixed(2)}px, 0, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      const shouldRun = isInView && !document.hidden;
      if (shouldRun && rafId === 0) {
        prevTime = performance.now();
        prevScrollY = window.scrollY;
        rafId = window.requestAnimationFrame(tick);
      } else if (!shouldRun) {
        stopLoop();
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isInView = Boolean(entry?.isIntersecting);
        syncLoop();
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(wrapper);

    document.addEventListener("visibilitychange", syncLoop);

    return () => {
      stopLoop();
      io.disconnect();
      document.removeEventListener("visibilitychange", syncLoop);
      ro.disconnect();
    };
  }, [baseVelocity, items]);

  const renderGroup = (keyPrefix: string) => (
    <div className="flex shrink-0 items-center">
      {items.map((text, idx) => (
        <div
          key={`${keyPrefix}-${idx}`}
          className="flex shrink-0 items-center"
        >
          <span className="px-6 font-mono text-[clamp(0.75rem,1.05vw,0.88rem)] font-medium uppercase tracking-[0.26em] text-neutral-500 dark:text-white/40">
            {text}
          </span>
          <span
            aria-hidden="true"
            className="h-1 w-1 rounded-full bg-black/25 dark:bg-white/25"
          />
        </div>
      ))}
    </div>
  );

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className={`relative w-full overflow-hidden py-5 select-none ${className}`}
    >
      <div
        ref={railRef}
        className="flex w-max items-center will-change-transform"
      >
        <div ref={trackRef} className="flex shrink-0 items-center">
          {renderGroup("a1")}
          {renderGroup("a2")}
        </div>
        <div className="flex shrink-0 items-center">
          {renderGroup("b1")}
          {renderGroup("b2")}
        </div>
      </div>
    </div>
  );
}
