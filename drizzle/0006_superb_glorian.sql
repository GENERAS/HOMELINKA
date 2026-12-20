CREATE TYPE "public"."staff_role" AS ENUM('moderator', 'support', 'finance', 'admin', 'superadmin');--> statement-breakpoint
CREATE TABLE "search_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"query" text,
	"province_code" integer,
	"district_code" integer,
	"sector_code" text,
	"cell_code" integer,
	"village_code" integer,
	"property_type" text,
	"min_rent_rwf" integer,
	"max_rent_rwf" integer,
	"result_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"identifier" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "staff_role" DEFAULT 'moderator' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "moderation_note" text;--> statement-breakpoint
CREATE INDEX "search_events_created_idx" ON "search_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "search_events_district_idx" ON "search_events" USING btree ("district_code");--> statement-breakpoint
CREATE INDEX "search_events_sector_idx" ON "search_events" USING btree ("sector_code");--> statement-breakpoint
CREATE UNIQUE INDEX "staff_identifier_uq" ON "staff" USING btree ("identifier");