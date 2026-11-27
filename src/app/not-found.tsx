import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative z-10 flex min-h-svh items-center px-6 sm:px-10">
      <div className="max-w-md border border-white/10 bg-wafer/85 p-6 backdrop-blur-md">
        <p className="font-mono text-xs tracking-widest text-copper">ERR 404 · ADDRESS NOT ON DIE</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">No district here.</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          This address doesn&apos;t map to any block on the chip. Head back and pick a district from the floorplan.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block border border-copper/60 bg-copper/10 px-3 py-2 font-mono text-xs tracking-widest text-copper hover:bg-copper/20"
        >
          ← BACK TO THE DIE
        </Link>
      </div>
    </main>
  );
}
