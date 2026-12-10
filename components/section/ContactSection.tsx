"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { useTheme } from "../ui/ThemeProvider";
import { scrollToSection } from "@/lib/scroll";
import styles from "./ContactSection.module.css";

const EMAIL = "abcdefgh.dev@example.com";

export default function ContactSection() {
  const { theme } = useTheme();
  const isDarkPage = theme === "dark";

  const [copied, setCopied] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLSpanElement | null>(null);

  // Smooth scroll-driven progress (--contact-scroll: 0 -> 1)
  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      section.style.setProperty("--contact-scroll", "1");
      section.dataset.visible = "true";
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const sectionRect = section.getBoundingClientRect();
      const stickyRect = sticky.getBoundingClientRect();
      const scrollableDistance = Math.max(
        sectionRect.height - stickyRect.height,
        1
      );
      const progress = Math.min(
        Math.max(-sectionRect.top / scrollableDistance, 0),
        1
      );

      section.style.setProperty("--contact-scroll", progress.toFixed(4));
      section.dataset.visible = progress > 0.22 ? "true" : "false";
    };

    const scheduleUpdate = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    const resizeObserver = new ResizeObserver(scheduleUpdate);
    updateProgress();
    resizeObserver.observe(section);
    resizeObserver.observe(sticky);

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    window.visualViewport?.addEventListener("resize", scheduleUpdate);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.visualViewport?.removeEventListener("resize", scheduleUpdate);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleBackToTop = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    scrollToSection("#home");
  };

  // Subtle magnetic pull on the circular arrow badge when hovering the Email CTA
  const handleCtaPointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType === "touch" || !iconRef.current) return;
    const rect = iconRef.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
    const clampedX = Math.max(-10, Math.min(10, dx));
    const clampedY = Math.max(-10, Math.min(10, dy));
    iconRef.current.style.transform = `translate3d(${clampedX.toFixed(
      1
    )}px, ${clampedY.toFixed(1)}px, 0) rotate(8deg)`;
  };

  const handleCtaPointerLeave = () => {
    if (!iconRef.current) return;
    iconRef.current.style.transform = "";
  };

  return (
    <section
      ref={sectionRef}
      id="contact"
      data-visible="false"
      aria-labelledby="contact-heading"
      className={`${styles.contact} ${!isDarkPage ? styles.themeLight : ""}`}
    >
      <div ref={stickyRef} className={styles.sticky} data-index="08">
        {/* Scroll-Driven Curtain Layer */}
        <div className={styles.curtain} aria-hidden="true" />

        {/* Split-Parallax Intro Layer */}
        <div className={styles.intro} aria-hidden="true">
          <span className={`font-mono ${styles.introEyebrow}`}>
            One last thing · 06 / Contact
          </span>

          <p className={styles.introTitle}>
            <span>Adlianto</span>
            <span>アドリアント</span>
          </p>

          <span className={`font-mono ${styles.introScroll}`}>
            Continue scrolling ↓
          </span>
        </div>

        {/* Top Editorial Header Row */}
        <header className={`font-mono ${styles.header}`}>
          <div className={styles.headerLeft}>
            <span aria-hidden="true" className={styles.headerIndex}>
              06
            </span>
            <span>Contact</span>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              onClick={handleCopyEmail}
              className={styles.headerActionBtn}
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy Email</span>
                </>
              )}
            </button>

            <a
              href="https://github.com/Adlianto"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.headerActionBtn}
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </header>

        {/* Main Editorial Body & Interactive Email Pill */}
        <div className={styles.body}>
          <p className={`font-mono ${styles.prompt}`}>Have a project in mind?</p>

          <h2
            id="contact-heading"
            className={styles.headline}
            aria-label="Let's build something precise together."
          >
            <span className={styles.line} aria-hidden="true">
              <span>Let&apos;s build</span>
            </span>
            <span className={styles.line} aria-hidden="true">
              <span>something precise</span>
            </span>
            <span
              className={`${styles.line} ${styles.lineLast}`}
              aria-hidden="true"
            >
              <span>together.</span>
            </span>
          </h2>

          <a
            href={`mailto:${EMAIL}`}
            onPointerMove={handleCtaPointerMove}
            onPointerLeave={handleCtaPointerLeave}
            className={styles.emailCta}
          >
            <span className={styles.emailCopy}>
              <span className={`font-mono ${styles.emailEyebrow}`}>
                Start a conversation
              </span>
              <span className={styles.emailAddress}>{EMAIL}</span>
            </span>

            <span
              ref={iconRef}
              className={styles.emailIcon}
              aria-hidden="true"
            >
              <svg viewBox="0 0 32 32">
                <path d="M7 25 25 7M11 7h14v14" />
              </svg>
            </span>
          </a>
        </div>

        {/* Bottom Footer Bar */}
        <footer className={`font-mono ${styles.footerBar}`}>
          <span>© 2026 Adlianto</span>
          <span className={styles.footerMid}>
            Cirebon, ID · Full-Stack &amp; Systems
          </span>
          <a
            href="#home"
            onClick={handleBackToTop}
            className={styles.backTopLink}
          >
            <span>Back to top</span>
            <span aria-hidden="true">↑</span>
          </a>
        </footer>
      </div>
    </section>
  );
}
