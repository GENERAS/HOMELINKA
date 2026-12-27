import crypto from "node:crypto";
import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { systemErrors } from "@/db/schema";
import {
  interpretError,
  normalizeMessage,
  sanitizeMeta,
  type ReportSystemIssueInput,
  type SystemErrorActorType,
  type SystemErrorCategory,
} from "@/lib/system-health";

const recent = new Map<string, number[]>();

function clampText(value: unknown, max: number): string {
  const text = typeof value === "string" ? value : value == null ? "" : String(value);
  return text.length > max ? text.slice(0, max) + "..." : text;
}

function allowRate(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = performance.now();
  const arr = (recent.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    recent.set(key, arr);
    return false;
  }
  arr.push(now);
  recent.set(key, arr);
  return true;
}

function stableFingerprint(input: {
  actorType: SystemErrorActorType;
  category: SystemErrorCategory;
  errorCode?: string | number | null;
  whereItHappened: string;
  message: string;
}): string {
  const base = [
    input.actorType,
    input.category,
    String(input.errorCode ?? ""),
    clampText(input.whereItHappened, 200),
    normalizeMessage(input.message),
  ].join("|");
  return crypto.createHash("sha256").update(base).digest("hex").slice(0, 40);
}

export function reportSystemIssue(error: unknown, context: ReportSystemIssueInput): void {
  void reportSystemIssueAsync(error, context).catch((e) => {
    console.error("[system-health] logging failed", e);
  });
}

export async function reportSystemIssueAsync(
  error: unknown,
  context: ReportSystemIssueInput,
): Promise<{ ok: boolean; deduped?: boolean; ignored?: boolean }> {
  try {
    const err = error && typeof error === "object" ? (error as Record<string, unknown>) : null;
    const message = clampText(err?.message ?? (typeof error === "string" ? error : context.whatHappened), 500);
    const name = clampText(err?.name ?? "", 120);
    const status = typeof err?.status === "number" ? err.status : typeof context.errorCode === "number" ? context.errorCode : null;
    const code = (err?.code ?? context.errorCode ?? null) as string | number | null;
    const actorType = context.actorType ?? "system";
    const interpreted = interpretError({
      message,
      name,
      status,
      code,
      actorType,
      categoryHint: context.category,
      route: context.routeOrFile ?? context.whereItHappened,
      referrer: context.referrer ?? null,
      action: context.action ?? null,
    });

    const category = context.category ?? interpreted.category;
    const severity = context.severity ?? interpreted.severity;
    const whereItHappened = clampText(context.whereItHappened || context.routeOrFile || "unknown", 500);
    const title = clampText(context.title ?? interpreted.title, 180);
    const whatHappened = clampText(context.whatHappened || interpreted.whatHappened, 2000);
    const whyItHappened = clampText(context.whyItHappened ?? interpreted.whyItHappened, 2000);
    const howToResolve = clampText(context.howToResolve ?? interpreted.howToResolve, 4000);
    const fingerprint = stableFingerprint({
      actorType,
      category,
      errorCode: code,
      whereItHappened,
      message: context.messageForFingerprint ?? (name ? name + ": " + message : message),
    });

    if (!allowRate(fingerprint)) return { ok: true, ignored: true };

    const actorId = context.actorId ? clampText(context.actorId, 120) : null;
    const actorContext = sanitizeMeta({
      actorId,
      actorRole: context.actorRole ?? null,
      route: context.routeOrFile ?? null,
      referrer: context.referrer ?? null,
      ...(context.actorContext ?? {}),
    }) as Record<string, unknown>;
    const technicalDetails = sanitizeMeta({
      name,
      message,
      code: code ?? null,
      status,
      stack: clampText(err?.stack, 4000) || null,
      ...(context.technicalDetails ?? {}),
    }) as Record<string, unknown>;

    const now = new Date();
    const existing = await db.query.systemErrors.findFirst({
      where: eq(systemErrors.fingerprint, fingerprint),
      columns: { id: true, status: true, affectedActorIds: true, affectedUsersCount: true },
    });

    if (existing) {
      const ids = Array.isArray(existing.affectedActorIds) ? [...existing.affectedActorIds] : [];
      const hadActor = actorId ? ids.includes(actorId) : false;
      if (actorId && !hadActor && ids.length < 500) ids.push(actorId);
      const nextCount = Math.max(
        existing.affectedUsersCount ?? 1,
        ids.length || 1,
        hadActor || !actorId ? existing.affectedUsersCount ?? 1 : (existing.affectedUsersCount ?? 0) + 1,
      );
      const reopened = existing.status === "resolved";
      await db
        .update(systemErrors)
        .set({
          occurrenceCount: sql`${systemErrors.occurrenceCount} + 1`,
          affectedUsersCount: nextCount,
          affectedActorIds: ids,
          lastSeenAt: now,
          status: reopened ? "open" : existing.status,
          wasRegression: reopened ? true : sql`${systemErrors.wasRegression}`,
          resolvedAt: reopened ? null : sql`${systemErrors.resolvedAt}`,
          technicalDetails,
          actorContext,
          title,
          whatHappened,
          whyItHappened,
          whereItHappened,
          howToResolve,
          severity,
          category,
          actorType,
        })
        .where(eq(systemErrors.id, existing.id));
      return { ok: true, deduped: true };
    }

    await db
      .insert(systemErrors)
      .values({
        fingerprint,
        actorType,
        title,
        category,
        severity,
        whatHappened,
        whyItHappened,
        whereItHappened,
        howToResolve,
        actorContext,
        technicalDetails,
        occurrenceCount: 1,
        affectedUsersCount: 1,
        affectedActorIds: actorId ? [actorId] : [],
        status: "open",
        wasRegression: false,
        firstSeenAt: now,
        lastSeenAt: now,
      })
      .onConflictDoUpdate({
        target: systemErrors.fingerprint,
        set: {
          occurrenceCount: sql`${systemErrors.occurrenceCount} + 1`,
          lastSeenAt: now,
          status: sql`case when ${systemErrors.status} = 'resolved' then 'open'::system_error_status else ${systemErrors.status} end`,
          wasRegression: sql`case when ${systemErrors.status} = 'resolved' then true else ${systemErrors.wasRegression} end`,
          resolvedAt: sql`case when ${systemErrors.status} = 'resolved' then null else ${systemErrors.resolvedAt} end`,
          technicalDetails,
          actorContext,
        },
      });

    return { ok: true, deduped: false };
  } catch (e) {
    console.error("[system-health] report failed", e, {
      where: context.whereItHappened,
      action: context.action,
    });
    return { ok: false };
  }
}
