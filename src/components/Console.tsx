"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { RESUME_PDF } from "@/content/resume";
import { useWebGL } from "@/lib/webgl";
import { setExploring } from "@/scene/explore";

const EXPLORE = "explore";
type Command = { label: string; hint: string; href: string; external?: boolean; file?: string };

const COMMANDS: Command[] = [
  { label: "Home", hint: "the city", href: "/" },
  ...projects.map((p) => ({ label: p.title, hint: `${p.kind}: ${p.stack.join(", ")}`, href: `/work/${p.slug}/` })),
  { label: "Explore the city", hint: "look around by yourself", href: EXPLORE },
  { label: "Résumé", hint: "cv, experience, skills", href: "/resume/" },
  { label: "Download résumé PDF", hint: "cv file", href: RESUME_PDF, file: "Ryan_Gupta_Resume.pdf" },
  { label: "GitHub", hint: "code, repositories", href: profile.github, external: true },
  { label: "LinkedIn", hint: "profile", href: profile.linkedin, external: true },
  { label: "Email me", hint: profile.email, href: `mailto:${profile.email}`, external: true },
];

// The page is built before anyone knows whose keyboard it's for, so the hint is put right once it runs.
const never = () => () => {};
const keysHere = () => (/mac|iphone|ipad/i.test(navigator.platform) ? "⌘K" : "Ctrl K");

// ⌘K / Ctrl+K: jump anywhere by project or technology ("fastapi" finds RecoverOps).
export default function Console() {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const outside = useRef(false); // a press that began in the box and ended outside it isn't a wish to close it
  const webgl = useWebGL();
  const router = useRouter();
  const pathname = usePathname();
  const keys = useSyncExternalStore(never, keysHere, () => "⌘K");
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);

  const hits = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return COMMANDS.filter((c) => (webgl || c.href !== EXPLORE) && words.every((w) => `${c.label} ${c.hint}`.toLowerCase().includes(w)));
  }, [query, webgl]);

  const open = () => {
    setQuery("");
    setAt(0);
    dialog.current?.showModal();
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  useEffect(() => dialog.current?.close(), [pathname]);

  const run = (c: Command) => {
    dialog.current?.close();
    if (c.href === EXPLORE) return setExploring(true);
    if (!c.external && !c.file) setExploring(false);
    if (c.file) Object.assign(document.createElement("a"), { href: c.href, download: c.file }).click();
    else if (c.href === pathname) scrollTo(0, 0);
    else if (!c.external) router.push(c.href);
    else if (c.href.startsWith("mailto:")) location.href = c.href;
    else window.open(c.href, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-keyshortcuts="Meta+K Control+K"
        className="pointer-events-auto cursor-pointer underline-offset-[0.35em] hover:underline"
      >
        Search
        <kbd aria-hidden className="ml-2 hidden min-w-11 border border-ink/30 px-1.5 py-0.5 text-center font-sans text-[11px] sm:inline-block">
          {keys}
        </kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Jump to"
        data-lenis-prevent
        onPointerDown={(e) => (outside.current = e.target === dialog.current)}
        onClick={(e) => outside.current && e.target === dialog.current && dialog.current?.close()}
        className="pointer-events-auto mx-auto mt-[12svh] w-[min(34rem,calc(100vw-2rem))] border border-ink/20 bg-paper shadow-[0_24px_60px_rgb(8_8_9/0.5)] p-0 text-ink backdrop:bg-[#0c0c0d]/60"
      >
        <div className="flex items-center gap-3 border-b border-ink/25 px-4">
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const next = (at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
                setAt(next);
                list.current?.children[next]?.scrollIntoView({ block: "nearest" });
              } else if (e.key === "Enter" && hits[at]) {
                e.preventDefault(); // closing hands the focus back, and the same press would work the button that gets it
                run(hits[at]);
              }
            }}
            placeholder="Project or technology"
            aria-label="Project or technology"
            role="combobox"
            aria-expanded="true"
            aria-controls="jump-list"
            aria-activedescendant={hits[at] ? `jump-${at}` : undefined}
            className="w-full bg-transparent py-4 text-lg outline-none placeholder:text-muted"
          />
        </div>
        <ul ref={list} id="jump-list" role="listbox" aria-label="Places to go" className="max-h-[64svh] overflow-y-auto overscroll-contain py-1">
          {hits.map((c, i) => (
            <li
              key={c.href}
              id={`jump-${i}`}
              role="option"
              aria-selected={i === at}
              onClick={() => run(c)}
              onPointerMove={() => setAt(i)}
              className={`flex cursor-pointer items-baseline justify-between gap-4 px-4 py-2 ${i === at ? "bg-ink/8" : ""}`}
            >
              <span className="whitespace-nowrap">{c.label}</span>
              <span className="truncate text-sm text-muted">{c.hint}</span>
            </li>
          ))}
        </ul>
        {hits.length === 0 && <p role="status" className="px-4 pt-1 pb-4 text-sm text-muted">No match. Try a technology, like Python or Supabase.</p>}
      </dialog>
    </>
  );
}
