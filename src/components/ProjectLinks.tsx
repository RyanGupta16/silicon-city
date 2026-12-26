import type { Project } from "@/content/projects";

// External links for a project: live site and public repo, whichever exist.
export default function ProjectLinks({ project }: { project: Project }) {
  const links = [
    project.live && { label: "Live site", href: project.live },
    project.repo && { label: "Source code", href: project.repo },
  ].filter(Boolean) as { label: string; href: string }[];

  if (links.length === 0) return <span className="text-sm text-muted">Private build</span>;
  return links.map((l) => (
    <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="link font-medium">
      {l.label}
    </a>
  ));
}
