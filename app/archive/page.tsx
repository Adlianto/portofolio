import type { Metadata } from "next";
import ArchiveExperience from "@/components/spiral/ArchiveExperience";

export const metadata: Metadata = {
  title: "Project",
  description:
    "Interactive WebGL 3D Spiral project archive with case studies and motion films.",
};

export default function ArchivePage() {
  return <ArchiveExperience />;
}
