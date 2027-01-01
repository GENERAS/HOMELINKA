-- Property data structure and archived lifecycle (additive, non-breaking)
DO $$ BEGIN
  ALTER TYPE "public"."listing_status" ADD VALUE 'archived';
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "property_subtype" text;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "currency" text DEFAULT 'RWF' NOT NULL;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "payment_frequency" text DEFAULT 'monthly' NOT NULL;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "rooms" integer;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "advertiser_relationship" text;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "authorization_evidence_ref" text;
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "archived_at" timestamp with time zone;
