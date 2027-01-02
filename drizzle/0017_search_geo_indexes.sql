CREATE INDEX IF NOT EXISTS "listings_nightly_idx" ON "listings" USING btree ("status","nightly_rate_rwf");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "listings_public_search_idx" ON "listings" USING btree ("status","accommodation_mode","province_code","district_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "listings_geo_search_idx" ON "listings" USING btree ("status","latitude","longitude");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "listings_featured_verified_idx" ON "listings" USING btree ("status","is_featured","last_verified_at");
