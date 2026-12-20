"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MarkAllRead() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await fetch("/api/renter/notifications", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ all: true }),
          });
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className="min-h-9 rounded-lg border border-[#D9E2DD] bg-white px-3 text-[11px] font-bold text-[#26332F] hover:border-[#087E73] disabled:opacity-60"
    >
      {busy ? "Marking…" : "Mark all read"}
    </button>
  );
}

export function NotificationLink({
  id,
  href,
  unread,
  children,
  className,
}: {
  id: string;
  href: string;
  unread: boolean;
  children: React.ReactNode;
  className: string;
}) {
  async function markRead() {
    if (!unread) return;
    await fetch("/api/renter/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  }

  if (href) {
    return (
      <a href={href} onClick={markRead} className={className}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={markRead} className={className + " text-left"}>
      {children}
    </button>
  );
}
