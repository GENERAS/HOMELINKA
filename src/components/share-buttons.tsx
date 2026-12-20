"use client";

import { useState } from "react";

export function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  function shareWhatsApp() {
    const url = window.location.href;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNote("Could not copy. Long-press the address bar instead.");
    }
  }

  async function nativeShare() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url: window.location.href });
      } catch {
        // user cancelled
      }
      return;
    }
    await copyLink();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={shareWhatsApp}
        className="inline-flex min-h-11 items-center rounded-lg border border-brand-500 px-3 text-xs font-semibold text-brand-600 hover:bg-brand-50   "
      >
        Share on WhatsApp
      </button>
      <button
        type="button"
        onClick={() => void nativeShare()}
        className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 text-xs font-semibold text-secondary hover:bg-surface-muted   "
      >
        {copied ? "Link copied" : "Share / copy link"}
      </button>
      {note && <span className="text-xs text-muted">{note}</span>}
    </div>
  );
}
