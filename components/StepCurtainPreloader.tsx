"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";

interface StepCurtainPreloaderProps {
  mode?: "initial" | "transition";
  columns?: number;
  colors?: [string, string, string];
  displayFontClassName?: string;
  onRevealStart?: () => void;
  onComplete?: () => void;
}

type Phase = "loading" | "fading" | "exiting" | "done";

function DigitSlot({ digit }: { digit: number }) {
  return (
    <span className="relative inline-block h-[1em] overflow-hidden leading-none">
      <motion.span
        className="flex flex-col"
        animate={{ y: `-${digit * 10}%` }}
        transition={{
          duration: 0.32,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n} className="block h-[1em] leading-none">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export default function StepCurtainPreloader({
  mode = "initial",
  columns = 7,
  colors = ["#F3F2EE", "#525252", "#141414"],
  displayFontClassName = "",
  onRevealStart,
  onComplete,
}: StepCurtainPreloaderProps) {
  const [progress, setProgress] = useState(1);
  const [phase, setPhase] = useState<Phase>(
    mode === "transition" ? "exiting" : "loading"
  );

  useEffect(() => {
    if (phase === "done") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "loading") return;

    const checkpoints = [
      { time: 0, value: 1 },
      { time: 380, value: 34 },
      { time: 720, value: 41 },
      { time: 1120, value: 74 },
      { time: 1550, value: 82 },
      { time: 2150, value: 100 },
    ];

    const startTime = performance.now();
    let rafId = 0;
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;

    const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const totalDuration = checkpoints[checkpoints.length - 1].time;

      if (elapsed >= totalDuration) {
        setProgress(100);
        fadeTimer = setTimeout(() => setPhase("fading"), 380);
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
      const current =
        start.value + (end.value - start.value) * easeOutCubic(localT);

      setProgress(Math.min(100, Math.max(1, Math.round(current))));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (fadeTimer) clearTimeout(fadeTimer);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "fading") return;

    const exitTimer = setTimeout(() => setPhase("exiting"), 380);
    return () => clearTimeout(exitTimer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "exiting") return;

    const revealTimer = setTimeout(() => {
      onRevealStart?.();
    }, 120);

    return () => clearTimeout(revealTimer);
  }, [phase, onRevealStart]);

  if (phase === "done") return null;

  const stepOffset = 0.095;
  const normalized = (progress - 1) / 99;
  const wave = normalized * (1 + (columns - 1) * stepOffset);
  const digits = String(progress).padStart(3, "0").split("").map(Number);

  return (
    <div
      aria-label="Loading screen"
      className="fixed inset-0 z-50 overflow-hidden select-none"
    >
      {phase !== "exiting" && (
        <div className="absolute inset-0 bg-black">
          <div className="flex h-full w-full">
            {Array.from({ length: columns }).map((_, colIdx) => {
              const fill = Math.max(
                0,
                Math.min(1, wave - colIdx * stepOffset)
              );
              return (
                <div key={colIdx} className="relative h-full flex-1">
                  <div
                    className="absolute inset-x-0 bottom-0 h-full w-[calc(100%+1px)] origin-bottom transition-transform duration-150 ease-out will-change-transform"
                    style={{
                      backgroundColor: colors[0],
                      transform: `scaleY(${fill})`,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FASE 3: Exit wipe 3 lapis */}
      {phase === "exiting" && (
        <div className="pointer-events-none absolute inset-0 flex h-full w-full">
          {Array.from({ length: columns }).map((_, colIdx) => (
            <div key={colIdx} className="relative h-full flex-1">
              {[2, 1, 0].map((layerIdx) => {
                const isLastAnimation =
                  layerIdx === 2 && colIdx === columns - 1;
                return (
                  <motion.div
                    key={layerIdx}
                    className="absolute inset-0 w-[calc(100%+1px)] will-change-transform"
                    style={{
                      backgroundColor: colors[layerIdx],
                      zIndex: 10 - layerIdx,
                    }}
                    initial={{ y: "0%" }}
                    animate={{ y: "-100%" }}
                    transition={{
                      duration: 0.55,
                      delay: layerIdx * 0.12 + colIdx * 0.055,
                      ease: [0.76, 0, 0.24, 1],
                    }}
                    onAnimationComplete={() => {
                      if (isLastAnimation) {
                        setPhase("done");
                        onComplete?.();
                      }
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* OVERLAY COUNTER */}
      {phase !== "exiting" && (
        <motion.div
          className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-end p-6 text-white mix-blend-difference sm:p-10"
          animate={{ opacity: phase === "fading" ? 0 : 1 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <div
            className={`flex items-end text-[clamp(7rem,24vw,18rem)] font-bold leading-none tracking-[-0.04em] tabular-nums ${displayFontClassName}`}
          >
            <DigitSlot digit={digits[0]} />
            <DigitSlot digit={digits[1]} />
            <DigitSlot digit={digits[2]} />
          </div>
        </motion.div>
      )}
    </div>
  );
}