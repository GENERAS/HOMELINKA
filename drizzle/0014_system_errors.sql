DO $$ BEGIN
  CREATE TYPE "public"."system_error_actor" AS ENUM('admin', 'user', 'guest', 'system');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."system_error_category" AS ENUM('admin_control', 'auth', 'navigation', 'validation_user_input', 'api_network', 'ui_frontend', 'database', 'payment_billing', 'third_party_integration', 'system_server', 'unknown');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."system_error_severity" AS ENUM('critical', 'high', 'medium', 'low');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."system_error_status" AS ENUM('open', 'investigating', 'resolved', 'ignored');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "system_errors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fingerprint" text NOT NULL,
	"actor_type" "system_error_actor" DEFAULT 'system' NOT NULL,
	"title" text NOT NULL,
	"category" "system_error_category" DEFAULT 'unknown' NOT NULL,
	"severity" "system_error_severity" DEFAULT 'medium' NOT NULL,
	"what_happened" text NOT NULL,
	"why_it_happened" text NOT NULL,
	"where_it_happened" text NOT NULL,
	"how_to_resolve" text NOT NULL,
	"actor_context" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"technical_details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"occurrence_count" integer DEFAULT 1 NOT NULL,
	"affected_users_count" integer DEFAULT 1 NOT NULL,
	"affected_actor_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" "system_error_status" DEFAULT 'open' NOT NULL,
	"was_regression" boolean DEFAULT false NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "system_errors_fingerprint_unique" UNIQUE("fingerprint")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "system_errors_status_last_seen_idx" ON "system_errors" USING btree ("status","last_seen_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "system_errors_category_idx" ON "system_errors" USING btree ("category","last_seen_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "system_errors_actor_idx" ON "system_errors" USING btree ("actor_type","last_seen_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "system_errors_severity_idx" ON "system_errors" USING btree ("severity","last_seen_at");
