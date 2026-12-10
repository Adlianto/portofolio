"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

interface StepCurtainPreloaderProps {
  mode?: "initial" | "transition";
  columns?: number;
  colors?: [string, string, string];
  displayFontClassName?: string;
  onRevealStart?: () => void;
  onComplete?: () => void;
}

type Phase = "loading" | "fading" | "exiting" | "done";

export default function StepCurtainPreloader({
  mode = "initial",
  columns = 7,
  colors = ["#F3F2EE", "#525252", "#141414"],
  displayFontClassName = "",
  onRevealStart,
  onComplete,
}: StepCurtainPreloaderProps) {
  const [phase, setPhase] = useState<Phase>(
    mode === "transition" ? "exiting" : "loading"
  );

  const exitGridRef = useRef<HTMLDivElement | null>(null);
  const colFillRefs = useRef<(HTMLDivElement | null)[]>([]);
  const digitStripRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onRevealStartRef.current = onRevealStart;
    onCompleteRef.current = onComplete;
  }, [onRevealStart, onComplete]);

  // Honor prefers-reduced-motion: reveal immediately without curtain delay
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!prefersReducedMotion) return;

    const id = requestAnimationFrame(() => {
      setPhase("done");
      onRevealStartRef.current?.();
      onCompleteRef.current?.();
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Lock body scroll while preloader is active
  useEffect(() => {
    if (phase === "done") return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  // Zero-rerender counter & column wave driven purely via direct DOM refs
  useEffect(() => {
    if (phase !== "loading") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const isMobile = !window.matchMedia("(min-width: 768px)").matches;
    const checkpoints = isMobile
      ? [
          { time: 0, value: 1 },
          { time: 160, value: 36 },
          { time: 310, value: 48 },
          { time: 490, value: 78 },
          { time: 690, value: 89 },
          { time: 900, value: 100 },
        ]
      : [
          { time: 0, value: 1 },
          { time: 220, value: 34 },
          { time: 420, value: 44 },
          { time: 660, value: 76 },
          { time: 920, value: 86 },
          { time: 1250, value: 100 },
        ];

    const stepOffset = 0.095;
    const startTime = performance.now();
    let rafId = 0;
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;

    const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

    const applyProgressToDom = (val: number) => {
      const normalized = (val - 1) / 99;
      const wave = normalized * (1 + (columns - 1) * stepOffset);

      for (let colIdx = 0; colIdx < columns; colIdx++) {
        const el = colFillRefs.current[colIdx];
        if (!el) continue;
        const fill = Math.max(0, Math.min(1, wave - colIdx * stepOffset));
        el.style.transform = `scaleY(${fill.toFixed(4)})`;
      }

      const d0 = Math.floor(val / 100) % 10;
      const d1 = Math.floor(val / 10) % 10;
      const d2 = val % 10;
      const digits = [d0, d1, d2];

      for (let i = 0; i < 3; i++) {
        const strip = digitStripRefs.current[i];
        if (strip) {
          strip.style.transform = `translate3d(0, -${digits[i] * 10}%, 0)`;
        }
      }
    };

    applyProgressToDom(1);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const totalDuration = checkpoints[checkpoints.length - 1].time;

      if (elapsed >= totalDuration) {
        applyProgressToDom(100);
        fadeTimer = setTimeout(() => setPhase("fading"), 200);
        return;
      }

      let segIndex = 0;
      for (let i = 0; i < checkpoints.length - 1; i++) {
        if (
          elapsed >= checkpoints[i].time &&
          elapsed <= checkpoints[i + 1].time
        ) {
          segIndex = i;
          break;
        }
      }

      const start = checkpoints[segIndex];
      const end = checkpoints[segIndex + 1];
      const localT = (elapsed - start.time) / (end.time - start.time);
      const current = Math.min(
        100,
        Math.max(
          1,
          Math.round(
            start.value + (end.value - start.value) * easeOutCubic(localT)
          )
        )
      );

      applyProgressToDom(current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (fadeTimer) clearTimeout(fadeTimer);
    };
  }, [phase, columns]);

  useEffect(() => {
    if (phase !== "fading") return;

    const exitTimer = setTimeout(() => setPhase("exiting"), 220);
    return () => clearTimeout(exitTimer);
  }, [phase]);

  // GSAP 3-layer exit curtain wipe
  useEffect(() => {
    if (phase !== "exiting") return;

    const revealTimer = setTimeout(() => {
      onRevealStartRef.current?.();
    }, 120);

    const container = exitGridRef.current;
    if (!container) {
      return () => clearTimeout(revealTimer);
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setPhase("done");
          onCompleteRef.current?.();
        },
      });

      [0, 1, 2].forEach((layerIdx) => {
        const panels = container.querySelectorAll<HTMLElement>(
          `[data-layer="${layerIdx}"]`
        );
        tl.to(
          panels,
          {
            yPercent: -100,
            duration: 0.55,
            stagger: 0.055,
            ease: "power4.inOut",
          },
          layerIdx * 0.12
        );
      });
    }, container);

    return () => {
      clearTimeout(revealTimer);
      ctx.revert();
    };
  }, [phase]);

  if (phase === "done") return null;

  return (
    <div
      aria-label="Loading screen"
      className="fixed inset-0 z-50 overflow-hidden select-none"
    >
      {phase !== "exiting" && (
        <div className="absolute inset-0 bg-black">
          <div className="flex h-full w-full">
            {Array.from({ length: columns }).map((_, colIdx) => (
              <div key={colIdx} className="relative h-full flex-1">
                <div
                  ref={(el) => {
                    colFillRefs.current[colIdx] = el;
                  }}
                  className="absolute inset-x-0 bottom-0 h-full w-[calc(100%+1px)] origin-bottom transition-transform duration-150 ease-out will-change-transform"
                  style={{
                    backgroundColor: colors[0],
                    transform: "scaleY(0)",
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FASE 3: Exit wipe 3 lapis (GSAP timeline) */}
      {phase === "exiting" && (
        <div
          ref={exitGridRef}
          className="pointer-events-none absolute inset-0 flex h-full w-full"
        >
          {Array.from({ length: columns }).map((_, colIdx) => (
            <div key={colIdx} className="relative h-full flex-1">
              {[2, 1, 0].map((layerIdx) => (
                <div
                  key={layerIdx}
                  data-layer={layerIdx}
                  className="absolute inset-0 w-[calc(100%+1px)] will-change-transform"
                  style={{
                    backgroundColor: colors[layerIdx],
                    zIndex: 10 - layerIdx,
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {/* OVERLAY COUNTER */}
      {phase !== "exiting" && (
        <div
          className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-white mix-blend-difference transition-opacity duration-300 ease-out md:items-start md:justify-end sm:p-10 ${
            phase === "fading" ? "opacity-0" : "opacity-100"
          }`}
        >
          <div
            className={`flex items-end text-[clamp(7rem,24vw,18rem)] font-bold leading-none tracking-[-0.04em] tabular-nums ${displayFontClassName}`}
          >
            {[0, 1, 2].map((slotIdx) => (
              <span
                key={slotIdx}
                className="relative inline-block h-[1em] overflow-hidden leading-none"
              >
                <span
                  ref={(el) => {
                    digitStripRefs.current[slotIdx] = el;
                  }}
                  style={{
                    transform: `translate3d(0, -${slotIdx === 2 ? 10 : 0}%, 0)`,
                  }}
                  className="flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <span key={n} className="block h-[1em] leading-none">
                      {n}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
