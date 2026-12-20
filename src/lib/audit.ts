import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import type { StaffSession } from "@/lib/staff-auth";

export type AuditEntry = {
  actor: string;
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  scopeProvince?: number | null;
  scopeDistrict?: number | null;
  reason?: string | null;
  requestId?: string | null;
  result?: "success" | "denied" | "failed";
  previousValue?: unknown;
  newValue?: unknown;
  sessionContext?: string | null;
  metadata?: Record<string, unknown>;
};

function encode(value: unknown): string | null {
  if (value == null) return null;
  try {
    return typeof value === "string" ? value : JSON.stringify(value);
  } catch {
    return null;
  }
}

export async function writeAudit(entry: AuditEntry) {
  try {
    await db.insert(auditLogs).values({
      actor: entry.actor,
      actorId: entry.actorId ?? null,
      actorRole: entry.actorRole ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      scopeProvince: entry.scopeProvince ?? null,
      scopeDistrict: entry.scopeDistrict ?? null,
      reason: entry.reason ?? null,
      requestId: entry.requestId ?? null,
      result: entry.result ?? "success",
      previousValue: encode(entry.previousValue),
      newValue: encode(entry.newValue),
      sessionContext: entry.sessionContext ?? null,
      metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
    });
  } catch {
    // Audit failures must never break the primary action.
  }
}

export async function writeStaffAudit(
  session: StaffSession,
  entry: Omit<AuditEntry, "actor" | "actorId" | "actorRole">,
) {
  return writeAudit({
    ...entry,
    actor: `${session.name} (${session.role})`,
    actorId: session.staffId ?? "bootstrap-owner",
    actorRole: session.role,
  });
}
