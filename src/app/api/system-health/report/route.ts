import { NextResponse } from "next/server";

import { reportSystemIssueAsync } from "@/lib/system-health-server";
import type { ReportSystemIssueInput } from "@/lib/system-health";

function pickActorFromPath(path: string | null | undefined) {
  const p = String(path ?? "");
  if (p.startsWith("/admin") || p.startsWith("/moderator") || p.startsWith("/verification") || p.startsWith("/support") || p.startsWith("/finance")) return "admin" as const;
  if (p.startsWith("/landlord") || p.startsWith("/renter") || p.startsWith("/account")) return "user" as const;
  return "guest" as const;
}

export async function POST(req: Request) {
  let body: Partial<ReportSystemIssueInput> & { message?: string; name?: string; stack?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }

  const route = typeof body.routeOrFile === "string" ? body.routeOrFile : typeof body.whereItHappened === "string" ? body.whereItHappened : req.headers.get("referer") ?? "client";
  const actorType = body.actorType ?? pickActorFromPath(route);
  const result = await reportSystemIssueAsync(
    { message: body.message ?? body.whatHappened ?? "Client issue", name: body.name, stack: body.stack },
    {
      actorType,
      category: body.category,
      severity: body.severity,
      title: body.title,
      whatHappened: body.whatHappened ?? "A client-side issue was reported.",
      whyItHappened: body.whyItHappened,
      whereItHappened: body.whereItHappened ?? route,
      howToResolve: body.howToResolve,
      errorCode: body.errorCode ?? null,
      routeOrFile: route,
      referrer: body.referrer ?? req.headers.get("referer"),
      action: body.action ?? null,
      actorId: body.actorId ?? null,
      actorRole: body.actorRole ?? null,
      actorContext: {
        ...(body.actorContext ?? {}),
        userAgent: req.headers.get("user-agent") ?? undefined,
      },
      technicalDetails: body.technicalDetails ?? {},
      messageForFingerprint: body.messageForFingerprint,
    },
  );

  return NextResponse.json({ ok: result.ok, deduped: result.deduped ?? false, ignored: result.ignored ?? false });
}
