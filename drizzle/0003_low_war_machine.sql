ALTER TABLE "districts" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "provinces" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "sectors" ADD COLUMN "slug" text;--> statement-breakpoint
CREATE UNIQUE INDEX "districts_province_slug_uq" ON "districts" USING btree ("province_code","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "provinces_slug_uq" ON "provinces" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "sectors_district_slug_uq" ON "sectors" USING btree ("district_code","slug");