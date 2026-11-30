import Link from "next/link";
import DieMap from "@/components/DieMap";
import ProjectLinks from "@/components/ProjectLinks";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { RESUME_PDF } from "@/content/resume";

// Every `data-station` section is a camera stop (src/scene/stations.ts). Order must match the camera poses:
// package → floorplan → d0..d6 → about → contact.
// Sections let clicks through to the canvas (district hotspots); only the panels capture them.
const station = "pointer-events-none flex min-h-svh items-end pb-16 sm:items-center sm:pb-0";
const panel = "pointer-events-auto max-w-md border border-white/10 bg-wafer/85 p-6 backdrop-blur-md";
const kicker = "font-mono text-xs tracking-widest text-copper";

const contacts = [
  profile.email && { label: profile.email, href: `mailto:${profile.email}` },
  profile.linkedin && { label: "LINKEDIN", href: profile.linkedin },
  { label: profile.github.replace("https://", ""), href: profile.github },
  profile.resume && { label: "RÉSUMÉ · DATASHEET", href: profile.resume },
].filter(Boolean) as { label: string; href: string }[];

export default function Home() {
  return (
    <main className="pointer-events-none relative z-10 mx-auto max-w-6xl px-6 sm:px-10">
      <section data-station="package" className="pointer-events-none flex min-h-svh flex-col justify-end pb-20 [text-shadow:0_2px_12px_#000]">
        <p className={kicker}>RG-2026 · 7-CORE · SILICON CITY</p>
        <h1 className="mt-3 text-5xl font-semibold tracking-tight sm:text-7xl">Ryan Gupta</h1>
        <p className="mt-4 max-w-lg text-muted">
          <span className="text-ink">{profile.role}.</span> {profile.pitch}
        </p>
        <div className="pointer-events-auto mt-8 flex flex-wrap gap-3 [text-shadow:none]">
          <Link
            href="/resume/"
            className="border border-copper/60 bg-copper/10 px-3 py-2 font-mono text-xs tracking-widest text-copper backdrop-blur-md hover:bg-copper/20"
          >
            VIEW RÉSUMÉ →
          </Link>
          <a
            href={RESUME_PDF}
            download="Ryan_Gupta_Resume.pdf"
            className="border border-white/15 bg-wafer/60 px-3 py-2 font-mono text-xs tracking-widest text-ink backdrop-blur-md hover:border-pulse/60 hover:text-pulse"
          >
            DOWNLOAD PDF ↓
          </a>
        </div>
        <p className="mt-10 font-mono text-[11px] tracking-widest text-muted">SCROLL TO DECAP ↓</p>
      </section>

      <section data-station="floorplan" className={station}>
        <DieMap />
      </section>

      {projects.map((p, i) => (
        <section key={p.slug} id={`d${i}`} data-station={`d${i}`} className={station}>
          <article className={panel}>
            <p className="font-mono text-xs tracking-widest text-pulse">
              {String(i + 1).padStart(2, "0")} / 07 · {p.district.part} · {p.district.name.toUpperCase()}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">{p.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{p.summary}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {p.stack.map((s) => (
                <li key={s} className="border border-white/15 px-2 py-0.5 font-mono text-[11px]">{s}</li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href={`/work/${p.slug}/`}
                className="border border-copper/60 bg-copper/10 px-3 py-2 font-mono text-xs tracking-widest text-copper hover:bg-copper/20"
              >
                ENTER DISTRICT →
              </Link>
              <ProjectLinks project={p} />
            </div>
          </article>
        </section>
      ))}

      <section data-station="about" className={station}>
        <div className={`${panel} sm:max-w-xl`}>
          <h2 className={kicker}>ABOUT · THE OPERATOR</h2>
          <p className="mt-4 text-xl font-semibold leading-snug tracking-tight">{profile.intro[0]}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted">{profile.intro[1]}</p>
          <ul className="mt-5 space-y-2 sm:space-y-3">
            {profile.practices.map((x) => (
              <li key={x.title} className="flex gap-3">
                <span className="mt-1.5 size-1.5 shrink-0 bg-pulse" />
                <span>
                  <span className="block font-mono text-[11px] tracking-widest text-ink">{x.title.toUpperCase()}</span>
                  <span className="mt-1 hidden text-sm leading-relaxed text-muted sm:block">{x.body}</span>
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid grid-cols-3 gap-px bg-white/10">
            {profile.facts.map((f) => (
              <div key={f.label} className="bg-wafer/90 p-3">
                <dt className="font-mono text-[10px] tracking-widest text-muted">{f.label.toUpperCase()}</dt>
                <dd className="mt-1 whitespace-nowrap text-sm font-medium text-pulse sm:text-base">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="contact" data-station="contact" className={station}>
        <div className={panel}>
          <h2 className={kicker}>CONTACT · I/O PAD RING</h2>
          <p className="mt-4 text-2xl font-semibold tracking-tight">Let&apos;s talk.</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Hiring for a software, AI or full-stack role? I&apos;d love to hear about it. Email reaches me fastest, and
            the résumé is one click away.
          </p>
          <ul className="mt-6 divide-y divide-white/10 border-y border-white/10 font-mono text-xs tracking-widest">
            {contacts.map((c, i) => (
              <li key={c.label}>
                {/* Internal pads (the résumé) use client navigation so the city stays mounted. */}
                <Link
                  href={c.href}
                  {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group grid grid-cols-[4.5rem_1fr_auto] items-baseline gap-3 py-3 hover:bg-white/5"
                >
                  <span className="text-copper">PAD {String(i + 1).padStart(2, "0")}</span>
                  <span className="break-all tracking-normal text-ink group-hover:text-pulse sm:tracking-widest">{c.label}</span>
                  <span className="text-muted group-hover:text-pulse">{c.href.startsWith("/") ? "→" : "↗"}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 font-mono text-[11px] tracking-widest text-muted">
            RG-2026 · DESIGNED &amp; BUILT BY {profile.name.toUpperCase()}
          </p>
        </div>
      </section>
    </main>
  );
}
