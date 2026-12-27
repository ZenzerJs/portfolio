import { notFound } from "next/navigation";
import { getProjectBySlug, projects } from "@/content/projects";
import { renderProjectOgImage } from "@/lib/winterOgImage";

export const alt = "Project case study · Jayden Saha";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();
  return renderProjectOgImage(project);
}
