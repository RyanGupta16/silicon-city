import Link from "next/link";
import Anatomy, { Leaders } from "@/components/Anatomy";
import Email from "@/components/Email";
import { ExploreButton } from "@/components/Explore";
import Languages from "@/components/Languages";
import Legend from "@/components/Legend";
import LocalTime from "@/components/LocalTime";
import Metrics from "@/components/Metrics";
import ProjectIndex from "@/components/ProjectIndex";
import ProjectLinks from "@/components/ProjectLinks";
import Reel from "@/components/Reel";
import { HUES } from "@/content/hues";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { RESUME_PDF } from "@/content/resume";
import { drawPlan, FACTS, LINES, MEASURED, SITE, TOTAL } from "@/scene/plan";

// Every `data-station` is a camera stop (src/scene/CameraRig.tsx): over the closed processor, in under its lid, down
// the avenue, up over the roofs, once round the ring of districts, through how it's made, to the park, and back out.
// Sections let clicks through to the canvas; only the copy captures them.
const station = "flex min-h-svh items-end pb-10 wide:items-center wide:pb-0";
const sheet = "sheet pointer-events-auto w-full max-w-[min(30rem,42vw)]";
const h2 = "display text-[clamp(2.25rem,4vw,4rem)]";
const lead = "mt-4 text-balance text-lg leading-snug sm:mt-5 sm:text-xl sm:leading-snug";
const more = "mt-4 leading-relaxed text-muted";
const row = "grid grid-cols-[6.25rem_1fr] border-t border-ink/15 py-1.5 sm:py-2";

