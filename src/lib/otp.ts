import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const CONTACT_TOKEN_MINUTES = 60;

export type OtpChannel = "phone" | "email";

function secret(): string {
  return (
    process.env.OTP_SECRET ??
    process.env.ADMIN_SESSION_SECRET ??
    "inzu-dev-secret"
  );
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function normalizeEmail(raw: string): string {
  return String(raw ?? "").trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function generateOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtp(identifier: string, code: string): string {
  return createHash("sha256")
    .update(`${identifier}:${code}:${secret()}`)
    .digest("hex");
}

export function otpMatches(
  identifier: string,
  code: string,
  expectedHash: string,
): boolean {
  return safeEqual(hashOtp(identifier, code), expectedHash);
}

export function otpExpiry(): Date {
  return new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
}

export function signContactToken(channel: OtpChannel, value: string): string {
  const expires = Date.now() + CONTACT_TOKEN_MINUTES * 60 * 1000;
  const payload = `${channel}.${Buffer.from(value).toString("base64url")}.${expires}`;
  const signature = createHmac("sha256", secret())
    .update(`contact:${payload}`)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyContactToken(
  token: string | undefined,
): { channel: OtpChannel; value: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length === 3) {
    const [phone, expiresRaw, signature] = parts;
    const expires = Number(expiresRaw);
    if (!Number.isFinite(expires) || expires < Date.now()) return null;
    const expected = createHmac("sha256", secret())
      .update(`phone:${phone}.${expiresRaw}`)
      .digest("base64url");
    return safeEqual(signature, expected)
      ? { channel: "phone", value: phone }
      : null;
  }
  if (parts.length !== 4) return null;
  const [channel, valueRaw, expiresRaw, signature] = parts;
  if (channel !== "phone" && channel !== "email") return null;
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < Date.now()) return null;
  const expected = createHmac("sha256", secret())
    .update(`contact:${channel}.${valueRaw}.${expiresRaw}`)
    .digest("base64url");
  if (!safeEqual(signature, expected)) return null;
  const value = Buffer.from(valueRaw, "base64url").toString("utf8");
  if (!value) return null;
  return { channel, value };
}

export function signPhoneToken(phone: string): string {
  return signContactToken("phone", phone);
}

export function verifyPhoneToken(token: string | undefined): string | null {
  const identity = verifyContactToken(token);
  return identity?.channel === "phone" ? identity.value : null;
}
