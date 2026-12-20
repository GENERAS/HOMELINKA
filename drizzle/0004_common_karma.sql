CREATE TABLE "area_alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone_number" text NOT NULL,
	"province_code" integer NOT NULL,
	"district_code" integer NOT NULL,
	"sector_code" text,
	"cell_code" integer,
	"village_code" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"notified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "phone_otps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone_number" text NOT NULL,
	"purpose" text DEFAULT 'verify' NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "common_area" text;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "house_rules" text;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "latitude" double precision;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "longitude" double precision;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "landlord_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "flagged" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "flag_reason" text;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "manage_token" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "vacancy_reminder_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "area_alerts_phone_idx" ON "area_alerts" USING btree ("phone_number");--> statement-breakpoint
CREATE INDEX "area_alerts_sector_idx" ON "area_alerts" USING btree ("sector_code");--> statement-breakpoint
CREATE INDEX "area_alerts_village_idx" ON "area_alerts" USING btree ("village_code");--> statement-breakpoint
CREATE INDEX "phone_otps_phone_idx" ON "phone_otps" USING btree ("phone_number","created_at");--> statement-breakpoint
CREATE INDEX "listings_landlord_phone_idx" ON "listings" USING btree ("landlord_phone");--> statement-breakpoint
CREATE UNIQUE INDEX "listings_manage_token_uq" ON "listings" USING btree ("manage_token");