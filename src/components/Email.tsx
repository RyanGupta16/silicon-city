"use client";

import { useRef, useState } from "react";

// The address, and a button that copies it, for anyone whose browser has no mail program behind it.
export default function Email({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
    } catch {
      location.href = `mailto:${address}`; // not allowed to copy: open the mail program instead
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2400);
  };
  return (
    <p className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
      <a href={`mailto:${address}`} className="link text-xl font-medium tracking-tight sm:text-3xl">
        {address}
      </a>
      <button type="button" onClick={copy} className="btn btn-line min-w-[8.75rem] justify-center">
        <span aria-live="polite">{copied ? "Copied" : "Copy address"}</span>
      </button>
    </p>
  );
}
