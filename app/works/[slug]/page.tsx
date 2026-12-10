import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ALL_PROJECTS,
  getNextProject,
  getProjectBySlug,
} from "@/lib/projects";
import WorkDetail from "@/components/ui/WorkDetail";

export function generateStaticParams() {
  return ALL_PROJECTS.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return {
      title: "Project Not Found — Adlianto",
    };
  }

  return {
    title: `${project.title} — Works Archive`,
    description: project.summary,
  };
}

export default async function WorkDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const nextProject = getNextProject(project.slug);

  return <WorkDetail project={project} nextProject={nextProject} />;
}
