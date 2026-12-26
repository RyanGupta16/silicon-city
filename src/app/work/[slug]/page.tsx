import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Figure from "@/components/Figures";
import { labs } from "@/components/labs";
import LiveDemo from "@/components/LiveDemo";
import ProjectLinks from "@/components/ProjectLinks";
import SystemTrace from "@/components/SystemTrace";
import { HUES } from "@/content/hues";
import { pipelines } from "@/content/pipelines";
import { getProject, projects } from "@/content/projects";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  const url = `/work/${p.slug}/`;
  const card = { title: `${p.title} · Ryan Gupta`, description: p.tagline, images: [{ url: `/og/${p.slug}.jpg`, width: 1200, height: 630, alt: `${p.title}. ${p.tagline}` }] };
  return {
    title: p.title,
    description: p.tagline,
    alternates: { canonical: url },
    openGraph: { url, ...card },
    twitter: { card: "summary_large_image", ...card },
  };
}

const h2 = "display text-3xl sm:text-4xl";

// Case study, read beside the object: the persistent canvas moves in on the project's object (station "w-hero") and
// pulls back as you read ("w-body").
export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const i = projects.findIndex((p) => p.slug === slug);
  const p = projects[i];
  if (!p) notFound();
  const next = (i + 1) % projects.length;
  const { Lab, ...lab } = labs[p.slug];

  return (
    <main
      id="content"
      className="pointer-events-none relative z-10 px-(--gutter)"
      style={{ "--hue": HUES[i], "--accent": HUES[i] } as React.CSSProperties}
    >
      <section data-station="w-hero" className="flex min-h-svh items-end pb-12 wide:items-center wide:pb-0">
        <div className="sheet pointer-events-auto w-full max-w-[min(32rem,42vw)]">
          <Link href="/#projects" className="text-muted hover:text-ink">
            All projects
          </Link>
          <h1 className="display mt-6 text-[clamp(2.5rem,5vw,4.75rem)]">{p.title}</h1>
          <p className="mt-6 max-w-xl text-balance text-lg leading-snug sm:text-xl sm:leading-snug">{p.tagline}</p>
          <p className="mt-5 text-muted">
            <span className="font-medium text-(--hue)">{p.kind}</span>, {p.period}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a href="#try" className="btn btn-hue">
              Try it
            </a>
            <ProjectLinks project={p} />
          </div>
        </div>
      </section>

      <div data-station="w-body" className="pointer-events-auto panel -mx-(--gutter) space-y-20 px-(--gutter) pb-24 pt-10 sm:space-y-28 wide:max-w-3xl wide:pr-24">
        <section className="space-y-5">
          <h2 className={h2}>The problem</h2>
          <p className="text-lg leading-relaxed">{p.problem}</p>
          <p className="leading-relaxed text-muted">{p.summary}</p>
        </section>

        <section>
          <h2 className={h2}>In numbers</h2>
          <dl className={`mt-8 grid grid-cols-2 gap-x-6 gap-y-8 ${p.metrics.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
            {p.metrics.map((m) => (
              <div key={m.label} className="flex flex-col-reverse justify-end border-t-2 border-(--hue) pt-3">
                <dt className="mt-1.5 text-sm leading-snug text-muted">{m.label}</dt>
                <dd className="whitespace-nowrap text-2xl font-medium leading-tight tracking-tight tabular-nums">{m.value}</dd>
              </div>
            ))}
          </dl>
          <Figure slug={p.slug} />
        </section>

        <section id="try" className="scroll-mt-24">
          <h2 className={h2}>{lab.title}</h2>
          <p className="mt-4 leading-relaxed text-muted">{lab.intro}</p>
          <div className="mt-8 border-t border-ink/30 pt-7">
            <Lab />
          </div>
          <p className="mt-6 text-sm text-muted">{lab.note}</p>
        </section>

        {p.demo && (
          <section>
            <h2 className={h2}>Run the trained models</h2>
            <p className="mt-4 leading-relaxed text-muted">The real thing, not a recording: all four models run in this page.</p>
            <LiveDemo src={p.demo} title={p.title} />
          </section>
        )}

        <section>
          <h2 className={h2}>How it works</h2>
          <div className="mt-6">
            <SystemTrace stages={pipelines[p.slug]} title={p.title} />
          </div>
        </section>

        <section>
          <h2 className={h2}>What I built</h2>
          <ul className="mt-6 space-y-5">
            {p.built.map((b) => (
              <li key={b} className="border-t border-ink/15 pt-5 leading-relaxed">
                {b}
              </li>
            ))}
          </ul>
          <p className="mt-10 border-t border-ink/15 pt-5 leading-relaxed">
            <span className="text-muted">Built with</span> {p.stack.join(", ")}.
          </p>
          {p.credit && <p className="mt-5 leading-relaxed text-muted">{p.credit}</p>}
          <p className="mt-8 flex flex-wrap gap-6">
            <ProjectLinks project={p} />
          </p>
        </section>

        <nav aria-label="Next project">
          <Link href={`/work/${projects[next].slug}/`} className="group block border-t border-ink/20 pt-8" style={{ "--hue": HUES[next] } as React.CSSProperties}>
            <span className="text-muted">Next project</span>
            <span className="display mt-2 block text-4xl transition-colors duration-200 group-hover:text-(--hue) sm:text-5xl">{projects[next].title}</span>
            <span className="mt-4 block leading-relaxed text-muted">{projects[next].tagline}</span>
          </Link>
        </nav>
      </div>
    </main>
  );
}
