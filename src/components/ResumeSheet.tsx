import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { projects } from "@/content/projects";
import { RESUME_PDF, resume, type ResumeEntry } from "@/content/resume";

// The résumé as a page you can read, search and copy from, beside the model. The PDF stays one click away.
// Sections are camera stations "r-hero" and "r-body" (src/scene/CameraRig.tsx).

const external = { target: "_blank", rel: "noopener noreferrer" };

// `**bold**` marks a phrase to highlight.
function rich(s: string) {
  return s.split("**").map((part, i) =>
    i % 2 ? (
      <strong key={i} className="font-semibold text-ink">
        {part}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="display text-3xl sm:text-4xl">{title}</h2>
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((b) => (
        <li key={b} className="leading-relaxed text-muted">
          {rich(b)}
        </li>
      ))}
    </ul>
  );
}

function Entry({ e }: { e: ResumeEntry }) {
  const project = projects.find((p) => p.slug === e.district);
  return (
    <article>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-xl font-semibold">{e.title}</h3>
        <p className="text-sm text-muted">{e.dates}</p>
      </div>
      <p className="mt-1">{e.org}</p>
      <p className="mt-1 text-sm text-muted">{[e.role, e.place, e.note].filter(Boolean).join(", ")}</p>
      <div className="mt-5">
        <Bullets items={e.bullets} />
      </div>
      <p className="mt-5 text-sm text-muted">{e.stack}</p>
      {project && (
        <Link href={`/work/${project.slug}/`} className="link mt-4 inline-block font-medium">
          See the {project.title} case study
        </Link>
      )}
    </article>
  );
}

export default function ResumeSheet() {
  return (
    <main id="content" className="pointer-events-none relative z-10 px-(--gutter)">
      <section data-station="r-hero" className="flex min-h-svh items-end pb-12 wide:items-center wide:pb-0">
        <div className="sheet pointer-events-auto w-full max-w-[min(30rem,42vw)]">
          <h1 className="display text-[clamp(2.75rem,5.6vw,5.25rem)]">Résumé</h1>
          <p className="mt-6 text-lg leading-snug sm:text-xl sm:leading-normal">
            {resume.name}, {resume.headline.toLowerCase()}. {resume.focus.join(", ")}.
          </p>
          <p className="mt-4 text-muted">
            {resume.location}. {resume.available.replace(" · ", ", ")}.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={RESUME_PDF} download="Ryan_Gupta_Resume.pdf" className="btn btn-solid">
              Download PDF
            </a>
            <a href={RESUME_PDF} {...external} className="btn btn-line">
              Open PDF
            </a>
          </div>
          <p className="mt-8 flex flex-wrap gap-x-6 gap-y-3 font-medium">
            <a href={`mailto:${resume.email}`} className="link">
              {resume.email}
            </a>
            <a href={resume.linkedin} {...external} className="link">
              LinkedIn
            </a>
            <a href={resume.github} {...external} className="link">
              GitHub
            </a>
          </p>
        </div>
      </section>

      <div
        data-station="r-body"
        className="pointer-events-auto panel -mx-(--gutter) space-y-20 px-(--gutter) pb-24 pt-10 wide:max-w-3xl wide:pr-24"
      >
        <Section title="Summary">
          <p className="text-lg leading-relaxed text-muted">{rich(resume.summary)}</p>
        </Section>
        <Section title="Experience">
          <div className="space-y-14">
            {resume.experience.map((e) => (
              <Entry key={e.title} e={e} />
            ))}
          </div>
        </Section>
        <Section title="Projects">
          <div className="space-y-14">
            {resume.projects.map((e) => (
              <Entry key={e.title} e={e} />
            ))}
          </div>
        </Section>
        <Section title="Skills">
          <dl className="space-y-5">
            {resume.skills.map((s) => (
              <div key={s.group} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-6">
                <dt className="font-semibold">{s.group}</dt>
                <dd className="leading-relaxed text-muted">{s.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </Section>
        <Section title="Education">
          <ul className="space-y-5">
            {resume.education.map((e) => (
              <li key={e.school} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <span>
                  <span className="font-semibold">{e.school}</span>
                  <span className="block text-muted">{e.detail}</span>
                </span>
                <span className="text-sm text-muted">{e.dates}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Leadership and certifications">
          <Bullets items={resume.leadership} />
        </Section>
        <p className="flex flex-wrap gap-3">
          <a href={RESUME_PDF} download="Ryan_Gupta_Resume.pdf" className="btn btn-solid">
            Download PDF
          </a>
          <Link href="/#contact" className="btn btn-line">
            Contact
          </Link>
        </p>
      </div>
    </main>
  );
}
