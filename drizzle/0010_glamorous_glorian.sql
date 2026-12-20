CREATE TABLE "account_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seeker_phone" text NOT NULL,
	"type" text NOT NULL,
	"details" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "renter_activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seeker_phone" text NOT NULL,
	"listing_id" uuid,
	"title_snapshot" text NOT NULL,
	"stage" text DEFAULT 'interested' NOT NULL,
	"note" text,
	"viewing_at" timestamp with time zone,
	"reminder_at" timestamp with time zone,
	"decision" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "renter_activity_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"activity_id" uuid NOT NULL,
	"stage" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "renter_listing_views" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seeker_phone" text NOT NULL,
	"listing_id" uuid,
	"title_snapshot" text NOT NULL,
	"rent_snapshot" integer,
	"area_snapshot" text,
	"image_snapshot" text,
	"view_count" integer DEFAULT 1 NOT NULL,
	"viewed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seeker_phone" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_properties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seeker_phone" text NOT NULL,
	"listing_id" uuid,
	"collection_id" uuid,
	"note" text,
	"title_snapshot" text NOT NULL,
	"rent_snapshot" integer,
	"area_snapshot" text,
	"image_snapshot" text,
	"status_snapshot" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_searches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seeker_phone" text NOT NULL,
	"name" text NOT NULL,
	"filters" text NOT NULL,
	"alerts_enabled" boolean DEFAULT false NOT NULL,
	"frequency" text DEFAULT 'daily' NOT NULL,
	"last_notified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "listing_id" uuid;--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "href" text;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "category" text DEFAULT 'other' NOT NULL;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "details" text;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "evidence" text;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "seeker_status" text DEFAULT 'submitted' NOT NULL;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "resolution_note" text;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "resolved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "search_events" ADD COLUMN "seeker_phone" text;--> statement-breakpoint
ALTER TABLE "search_events" ADD COLUMN "filters" text;--> statement-breakpoint
ALTER TABLE "seekers" ADD COLUMN "full_name" text;--> statement-breakpoint
ALTER TABLE "seekers" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "seekers" ADD COLUMN "profile_photo_url" text;--> statement-breakpoint
ALTER TABLE "seekers" ADD COLUMN "preferred_language" text DEFAULT 'rw' NOT NULL;--> statement-breakpoint
ALTER TABLE "seekers" ADD COLUMN "contact_preference" text DEFAULT 'phone' NOT NULL;--> statement-breakpoint
ALTER TABLE "seekers" ADD COLUMN "rental_preferences" text;--> statement-breakpoint
ALTER TABLE "seekers" ADD COLUMN "notification_preferences" text;--> statement-breakpoint
ALTER TABLE "seekers" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "renter_activities" ADD CONSTRAINT "renter_activities_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "renter_activity_events" ADD CONSTRAINT "renter_activity_events_activity_id_renter_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."renter_activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "renter_listing_views" ADD CONSTRAINT "renter_listing_views_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_properties" ADD CONSTRAINT "saved_properties_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_properties" ADD CONSTRAINT "saved_properties_collection_id_saved_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."saved_collections"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_requests_phone_idx" ON "account_requests" USING btree ("seeker_phone");--> statement-breakpoint
CREATE UNIQUE INDEX "renter_activities_phone_listing_uq" ON "renter_activities" USING btree ("seeker_phone","listing_id");--> statement-breakpoint
CREATE INDEX "renter_activities_phone_idx" ON "renter_activities" USING btree ("seeker_phone","updated_at");--> statement-breakpoint
CREATE INDEX "renter_activity_events_activity_idx" ON "renter_activity_events" USING btree ("activity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "renter_listing_views_phone_listing_uq" ON "renter_listing_views" USING btree ("seeker_phone","listing_id");--> statement-breakpoint
CREATE INDEX "renter_listing_views_phone_idx" ON "renter_listing_views" USING btree ("seeker_phone","viewed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "saved_collections_phone_name_uq" ON "saved_collections" USING btree ("seeker_phone","name");--> statement-breakpoint
CREATE INDEX "saved_collections_phone_idx" ON "saved_collections" USING btree ("seeker_phone");--> statement-breakpoint
CREATE UNIQUE INDEX "saved_properties_phone_listing_uq" ON "saved_properties" USING btree ("seeker_phone","listing_id");--> statement-breakpoint
CREATE INDEX "saved_properties_phone_idx" ON "saved_properties" USING btree ("seeker_phone");--> statement-breakpoint
CREATE INDEX "saved_properties_collection_idx" ON "saved_properties" USING btree ("collection_id");--> statement-breakpoint
CREATE INDEX "saved_searches_phone_idx" ON "saved_searches" USING btree ("seeker_phone","created_at");--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notifications_phone_read_idx" ON "notifications" USING btree ("phone_number","read_at");--> statement-breakpoint
CREATE INDEX "reports_seeker_idx" ON "reports" USING btree ("seeker_phone","created_at");--> statement-breakpoint
CREATE INDEX "search_events_renter_idx" ON "search_events" USING btree ("seeker_phone","created_at");