import { and, desc, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getLandlordContext } from "@/lib/landlord-auth";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Empty, formatDate } from "@/components/landlord/ui";

import { MarkAllRead } from "./mark-all-read";

async function NotificationsPage() {
  const phone = await getSeekerPhone();
  if (!phone) redirect("/account");
  const context = await getLandlordContext(phone);
  if (!context) redirect("/landlord/onboarding");

  const items = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, context.user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(50);
  const unread = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, context.user.id),
        isNull(notifications.readAt),
      ),
    );

  return (
    <main className="mx-auto w-full max-w-[900px] space-y-4 px-4 py-6 sm:px-6 xl:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
            Management
          </p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-[#26332F] sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-0.5 text-xs text-[#78847F]">
            {unread.length
              ? `${unread.length} unread update${unread.length === 1 ? "" : "s"}`
              : "You are all caught up."}
          </p>
        </div>
        {unread.length > 0 && <MarkAllRead />}
      </div>

      {items.length === 0 ? (
        <Empty text="No notifications yet. Listing reviews, unlocks and team updates will appear here." />
      ) : (
        <div className="grid gap-2">
          {items.map((item) => (
            <article
              key={item.id}
              className={`rounded-xl border p-3.5 ${
                item.readAt
                  ? "border-[#E5EAE7] bg-white"
                  : "border-[#A9DCD3] bg-[#F3FAF8]"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-sm font-black text-[#26332F]">
                  {item.title}
                </h2>
                <time className="text-[10px] text-[#9AA5A0]">
                  {formatDate(item.createdAt, true)}
                </time>
              </div>
              <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#5C6964]">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default function LandlordNotificationsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 xl:px-8">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-[#E5EAE7]" />
          <div className="mt-4 h-24 animate-pulse rounded-xl bg-[#E5EAE7]" />
        </main>
      }
    >
      <NotificationsPage />
    </Suspense>
  );
}
