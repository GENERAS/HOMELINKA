DO $$ BEGIN
  ALTER TYPE "public"."staff_role" ADD VALUE 'district_admin';
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TYPE "public"."staff_role" ADD VALUE 'province_admin';
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
  ALTER TYPE "public"."staff_role" ADD VALUE 'national_admin';
EXCEPTION WHEN duplicate_object THEN null; END $$;
