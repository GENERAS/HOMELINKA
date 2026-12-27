"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { buildClientIssuePayload, type ReportSystemIssueInput } from "@/lib/system-health";

const recent = new Map<string, number[]>();

function allowRate(key: string, limit = 5, windowMs = 60_000) {
  const now = Date.now();
  const arr = (recent.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    recent.set(key, arr);
    return false;
  }
  arr.push(now);
  recent.set(key, arr);
  return true;
}

function actorTypeForPath(path: string) {
  if (path.startsWith("/admin") || path.startsWith("/moderator") || path.startsWith("/verification") || path.startsWith("/support") || path.startsWith("/finance")) return "admin" as const;
  if (path.startsWith("/landlord") || path.startsWith("/renter") || path.startsWith("/account")) return "user" as const;
  return "guest" as const;
}

function send(payload: unknown) {
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon("/api/system-health/report", blob)) return;
    }
    void fetch("/api/system-health/report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // never break the app
  }
}

export function reportClientIssue(error: unknown, context: ReportSystemIssueInput) {
  try {
    const payload = buildClientIssuePayload(error, context);
    const key = `${payload.category}|${payload.whereItHappened}|${payload.title}`;
    if (!allowRate(key)) return;
    send(payload);
  } catch {
    // never break the app
  }
}

export function SystemHealthMonitor() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    const actorType = actorTypeForPath(pathname);

    const onError = (event: ErrorEvent) => {
      try {
        const target = event.target as HTMLElement | null;
        if (target && target !== (window as unknown as EventTarget)) {
          const src = (target as HTMLImageElement).currentSrc || (target as HTMLScriptElement).src || "";
          if (src) {
            reportClientIssue(new Error(`Resource failed to load: ${src}`), {
              actorType,
              category: "ui_frontend",
              whatHappened: "A page resource failed to load.",
              whereItHappened: pathname,
              routeOrFile: pathname,
              action: "load page resource",
              technicalDetails: { resource: src, tag: target.tagName?.toLowerCase() },
            });
          }
          return;
        }
        reportClientIssue(event.error ?? event.message, {
          actorType,
          category: "ui_frontend",
          whatHappened: "The page hit an unexpected script error.",
          whereItHappened: pathname,
          routeOrFile: pathname,
          action: "use the page",
          technicalDetails: { filename: event.filename, lineno: event.lineno, colno: event.colno },
        });
      } catch {}
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      try {
        reportClientIssue(event.reason, {
          actorType,
          category: "ui_frontend",
          whatHappened: "A background action failed unexpectedly.",
          whereItHappened: pathname,
          routeOrFile: pathname,
          action: "complete a background action",
        });
      } catch {}
    };

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const started = Date.now();
      try {
        const res = await originalFetch(input, init);
        if (!res.ok && !url.includes("/api/system-health/report")) {
          const category = res.status === 401 || res.status === 403 ? "auth" : res.status >= 500 ? "api_network" : res.status === 400 || res.status === 422 ? "validation_user_input" : "api_network";
          reportClientIssue({ message: `HTTP ${res.status} ${method} ${url}`, status: res.status, name: "HttpError" }, {
            actorType: actorTypeForPath(pathname),
            category,
            whatHappened: `A ${method} request failed while using ${pathname}.`,
            whereItHappened: pathname,
            routeOrFile: pathname,
            action: `${method} ${url}`,
            referrer: document.referrer || null,
            technicalDetails: { endpoint: url, method, status: res.status, durationMs: Date.now() - started },
            errorCode: res.status,
          });
        }
        return res;
      } catch (error) {
        if (!url.includes("/api/system-health/report")) {
          reportClientIssue(error, {
            actorType: actorTypeForPath(pathname),
            category: "api_network",
            whatHappened: `A network request failed while using ${pathname}.`,
            whereItHappened: pathname,
            routeOrFile: pathname,
            action: `${method} ${url}`,
            referrer: document.referrer || null,
            technicalDetails: { endpoint: url, method, durationMs: Date.now() - started, offline: typeof navigator !== "undefined" ? !navigator.onLine : undefined },
          });
        }
        throw error;
      }
    };

    window.addEventListener("error", onError, true);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError, true);
      window.removeEventListener("unhandledrejection", onRejection);
      window.fetch = originalFetch;
    };
  }, [pathname]);

  useEffect(() => {
    // navigation/broken-link signal for 404 pages is handled by not-found boundary; chunk errors often surface as error events
  }, []);

  return null;
}
