-- Short-stay foundation (additive, non-breaking)
DO $$ BEGIN
  CREATE TYPE "public"."accommodation_mode" AS ENUM('long_term', 'short_stay', 'both');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."short_stay_booking_mode" AS ENUM('request', 'instant');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."short_stay_booking_status" AS ENUM('pending_host_approval','awaiting_payment','payment_pending','confirmed','checked_in','completed','rejected','expired','cancelled','refund_pending','refunded','disputed');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."short_stay_payment_status" AS ENUM('not_required','pending','paid','failed','refunded','partially_refunded');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "accommodation_mode" "accommodation_mode" DEFAULT 'long_term' NOT NULL;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "nightly_rate_rwf" integer;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "weekly_rate_rwf" integer;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "cleaning_fee_rwf" integer;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "max_guests" integer;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "beds" integer;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "check_in_time" text;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "check_out_time" text;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "min_stay_nights" integer DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "short_stay_booking_mode" "short_stay_booking_mode" DEFAULT 'request';
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "short_stay_cancellation_policy" text;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "short_stay_amenities" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "short_stay_enabled" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "listings_mode_idx" ON "listings" USING btree ("accommodation_mode","status");
