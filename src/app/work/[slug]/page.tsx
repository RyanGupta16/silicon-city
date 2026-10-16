import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, projects } from "@/content/projects";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const p = getProject((await params).slug);
  return p ? { title: `${p.title} — Ryan Gupta`, description: p.tagline } : {};
}

// Case-study page: fast HTML, no heavy 3D. District header render comes in M5.
export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const p = getProject((await params).slug);
  if (!p) notFound();

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Link href="/" className="font-mono text-xs text-muted hover:text-ink">← back to the die</Link>
      <p className="mt-10 font-mono text-xs tracking-widest text-copper">
        {p.district.part} · {p.district.name.toUpperCase()} · {p.period}
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{p.title}</h1>
      <p className="mt-4 text-lg text-muted">{p.tagline}</p>

      {p.credit && <p className="mt-6 border-l-2 border-copper pl-4 text-sm text-muted">{p.credit}</p>}

      <h2 className="mt-12 font-mono text-xs tracking-widest text-copper">STACK</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {p.stack.map((s) => (
          <li key={s} className="border border-white/15 px-2 py-1 font-mono text-xs">{s}</li>
        ))}
      </ul>

      <h2 className="mt-12 font-mono text-xs tracking-widest text-copper">HIGHLIGHTS</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5">
        {p.highlights.map((h) => <li key={h}>{h}</li>)}
      </ul>

      {p.links.length > 0 && (
        <p className="mt-12 flex gap-6">
          {p.links.map((l) => (
            <a key={l.href} href={l.href} className="underline decoration-copper underline-offset-4">{l.label}</a>
          ))}
        </p>
      )}
    </main>
  );
}
