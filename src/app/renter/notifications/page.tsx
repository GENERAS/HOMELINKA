import { and, desc, eq, isNull } from "drizzle-orm";
import Link from "next/link";

import { db } from "@/db";
import { notifications } from "@/db/schema";
import { formatRelative } from "@/lib/renter";
import { getSeekerPhone } from "@/lib/seeker-session";

import { Badge, EmptyState, PageHeader } from "../ui";
import { MarkAllRead, NotificationLink } from "./notification-actions";

export const metadata = { title: "Notifications" };

const TONE: Record<string, "teal" | "coral" | "amber" | "blue" | "gray"> = {
  unlock_completed: "teal",
  saved_search_match: "blue",
  report_update: "amber",
  account_update: "coral",
  payment: "coral",
};

function safeHref(href: string | null): string {
  if (!href) return "";
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  return "";
}

export default async function RenterNotificationsPage() {
  const phone = await getSeekerPhone();
  if (!phone) return null;

  const [items, unreadRows] = await Promise.all([
    db.query.notifications.findMany({
      where: eq(notifications.phoneNumber, phone),
      orderBy: [desc(notifications.createdAt)],
      limit: 60,
    }),
    db
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          eq(notifications.phoneNumber, phone),
          isNull(notifications.readAt),
        ),
      ),
  ]);
  const unread = new Set(unreadRows.map((row) => row.id));

  return (
    <>
      <PageHeader
        eyebrow="Account & support"
        title="Notifications"
        description="New matching homes, contact unlocks and updates about your account."
        actions={
          <>
            <Badge tone={unread.size > 0 ? "coral" : "teal"}>
              {unread.size} unread
            </Badge>
            {unread.size > 0 && <MarkAllRead />}
          </>
        }
      />
      <div className="px-4 py-5 sm:px-6 lg:px-8">
        {items.length === 0 ? (
          <EmptyState
            title="No notifications yet"
            description="Save a search with alerts or unlock a contact to start receiving updates."
            actionHref="/renter/find"
            actionLabel="Browse homes"
          />
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-[#E5EAE7] bg-white">
            {items.map((item) => {
              const isUnread = unread.has(item.id);
              const href = safeHref(item.href);
              return (
                <li
                  key={item.id}
                  className={
                    "border-b border-[#F1F4F2] last:border-0 " +
                    (isUnread ? "bg-[#F4FBF9]" : "")
                  }
                >
                  <NotificationLink
                    id={item.id}
                    href={href}
                    unread={isUnread}
                    className="flex w-full items-start gap-3 px-4 py-3 hover:bg-[#F7F8F7]"
                  >
                    <span
                      className={
                        "mt-1 h-2 w-2 shrink-0 rounded-full " +
                        (isUnread ? "bg-[#F06B56]" : "bg-[#D9E2DD]")
                      }
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black text-[#26332F]">
                          {item.title}
                        </span>
                        <Badge tone={TONE[item.type] ?? "gray"}>
                          {item.type.replaceAll("_", " ")}
                        </Badge>
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-[#5C6964]">
                        {item.body}
                      </span>
                      <span className="mt-1 block text-[10px] text-[#9AA5A0]">
                        {formatRelative(item.createdAt)}
                      </span>
                    </span>
                  </NotificationLink>
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-4 text-[11px] text-[#9AA5A0]">
          Manage which alerts you receive in{" "}
          <Link href="/renter/settings" className="font-bold text-[#087E73]">
            Settings &amp; Security
          </Link>
          .
        </p>
      </div>
    </>
  );
}
