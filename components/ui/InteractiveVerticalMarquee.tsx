"use client";

import { useEffect, useRef, useState } from "react";

interface InteractiveVerticalMarqueeProps {
  text?: string;
  /** Base downward cruise speed in px/s */
  baseSpeed?: number;
  active?: boolean;
  className?: string;
}

function wrapOffset(val: number, span: number) {
  if (span <= 0) return 0;
  return ((((val % span) + span) % span) - span);
}

export function InteractiveVerticalMarquee({
  text = "アドリアント",
  baseSpeed = 52,
  active = true,
  className = "",
}: InteractiveVerticalMarqueeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const firstHalfRef = useRef<HTMLDivElement | null>(null);
  const [isGrabbing, setIsGrabbing] = useState(false);

  const physicsRef = useRef({
    offsetY: 0,
    velocity: baseSpeed,
    dragVelocity: 0,
    isDragging: false,
    lastY: 0,
    lastMoveTime: 0,
    halfHeight: 0,
  });

  useEffect(() => {
    if (!active) return;

    const container = containerRef.current;
    const firstHalf = firstHalfRef.current;
    const track = trackRef.current;
    if (!container || !firstHalf || !track) return;

    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height ?? 0;
      if (h > 0) {
        physicsRef.current.halfHeight = h;
        physicsRef.current.offsetY = wrapOffset(physicsRef.current.offsetY, h);
      }
    });
    ro.observe(firstHalf);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let prevTime = performance.now();
    let isInView = true;

    const stopLoop = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!isInView || document.hidden) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const p = physicsRef.current;

      if (p.halfHeight > 0) {
        if (p.isDragging) {
          // If pointer is held still while dragging, bleed off throw velocity so releasing from a hold starts from 0
          if (now - p.lastMoveTime > 45) {
            p.dragVelocity *= Math.pow(0.002, dt);
          }
        } else {
          const targetSpeed = prefersReducedMotion ? 0 : baseSpeed;
          p.offsetY = wrapOffset(p.offsetY + p.velocity * dt, p.halfHeight);
          const decay = Math.pow(0.075, dt);
          p.velocity = targetSpeed + (p.velocity - targetSpeed) * decay;
        }

        track.style.transform = `translate3d(0, ${p.offsetY.toFixed(2)}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== 0 || !isInView || document.hidden) return;
      prevTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        isInView = entries[0]?.isIntersecting ?? true;
        if (isInView) startLoop();
        else stopLoop();
      },
      { threshold: 0 }
    );
    io.observe(container);

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    startLoop();

    return () => {
      stopLoop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      ro.disconnect();
    };
  }, [baseSpeed, active]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not hijack touch scrolling on mobile/tablet — keep interactive drag for mouse/pen only
    if (e.pointerType === "touch") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = physicsRef.current;
    p.isDragging = true;
    p.velocity = 0;
    p.dragVelocity = 0;
    p.lastY = e.clientY;
    p.lastMoveTime = performance.now();
    setIsGrabbing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.isDragging) return;

    const now = performance.now();
    const dy = e.clientY - p.lastY;
    const dt = Math.max(4, now - p.lastMoveTime) / 1000;

    p.lastY = e.clientY;
    p.lastMoveTime = now;

    if (p.halfHeight > 0) {
      const delta = dy * 1.25;
      p.offsetY = wrapOffset(p.offsetY + delta, p.halfHeight);
      const instantVel = Math.max(-2800, Math.min(2800, delta / dt));
      p.dragVelocity = p.dragVelocity * 0.4 + instantVel * 0.6;
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    p.isDragging = false;
    p.velocity = p.dragVelocity;
    setIsGrabbing(false);
  };

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Interactive vertical Japanese name marquee — hold to pause or drag vertically to control speed"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      style={{
        maskImage:
          "linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)",
      }}
      className={`pointer-events-none relative h-full overflow-hidden touch-pan-y select-none md:pointer-events-auto ${
        isGrabbing ? "cursor-grabbing" : "cursor-grab"
      } ${className}`}
    >
      <div ref={trackRef} className="flex flex-col will-change-transform">
        {/* Half 1 (measured for exact seamless infinite wrap) */}
        <div ref={firstHalfRef} className="flex shrink-0 flex-col items-center">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="flex shrink-0 flex-col items-center justify-center py-6"
            >
              <span
                style={{
                  writingMode: "vertical-rl",
                  textOrientation: "upright",
                }}
                className="text-[clamp(10.5rem,23.5vw,23rem)] font-black leading-[0.88] tracking-[0.04em] text-[#141414]/85 transition-colors duration-300 dark:text-white/85"
              >
                {text}
              </span>
            </div>
          ))}
        </div>

        {/* Half 2 (identical clone for seamless up & down loop) */}
        <div aria-hidden="true" className="flex shrink-0 flex-col items-center">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="flex shrink-0 flex-col items-center justify-center py-6"
            >
              <span
                style={{
                  writingMode: "vertical-rl",
                  textOrientation: "upright",
                }}
                className="text-[clamp(10.5rem,23.5vw,23rem)] font-black leading-[0.88] tracking-[0.04em] text-[#141414]/85 transition-colors duration-300 dark:text-white/85"
              >
                {text}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
