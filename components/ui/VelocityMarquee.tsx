"use client";

import { useEffect, useRef } from "react";
import styles from "./VelocityMarquee.module.css";

interface VelocityMarqueeProps {
  /** Phrases repeated along both counter-direction marquee rows */
  text?: string[];
  /** Idle drift speed in px per 60fps frame (MotionFoundry default: 1.2) */
  baseSpeed?: number;
  /** How strongly scroll velocity boosts marquee speed (default: 0.5) */
  velocityFactor?: number;
  /** Skew rows proportionally to scroll velocity (default: true) */
  skew?: boolean;
  /** Render the second counter-direction row in outline stroke (default: true) */
  outlineSecondRow?: boolean;
  /** Smoothing factor for velocity & skew interpolation (default: 0.1) */
  lerp?: number;
  className?: string;
}

const DEFAULT_PHRASES = [
  "Full Stack Developer",
  "Designer",
  "Web Developer",
];

function wrapOffset(val: number, span: number): number {
  if (span <= 0) return 0;
  return ((((val % span) + span) % span) - span);
}

export function VelocityMarquee({
  text = DEFAULT_PHRASES,
  baseSpeed = 1.2,
  velocityFactor = 0.5,
  skew = true,
  outlineSecondRow = true,
  lerp = 0.1,
  className = "",
}: VelocityMarqueeProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const rail1Ref = useRef<HTMLDivElement | null>(null);
  const rail2Ref = useRef<HTMLDivElement | null>(null);
  const track1Ref = useRef<HTMLDivElement | null>(null);
  const track2Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const rail1 = rail1Ref.current;
    const rail2 = rail2Ref.current;
    const track1 = track1Ref.current;
    const track2 = track2Ref.current;
    if (!wrapper || !rail1 || !rail2 || !track1 || !track2) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    let width1 = 0;
    let width2 = 0;
    let x1 = 0;
    let x2 = 0;
    let direction = 1; // 1 = down-scroll default, flips to -1 on up-scroll
    let targetVel = 0;
    let smoothVel = 0;
    let smoothSkew = 0;
    let isInView = false;
    let rafId = 0;
    let prevTime = performance.now();
    let prevScrollY = window.scrollY;

    // Zero-reflow width measurement via ResizeObserver contentRect
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w <= 0) continue;
        if (entry.target === track1) {
          width1 = w;
          x1 = wrapOffset(x1, width1);
        } else if (entry.target === track2) {
          width2 = w;
          x2 = wrapOffset(x2, width2);
        }
      }
    });
    ro.observe(track1);
    ro.observe(track2);

    // Capture crisp scroll impulse (works on both discrete mouse wheel & trackpad/touch)
    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - prevScrollY;
      prevScrollY = currentY;
      if (delta !== 0) {
        targetVel = Math.max(-140, Math.min(140, targetVel + delta * 0.45));
      }
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!isInView || document.hidden) return;

      const dtMs = Math.min(50, Math.max(1, now - prevTime));
      const frameScale = dtMs / 16.6667; // Normalize to 60fps frame units
      prevTime = now;

      // Smoothly lerp toward current scroll impulse, then decay impulse smoothly toward 0 when idle
      const followAlpha = 1 - Math.pow(1 - Math.min(0.28, lerp * 1.8), frameScale);
      const decayFactor = Math.pow(0.86, frameScale);

      smoothVel += (targetVel - smoothVel) * followAlpha;
      targetVel *= decayFactor;
      if (Math.abs(targetVel) < 0.05) targetVel = 0;
      if (Math.abs(smoothVel) < 0.05 && targetVel === 0) smoothVel = 0;

      // Flip cruise direction smoothly when user reverses scroll
      if (smoothVel > 0.6) {
        direction = 1;
      } else if (smoothVel < -0.6) {
        direction = -1;
      }

      const speedPerFrame =
        (baseSpeed + Math.abs(smoothVel) * velocityFactor * 0.42) * frameScale;

      // Dramatic MotionFoundry-style counter-skew when scrolling, smoothly upright (0deg) when idle
      const rawSkew = skew
        ? Math.max(-22, Math.min(22, smoothVel * 0.48))
        : 0;
      const skewAlpha = 1 - Math.pow(1 - Math.min(0.22, lerp * 1.4), frameScale);
      smoothSkew += (rawSkew - smoothSkew) * skewAlpha;
      if (Math.abs(smoothSkew) < 0.04 && smoothVel === 0) smoothSkew = 0;

      if (width1 > 0) {
        // Row 1 moves left & leans right (-skew) when scrolling down
        x1 = wrapOffset(x1 - direction * speedPerFrame, width1);
        rail1.style.transform =
          skew && smoothSkew !== 0
            ? `translate3d(${x1.toFixed(2)}px, 0, 0) skewX(${(-smoothSkew).toFixed(2)}deg)`
            : `translate3d(${x1.toFixed(2)}px, 0, 0)`;
      }

      if (width2 > 0) {
        // Row 2 moves right & leans left (+skew) when scrolling down (counter-direction)
        x2 = wrapOffset(x2 + direction * speedPerFrame, width2);
        rail2.style.transform =
          skew && smoothSkew !== 0
            ? `translate3d(${x2.toFixed(2)}px, 0, 0) skewX(${smoothSkew.toFixed(2)}deg)`
            : `translate3d(${x2.toFixed(2)}px, 0, 0)`;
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
      { rootMargin: "140px 0px" }
    );
    io.observe(wrapper);

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", syncLoop);

    return () => {
      stopLoop();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", syncLoop);
      ro.disconnect();
    };
  }, [baseSpeed, lerp, skew, text, velocityFactor]);

  const renderGroup = (keyPrefix: string, outlined: boolean) => (
    <div className={styles.track}>
      {text.map((phrase, idx) => (
        <span key={`${keyPrefix}-${idx}`} className={styles.item}>
          <span
            className={`${styles.phrase} ${
              outlined ? styles.phraseOutline : ""
            }`}
          >
            {phrase}
          </span>
          <span aria-hidden="true" className={styles.dot} />
        </span>
      ))}
    </div>
  );

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className={`${styles.marqueeRoot} ${className}`}
    >
      {/* Row 1: Solid bold display */}
      <div className={styles.row}>
        <div ref={rail1Ref} className={styles.rail}>
          <div ref={track1Ref} className={styles.track}>
            {renderGroup("r1a", false)}
            {renderGroup("r1b", false)}
          </div>
          <div className={styles.track}>
            {renderGroup("r1c", false)}
            {renderGroup("r1d", false)}
          </div>
        </div>
      </div>

      {/* Row 2: Counter-direction outline stroke */}
      <div className={styles.row}>
        <div ref={rail2Ref} className={styles.rail}>
          <div ref={track2Ref} className={styles.track}>
            {renderGroup("r2a", outlineSecondRow)}
            {renderGroup("r2b", outlineSecondRow)}
          </div>
          <div className={styles.track}>
            {renderGroup("r2c", outlineSecondRow)}
            {renderGroup("r2d", outlineSecondRow)}
          </div>
        </div>
      </div>
    </div>
  );
}
