export const SYSTEM_ERROR_CATEGORIES = [
  "admin_control",
  "auth",
  "navigation",
  "validation_user_input",
  "api_network",
  "ui_frontend",
  "database",
  "payment_billing",
  "third_party_integration",
  "system_server",
  "unknown",
] as const;
export type SystemErrorCategory = (typeof SYSTEM_ERROR_CATEGORIES)[number];
export type SystemErrorSeverity = "critical" | "high" | "medium" | "low";
export type SystemErrorStatus = "open" | "investigating" | "resolved" | "ignored";
export type SystemErrorActorType = "admin" | "user" | "guest" | "system";

export type ReportSystemIssueInput = {
  actorType?: SystemErrorActorType;
  category?: SystemErrorCategory;
  severity?: SystemErrorSeverity;
  title?: string;
  whatHappened: string;
  whyItHappened?: string;
  whereItHappened: string;
  howToResolve?: string;
  errorCode?: string | number | null;
  routeOrFile?: string | null;
  referrer?: string | null;
  action?: string | null;
  actorId?: string | null;
  actorRole?: string | null;
  actorContext?: Record<string, unknown>;
  technicalDetails?: Record<string, unknown>;
  messageForFingerprint?: string;
};

export type SystemErrorRow = {
  id: string;
  fingerprint: string;
  actorType: SystemErrorActorType;
  title: string;
  category: SystemErrorCategory;
  severity: SystemErrorSeverity;
  whatHappened: string;
  whyItHappened: string;
  whereItHappened: string;
  howToResolve: string;
  actorContext: Record<string, unknown>;
  technicalDetails: Record<string, unknown>;
  occurrenceCount: number;
  affectedUsersCount: number;
  status: SystemErrorStatus;
  wasRegression: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
};

type Interpreted = {
  title: string;
  category: SystemErrorCategory;
  severity: SystemErrorSeverity;
  whatHappened: string;
  whyItHappened: string;
  howToResolve: string;
};

const SECRET_LIKE = /password|secret|token|api[-_]?key|authorization|cookie|session|otp|code_hash|signature|bearer/i;

function clampText(value: unknown, max: number): string {
  const text = typeof value === "string" ? value : value == null ? "" : String(value);
  return text.length > max ? text.slice(0, max) + "..." : text;
}

export function sanitizeMeta(value: unknown, depth = 0): unknown {
  if (value == null) return value;
  if (depth > 3) return "[truncated]";
  if (typeof value === "string") return clampText(value, 500);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => sanitizeMeta(v, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(0, 40)) {
      out[k] = SECRET_LIKE.test(k) ? "[redacted]" : sanitizeMeta(v, depth + 1);
    }
    return out;
  }
  return clampText(value, 200);
}

