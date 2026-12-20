import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";

export const SEEKER_COOKIE = "inzu_seeker";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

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

export function createSessionValue(phone: string): string {
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS;
  const payload = `${phone}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function readSessionValue(value: string | undefined): string | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [phone, expiresRaw, signature] = parts;
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) {
    return null;
  }
  return safeEqual(signature, sign(`${phone}.${expiresRaw}`)) ? phone : null;
}

export async function getSeekerPhone(): Promise<string | null> {
  const store = await cookies();
  await io();
  return readSessionValue(store.get(SEEKER_COOKIE)?.value);
}

export async function setSeekerSession(phone: string): Promise<void> {
  const store = await cookies();
  store.set(SEEKER_COOKIE, createSessionValue(phone), {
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
