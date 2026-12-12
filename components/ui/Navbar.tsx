"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ArrowUpRight } from "lucide-react";
import { AnimatedThemeToggler } from "./AnimatedThemeToggler";
import { useTheme } from "./ThemeProvider";
import { usePageTransition } from "./PageTransitionProvider";
import { scrollToSection } from "@/lib/scroll";
import styles from "./Navbar.module.css";

interface NavbarProps {
  revealed?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
}

interface MenuItem {
  index: string;
  label: string;
  kanji: string;
  jpWord: string;
  href: string;
}

const MENU_ITEMS: MenuItem[] = [
  {
    index: "01",
    label: "Home",
    kanji: "始",
    jpWord: "ホーム",
    href: "#home",
  },
  {
    index: "02",
    label: "About",
    kanji: "私",
    jpWord: "紹介",
    href: "#about",
  },
  {
    index: "03",
    label: "Skill",
    kanji: "技",
    jpWord: "技術",
    href: "#stack",
  },
  {
    index: "04",
    label: "Project",
    kanji: "作",
    jpWord: "実績",
    href: "#projects",
  },
  {
    index: "05",
    label: "Lab",
    kanji: "研",
    jpWord: "実験",
    href: "#lab",
  },
  {
    index: "06",
    label: "Contact",
    kanji: "連",
    jpWord: "連絡",
    href: "#contact",
  },
];

