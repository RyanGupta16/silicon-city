import Link from "next/link";
import SceneCanvas from "@/components/scene/SceneCanvas";
import { projects } from "@/content/projects";

// Each section is a camera station (wired to the scene in M3).
export default function Home() {
  return (
    <>
      <SceneCanvas />
      <main className="mx-auto max-w-5xl px-6">
        <section data-station="intro" className="flex min-h-svh flex-col justify-end pb-24">
          <p className="font-mono text-xs tracking-widest text-copper">RG-2026 · DIE 7 BLOCKS</p>
          <h1 className="mt-3 text-5xl font-semibold tracking-tight sm:text-7xl">Ryan Gupta</h1>
          <p className="mt-4 max-w-md text-muted">Engineer. Every project here is a district on the die.</p>
        </section>

        <section data-station="districts" className="min-h-svh py-24">
          <h2 className="font-mono text-xs tracking-widest text-copper">FLOORPLAN</h2>
          <ul className="mt-6 grid gap-px bg-white/10 sm:grid-cols-2">
            {projects.map((p) => (
              <li key={p.slug} className="bg-wafer/90">
                <Link href={`/work/${p.slug}/`} className="block p-6 hover:bg-white/5">
                  <span className="font-mono text-xs text-pulse">
                    {p.district.part} · {p.district.name}
                  </span>
                  <span className="mt-2 block text-xl font-medium">{p.title}</span>
                  <span className="mt-1 block text-sm text-muted">{p.tagline}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section data-station="about" className="min-h-[60svh] py-24">
          <h2 className="font-mono text-xs tracking-widest text-copper">ABOUT</h2>
          <p className="mt-6 max-w-xl text-muted">About copy lands in M5.</p>
        </section>

        <section data-station="contact" className="min-h-[60svh] py-24">
          <h2 className="font-mono text-xs tracking-widest text-copper">CONTACT</h2>
          <p className="mt-6">
            <a href="https://github.com/RyanGupta16" className="underline decoration-copper underline-offset-4">
              github.com/RyanGupta16
            </a>
          </p>
        </section>
      </main>
    </>
  );
}
