"use client";

import Link from "next/link";
import { Fragment, useRef, useState, type ReactNode } from "react";
import { projects } from "@/content/projects";
import { RESUME_PDF, RESUME_REV, resume, type ResumeEntry } from "@/content/resume";

// The résumé as a chip datasheet, read over the city. Two views of the same document: the datasheet
// (HTML, responsive, selectable) and the original PDF in a scanner bay. Sections are camera stations
// "r-hero" → "r-body" (src/scene/CameraRig.tsx).

const panel = "relative pointer-events-auto border border-white/10 bg-wafer/85 backdrop-blur-md";
const btn = "inline-flex items-center gap-2 border px-3 py-2 font-mono text-xs tracking-widest transition-colors";
const primary = `${btn} border-copper/60 bg-copper/10 text-copper hover:bg-copper/20`;
const ghost = `${btn} border-white/15 text-ink hover:border-pulse/60 hover:text-pulse`;
const pdfName = "Ryan_Gupta_Resume.pdf";

// `**bold**` → highlighted run.
function rich(s: string) {
  return s.split("**").map((part, i) =>
    i % 2 ? (
      <strong key={i} className="font-medium text-ink">
        {part}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

// Copper corner brackets: the "die registration marks" every datasheet panel carries.
function Brackets() {
  const c = "absolute size-3 border-copper/70";
  return (
    <span aria-hidden className="pointer-events-none">
      <span className={`${c} -left-px -top-px border-l border-t`} />
      <span className={`${c} -right-px -top-px border-r border-t`} />
      <span className={`${c} -bottom-px -left-px border-b border-l`} />
      <span className={`${c} -bottom-px -right-px border-b border-r`} />
    </span>
  );
}

function Heading({ n, title, tag }: { n: number; title: string; tag: string }) {
  return (
    <h2 className="flex items-center gap-3 font-mono text-xs tracking-widest">
      <span className="text-pulse">{String(n).padStart(2, "0")}</span>
      <span className="text-copper">{title}</span>
      <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-copper/50 to-transparent" />
      <span className="hidden text-muted sm:inline">{tag}</span>
    </h2>
  );
}

function Section({ n, title, tag, children }: { n: number; title: string; tag: string; children: ReactNode }) {
  return (
    <section className={`${panel} p-6 sm:p-8`}>
      <Brackets />
      <Heading n={n} title={title} tag={tag} />
      <div className="mt-6">{children}</div>
    </section>
  );
}

// One role or project, drawn as a node on a copper trace.
function Entry({ e, part }: { e: ResumeEntry; part: string }) {
  const d = e.district ? projects.find((p) => p.slug === e.district) : undefined;
  return (
    <article className="relative pl-6">
      <span aria-hidden className="absolute bottom-0 left-[3px] top-3 w-px bg-gradient-to-b from-copper/60 to-copper/0" />
      <span aria-hidden className="absolute left-0 top-[7px] size-[7px] border border-copper bg-wafer" />
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-lg font-semibold tracking-tight">
          {e.title}
          {e.org && <span className="font-normal text-muted"> · {e.org}</span>}
        </h3>
        <span className="font-mono text-[11px] tracking-widest text-pulse">{e.dates.toUpperCase()}</span>
      </div>
      <p className="mt-1 font-mono text-[11px] tracking-widest text-muted">
        <span className="text-copper">{part}</span>
        {e.role && <> · {e.role.toUpperCase()}</>}
        {e.place && <> · {e.place.toUpperCase()}</>}
        {e.note && <> · {e.note.toUpperCase()}</>}
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {e.stack.split(", ").map((s) => (
          <li key={s} className="border border-white/15 px-2 py-0.5 font-mono text-[11px] text-ink/90">
            {s}
          </li>
        ))}
      </ul>
      <ul className="mt-4 space-y-2.5">
        {e.bullets.map((b) => (
          <li key={b} className="flex gap-3 text-sm leading-relaxed text-muted">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 bg-pulse" />
            <span>{rich(b)}</span>
          </li>
        ))}
      </ul>
      {d && (
        <Link
          href={`/work/${d.slug}/`}
          className="mt-4 inline-block font-mono text-[11px] tracking-widest text-copper underline decoration-copper/40 underline-offset-4 hover:text-pulse hover:decoration-pulse"
        >
          FLY TO DISTRICT {d.district.part} · {d.district.name.toUpperCase()} →
        </Link>
      )}
    </article>
  );
}

// First pin number of each skills bus, numbered continuously like a real pinout.
const pinStart = resume.skills.map((_, i) => 1 + resume.skills.slice(0, i).reduce((n, s) => n + s.pins.length, 0));
const pad2 = (n: number) => String(n).padStart(2, "0");

function Datasheet() {
  return (
    <div className="space-y-6">
      <Section n={1} title="SUMMARY" tag="§ GENERAL DESCRIPTION">
        <p className="leading-relaxed text-muted">{rich(resume.summary)}</p>
        <p className="mt-4 font-mono text-[11px] tracking-widest text-pulse">● {resume.available.toUpperCase()}</p>
      </Section>

      <Section n={2} title="EXPERIENCE" tag="§ OPERATING HISTORY">
        <div className="space-y-10">
          {resume.experience.map((e, i) => (
            <Entry key={e.title} e={e} part={`EXP-${String(i + 1).padStart(2, "0")}`} />
          ))}
        </div>
      </Section>

      <Section n={3} title="PROJECTS" tag="§ FUNCTIONAL BLOCKS">
        <div className="space-y-10">
          {resume.projects.map((e, i) => (
            <Entry key={e.title} e={e} part={`PRJ-${String(i + 1).padStart(2, "0")}`} />
          ))}
        </div>
      </Section>

      <Section n={4} title="TECHNICAL SKILLS" tag="§ PIN ASSIGNMENT">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="font-mono text-[10px] tracking-widest text-muted">
              <th className="w-28 pb-3 pr-4 font-normal sm:w-40">BUS</th>
              <th className="hidden w-20 pb-3 pr-4 font-normal sm:table-cell">PINS</th>
              <th className="pb-3 font-normal">SIGNALS</th>
            </tr>
          </thead>
          <tbody>
            {resume.skills.map((s, i) => {
              const from = pinStart[i];
              return (
                <tr key={s.bus} className="border-t border-white/10 align-top">
                  <th scope="row" className="py-3 pr-4 font-mono text-[11px] font-normal tracking-widest text-copper">
                    {s.bus.toUpperCase()}
                  </th>
                  <td className="hidden py-3 pr-4 font-mono text-[11px] tracking-widest text-muted sm:table-cell">
                    {pad2(from)}–{pad2(from + s.pins.length - 1)}
                  </td>
                  <td className="py-3">
                    <ul className="flex flex-wrap gap-1.5">
                      {s.pins.map((p) => (
                        <li key={p} className="border border-white/15 px-2 py-0.5 font-mono text-[11px] text-ink/90">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>

      <Section n={5} title="EDUCATION" tag="§ FABRICATION">
        <ul className="space-y-4">
          {resume.education.map((e) => (
            <li key={e.school} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span>
                <span className="font-semibold">{e.school}</span>
                <span className="block text-sm text-muted">{e.detail}</span>
              </span>
              {e.dates && <span className="font-mono text-[11px] tracking-widest text-pulse">{e.dates.toUpperCase()}</span>}
            </li>
          ))}
        </ul>
      </Section>

      <Section n={6} title="LEADERSHIP & CERTIFICATIONS" tag="§ QUALIFICATION">
        <ul className="space-y-2.5">
          {resume.leadership.map((b) => (
            <li key={b} className="flex gap-3 text-sm leading-relaxed text-muted">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 bg-pulse" />
              <span>{rich(b)}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function PdfBay() {
  const src = `${RESUME_PDF}#toolbar=0&navpanes=0&view=FitH`;
  return (
    <div className={`${panel} p-3 sm:p-4`}>
      <Brackets />
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-3 font-mono text-[11px] tracking-widest text-muted">
        <span>
          <span className="text-copper">SCAN</span> · {pdfName.toUpperCase()} · 1 PAGE
        </span>
        <span className="text-pulse">● SIGNAL LOCKED</span>
      </div>
      {/* Desktop: the PDF itself, framed like a wafer under the scanner. */}
      <div className="scan-bay relative hidden aspect-[8.5/11] w-full overflow-hidden border border-copper/30 bg-white sm:block">
        <iframe src={src} title="Ryan Gupta résumé (PDF)" className="absolute inset-0 size-full" />
      </div>
      {/* Phones: a letter page in a 360 px frame is unreadable and many mobile browsers won't embed PDFs. */}
      <div className="border border-copper/30 p-6 text-center sm:hidden">
        <p className="text-sm leading-relaxed text-muted">
          Phones open PDFs best in their own viewer. Or switch to the datasheet: same content, made for this screen.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <a href={RESUME_PDF} target="_blank" rel="noopener noreferrer" className={primary}>
            OPEN PDF ↗
          </a>
          <a href={RESUME_PDF} download={pdfName} className={ghost}>
            DOWNLOAD ↓
          </a>
        </div>
      </div>
      <p className="hidden px-1 pt-3 font-mono text-[11px] tracking-widest text-muted sm:block">
        VIEWER BLANK?{" "}
        <a href={RESUME_PDF} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-copper underline-offset-4 hover:text-copper">
          OPEN IN A NEW TAB ↗
        </a>
      </p>
    </div>
  );
}

type View = "sheet" | "pdf";

export default function ResumeSheet() {
  const [view, setView] = useState<View>("sheet");
  const body = useRef<HTMLDivElement>(null);
  const show = (v: View) => {
    setView(v);
    body.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const pads = [
    { label: resume.email, href: `mailto:${resume.email}` },
    { label: "LINKEDIN", href: resume.linkedin },
    { label: "GITHUB", href: resume.github },
  ];
  const specs = [
    { label: "Class of", value: "2027" },
    { label: "Based", value: resume.location.split(",")[0] },
    { label: "Available", value: "Now" },
    { label: "Focus", value: "LLM agents" },
  ];

  return (
    <main className="pointer-events-none relative z-10 mx-auto max-w-6xl px-4 sm:px-10">
      <section data-station="r-hero" className="pointer-events-none flex min-h-[85svh] flex-col justify-end pb-10 pt-28">
        <div className={`${panel} max-w-3xl p-6 sm:p-8`}>
          <Brackets />
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] tracking-widest">
            <Link href="/#contact" className="text-muted hover:text-ink">
              ← BACK TO THE DIE
            </Link>
            <span className="text-muted">{RESUME_REV}</span>
          </div>
          <p className="mt-8 font-mono text-xs tracking-widest text-pulse">DATASHEET · RG-2026 · RÉSUMÉ</p>
          <h1 className="mt-3 text-5xl font-semibold tracking-tight sm:text-6xl">{resume.name}</h1>
          <p className="mt-3 text-lg text-ink">
            {resume.headline}
            <span className="text-muted"> · {resume.focus.join(" · ")}</span>
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-px bg-white/10 sm:grid-cols-4">
            {specs.map((s) => (
              <div key={s.label} className="bg-wafer/90 p-3">
                <dt className="font-mono text-[10px] tracking-widest text-muted">{s.label.toUpperCase()}</dt>
                <dd className="mt-1 whitespace-nowrap font-medium text-pulse">{s.value}</dd>
              </div>
            ))}
          </dl>

          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs tracking-widest">
            {pads.map((p) => (
              <li key={p.label}>
                <a
                  href={p.href}
                  {...(p.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="text-ink underline decoration-copper underline-offset-4 hover:text-copper"
                >
                  {p.label}
                  {p.href.startsWith("http") && " ↗"}
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => show("sheet")} className={primary}>
              READ DATASHEET ↓
            </button>
            <button type="button" onClick={() => show("pdf")} className={ghost}>
              VIEW ORIGINAL PDF
            </button>
            <a href={RESUME_PDF} download={pdfName} className={ghost}>
              DOWNLOAD PDF ↓
            </a>
          </div>
        </div>
      </section>

      <section data-station="r-body" className="pointer-events-none max-w-3xl pb-32">
        {/* Sticky view switch, tucked under the HUD scrim. */}
        <div
          ref={body}
          className="sticky top-14 z-10 scroll-mt-24 bg-[linear-gradient(to_bottom,var(--wafer)_65%,transparent)] pb-4 pt-4 sm:top-12"
        >
          <div className={`${panel} flex items-center justify-between gap-2 p-1.5 sm:p-2`}>
            <div role="tablist" aria-label="Résumé view" className="flex">
              {(
                [
                  ["sheet", "DATASHEET"],
                  ["pdf", "ORIGINAL PDF"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={view === v}
                  aria-controls="resume-view"
                  onClick={() => setView(v)}
                  className={`whitespace-nowrap px-2.5 py-2 font-mono text-xs tracking-widest transition-colors sm:px-3 ${
                    view === v ? "bg-copper/15 text-copper shadow-[inset_0_-2px_0_var(--copper)]" : "text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <a
              href={RESUME_PDF}
              download={pdfName}
              aria-label="Download PDF"
              className="whitespace-nowrap px-2.5 py-2 font-mono text-xs tracking-widest text-ink hover:text-pulse sm:px-3"
            >
              <span className="hidden sm:inline">DOWNLOAD </span>PDF ↓
            </a>
          </div>
        </div>

        <div id="resume-view" role="tabpanel">
          {view === "sheet" ? <Datasheet /> : <PdfBay />}
        </div>

        <div className={`${panel} mt-6 flex flex-wrap items-center justify-between gap-4 p-6`}>
          <p className="font-mono text-[11px] tracking-widest text-muted">END OF DATASHEET · RG-2026 · {RESUME_REV}</p>
          <div className="flex flex-wrap gap-3">
            <a href={`mailto:${resume.email}`} className={primary}>
              OPEN A CHANNEL →
            </a>
            <Link href="/" className={ghost}>
              EXPLORE THE DIE
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
