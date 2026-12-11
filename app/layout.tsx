import type { Metadata } from "next";
import { Inter_Tight, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "../components/ui/ThemeProvider";
import { PageTransitionProvider } from "../components/ui/PageTransitionProvider";
import GuestbookWidget from "../components/ui/GuestbookWidget";
import "./globals.css";
import { cn } from "@/lib/utils";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Portofolio.",
  description:
    "Full-Stack Developer focused on resilient backend architecture and expressive web interfaces.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "dark",
        "h-full",
        "antialiased",
        interTight.variable,
        geistMono.variable,
        "font-sans"
      )}
    >
      <head>
        <link
          rel="preload"
          as="image"
          href="/pilot-portrait.webp"
          fetchPriority="high"
        />
        <link
          rel="preload"
          as="image"
          href="/pilot-atlas.webp"
          fetchPriority="high"
        />
      </head>
      <body className="min-h-full bg-[#F3F2EE] text-[#111111] transition-colors duration-300 selection:bg-black/15 selection:text-black dark:bg-[#0B0B0B] dark:text-white dark:selection:bg-white/20 dark:selection:text-white">
        <ThemeProvider>
          <PageTransitionProvider>
            {children}
            <GuestbookWidget />
          </PageTransitionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
