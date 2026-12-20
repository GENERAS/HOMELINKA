import {
  createHash,
  createHmac,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const PHONE_TOKEN_MINUTES = 60;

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

export function generateOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtp(phone: string, code: string): string {
  return createHash("sha256")
    .update(`${phone}:${code}:${secret()}`)
    .digest("hex");
}

export function otpMatches(
  phone: string,
  code: string,
  expectedHash: string,
): boolean {
  return safeEqual(hashOtp(phone, code), expectedHash);
}

export function otpExpiry(): Date {
  return new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
}

export function signPhoneToken(phone: string): string {
  const expires = Date.now() + PHONE_TOKEN_MINUTES * 60 * 1000;
  const payload = `${phone}.${expires}`;
  const signature = createHmac("sha256", secret())
    .update(`phone:${payload}`)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyPhoneToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [phone, expiresRaw, signature] = parts;
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < Date.now()) return null;
  const expected = createHmac("sha256", secret())
    .update(`phone:${phone}.${expiresRaw}`)
    .digest("base64url");
  return safeEqual(signature, expected) ? phone : null;
}
