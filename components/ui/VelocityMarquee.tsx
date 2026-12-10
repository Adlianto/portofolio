"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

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

    let loopWidth = firstTrack.getBoundingClientRect().width;
    let baseX = 0;
    let direction = 1;
    let smoothVelocity = 0;
    let isInView = false;
    let tickerActive = false;

    const ro = new ResizeObserver(() => {
      const w = firstTrack.getBoundingClientRect().width;
      if (w > 0) {
        loopWidth = w;
        baseX = wrapPx(-loopWidth, 0, baseX);
      }
    });
    ro.observe(firstTrack);

    const tracker = ScrollTrigger.create({
      start: 0,
      end: "max",
    });

    const onTick = (_time: number, deltaMs: number) => {
      if (loopWidth <= 0 || !isInView || document.hidden) return;

      const dt = Math.min(deltaMs, 50) / 1000;
      const rawVel = tracker.getVelocity();
      const clampedVel = Math.max(-1800, Math.min(1800, rawVel));

      // Smooth spring-like damping toward current scroll velocity
      smoothVelocity += (clampedVel - smoothVelocity) * Math.min(1, dt * 10);

      const vf = (smoothVelocity / 1800) * 3.2;
      if (vf < -0.05) {
        direction = -1;
      } else if (vf > 0.05) {
        direction = 1;
      }

      const speed = baseVelocity * (1 + Math.abs(vf));
      baseX = wrapPx(-loopWidth, 0, baseX - direction * speed * dt);
      rail.style.transform = `translate3d(${baseX.toFixed(2)}px, 0, 0)`;
    };

    const syncTicker = () => {
      const shouldRun = isInView && !document.hidden;
      if (shouldRun && !tickerActive) {
        gsap.ticker.add(onTick);
        tickerActive = true;
      } else if (!shouldRun && tickerActive) {
        gsap.ticker.remove(onTick);
        tickerActive = false;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isInView = entries[0]?.isIntersecting ?? false;
        syncTicker();
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(wrapper);

    document.addEventListener("visibilitychange", syncTicker);

    return () => {
      if (tickerActive) gsap.ticker.remove(onTick);
      io.disconnect();
      document.removeEventListener("visibilitychange", syncTicker);
      tracker.kill();
      ro.disconnect();
    };
  }, [baseVelocity, items]);

  const renderTrack = (keyPrefix: string, attachRef = false) => (
    <div
      ref={attachRef ? trackRef : undefined}
      aria-hidden={!attachRef}
      className="flex shrink-0 flex-nowrap items-center whitespace-nowrap"
    >
      {items.map((label, idx) => (
        <div
          key={`${keyPrefix}-${idx}`}
          className="inline-flex shrink-0 flex-nowrap items-center whitespace-nowrap"
        >
          <span className="text-[clamp(1.75rem,3.6vw,3.1rem)] font-semibold leading-none tracking-[-0.03em] text-[#111111] uppercase dark:text-white">
            {label}
          </span>
          <span
            aria-hidden="true"
            className="mx-6 inline-block h-2 w-2 shrink-0 rounded-full bg-neutral-400 sm:mx-8 dark:bg-white/35"
          />
        </div>
      ))}
    </div>
  );

  return (
    <div
      ref={wrapperRef}
      style={{
        maskImage:
          "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
      }}
      className={`relative w-full overflow-hidden py-4 select-none sm:py-5 ${className}`}
    >
      <div
        ref={railRef}
        className="flex w-max flex-nowrap items-center will-change-transform"
      >
        {renderTrack("t0", true)}
        {renderTrack("t1")}
        {renderTrack("t2")}
      </div>
    </div>
  );
}
