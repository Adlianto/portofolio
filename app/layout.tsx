import type { Metadata } from "next";
import { Inter, Geist_Mono, Geist } from "next/font/google";
import { ThemeProvider } from "../components/ThemeProvider";
import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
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
      className={cn("dark", "h-full", "antialiased", inter.variable, geistMono.variable, "font-sans", geist.variable)}
    >
      <body className="min-h-full bg-[#F3F2EE] text-[#111111] transition-colors duration-300 selection:bg-black/15 selection:text-black dark:bg-[#0B0B0B] dark:text-white dark:selection:bg-white/20 dark:selection:text-white">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
