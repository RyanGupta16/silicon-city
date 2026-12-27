"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Console from "@/components/Console";
import { rigState } from "@/scene/stations";

const link = "pointer-events-auto underline-offset-[0.35em] hover:underline data-on:underline";
const HERE: Record<string, RegExp> = { projects: /^(index|d\d)$/, about: /^about$/, contact: /^contact$/ };

// The navigation. (The shade behind the copy is the lens's: src/scene/Finish.tsx. Below the scene the copy brings its own: `.sheet`.)
export default function Hud() {
  const name = useRef<HTMLAnchorElement>(null);
  const nav = useRef<HTMLElement>(null);
  const path = usePathname();

  useEffect(() => {
    let raf = 0;
    let last = "";
    const links = Array.from(nav.current!.querySelectorAll<HTMLElement>("[data-part-of]"));
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const key = path === "/" ? rigState.key : path.startsWith("/work") ? "index" : "";
      if (key === last) return;
      last = key;
      // the first screen already says the name
      name.current?.toggleAttribute("data-away", key === "hero");
      links.forEach((x) => x.toggleAttribute("data-on", HERE[x.dataset.partOf!].test(key)));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [path]);

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-20 text-[0.95rem] font-medium">
        <div aria-hidden data-home={path === "/" ? "" : undefined} className="top-veil absolute inset-x-0 top-0" />
        <header className="absolute inset-x-0 top-0 flex items-baseline justify-between gap-6 px-(--gutter) py-4 sm:py-6">
          <Link
            ref={name}
            href="/"
            onClick={(e) => {
              // a link to the page you're on goes nowhere by itself
              if (path !== "/" || e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              scrollTo(0, 0);
            }}
            data-away={path === "/" ? "" : undefined}
            className={`${link} transition-opacity duration-500 focus-visible:opacity-100! data-away:pointer-events-none data-away:opacity-0`}
          >
            Ryan Gupta
          </Link>
          <nav ref={nav} aria-label="Main" className="flex items-baseline gap-5 sm:gap-8">
            <Link href="/#projects" data-part-of="projects" className={`${link} hidden sm:inline`}>
              Projects
            </Link>
            <Link href="/#about" data-part-of="about" className={`${link} hidden sm:inline`}>
              About
            </Link>
            <Link href="/resume/" className={link} data-on={path.startsWith("/resume") ? "" : undefined} aria-current={path.startsWith("/resume") ? "page" : undefined}>
              Résumé
            </Link>
            <Link href="/#contact" data-part-of="contact" className={link}>
              Contact
            </Link>
            <Console />
          </nav>
        </header>
      </div>
    </>
  );
}
