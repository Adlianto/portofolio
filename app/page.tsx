import HeroSection from "../components/section/HeroSection";
import AboutSection from "../components/section/AboutSection";
import ProjectsSection from "../components/section/ProjectsSection";
import ExperienceSection from "../components/section/ExperienceSection";
import ContactSection from "../components/section/ContactSection";
import { VelocityMarquee } from "../components/ui/VelocityMarquee";


export default function Home() {
  return (
    <main className="min-h-dvh bg-[#F3F2EE] text-[#111111] dark:bg-[#0B0B0B] dark:text-white">
      <HeroSection />
      <AboutSection />
      <ProjectsSection />
      <ExperienceSection />
      <div className="relative z-10 border-y border-black/[0.07] bg-white/35 dark:border-white/[0.06] dark:bg-white/[0.015]">
        <VelocityMarquee />
      </div>
      <ContactSection />
    </main>
  );
}
