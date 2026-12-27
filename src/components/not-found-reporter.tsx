"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { reportClientSystemIssue } from "@/lib/system-health-client";

export function NotFoundReporter() {
  const pathname = usePathname();
  useEffect(() => {
    const path = pathname || window.location.pathname || "/";
    const ref = document.referrer || null;
    reportClientSystemIssue({
      message: "404 Not Found",
      name: "NotFound",
      actorType: path.startsWith("/admin") || path.startsWith("/moderator") || path.startsWith("/verification") || path.startsWith("/support") ? "admin" : "guest",
      category: "navigation",
      whatHappened: `A page was requested but not found: ${path}.`,
      whereItHappened: path,
      routeOrFile: path,
      action: "open page",
      technicalDetails: { referrer: ref },
    });
  }, [pathname]);
  return null;
}
