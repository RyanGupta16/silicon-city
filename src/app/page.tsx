import Link from "next/link";
import ProjectLinks from "@/components/ProjectLinks";
import { projects } from "@/content/projects";

// Every `data-station` section is a camera stop (src/scene/stations.ts). Order must match the camera poses:
// package → floorplan → d0..d6 → about → contact.
// Sections let clicks through to the canvas (district hotspots); only the panels capture them.
const station = "pointer-events-none flex min-h-svh items-end pb-16 sm:items-center sm:pb-0";
const panel = "pointer-events-auto max-w-md border border-white/10 bg-wafer/60 p-6 backdrop-blur-sm";
const kicker = "font-mono text-xs tracking-widest text-copper";

export default function Home() {
  return (
    <main className="pointer-events-none relative z-10 mx-auto max-w-6xl px-6 sm:px-10">
      <section data-station="package" className="pointer-events-none flex min-h-svh flex-col justify-end pb-20">
        <p className={kicker}>RG-2026 · 7-CORE · SILICON CITY</p>
        <h1 className="mt-3 text-5xl font-semibold tracking-tight sm:text-7xl">Ryan Gupta</h1>
        <p className="mt-4 max-w-md text-muted">Engineer. Every project here is a district on the die.</p>
        <p className="mt-10 font-mono text-[10px] tracking-widest text-muted">SCROLL TO DECAP ↓</p>
      </section>

      <section data-station="floorplan" className={station}>
        <div className={panel}>
          <h2 className={kicker}>FLOORPLAN</h2>
          <ol className="mt-4 space-y-1 font-mono text-xs">
            {projects.map((p, i) => (
              <li key={p.slug}>
                <a href={`#d${i}`} className="flex justify-between gap-6 hover:text-ink">
                  <span className="text-pulse">{p.district.part}</span>
                  <span className="text-muted">{p.title}</span>
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-4 font-mono text-[10px] tracking-widest text-muted">CLICK ANY DISTRICT TO ENTER IT</p>
        </div>
      </section>

      {projects.map((p, i) => (
        <section key={p.slug} id={`d${i}`} data-station={`d${i}`} className={station}>
          <article className={panel}>
            <p className="font-mono text-xs tracking-widest text-pulse">
              {p.district.part} · {p.district.name.toUpperCase()}
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">{p.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{p.summary}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {p.stack.map((s) => (
                <li key={s} className="border border-white/15 px-2 py-0.5 font-mono text-[10px]">{s}</li>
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
        <div className={panel}>
          <h2 className={kicker}>ABOUT</h2>
          <p className="mt-4 text-muted">About copy lands in M5.</p>
        </div>
      </section>

      <section data-station="contact" className={station}>
        <div className={panel}>
          <h2 className={kicker}>CONTACT</h2>
          <p className="mt-4">
            <a href="https://github.com/RyanGupta16" className="underline decoration-copper underline-offset-4">
              github.com/RyanGupta16
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
