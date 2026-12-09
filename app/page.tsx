import SmoothScrollProvider from "../components/SmoothScrollProvider";
import HeroSection from "../components/HeroSection";
import AboutSection from "../components/AboutSection";
import ProjectsSection from "../components/ProjectsSection";
import StackSection from "../components/StackSection";
import ContactSection from "../components/ContactSection";
import { Contact } from "lucide-react";

export default function Home() {
  return (
    <SmoothScrollProvider>
      <main
        id="home"
        className="min-h-dvh bg-[#F3F2EE] text-[#111111] dark:bg-[#0B0B0B] dark:text-white"
      >
        <HeroSection />
        <AboutSection />
        <ProjectsSection />
        <StackSection />
        <ContactSection/>
      </main>
    </SmoothScrollProvider>
  );
}