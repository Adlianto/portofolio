"use client";

import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollToPlugin);
}

/** Smooth-scroll to a section selector (e.g. "#projects") using GSAP ScrollToPlugin. */
export function scrollToSection(target: string) {
  if (typeof window === "undefined") return;
  const el = document.querySelector<HTMLElement>(target);
  if (!el) return;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReducedMotion) {
    el.scrollIntoView({ behavior: "auto" });
    return;
  }

  gsap.to(window, {
    duration: 1.05,
    scrollTo: { y: el, autoKill: true },
    ease: "power3.inOut",
  });
}
