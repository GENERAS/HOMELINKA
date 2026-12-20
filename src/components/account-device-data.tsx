"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { readSaved } from "@/components/save-button";
import { RECENT_KEY } from "@/components/view-tracker";

function recentCount(): number {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const items = raw ? JSON.parse(raw) : [];
    return Array.isArray(items) ? items.length : 0;
  } catch {
    return 0;
  }
}

export function AccountDeviceData() {
  const [savedCount, setSavedCount] = useState(0);
  const [recentTotal, setRecentTotal] = useState(0);

  useEffect(() => {
    queueMicrotask(() => {
      setSavedCount(readSaved().length);
      setRecentTotal(recentCount());
    });
  }, []);

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Link
        href="/saved"
        className="rounded-xl border border-border bg-white p-3 hover:border-brand-400  "
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Saved on this device
        </p>
        <p className="mt-1 text-2xl font-bold text-ink ">
          {savedCount}
        </p>
      </Link>
      <Link
        href="/saved"
        className="rounded-xl border border-border bg-white p-3 hover:border-brand-400  "
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Recently viewed on this device
        </p>
        <p className="mt-1 text-2xl font-bold text-ink ">
          {recentTotal}
        </p>
      </Link>
    </div>
  );
}
