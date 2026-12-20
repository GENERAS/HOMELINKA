CREATE TABLE "cells" (
	"code" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"sector_code" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "districts" (
	"code" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"province_code" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provinces" (
	"code" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sectors" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"district_code" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "villages" (
	"code" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"cell_code" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "province_code" integer;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "province_name" text;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "village_code" integer;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "village_name" text;--> statement-breakpoint
ALTER TABLE "cells" ADD CONSTRAINT "cells_sector_code_sectors_code_fk" FOREIGN KEY ("sector_code") REFERENCES "public"."sectors"("code") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "districts" ADD CONSTRAINT "districts_province_code_provinces_code_fk" FOREIGN KEY ("province_code") REFERENCES "public"."provinces"("code") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sectors" ADD CONSTRAINT "sectors_district_code_districts_code_fk" FOREIGN KEY ("district_code") REFERENCES "public"."districts"("code") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "villages" ADD CONSTRAINT "villages_cell_code_cells_code_fk" FOREIGN KEY ("cell_code") REFERENCES "public"."cells"("code") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cells_sector_idx" ON "cells" USING btree ("sector_code");--> statement-breakpoint
CREATE INDEX "districts_province_idx" ON "districts" USING btree ("province_code");--> statement-breakpoint
CREATE INDEX "sectors_district_idx" ON "sectors" USING btree ("district_code");--> statement-breakpoint
CREATE INDEX "villages_cell_idx" ON "villages" USING btree ("cell_code");--> statement-breakpoint
CREATE INDEX "listing_media_listing_idx" ON "listing_media" USING btree ("listing_id");--> statement-breakpoint
CREATE INDEX "listings_hierarchy_idx" ON "listings" USING btree ("province_code","district_code","sector_code","cell_code","village_code");--> statement-breakpoint
CREATE INDEX "listings_status_created_idx" ON "listings" USING btree ("status","is_featured","created_at");--> statement-breakpoint
CREATE INDEX "listings_rent_idx" ON "listings" USING btree ("rent_rwf");--> statement-breakpoint
CREATE INDEX "reports_admin_status_idx" ON "reports" USING btree ("admin_status");--> statement-breakpoint
CREATE INDEX "unlocks_seeker_idx" ON "unlocks" USING btree ("seeker_phone");--> statement-breakpoint
CREATE INDEX "unlocks_listing_status_idx" ON "unlocks" USING btree ("listing_id","status");