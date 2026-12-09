"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Check, Copy } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const EMAIL = "abcdefgh.dev@example.com"; // ganti dengan email aslimu

export default function FooterSection() {
    const [copied, setCopied] = useState(false);

    const footerRef = useRef<HTMLElement | null>(null);
    const topAreaRef = useRef<HTMLDivElement | null>(null);
    const megaTextRef = useRef<HTMLDivElement | null>(null);

    const handleCopyEmail = async () => {
        try {
            await navigator.clipboard.writeText(EMAIL);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    useEffect(() => {
        const footerEl = footerRef.current;
        const topArea = topAreaRef.current;
        const megaEl = megaTextRef.current;
        if (!footerEl || !topArea) return;

        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;
        if (prefersReducedMotion) return;

        const mm = gsap.matchMedia();

        mm.add("(min-width: 961px)", () => {
            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: footerEl,
                    start: "top top",
                    end: "+=1000",
                    pin: true,
                    scrub: 0.6,
                    invalidateOnRefresh: true,
                },
            });

            tl.to({}, { duration: 0.22 }).to(
                topArea,
                {
                    y: () => -(window.innerHeight * 0.44),
                    ease: "power2.inOut",
                    duration: 0.78,
                },
                0.22
            );

            if (megaEl) {
                tl.fromTo(
                    megaEl,
                    { y: 36, scale: 0.96, opacity: 0.35 },
                    { y: 0, scale: 1, opacity: 1, ease: "power2.out", duration: 0.78 },
                    0.22
                );
            }
        });

        return () => mm.revert();
    }, []);

    return (
        <footer
            id="contact"
            ref={footerRef}
            className="relative z-10 w-full overflow-hidden border-t border-black/[0.08] bg-[#F3F2EE] text-[#111111] lg:h-screen dark:border-white/[0.08] dark:bg-[#0B0B0B] dark:text-[#F5F3EE]"
        >
            <div className="relative h-full w-full">
                {/* Bagian Atas: Naik setengah layar saat di-scroll */}
                <div
                    ref={topAreaRef}
                    className="relative z-20 flex w-full flex-col justify-center bg-[#F3F2EE] px-5 pt-16 pb-8 sm:px-10 lg:h-screen lg:px-14 lg:py-12 dark:bg-[#0B0B0B]"
                >
                    <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-6 border-b border-black/[0.09] pb-10 dark:border-white/[0.09]">
                        <h3 className="max-w-xl text-[clamp(1.85rem,3.4vw,3rem)] font-normal leading-[1.08] tracking-[-0.03em] text-[#111111] dark:text-white">
                            Building resilient systems and thoughtful web interfaces.
                        </h3>

                        <div className="flex flex-wrap items-center gap-3">
                            <a
                                href={`mailto:${EMAIL}`}
                                className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-5 py-3 text-[13px] font-medium text-white transition-opacity hover:opacity-85 dark:bg-[#F5F3EE] dark:text-[#0B0B0B]"
                            >
                                <span>Get in Touch</span>
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>

                            <button
                                type="button"
                                onClick={handleCopyEmail}
                                className="inline-grid cursor-pointer items-center rounded-full border border-black/15 px-4 py-3 font-mono text-[11.5px] text-neutral-700 transition-colors hover:border-black hover:text-black dark:border-white/15 dark:text-white/75 dark:hover:border-white dark:hover:text-white"
                            >
                                <span
                                    aria-hidden={copied}
                                    className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-opacity duration-150 ${copied ? "invisible opacity-0" : "visible opacity-100"
                                        }`}
                                >
                                    <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>{EMAIL}</span>
                                </span>

                                <span
                                    aria-hidden={!copied}
                                    className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-opacity duration-150 ${copied ? "visible opacity-100" : "invisible opacity-0"
                                        }`}
                                >
                                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>Copied</span>
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* Grid 4 Kolom */}
                    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 pt-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
                        <div>
                            <span className="mb-4 block font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-500 dark:text-white/45">
                                Navigation
                            </span>
                            <ul className="flex flex-col gap-2.5 text-[14px]">
                                <li>
                                    <a href="#hero" className="text-neutral-700 transition-colors hover:text-[#111111] dark:text-white/70 dark:hover:text-white">
                                        Overview
                                    </a>
                                </li>
                                <li>
                                    <a href="#about" className="text-neutral-700 transition-colors hover:text-[#111111] dark:text-white/70 dark:hover:text-white">
                                        About
                                    </a>
                                </li>
                                <li>
                                    <a href="#projects" className="text-neutral-700 transition-colors hover:text-[#111111] dark:text-white/70 dark:hover:text-white">
                                        Selected Works
                                    </a>
                                </li>
                                <li>
                                    <a href="#stack" className="text-neutral-700 transition-colors hover:text-[#111111] dark:text-white/70 dark:hover:text-white">
                                        Core Stack
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <span className="mb-4 block font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-500 dark:text-white/45">
                                Profiles
                            </span>
                            <ul className="flex flex-col gap-2.5 text-[14px]">
                                <li>
                                    <a
                                        href="https://github.com/Adlianto"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group inline-flex items-center gap-1 text-neutral-700 transition-colors hover:text-[#111111] dark:text-white/70 dark:hover:text-white"
                                    >
                                        <span>GitHub</span>
                                        <ArrowUpRight className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <span className="mb-4 block font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-500 dark:text-white/45">
                                Location &amp; Focus
                            </span>
                            <p className="mt-1 text-[13.5px] leading-[1.65] text-neutral-600 dark:text-white/60">
                                Cirebon, West Java, Indonesia
                                <br />
                                Full-Stack Web &amp; Systems Tooling
                            </p>
                        </div>

                        <div>
                            <span className="mb-4 block font-mono text-[11px] uppercase tracking-[0.12em] text-neutral-500 dark:text-white/45">
                                Availability
                            </span>
                            <p className="text-[13.5px] leading-[1.65] text-neutral-600 dark:text-white/60">
                                Open to collaborative engineering projects, web applications, and clean interface builds.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Bagian Bawah: Teks Raksasa Halus + Copyright Bar */}
                <div className="relative z-10 flex flex-col justify-end px-4 pt-8 pb-6 sm:px-8 lg:absolute lg:inset-x-0 lg:bottom-0 lg:h-[52vh] lg:pt-2 lg:pb-6">
                    <div
                        ref={megaTextRef}
                        aria-hidden="true"
                        className="mt-auto mb-3 w-full select-none overflow-hidden text-center font-sans text-[20vw] font-semibold uppercase leading-[0.88] tracking-[-0.04em] text-black/40 dark:text-white/40"
                    >
                        ADLIANTO
                    </div>

                    <div className="mx-auto flex w-full max-w-7xl flex-col justify-between gap-2 border-t border-black/[0.08] pt-4 font-mono text-[11px] uppercase tracking-[0.08em] text-neutral-500 sm:flex-row sm:items-center dark:border-white/[0.08] dark:text-white/45">
                        <span>© 2026 Adlianto</span>
                        <span>Cirebon, Indonesia</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}