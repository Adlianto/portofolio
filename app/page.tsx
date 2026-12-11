import dynamic from "next/dynamic";
import HeroSection from "../components/section/HeroSection";

// Code-split below-the-fold sections (default ssr: true preserves SEO, anchors, and CLS = 0)
const AboutSection = dynamic(
  () => import("../components/section/AboutSection")
);
const ProjectsSection = dynamic(
  () => import("../components/section/ProjectsSection")
);
const ContactSection = dynamic(
  () => import("../components/section/ContactSection")
);
const VelocityMarquee = dynamic(() =>
  import("../components/ui/VelocityMarquee").then((m) => ({
    default: m.VelocityMarquee,
  }))
);

export default function Home() {
  return (
    <main className="min-h-dvh bg-[#F3F2EE] text-[#111111] dark:bg-[#0B0B0B] dark:text-white">
      <HeroSection />
      <AboutSection />
      <ProjectsSection />
      <div className="relative z-10 border-y border-black/[0.07] bg-white/35 dark:border-white/[0.06] dark:bg-white/[0.015]">
        <VelocityMarquee />
      </div>
      <ContactSection />
    </main>
  );
}
