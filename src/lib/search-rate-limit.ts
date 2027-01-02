import crypto from "node:crypto";
import { NextResponse } from "next/server";

type Bucket = { count: number; resetAt: number };

const windows = new Map<string, Bucket>();

const LIMITS: Record<string, { limit: number; windowMs: number }> = {
  search_events: { limit: 20, windowMs: 60_000 },
  location_search: { limit: 40, windowMs: 60_000 },
  location_reverse: { limit: 25, windowMs: 60_000 },
};

export type SearchRateLimitKind = keyof typeof LIMITS;

function clientKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const raw = forwarded
    ? forwarded.split(",")[0]?.trim()
    : req.headers.get("x-real-ip") ?? "local";
  const day = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`${day}:${raw.slice(0, 64)}`)
    .digest("hex")
    .slice(0, 24);
}

export function checkSearchRateLimit(
  req: Request,
  kind: SearchRateLimitKind,
): NextResponse | null {
  const { limit, windowMs } = LIMITS[kind];
  const key = `${kind}:${clientKey(req)}`;
  const now = Date.now();
  const bucket = windows.get(key);

  if (!bucket || bucket.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs });
    if (windows.size > 5000) {
      for (const [entry, value] of windows) {
        if (value.resetAt <= now) windows.delete(entry);
      }
    }
    return null;
  }

  if (bucket.count >= limit) {
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return NextResponse.json(
      { error: "too_many_requests" },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  bucket.count += 1;
  return null;
}
