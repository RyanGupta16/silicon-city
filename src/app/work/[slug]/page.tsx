import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LiveDemo from "@/components/LiveDemo";
import ProjectLinks from "@/components/ProjectLinks";
import { getProject, projects } from "@/content/projects";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  const url = `/work/${p.slug}/`;
  return {
    title: p.title,
    description: p.tagline,
    alternates: { canonical: url },
    openGraph: { url, title: `${p.title} · Ryan Gupta`, description: p.tagline, images: ["/og.jpg"] },
  };
}

const kicker = "font-mono text-xs tracking-widest text-copper";
const panel = "pointer-events-auto border border-white/10 bg-wafer/85 p-6 backdrop-blur-md sm:p-8";
// Columns per metric count, so the grid never ends in an empty cell (full class names for Tailwind).
const METRIC_COLS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
};

// Case study, read from inside the district: the persistent canvas flies to a rooftop view of this
// district (station "w-hero") and pulls back as you read ("w-body").
export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const i = projects.findIndex((p) => p.slug === slug);
  const p = projects[i];
  if (!p) notFound();
  const next = projects[(i + 1) % projects.length];

  return (
    <main className="pointer-events-none relative z-10 mx-auto max-w-6xl px-6 sm:px-10">
      <section data-station="w-hero" className="pointer-events-none flex min-h-svh flex-col justify-end pb-16">
        <div className={`${panel} max-w-xl`}>
          <Link href={`/#d${i}`} className="font-mono text-[11px] tracking-widest text-muted hover:text-ink">
            ← BACK TO THE DIE
          </Link>
          <p className="mt-8 font-mono text-xs tracking-widest text-pulse">
            {p.district.part} · {p.district.name.toUpperCase()} · {p.period.toUpperCase()}
          </p>
          <h1 className="mt-3 text-5xl font-semibold tracking-tight sm:text-6xl">{p.title}</h1>
          <p className="mt-4 text-lg text-muted">{p.tagline}</p>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <ProjectLinks project={p} />
          </div>
          <p className="mt-10 font-mono text-[11px] tracking-widest text-muted">
            SIGNATURE: {p.district.signature.toUpperCase()} · SCROLL FOR THE DATASHEET ↓
          </p>
        </div>
      </section>

      <section data-station="w-body" className="pointer-events-none max-w-2xl space-y-6 pb-32 pt-16">
        <div className={panel}>
          <h2 className={kicker}>01 · OVERVIEW</h2>
          <p className="mt-4 leading-relaxed">{p.summary}</p>
          <h3 className={`${kicker} mt-8`}>02 · THE PROBLEM</h3>
          <p className="mt-4 leading-relaxed text-muted">{p.problem}</p>
        </div>

        {p.demo && (
          <div className={panel}>
            <h2 className={kicker}>LIVE · TRY IT</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              The real thing, not a recording: the trained models run in this page.
            </p>
            <LiveDemo src={p.demo} title={p.title} />
          </div>
        )}

        <div className={panel}>
          <h2 className={kicker}>03 · WHAT I BUILT</h2>
          <ul className="mt-4 space-y-3">
            {p.built.map((b) => (
              <li key={b} className="flex gap-3 leading-relaxed">
                <span className="mt-2 size-1.5 shrink-0 bg-pulse" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={panel}>
          <h2 className={kicker}>04 · CHARACTERISTICS</h2>
          <dl className={`mt-4 grid gap-px bg-white/10 ${METRIC_COLS[p.metrics.length] ?? METRIC_COLS[4]}`}>
            {p.metrics.map((m) => (
              <div key={m.label} className="bg-wafer/90 p-4">
                <dt className="font-mono text-[11px] tracking-widest text-muted">{m.label.toUpperCase()}</dt>
                <dd className="mt-2 text-lg font-medium text-pulse">{m.value}</dd>
              </div>
            ))}
          </dl>
          <h3 className={`${kicker} mt-8`}>05 · STACK</h3>
          <ul className="mt-4 flex flex-wrap gap-2">
            {p.stack.map((s) => (
              <li key={s} className="border border-white/15 px-2 py-1 font-mono text-xs">{s}</li>
            ))}
          </ul>
          {p.credit && (
            <>
              <h3 className={`${kicker} mt-8`}>06 · CREDIT</h3>
              <p className="mt-4 border-l-2 border-copper pl-4 text-sm leading-relaxed text-muted">{p.credit}</p>
            </>
          )}
        </div>

        <div className={`${panel} flex flex-wrap items-center justify-between gap-6`}>
          <div className="flex flex-wrap items-center gap-6">
            <ProjectLinks project={p} />
          </div>
          <Link
            href={`/work/${next.slug}/`}
            className="border border-copper/60 bg-copper/10 px-3 py-2 font-mono text-xs tracking-widest text-copper hover:bg-copper/20"
          >
            NEXT: {next.district.part} {next.title.toUpperCase()} →
          </Link>
        </div>
      </section>
    </main>
  );
}
