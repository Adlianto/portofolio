"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";

interface VelocityMarqueeProps {
  items?: string[];
  baseVelocity?: number; // px per detik
  className?: string;
}

const DEFAULT_ITEMS = [
  "BUILT FROM SCRATCH",
  "ABOUT ME",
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
  const baseX = useMotionValue(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [loopWidth, setLoopWidth] = useState(0);
  const directionRef = useRef(1);

  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 380,
  });

  const velocityFactor = useTransform(smoothVelocity, [-1800, 0, 1800], [-3.2, 0, 3.2], {
    clamp: true,
  });

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const measure = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 0) setLoopWidth(width);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items]);

  useAnimationFrame((_, delta) => {
    if (!loopWidth) return;

    const dt = Math.min(delta, 50) / 1000;
    const vf = velocityFactor.get();

    if (vf < -0.05) {
      directionRef.current = -1;
    } else if (vf > 0.05) {
      directionRef.current = 1;
    }

    const speed = baseVelocity * (1 + Math.abs(vf));
    const moveBy = -directionRef.current * speed * dt;
    baseX.set(wrapPx(-loopWidth, 0, baseX.get() + moveBy));
  });

  const x = useTransform(baseX, (v) => `${v}px`);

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
      style={{
        maskImage:
          "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
      }}
      className={`relative w-full overflow-hidden py-4 select-none sm:py-5 ${className}`}
    >
      <motion.div
        style={{ x }}
        className="flex w-max flex-nowrap items-center will-change-transform"
      >
        {renderTrack("t0", true)}
        {renderTrack("t1")}
        {renderTrack("t2")}
      </motion.div>
    </div>
  );
}