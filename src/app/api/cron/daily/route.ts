import { NextResponse } from "next/server";

import { runExpire } from "../expire/route";
import { runRenterAlerts } from "../renter-alerts/route";

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
  const provided = bearer || req.headers.get("x-cron-secret") || "";
  return provided === secret;
}

async function run(req: Request) {
  const url = new URL(req.url);
  const task = url.searchParams.get("task");
  if (task === "expire") return runExpire();
  if (task === "renter-alerts") return runRenterAlerts();

  const [expire, alerts] = await Promise.all([runExpire(), runRenterAlerts()]);
  const [expireBody, alertsBody] = await Promise.all([expire.json(), alerts.json()]);
  return NextResponse.json({ ok: true, expire: expireBody, renterAlerts: alertsBody });
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return run(req);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return run(req);
}
