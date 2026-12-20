import {
  createCipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { neon } from "@neondatabase/serverless";

function loadEnv() {
  const path = resolve(process.cwd(), ".env.local");
  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    if (process.env[match[1]] !== undefined) continue;
    let value = match[2];
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
}

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32[(value << (5 - bits)) & 31];
  return output;
}

function deriveMfaKey() {
  const secret =
    process.env.ADMIN_SESSION_SECRET ?? process.env.CRON_SECRET ?? "";
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is required for MFA");
  return scryptSync(secret, "inzu-mfa-v1", 32);
}

function encryptMfaSecret(secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveMfaKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), encrypted]
    .map((part) => part.toString("base64url"))
    .join(".");
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function normalizeIdentifier(value) {
  const trimmed = value.trim();
  return /^[+0-9 ()-]+$/.test(trimmed) ? trimmed.replace(/\D/g, "") : trimmed.toLowerCase();
}

function parseList(value) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function main() {
  loadEnv();
  const emails = parseList(process.env.SUPERADMIN_BOOTSTRAP_EMAILS).map(
    (email) => email.toLowerCase(),
  );
  const passwords = parseList(process.env.SUPERADMIN_BOOTSTRAP_PASSWORDS);
  if (emails.length === 0 || passwords.length === 0) {
    console.log("No SUPERADMIN_BOOTSTRAP_EMAILS/PASSWORDS configured.");
    return;
  }
  if (emails.length !== passwords.length) {
    throw new Error(
      "SUPERADMIN_BOOTSTRAP_EMAILS and SUPERADMIN_BOOTSTRAP_PASSWORDS must have the same number of entries",
    );
  }
  const databaseUrl = process.env.DATABASE_URL ?? process.env.DIRECT_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL or DIRECT_URL is required");

  const sql = neon(databaseUrl);
  for (let index = 0; index < emails.length; index += 1) {
    const email = emails[index];
    const password = passwords[index];
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new Error(`Invalid bootstrap email: ${email}`);
    }
    if (password.length < 12) {
      throw new Error(`Bootstrap password for ${email} must be at least 12 characters`);
    }
    const identifier = normalizeIdentifier(email);
    const rawSecret = base32Encode(randomBytes(20));
    const encryptedSecret = encryptMfaSecret(rawSecret);
    const name = email.split("@")[0].replace(/[._-]+/g, " ");

    const rows = await sql`
      INSERT INTO staff (
        name, identifier, email, password_hash, role, department, admin_level,
        permissions, is_active, invitation_status, mfa_required, mfa_enabled,
        mfa_secret, accepted_at
      ) VALUES (
        ${name}, ${identifier}, ${email}, ${hashPassword(password)},
        'superadmin'::staff_role, 'Administration', 'superadmin', 'role',
        true, 'active', true, true, ${encryptedSecret}, now()
      )
      ON CONFLICT (identifier) DO UPDATE SET
        role = 'superadmin'::staff_role,
        admin_level = 'superadmin',
        email = EXCLUDED.email,
        department = 'Administration',
        is_active = true,
        invitation_status = 'active',
        updated_at = now()
      RETURNING id, email, (xmax = 0) AS inserted
    `;

    const row = rows[0];
    if (row.inserted) {
      const label = encodeURIComponent(`HomeLinka:${email}`);
      const query = new URLSearchParams({
        secret: rawSecret,
        issuer: "HomeLinka",
        algorithm: "SHA1",
        digits: "6",
        period: "30",
      });
      console.log(`Created SuperAdmin ${email}`);
      console.log(`MFA enrollment URL (store securely, shown once): otpauth://totp/${label}?${query.toString()}`);
      console.log(`MFA secret (base32): ${rawSecret}`);
    } else {
      console.log(`SuperAdmin ${email} already exists; left password/MFA unchanged.`);
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