export function normalizeMessage(input: string): string {
  return input
    .toLowerCase()
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<uuid>")
    .replace(/\b\d{3,}\b/g, "<n>")
    .replace(/https?:\/\/\S+/g, "<url>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

export function fingerprintFor(input: {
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
  let hash = 2166136261;
  for (let i = 0; i < base.length; i += 1) {
    hash ^= base.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0") + "-" + base.length.toString(16);
}

function includesAny(hay: string, needles: string[]): boolean {
  return needles.some((n) => hay.includes(n));
}

export function interpretError(raw: {
  message?: string;
  name?: string;
  status?: number | null;
  code?: string | number | null;
  actorType?: SystemErrorActorType;
  categoryHint?: SystemErrorCategory;
  route?: string | null;
  referrer?: string | null;
  action?: string | null;
}): Interpreted {
  const msg = (raw.message ?? "").toLowerCase();
  const code = String(raw.code ?? "").toLowerCase();
  const status = raw.status ?? null;
  const actor = raw.actorType ?? "system";
  const route = raw.route ?? "unknown route";
  const ref = raw.referrer ? " (from " + raw.referrer + ")" : "";
  const action = raw.action ? raw.action : "complete an action";

  if (raw.categoryHint === "navigation" || status === 404 || (msg.includes("not found") && msg.includes("page"))) {
    return { title: actor === "admin" ? "Admin hit a broken page or missing route" : "Broken page or link encountered", category: "navigation", severity: "low", whatHappened: "Someone tried to open " + route + ref + ", but the page or resource was not found.", whyItHappened: "The route does not exist, the link is outdated, or the record was removed.", howToResolve: "1. Confirm the URL is correct. 2. Update the link on the referrer page. 3. Add a redirect or restore the missing route/record if it should exist." };
  }
  if (status === 401 || includesAny(msg, ["unauthorized", "invalid token", "session expired", "not authenticated", "jwt"])) {
    return { title: "Login or session check failed", category: "auth", severity: "medium", whatHappened: "A " + actor + " could not " + action + " because authentication failed at " + route + ".", whyItHappened: "The session expired, credentials were invalid, or the auth token/cookie was missing or invalid.", howToResolve: "1. Sign in again. 2. Check session/cookie expiration settings. 3. Verify auth middleware and token validation for this route." };
  }
  if (status === 403 || includesAny(msg, ["forbidden", "permission", "not allowed", "insufficient"])) {
    const isAdmin = actor === "admin";
    return { title: isAdmin ? "Admin action blocked by permissions" : "Access blocked by permissions", category: isAdmin ? "admin_control" : "auth", severity: "medium", whatHappened: (isAdmin ? "An admin" : "A user") + " tried to " + action + " at " + route + " but was blocked.", whyItHappened: "The account role lacks the required permission, or the backend rejected the action by policy.", howToResolve: "1. Confirm the account role and required permission. 2. Review backend access rules for this action. 3. If intended, grant the permission; otherwise keep the block." };
  }
  if (status === 400 || status === 422 || includesAny(msg, ["validation", "invalid input", "required", "too small", "too large"])) {
    return { title: "Form or input validation failed", category: "validation_user_input", severity: "low", whatHappened: "A " + actor + " submitted data at " + route + ", but the system rejected it.", whyItHappened: "One or more fields were missing, invalid, or did not meet server validation rules.", howToResolve: "1. Check the failed field names in technical details. 2. Confirm client and server validation rules match. 3. Show a clear field-level message to the user." };
  }
  if (includesAny(msg, ["chunkloaderror", "loading chunk", "failed to fetch dynamically imported module", "importing a module script failed"])) {
    return { title: "App update caused a loading error", category: "navigation", severity: "medium", whatHappened: "The browser failed to load a page or feature module at " + route + ".", whyItHappened: "A new deployment changed asset files while the browser still had an old page open, or the network dropped during loading.", howToResolve: "1. Refresh the page. 2. If frequent, enable graceful chunk-load recovery/retry. 3. Verify deployment asset availability and caching headers." };
  }
  if (includesAny(msg, ["failed to fetch", "networkerror", "timeout", "aborted", "econnreset", "offline"]) || code === "econnrefused") {
    return { title: "Network request failed", category: "api_network", severity: "medium", whatHappened: "A request from " + route + " did not reach the server or did not return in time.", whyItHappened: "The device was offline, the server was unreachable, or the request timed out.", howToResolve: "1. Check internet/server availability. 2. Retry with safe backoff. 3. Review timeout settings and endpoint health." };
  }
  if (status === 402 || includesAny(msg, ["payment", "momo", "stripe", "billing", "insufficient funds", "charge"])) {
    return { title: "Payment or billing step failed", category: "payment_billing", severity: "high", whatHappened: "A billing/payment action failed at " + route + ".", whyItHappened: raw.message ? clampText(raw.message, 200) : "The payment provider rejected the request or billing state is invalid.", howToResolve: "1. Check provider response in technical details. 2. Verify payment configuration and webhook status. 3. Confirm the user's billing state before retrying." };
  }
  if (includesAny(msg, ["database", "sql", "relation", "column", "drizzle", "postgres", "duplicate key", "violates"]) || code.startsWith("23") || code === "42p01" || code === "econnrefused") {
    return { title: "System failed to read or save data", category: "database", severity: "critical", whatHappened: "The server could not complete a data operation at " + route + ".", whyItHappened: "A database query failed, the connection was unavailable, or the schema/data state is invalid.", howToResolve: "1. Check database connectivity and environment variables. 2. Run/apply required migrations. 3. Inspect the failing query and schema mismatch in technical details." };
  }
  if (status !== null && status >= 500) {
    return { title: actor === "admin" ? "Admin action failed due to a server error" : "Server error while handling a request", category: actor === "admin" ? "admin_control" : "system_server", severity: "high", whatHappened: "The server failed while handling " + action + " at " + route + ".", whyItHappened: "An unexpected server-side error occurred while processing the request.", howToResolve: "1. Open technical details and server logs for the stack trace. 2. Reproduce the action. 3. Fix the failing server logic and add a safe fallback." };
  }
  if (includesAny(msg, ["typeerror", "referenceerror", "render", "hydration", "cannot read properties", "is not defined"])) {
    return { title: "A screen failed to display correctly", category: "ui_frontend", severity: "high", whatHappened: "The interface hit an error while loading or updating " + route + ".", whyItHappened: "A UI component crashed due to unexpected data or a code error.", howToResolve: "1. Open technical details for the component stack/message. 2. Guard against missing/null data. 3. Add/verify the error boundary fallback for this area." };
  }
  if (actor === "admin") {
    return { title: "Admin action did not complete", category: "admin_control", severity: "medium", whatHappened: "An admin tried to " + action + " at " + route + ", but the action did not complete.", whyItHappened: raw.message ? clampText(raw.message, 200) : "An unexpected error interrupted the admin control flow.", howToResolve: "1. Review technical details and related audit logs. 2. Retry the action. 3. Fix the underlying validation, permission, or server issue." };
  }
  return { title: "Unexpected system issue detected", category: raw.categoryHint ?? "unknown", severity: "medium", whatHappened: "The system hit an unexpected issue at " + route + ".", whyItHappened: raw.message ? clampText(raw.message, 240) : "The cause is not recognized yet.", howToResolve: "1. Review technical details. 2. Reproduce the issue. 3. Add a specific interpreter rule if this error repeats." };
}

export function getSystemErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Unknown error";
}

export function buildClientIssuePayload(error: unknown, context: ReportSystemIssueInput) {
  const err = (error && typeof error === "object") ? (error as Record<string, unknown>) : null;
  const message = clampText(err?.message ?? (typeof error === "string" ? error : context.whatHappened), 500);
  const name = clampText(err?.name ?? "", 120);
  const status = typeof err?.status === "number" ? err.status : (typeof context.errorCode === "number" ? context.errorCode : null);
  const code = (err?.code ?? context.errorCode ?? null) as string | number | null;
  const actorType = context.actorType ?? "guest";
  const interpreted = interpretError({
    message, name, status, code, actorType,
    categoryHint: context.category,
    route: context.routeOrFile ?? context.whereItHappened,
    referrer: context.referrer ?? null,
    action: context.action ?? null,
  });
  const whereItHappened = clampText(context.whereItHappened || context.routeOrFile || "unknown", 500);
  return {
    actorType,
    category: context.category ?? interpreted.category,
    severity: context.severity ?? interpreted.severity,
    title: clampText(context.title ?? interpreted.title, 180),
    whatHappened: clampText(context.whatHappened || interpreted.whatHappened, 2000),
    whyItHappened: clampText(context.whyItHappened ?? interpreted.whyItHappened, 2000),
    whereItHappened,
    howToResolve: clampText(context.howToResolve ?? interpreted.howToResolve, 4000),
    errorCode: code,
    routeOrFile: context.routeOrFile ?? whereItHappened,
    referrer: context.referrer ?? null,
    action: context.action ?? null,
    actorId: context.actorId ?? null,
    actorRole: context.actorRole ?? null,
    actorContext: sanitizeMeta(context.actorContext ?? {}) as Record<string, unknown>,
    technicalDetails: sanitizeMeta({ name, message, code, status, stack: clampText(err?.stack, 4000) || null, ...(context.technicalDetails ?? {}) }) as Record<string, unknown>,
    messageForFingerprint: context.messageForFingerprint ?? (name ? name + ": " + message : message),
  };
}