const plan = drawPlan();
const n = (v: number) => v.toLocaleString("en");
const day = new Date(`${MEASURED}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const source = `${profile.github}/silicon-city`;

const OPENING = [{ id: "seam" }, { id: "mouth" }, { id: "avenue" }];
const RING = HUES.map((hue, i) => ({ id: `d${i}`, hue }));
const MAKING = [{ id: "layers" }, { id: "code" }];
const PARTS = [
  { name: "The page", body: "Next.js 16, React 19 and TypeScript, exported as plain files. There is no server to keep running." },
  { name: "The city", body: `three.js and GLSL. One mesh holds all ${plan.buildings.length} buildings, and one shader works out every wall and window.` },
  { name: "The plan", body: "A script counts each source file in my repositories, and the streets are laid out from the result. It comes to 15 KB." },
];
const LANGUAGES = ["TypeScript, JavaScript", "Python", "SQL", "CSS", "HTML, shell, others"].map((name, kind) => ({ kind, name, lines: LINES[kind] })).sort((a, b) => b.lines - a.lines);
const THIS = [
  { value: n(FACTS[SITE].lines), label: "lines, counted like the others" },
  { value: "8", label: "3D models, written as code" },
  { value: "0", label: "stock models or photographs" },
];

export default function Home() {
  return (
    <main id="content" className="pointer-events-none relative z-10 px-(--gutter)">
      <section data-station="hero" className={`${station} relative`}>
        <div className={sheet}>
          <h1 className="display hero-name text-[clamp(3.5rem,7.4vw,8rem)] leading-[0.92]!">
            Ryan
            <br />
            Gupta
          </h1>
          <p className="mt-6 max-w-[25rem] text-balance text-xl leading-snug sm:mt-8 sm:text-2xl sm:leading-snug">
            {profile.role}. {profile.pitch}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
            <Link href="/resume/" className="btn btn-solid">
              View résumé
            </Link>
            <a href={RESUME_PDF} download="Ryan_Gupta_Resume.pdf" className="btn btn-line">
              Download PDF
            </a>
          </div>
          <dl className="mt-7 max-w-[25rem] text-sm sm:mt-9 sm:text-base short:hidden">
            {profile.now.map(([when, what]) => (
              <div key={when} className={row}>
                <dt className="text-muted">{when}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="scroll-cue absolute bottom-8 left-0 hidden items-center gap-4 text-muted wide:flex [@media(max-height:700px)]:hidden">
          <span aria-hidden className="relative h-9 w-px overflow-hidden bg-ink/20" />
          Scroll to look inside
        </p>
      </section>

      <Reel stops={OPENING} height="140svh" after="rise">
        <div className={sheet}>
          <h2 className={h2}>Seven projects under one lid</h2>
          <p className={lead}>A payments engine, a drug-safety copilot, a satellite portal and four more, each drawn from its own source code.</p>
        </div>
        <div className={sheet}>
          <h2 className="display text-[clamp(2.75rem,5.2vw,5.25rem)]">{n(TOTAL.lines)} lines of code, built as a city</h2>
          <p className={lead}>
            Every building is one source file. <br />
            Every floor is ten lines of it.
          </p>
          <p className={more}>
            {n(TOTAL.files)} files in seven projects, counted on {day}. In shared projects I count only the lines I wrote.
          </p>
        </div>
        <div className={sheet}>
          <h2 className={h2}>How to read the city</h2>
          <Legend />
          <p className="mt-6 leading-relaxed text-muted sm:mt-7">A block is a folder. A district is a project.</p>
        </div>
      </Reel>

      <section id="projects" data-station="index" className={station}>
        <div className={sheet}>
          <h2 className={h2}>Seven projects, seven districts</h2>
          <ProjectIndex />
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 short:mt-3">
            <ExploreButton>Explore the city</ExploreButton>
          </div>
        </div>
      </section>

      <Reel stops={RING} height="150svh">
        {[
          ...projects.map((p) => (
            <article key={p.slug} className={sheet}>
              <p className="font-medium text-(--hue)">{p.kind}</p>
              <h2 className={`${h2} mt-2`}>{p.title}</h2>
              <p className={lead}>{p.tagline}</p>
              <p className={`${more} hidden wide:block low:hidden`}>{p.summary}</p>
              <Metrics list={p.metrics.slice(0, 3)} />
              <p className="mt-5 hidden text-sm leading-relaxed text-muted wide:block short:hidden">{p.stack.join(", ")}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link href={`/work/${p.slug}/`} className="btn btn-hue">
                  <span className="sm:hidden">Case study</span>
                  <span className="hidden sm:inline">Read the case study</span>
                </Link>
                <ProjectLinks project={p} />
              </div>
            </article>
          )),
          <article key="site" className={sheet}>
            <p className="font-medium text-(--hue)">Real-time 3D on the web</p>
            <h2 className={`${h2} mt-2`}>This website</h2>
            <p className={lead}>The eighth district is the page you are reading.</p>
            <p className={`${more} hidden wide:block low:hidden`}>
              Everything in the picture is generated by code in the repository, from the street plan to the objects on their stands. This one carries the
              processor itself, with the same city inside.
            </p>
            <Metrics list={THIS} />
            <p className="mt-5 hidden text-sm leading-relaxed text-muted wide:block short:hidden">Next.js, React, TypeScript, three.js, GLSL</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a href="#layers" className="btn btn-hue">
                See how it is made
              </a>
              <a href={source} target="_blank" rel="noopener noreferrer" className="link font-medium">
                Source code
              </a>
            </div>
          </article>,
        ]}
      </Reel>

      <Reel stops={MAKING} height="140svh">
        <div className={`${sheet} wide:max-w-[min(25rem,35vw)] short:max-w-[44vw]`}>
          <h2 className={h2}>How this site is made</h2>
          <Anatomy parts={PARTS} />
          <p className="hidden border-t border-ink/20 pt-3 text-sm leading-relaxed text-muted wide:block [@media(max-height:760px)]:hidden">
            The idea of a city made of code comes from CodeCity, by Richard Wettel and Michele Lanza (2007).{" "}
            <a href={source} target="_blank" rel="noopener noreferrer" className="link text-ink">
              Read the source
            </a>
          </p>
        </div>
        <div className={sheet}>
          <h2 className={h2}>What I work with</h2>
          <p className={lead}>{n(TOTAL.lines)} lines across the seven projects. Each language lights its own buildings.</p>
          <Languages rows={LANGUAGES} />
          <dl className="mt-7 hidden gap-y-2.5 text-sm leading-snug wide:grid [@media(max-height:700px)]:hidden">
            {profile.toolkit.map(([area, tools]) => (
              <div key={area} className="grid grid-cols-[8.5rem_1fr] gap-4">
                <dt className="font-medium">{area}</dt>
                <dd className="text-muted">{tools}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Reel>
      <Leaders />

      <section id="about" data-station="about" className={`${station} pt-[44svh] wide:min-h-[115svh] wide:pt-8`}>
        <div className={sheet}>
          <h2 className={h2}>I learn fastest by building</h2>
          <p className="mt-5 text-lg leading-relaxed low:mt-4 low:text-base">{profile.intro}</p>
          <dl className="mt-6 space-y-3.5 low:mt-5 low:space-y-2.5">
            {profile.practices.map((x) => (
              <div key={x.title} className="border-t border-ink/20 pt-3.5 low:pt-2.5">
                <dt className="font-medium">{x.title}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{x.body}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3.5 border-t border-ink/20 pt-3.5 wide:[@media(max-height:900px)]:hidden">
            <LocalTime />
          </div>
        </div>
      </section>

      <section id="contact" data-station="contact" className={`${station} relative`}>
        <div className="sheet pointer-events-auto w-full pb-40! wide:pb-0!">
          <h2 className="display text-[clamp(3rem,6.5vw,7rem)]">Contact</h2>
          <p className="mt-6 max-w-md text-balance text-lg leading-snug sm:text-xl sm:leading-snug">
            Hiring for a software, AI or full-stack role? <br />
            Email reaches me fastest.
          </p>
          <Email address={profile.email} />
          <dl className="mt-9 max-w-[30rem]">
            <div className={row}>
              <dt className="text-muted">Based in</dt>
              <dd>Gurugram, India</dd>
            </div>
            <div className={row}>
              <dt className="text-muted">Available</dt>
              <dd>Immediately, on site or remote, and open to relocation</dd>
            </div>
            <div className={row}>
              <dt className="text-muted">Elsewhere</dt>
              <dd className="flex flex-wrap gap-x-6 gap-y-2">
                <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="link">
                  LinkedIn
                </a>
                <a href={profile.github} target="_blank" rel="noopener noreferrer" className="link">
                  GitHub
                </a>
                <Link href="/resume/" className="link">
                  Résumé
                </Link>
              </dd>
            </div>
          </dl>
        </div>
        <footer className="pointer-events-auto absolute inset-x-0 bottom-6 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-ink/15 pt-4 text-sm text-muted wide:text-ink wide:[text-shadow:0_0_8px_var(--paper),0_0_3px_var(--paper)]">
          <p>© {MEASURED.slice(0, 4)} Ryan Gupta</p>
          <p className="flex flex-wrap gap-x-7 gap-y-2">
            <a href={source} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
              Source code
            </a>
            <a href="#content" className="hover:text-ink">
              Back to the top
            </a>
          </p>
        </footer>
      </section>
    </main>
  );
}
