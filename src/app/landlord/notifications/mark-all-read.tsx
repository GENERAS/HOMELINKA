"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function MarkAllRead() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function markAll() {
    await fetch("/api/landlord/notifications/read", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    startTransition(() => router.refresh());
  }

  return (
    <button
      type="button"
      onClick={markAll}
      disabled={pending}
      className="inline-flex min-h-9 items-center rounded-lg border border-[#D7DEDA] bg-white px-3 text-xs font-bold text-[#26332F] hover:bg-[#F7F8F7] disabled:opacity-60"
    >
      {pending ? "Marking..." : "Mark all read"}
    </button>
  );
}
