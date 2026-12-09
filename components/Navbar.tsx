"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { AnimatedThemeToggler } from "./ui/AnimatedThemeToggler";

interface NavbarProps {
  revealed?: boolean;
}

const MENU_ITEMS = [
  { index: "01", label: "Home", meta: "Overview & interactive portrait", href: "#home" },
  { index: "02", label: "About", meta: "Profile, philosophy & code identity", href: "#about" },
  { index: "03", label: "Works", meta: "Selected full-stack & UI projects", href: "#projects" },
  { index: "04", label: "Stack", meta: "Next.js, Laravel, TypeScript & Motion", href: "#stack" },
  { index: "05", label: "Contact", meta: "Collaborations & freelance inquiries", href: "#contact" },
];

export default function Navbar({ revealed = true }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    setMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 }}
        transition={{
          duration: 0.52,
          delay: revealed ? 0.34 : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="pointer-events-none fixed inset-x-0 top-0 z-40 px-5 pt-5 sm:px-10 sm:pt-7"
      >
        <div className="flex w-full items-center justify-end">
          {/* Top-Right: Animated Theme Toggler (left of Menu) + Menu Pill */}
          <div className="pointer-events-auto flex items-center gap-2">
            <AnimatedThemeToggler variant="circle" duration={580} />

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="portfolio-menu-drawer"
              className="inline-flex h-[36px] cursor-pointer items-center gap-2.5 rounded-full border border-black/15 bg-white/85 px-4 text-[13.5px] font-normal tracking-[-0.01em] text-[#111111] backdrop-blur-md transition-all duration-200 hover:border-black/30 hover:bg-white active:scale-95 dark:border-white/[0.13] dark:bg-[#161616]/85 dark:text-white/90 dark:hover:border-white/30 dark:hover:bg-[#222222]"
            >
              <span
                aria-hidden="true"
                className="relative flex h-2.5 w-3 flex-col justify-center gap-[3.5px]"
              >
                <span
                  className={`block h-[1.25px] w-full rounded-full bg-[#111111]/85 transition-transform duration-200 dark:bg-white/85 ${
                    menuOpen ? "translate-y-[2.4px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`block h-[1.25px] w-full rounded-full bg-[#111111]/85 transition-transform duration-200 dark:bg-white/85 ${
                    menuOpen ? "-translate-y-[2.4px] -rotate-45" : ""
                  }`}
                />
              </span>
              <span>{menuOpen ? "Close" : "Menu"}</span>
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="portfolio-menu-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-[35] bg-black/40 backdrop-blur-sm dark:bg-black/65"
          >
            <motion.nav
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="mx-5 mt-20 max-w-md rounded-3xl border border-black/10 bg-white/95 p-5 shadow-2xl sm:ml-auto sm:mr-10 sm:mt-[78px] dark:border-white/[0.1] dark:bg-[#141414]/95"
            >
              <ul className="flex flex-col divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                {MENU_ITEMS.map((item) => (
                  <li key={item.index}>
                    <a
                      href={item.href}
                      onClick={(e) => handleNavClick(e, item.href)}
                      className="group flex items-center justify-between py-3.5 transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-[11px] text-neutral-500 dark:text-white/40">
                            {item.index}
                          </span>
                          <span className="text-[16px] font-normal tracking-[-0.02em] text-[#111111] dark:text-white">
                            {item.label}
                          </span>
                        </div>
                        <p className="mt-0.5 pl-6 text-[12.5px] text-neutral-600 dark:text-white/50">
                          {item.meta}
                        </p>
                      </div>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-black/10 text-neutral-600 transition-all group-hover:border-black group-hover:bg-black group-hover:text-white dark:border-white/10 dark:text-white/60 dark:group-hover:border-white/30 dark:group-hover:bg-white dark:group-hover:text-black">
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
