# Deployment checklist (early-stage / no extra paid services)

## Vercel (Hobby-safe)
- Set env vars from `.env.example` in Vercel Project Settings (Production/Preview as needed): `DATABASE_URL`, `SEED_TOKEN`, `ADMIN_PASSWORD` (+ optional `ADMIN_TOTP_SECRET`), `OTP_SECRET`, `SEEKER_SESSION_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`.
- Keep one cron schedule on Hobby: `vercel.json` uses `/api/cron/daily` (runs expire + renter-alerts). Do not add a second cron unless plan allows it.
- If using custom domain, set `NEXT_PUBLIC_SITE_URL` to the canonical https URL.

## Database (existing Neon)
- Run migrations against the target DB before first traffic: `npm run db:migrate` (or `npx drizzle-kit migrate`) with production `DATABASE_URL`.
- Seed only when needed: `POST /api/seed?token=...` (requires `SEED_TOKEN` and deployed app). Do not run against a DB you need to preserve without confirming.
- Confirm required tables exist (`districts`, `provinces`, `system_errors`, etc.) after migration.

## Payments (only when ready; can stay off)
- Leave payment provider envs unset to keep payment flows in safe/manual state until credentials are available.
- When enabling: set `PAYMENT_PROVIDER_URL`, `PAYMENT_API_KEY`, `PAYMENT_WEBHOOK_SECRET`, `PAYMENT_PROVIDER_MODE`, and verify webhook signature/path in provider dashboard.
- Reconcile manually via Finance dashboard before enabling any live flow.

## Media uploads
- Listing uploads need valid Cloudinary creds (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`). Invalid secret causes 401 signature errors.
- Without Cloudinary, avoid relying on upload flows in demos.

## Security/ops (free)
- Use strong random values for `OTP_SECRET`, `SEEKER_SESSION_SECRET`, `CRON_SECRET`, `SEED_TOKEN`.
- Never commit `.env.local` or secrets.
- Verify cron auth: call `/api/cron/daily` with `Authorization: Bearer <CRON_SECRET>`.
- Verify health reporting: trigger a safe 404 and confirm admin System Health feed receives it (after DB migration).
- Backups: use Neon/project-native backups/snapshots available on your current plan; before risky changes export critical tables (`users`, `listings`, `unlocks`, `refund_requests`, `audit_logs`).

## Smoke checks
- Public: home, listings, listing detail, report flow, 404 page.
- Auth: phone/email OTP request+verify, `/auth/continue`.
- Staff: admin login, finance/support/verification/moderator dashboards load.
- Finance: transactions/refunds pages load; reconcile/refund actions only on test records.
