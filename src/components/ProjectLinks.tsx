import type { Project } from "@/content/projects";

// External links for a project: live site and public repo, whichever exist.
export default function ProjectLinks({ project }: { project: Project }) {
  const links = [
    project.live && { label: "LIVE ↗", href: project.live },
    project.repo && { label: "GITHUB ↗", href: project.repo },
  ].filter(Boolean) as { label: string; href: string }[];

  if (links.length === 0) return <span className="font-mono text-[11px] tracking-widest text-muted">PRIVATE BUILD</span>;
  return (
    <>
      {links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs tracking-widest text-ink underline decoration-copper underline-offset-4 hover:text-copper"
        >
          {l.label}
        </a>
      ))}
    </>
  );
}
