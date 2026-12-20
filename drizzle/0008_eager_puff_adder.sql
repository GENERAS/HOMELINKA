ALTER TYPE "public"."listing_status" ADD VALUE 'draft' BEFORE 'pending';--> statement-breakpoint
ALTER TYPE "public"."listing_status" ADD VALUE 'requires_correction' BEFORE 'rented';--> statement-breakpoint
ALTER TYPE "public"."listing_status" ADD VALUE 'approved' BEFORE 'rented';--> statement-breakpoint
ALTER TYPE "public"."listing_status" ADD VALUE 'rejected' BEFORE 'rented';--> statement-breakpoint
ALTER TYPE "public"."listing_status" ADD VALUE 'suspended' BEFORE 'rented';--> statement-breakpoint
ALTER TYPE "public"."listing_status" ADD VALUE 'temporarily_unavailable' BEFORE 'rented';--> statement-breakpoint
ALTER TYPE "public"."listing_status" ADD VALUE 'confirmation_required' BEFORE 'rented';--> statement-breakpoint
CREATE TABLE "availability_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"actor_user_id" uuid,
	"event" text NOT NULL,
	"previous_status" text,
	"new_status" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listing_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"organization_id" uuid,
	"listing_id" uuid,
	"step" integer DEFAULT 1 NOT NULL,
	"data" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "terms_acceptances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"document_type" text NOT NULL,
	"document_version" text NOT NULL,
	"accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"metadata" text
);
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "bedrooms" integer;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "bathrooms" integer;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "toilets" integer;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "property_condition" text;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "security_features" text;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "accessibility" text;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "has_internet" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "service_charge_rwf" integer;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "charges_description" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "preferred_language" text DEFAULT 'rw';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "contact_preference" text DEFAULT 'phone';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "profile_photo_url" text;--> statement-breakpoint
ALTER TABLE "availability_events" ADD CONSTRAINT "availability_events_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "availability_events" ADD CONSTRAINT "availability_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_drafts" ADD CONSTRAINT "listing_drafts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_drafts" ADD CONSTRAINT "listing_drafts_organization_id_landlord_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."landlord_organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listing_drafts" ADD CONSTRAINT "listing_drafts_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "terms_acceptances" ADD CONSTRAINT "terms_acceptances_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "availability_events_listing_idx" ON "availability_events" USING btree ("listing_id");--> statement-breakpoint
CREATE INDEX "listing_drafts_user_idx" ON "listing_drafts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "listing_drafts_org_idx" ON "listing_drafts" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "terms_acceptances_user_idx" ON "terms_acceptances" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "terms_acceptances_user_doc_uq" ON "terms_acceptances" USING btree ("user_id","document_type","document_version");