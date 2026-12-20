import { NextResponse } from "next/server";
import { getEntryWorkspaces } from "@/lib/auth-entry";
import { getSeekerPhone } from "@/lib/seeker-session";
import { getStaffSession } from "@/lib/staff-auth";

export async function GET() {
  const [phone, staff] = await Promise.all([getSeekerPhone(), getStaffSession()]);
  if (!phone && !staff) return NextResponse.json({ signedIn: false, workspaces: [] });
  const workspaces = await getEntryWorkspaces();
  return NextResponse.json({ signedIn: true, workspaces: workspaces.map((w) => ({ key: w.key, label: w.label, href: w.href, section: w.section })) });
}
