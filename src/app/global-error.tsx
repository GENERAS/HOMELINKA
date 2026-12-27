"use client";

import { useEffect } from "react";
import { reportClientIssue } from "@/components/system-health-monitor";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientIssue(error, {
      actorType: "guest",
      category: "ui_frontend",
      whatHappened: "The application crashed before the page could render.",
      whereItHappened: typeof window !== "undefined" ? window.location.pathname : "global",
      routeOrFile: typeof window !== "undefined" ? window.location.pathname : "global",
      action: "load application",
      technicalDetails: { digest: error.digest },
    });
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 24, background: "#F7F8F7", color: "#26332F" }}>
        <div style={{ maxWidth: 560, margin: "40px auto", background: "#fff", border: "1px solid #E5EAE7", borderRadius: 16, padding: 24 }}>
          <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "#78847F" }}>Something went wrong</p>
          <h1 style={{ margin: "8px 0 6px", fontSize: 24 }}>We could not load this page</h1>
          <p style={{ margin: 0, color: "#5C6964", fontSize: 14, lineHeight: 1.6 }}>The issue was reported automatically. Please try again.</p>
          <button onClick={() => reset()} style={{ marginTop: 16, border: 0, borderRadius: 10, background: "#2F6F5E", color: "#fff", padding: "10px 14px", fontWeight: 700, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
