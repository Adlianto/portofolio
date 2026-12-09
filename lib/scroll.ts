import type Lenis from "lenis";

let lenisInstance: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenisInstance = instance;
}

export function getLenis() {
  return lenisInstance;
}

/** Smooth-scroll to a section selector (e.g. "#works"), using Lenis when active. */
export function scrollToSection(target: string) {
  const el = document.querySelector<HTMLElement>(target);
  if (!el) return;
  if (lenisInstance) {
    lenisInstance.scrollTo(el, { duration: 1.3 });
    return;
  }
  el.scrollIntoView({ behavior: "smooth" });
}
