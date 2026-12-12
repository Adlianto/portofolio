"use client";

import { useCallback, useRef } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export type TogglerVariant =
  | "circle"
  | "square"
  | "diamond"
  | "hexagon"
  | "star";

interface AnimatedThemeTogglerProps {
  className?: string;
  duration?: number;
  variant?: TogglerVariant;
  fromCenter?: boolean;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
  };
};

export function AnimatedThemeToggler({
  className = "",
  duration = 560,
  variant = "circle",
  fromCenter = false,
}: AnimatedThemeTogglerProps) {
  const { theme, setTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const isDark = theme === "dark";

  const handleToggle = useCallback(async () => {
    const nextTheme = isDark ? "light" : "dark";
    const doc = document as DocumentWithViewTransition;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!doc.startViewTransition || prefersReducedMotion || !buttonRef.current) {
      setTheme(nextTheme);
      return;
    }

    const rect = buttonRef.current.getBoundingClientRect();
    const x = fromCenter ? window.innerWidth / 2 : rect.left + rect.width / 2;
    const y = fromCenter ? window.innerHeight / 2 : rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setTheme(nextTheme);
      });
    });

    await transition.ready;

    let clipFrames: [string, string];
    if (variant === "square") {
      clipFrames = [
        `inset(${y}px ${window.innerWidth - x}px ${window.innerHeight - y}px ${x}px)`,
        "inset(0px 0px 0px 0px)",
      ];
    } else {
      clipFrames = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${maxRadius}px at ${x}px ${y}px)`,
      ];
    }

    document.documentElement.animate(
      { clipPath: clipFrames },
      {
        duration,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        pseudoElement: "::view-transition-new(root)",
      }
    );
  }, [isDark, setTheme, duration, variant, fromCenter]);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-full border border-black/15 bg-[#F3F2EE]/55 text-[#111111] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.18)] backdrop-blur-xl transition-all duration-200 hover:border-black/35 hover:bg-[#111111] hover:text-[#F3F2EE] active:scale-95 dark:border-white/20 dark:bg-[#0B0B0B]/55 dark:text-[#F3F2EE] dark:shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)] dark:hover:border-white/40 dark:hover:bg-[#F3F2EE] dark:hover:text-[#0B0B0B] ${className}`}
    >
      {isDark ? (
        <Sun className="h-[16px] w-[16px]" aria-hidden="true" />
      ) : (
        <Moon className="h-[15px] w-[15px]" aria-hidden="true" />
      )}
    </button>
  );
}
