import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";

export const SEEKER_COOKIE = "inzu_seeker";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export type SeekerIdentity = { channel: "phone" | "email"; value: string };

function secret(): string {
  return (
    process.env.SEEKER_SESSION_SECRET ??
    process.env.ADMIN_SESSION_SECRET ??
    "inzu-dev-secret"
  );
}

function sign(payload: string): string {
  return createHmac("sha256", secret())
    .update(`seeker:${payload}`)
    .digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function createSessionValue(identity: string | SeekerIdentity): string {
  const normalized: SeekerIdentity =
    typeof identity === "string"
      ? { channel: "phone", value: identity }
      : identity;
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS;
  const payload = `${normalized.channel}.${Buffer.from(normalized.value).toString("base64url")}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function readSessionValue(
  value: string | undefined,
): SeekerIdentity | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length === 4) {
    const [channel, valueRaw, expiresRaw, signature] = parts;
    if (channel !== "phone" && channel !== "email") return null;
    const expires = Number(expiresRaw);
    if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) return null;
    if (!safeEqual(signature, sign(`${channel}.${valueRaw}.${expiresRaw}`))) return null;
    const decoded = Buffer.from(valueRaw, "base64url").toString("utf8");
    if (!decoded) return null;
    return { channel, value: decoded };
  }
  if (parts.length === 3) {
    const [phone, expiresRaw, signature] = parts;
    const expires = Number(expiresRaw);
    if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) return null;
    return safeEqual(signature, sign(`${phone}.${expiresRaw}`))
      ? { channel: "phone", value: phone }
      : null;
  }
  return null;
}

export async function getSeekerSession(): Promise<SeekerIdentity | null> {
  const store = await cookies();
  await io();
  return readSessionValue(store.get(SEEKER_COOKIE)?.value);
}

export async function getSeekerPhone(): Promise<string | null> {
  const session = await getSeekerSession();
  return session?.channel === "phone" ? session.value : null;
}

export async function getSeekerIdentityValue(): Promise<string | null> {
  const session = await getSeekerSession();
  return session?.value ?? null;
}

export async function setSeekerSession(identity: string | SeekerIdentity): Promise<void> {
  const store = await cookies();
  store.set(SEEKER_COOKIE, createSessionValue(identity), {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.NODE_ENV === "production" &&
      process.env.COOKIE_SECURE !== "false",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearSeekerSession(): Promise<void> {
  const store = await cookies();
  store.delete(SEEKER_COOKIE);
}
