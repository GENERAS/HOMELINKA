export async function reportClientSystemIssue(payload: Record<string, unknown>) {
  try {
    await fetch("/api/system-health/report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {}
}
