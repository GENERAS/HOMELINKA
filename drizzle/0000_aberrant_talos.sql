CREATE TYPE "public"."listing_status" AS ENUM('pending', 'available', 'under_review', 'rented', 'expired');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('mtn_momo', 'airtel_money', 'free_credit');--> statement-breakpoint
CREATE TYPE "public"."report_admin_status" AS ENUM('open', 'confirmed_refunded', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."report_reason" AS ENUM('already_taken', 'broker_commission', 'inaccurate_info');--> statement-breakpoint
CREATE TYPE "public"."unlock_status" AS ENUM('pending', 'completed', 'failed');--> statement-breakpoint
CREATE TABLE "blocked_phones" (
	"phone_number" text PRIMARY KEY NOT NULL,
	"reason" text,
	"blocked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listing_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"cloudinary_public_id" text NOT NULL,
	"secure_url" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"neighborhood" text NOT NULL,
	"property_type" text NOT NULL,
	"rent_rwf" integer NOT NULL,
	"deposit_months" integer DEFAULT 1 NOT NULL,
	"water_type" text,
	"electricity_type" text,
	"walk_to_road_mins" integer,
	"public_description" text,
	"hidden_directions" text,
	"landlord_name" text NOT NULL,
	"landlord_phone" text NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"status" "listing_status" DEFAULT 'pending' NOT NULL,
	"last_verified_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"rented_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"seeker_phone" text NOT NULL,
	"reason" "report_reason" NOT NULL,
	"admin_status" "report_admin_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seekers" (
	"phone_number" text PRIMARY KEY NOT NULL,
	"free_unlock_credits" integer DEFAULT 0 NOT NULL,
	"is_blocked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unlocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seeker_phone" text NOT NULL,
	"listing_id" uuid NOT NULL,
	"amount_rwf" integer DEFAULT 0 NOT NULL,
	"payment_method" "payment_method" NOT NULL,
	"gateway_reference" text,
	"status" "unlock_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listing_media" ADD CONSTRAINT "listing_media_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unlocks" ADD CONSTRAINT "unlocks_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;