import HeroSection from "../components/HeroSection";
import AboutSection from "../components/AboutSection";
import ProjectsSection from "../components/ProjectsSection";
import ExperienceSection from "../components/ExperienceSection";
import ContactSection from "../components/ContactSection";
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