export default function Navbar({
  revealed = true,
  onMenuOpenChange,
}: NavbarProps) {
  const pathname = usePathname();
  const { theme } = useTheme();
  const isDarkPage = theme === "dark";
  const { navigateTo } = usePageTransition();

  const [menuOpen, setMenuOpen] = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const headerRef = useRef<HTMLElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const overlayRef = useRef<HTMLElement | null>(null);
  const leftPanelRef = useRef<HTMLDivElement | null>(null);
  const rightPanelRef = useRef<HTMLDivElement | null>(null);
  const emblemRef = useRef<HTMLDivElement | null>(null);
  const metaGridRef = useRef<HTMLDivElement | null>(null);
  const dividerRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const titleRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    onMenuOpenChange?.(menuOpen);
  }, [menuOpen, onMenuOpenChange]);

  // Header reveal animation with GSAP
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      gsap.set(header, { opacity: revealed ? 1 : 0, y: 0 });
      return;
    }

    gsap.to(header, {
      opacity: revealed ? 1 : 0,
      y: revealed ? 0 : -8,
      duration: 0.52,
      delay: revealed ? 0.34 : 0,
      ease: "power3.out",
      overwrite: "auto",
    });
  }, [revealed]);

  const killActiveTweens = useCallback(() => {
    timelineRef.current?.kill();
    const targets = [
      leftPanelRef.current,
      rightPanelRef.current,
      emblemRef.current,
      metaGridRef.current,
      ...dividerRefs.current,
      ...titleRefs.current,
    ].filter(Boolean);
    gsap.killTweensOf(targets);
  }, []);

  const closeMenu = useCallback(
    (restoreFocus = true) => {
      setMenuOpen(false);
      setHoveredIdx(null);

      const leftPanel = leftPanelRef.current;
      const rightPanel = rightPanelRef.current;
      if (!leftPanel || !rightPanel) {
        setOverlayVisible(false);
        return;
      }

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      killActiveTweens();

      if (prefersReducedMotion) {
        setOverlayVisible(false);
        if (restoreFocus) {
          requestAnimationFrame(() => menuBtnRef.current?.focus());
        }
        return;
      }

      const titles = titleRefs.current.filter(Boolean);

      const tl = gsap.timeline({
        onComplete: () => {
          setOverlayVisible(false);
          if (restoreFocus) {
            requestAnimationFrame(() => menuBtnRef.current?.focus());
          }
        },
      });

      tl.to(
        [...titles, emblemRef.current, metaGridRef.current].filter(Boolean),
        {
          opacity: 0,
          duration: 0.2,
          ease: "power2.in",
        },
        0
      )
        .to(
          leftPanel,
          {
            xPercent: -100,
            duration: 0.54,
            ease: "power4.inOut",
          },
          0.08
        )
        .to(
          rightPanel,
          {
            xPercent: 100,
            duration: 0.54,
            ease: "power4.inOut",
          },
          0.08
        );

      timelineRef.current = tl;
    },
    [killActiveTweens]
  );

  const openMenu = useCallback(() => {
    setMenuOpen(true);
    setOverlayVisible(true);

    const leftPanel = leftPanelRef.current;
    const rightPanel = rightPanelRef.current;
    if (!leftPanel || !rightPanel) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const dividers = dividerRefs.current.filter(Boolean);
    const titles = titleRefs.current.filter(Boolean);

    killActiveTweens();

    if (prefersReducedMotion) {
      gsap.set([leftPanel, rightPanel], { xPercent: 0 });
      gsap.set(dividers, { scaleX: 1, opacity: 1 });
      gsap.set(titles, { yPercent: 0, opacity: 1 });
      if (emblemRef.current) gsap.set(emblemRef.current, { scale: 1, opacity: 1 });
      if (metaGridRef.current) gsap.set(metaGridRef.current, { y: 0, opacity: 1 });
      return;
    }

    const wasHidden = !overlayVisible;
    if (wasHidden) {
      gsap.set(leftPanel, { xPercent: -100 });
      gsap.set(rightPanel, { xPercent: 100 });
      gsap.set(dividers, { scaleX: 0, opacity: 1 });
      gsap.set(titles, { yPercent: 115, opacity: 0 });
      if (emblemRef.current) gsap.set(emblemRef.current, { scale: 0.86, opacity: 0 });
      if (metaGridRef.current) gsap.set(metaGridRef.current, { y: 18, opacity: 0 });
    }

    const tl = gsap.timeline();

    // Shoji doors slide shut from left & right
    tl.to(
      leftPanel,
      {
        xPercent: 0,
        duration: 0.62,
        ease: "power4.inOut",
      },
      0
    )
      .to(
        rightPanel,
        {
          xPercent: 0,
          duration: 0.62,
          ease: "power4.inOut",
        },
        0
      )
      // Hairline dividers draw left-to-right
      .to(
        dividers,
        {
          scaleX: 1,
          duration: 0.48,
          stagger: 0.035,
          ease: "power3.out",
        },
        0.24
      )
      // Row titles rise out of overflow masks
      .to(
        titles,
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.46,
          stagger: 0.038,
          ease: "power3.out",
          clearProps: "transform",
        },
        0.26
      );

    if (emblemRef.current) {
      tl.to(
        emblemRef.current,
        {
          scale: 1,
          opacity: 1,
          duration: 0.56,
          ease: "power3.out",
        },
        0.28
      );
    }

    if (metaGridRef.current) {
      tl.to(
        metaGridRef.current,
        {
          y: 0,
          opacity: 1,
          duration: 0.46,
          ease: "power3.out",
        },
        0.36
      );
    }

    timelineRef.current = tl;
  }, [killActiveTweens, overlayVisible]);

  const toggleMenu = useCallback(() => {
    if (menuOpen) closeMenu(true);
    else openMenu();
  }, [menuOpen, closeMenu, openMenu]);

  // Body scroll-lock + Escape + Tab focus trap while menu is open
  useEffect(() => {
    if (!menuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu(true);
        return;
      }
      if (e.key === "Tab" && overlayRef.current) {
        const focusables = overlayRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen, closeMenu]);

  useEffect(() => {
    return () => {
      killActiveTweens();
    };
  }, [killActiveTweens]);

  // Shoji-door section jump transition (scroll behind doors, then part open)
  const playSectionTransition = useCallback(
    (item: MenuItem) => {
      setMenuOpen(false);
      setHoveredIdx(null);

      const leftPanel = leftPanelRef.current;
      const rightPanel = rightPanelRef.current;

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (!leftPanel || !rightPanel || prefersReducedMotion) {
        setOverlayVisible(false);
        window.setTimeout(() => scrollToSection(item.href), 60);
        return;
      }

      killActiveTweens();

      const titles = titleRefs.current.filter(Boolean);
      const dividers = dividerRefs.current.filter(Boolean);

      const tl = gsap.timeline({
        onComplete: () => {
          setOverlayVisible(false);
        },
      });

      // 1. Fade out menu content & jump scroll behind closed doors
      tl.to(
        [...titles, ...dividers, emblemRef.current, metaGridRef.current].filter(
          Boolean
        ),
        {
          opacity: 0,
          duration: 0.18,
          ease: "power2.in",
        },
        0
      )
        .call(
          () => {
            document.body.style.overflow = "";
            scrollToSection(item.href);
          },
          undefined,
          0.14
        )
        // 2. Slide shoji doors open to reveal destination section
        .to(
          leftPanel,
          {
            xPercent: -100,
            duration: 0.54,
            ease: "power4.inOut",
          },
          0.2
        )
        .to(
          rightPanel,
          {
            xPercent: 100,
            duration: 0.54,
            ease: "power4.inOut",
          },
          0.2
        );

      timelineRef.current = tl;
    },
    [killActiveTweens]
  );

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: MenuItem
  ) => {
    e.preventDefault();

    if (pathname !== "/") {
      closeMenu(false);
      navigateTo(`/${item.href}`, {
        label: item.label,
        skipHomePreloader: true,
      });
      return;
    }

    playSectionTransition(item);
  };

  const activeEmblem = hoveredIdx !== null ? MENU_ITEMS[hoveredIdx].kanji : "ア";
  const activeJpSub =
    hoveredIdx !== null ? MENU_ITEMS[hoveredIdx].jpWord : "アドリアント";

  // Right panel ink tones adapt to theme mirror-swap
  const rightEmblemBorder = isDarkPage ? "border-white/20" : "border-black/20";
  const rightEmblemText = isDarkPage ? "text-[#F3F2EE]" : "text-[#141210]";
  const rightMuted = isDarkPage ? "text-white/40" : "text-[#141210]/45";
  const rightSubText = isDarkPage ? "text-white/80 hover:text-white" : "text-[#141210]/80 hover:text-[#141210]";
  const rightBodyText = isDarkPage ? "text-white/80" : "text-[#141210]/80";
  const rightDivider = isDarkPage ? "border-white/12" : "border-black/12";
  const rightFoot = isDarkPage ? "text-white/35" : "text-[#141210]/40";

  // Close pill contrast adapts cleanly to the panel directly behind it
  const openBtnTone = isDarkPage
    ? "border-black/20 bg-[#141210] text-[#F3F2EE] hover:bg-black md:border-white/25 md:bg-[#F3F2EE] md:text-[#141210] md:hover:bg-white"
    : "border-white/25 bg-[#F3F2EE] text-[#141210] hover:bg-white md:border-black/20 md:bg-[#141210] md:text-[#F3F2EE] md:hover:bg-black";

  return (
    <>
      <header
        ref={headerRef}
        className="pointer-events-none fixed inset-x-0 top-0 z-[45] -translate-y-2 px-5 pt-5 opacity-0 sm:px-10 sm:pt-7"
      >
        <div className="flex w-full items-center justify-end">
          {/* Top-Right: Animated Theme Toggler + Rolling Menu/Close Pill */}
          <div className="pointer-events-auto flex items-center gap-2">
            <AnimatedThemeToggler variant="circle" duration={580} />

            <button
              ref={menuBtnRef}
              type="button"
              onClick={toggleMenu}
              aria-expanded={menuOpen}
              aria-controls="portfolio-menu-overlay"
              className={`inline-flex h-[36px] min-w-[88px] cursor-pointer items-center justify-center gap-2.5 rounded-full border px-4 text-[12.5px] font-medium uppercase tracking-[0.08em] backdrop-blur-xl transition-all duration-300 active:scale-95 ${
                menuOpen
                  ? openBtnTone
                  : "border-black/15 bg-[#F3F2EE]/55 text-[#111111] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.18)] hover:border-black/35 hover:bg-[#111111] hover:text-[#F3F2EE] dark:border-white/20 dark:bg-[#0B0B0B]/55 dark:text-[#F3F2EE] dark:shadow-[0_10px_28px_-8px_rgba(0,0,0,0.45)] dark:hover:border-white/40 dark:hover:bg-[#F3F2EE] dark:hover:text-[#0B0B0B]"
              } ${menuOpen ? styles.isOpen : ""}`}
            >
              <span className={styles.toggleLabelWrap}>
                <span className={`${styles.toggleLabel} ${styles.toggleLabelMenu}`}>
                  Menu
                </span>
                <span className={`${styles.toggleLabel} ${styles.toggleLabelClose}`}>
                  Close
                </span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen Split-Screen Shoji Menu Overlay */}
      <nav
        id="portfolio-menu-overlay"
        ref={overlayRef}
        role="dialog"
        aria-modal={menuOpen}
        aria-hidden={!overlayVisible}
        aria-label="Primary navigation"
        className={`${styles.menuOverlay} ${
          isDarkPage ? styles.themeDark : styles.themeLight
        } ${overlayVisible ? styles.menuOverlayVisible : ""}`}
      >
        {/* Left Shoji Panel — 6 Hairline Rows matching Homepage Order */}
        <div ref={leftPanelRef} className={styles.leftPanel}>
          <ul
            className={styles.menuList}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {MENU_ITEMS.map((item, idx) => (
              <li
                key={item.index}
                className={styles.menuRow}
                onMouseEnter={() => setHoveredIdx(idx)}
              >
                <a
                  href={item.href}
                  tabIndex={menuOpen ? 0 : -1}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  onClick={(e) => handleNavClick(e, item)}
                  className={styles.menuLink}
                >
                  <span className={styles.titleMask}>
                    <span
                      ref={(el) => {
                        titleRefs.current[idx] = el;
                      }}
                      className={styles.titleInner}
                    >
                      <span className={`font-mono ${styles.rowIndex}`}>
                        {item.index}
                      </span>
                      <span className={styles.rowLabel}>{item.label}</span>
                    </span>
                  </span>
                </a>

                <span
                  ref={(el) => {
                    dividerRefs.current[idx] = el;
                  }}
                  aria-hidden="true"
                  className={styles.rowDivider}
                />
              </li>
            ))}
          </ul>
        </div>

        {/* Right Shoji Panel — Editorial Emblem & Metadata */}
        <div ref={rightPanelRef} className={styles.rightPanel}>
          {/* Top Centered Japanese Monogram Emblem */}
          <div className="flex flex-1 flex-col items-center justify-center">
            <div
              ref={emblemRef}
              className="flex flex-col items-center gap-4 select-none"
            >
              <div
                className={`flex h-40 w-40 items-center justify-center rounded-full border transition-colors duration-300 lg:h-48 lg:w-48 ${rightEmblemBorder}`}
              >
                <span
                  className={`text-[4.25rem] font-light leading-none tracking-tight transition-all duration-300 lg:text-[5rem] ${rightEmblemText}`}
                >
                  {activeEmblem}
                </span>
              </div>
              <span
                className={`font-mono text-[11px] tracking-[0.28em] ${rightMuted}`}
              >
                {activeJpSub}
              </span>
            </div>
          </div>

          {/* Bottom 2x2 Metadata Grid */}
          <div ref={metaGridRef} className="w-full">
            <div
              className={`grid grid-cols-2 gap-x-8 gap-y-7 border-t pt-8 ${rightDivider}`}
            >
              <div>
                <span
                  className={`mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] ${rightMuted}`}
                >
                  Email
                </span>
                <a
                  href="https://mail.google.com/mail/?view=cm&fs=1&to=adlianto008%40gmail.com&su=Project%20Inquiry"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
                      e.preventDefault();
                      window.location.href =
                        "mailto:adlianto008@gmail.com?subject=Project%20Inquiry";
                    }
                  }}
                  tabIndex={menuOpen ? 0 : -1}
                  className={`text-[12.5px] transition-colors ${rightSubText}`}
                >
                  adlianto008@gmail.com
                </a>
              </div>

              <div>
                <span
                  className={`mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] ${rightMuted}`}
                >
                  Location
                </span>
                <p className={`text-[12.5px] leading-relaxed ${rightBodyText}`}>
                  Cirebon, West Java
                  <br />
                  Indonesia
                </p>
              </div>

              <div>
                <span
                  className={`mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] ${rightMuted}`}
                >
                  Social
                </span>
                <a
                  href="https://github.com/Adlianto"
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={menuOpen ? 0 : -1}
                  className={`group inline-flex items-center gap-1 text-[12.5px] transition-colors ${rightSubText}`}
                >
                  <span>GitHub</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              </div>

              <div>
                <span
                  className={`mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] ${rightMuted}`}
                >
                  Focus
                </span>
                <p className={`text-[12.5px] leading-relaxed ${rightBodyText}`}>
                  Full-Stack Web &amp;
                  <br />
                  Systems Tooling
                </p>
              </div>
            </div>

            <div
              className={`mt-8 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] ${rightFoot}`}
            >
              <span>© 2026 Adlianto</span>
              <span>ID / JP · Editorial</span>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
