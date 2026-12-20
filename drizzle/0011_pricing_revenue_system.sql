CREATE TABLE "billing_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" text NOT NULL,
	"provider_reference" text,
	"user_id" uuid,
	"organization_id" uuid,
	"seeker_phone" text,
	"product_key" text,
	"purpose" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"amount_rwf" integer DEFAULT 0 NOT NULL,
	"currency" text DEFAULT 'RWF' NOT NULL,
	"payment_method" text,
	"provider_status" text,
	"failure_reason" text,
	"idempotency_key" text,
	"metadata" text,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact_credit_ledgers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seeker_phone" text NOT NULL,
	"delta" integer NOT NULL,
	"balance_after" integer,
	"reason" text NOT NULL,
	"transaction_id" uuid,
	"unlock_id" uuid,
	"metadata" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "landlord_subscription_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subscription_id" uuid NOT NULL,
	"actor_user_id" uuid,
	"action" text NOT NULL,
	"previous_status" text,
	"new_status" text,
	"metadata" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "landlord_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"product_id" uuid,
	"product_key" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"billing_interval" text DEFAULT 'monthly' NOT NULL,
	"current_period_start" timestamp with time zone,
	"current_period_end" timestamp with time zone,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"cancelled_at" timestamp with time zone,
	"last_transaction_id" uuid,
	"metadata" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pricing_product_prices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"currency" text DEFAULT 'RWF' NOT NULL,
	"unit_amount_minor" integer DEFAULT 0 NOT NULL,
	"effective_from" timestamp with time zone DEFAULT now() NOT NULL,
	"effective_to" timestamp with time zone,
	"created_by_staff_id" uuid,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pricing_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"category" text NOT NULL,
	"kind" text DEFAULT 'one_time' NOT NULL,
	"billing_interval" text,
	"currency" text DEFAULT 'RWF' NOT NULL,
	"unit_amount_minor" integer DEFAULT 0 NOT NULL,
	"is_quote_based" boolean DEFAULT false NOT NULL,
	"starting_at" boolean DEFAULT false NOT NULL,
	"active_listing_limit" integer,
	"included_units" integer,
	"credit_amount" integer,
	"duration_days" integer,
	"deliverables" text DEFAULT '[]' NOT NULL,
	"exclusions" text DEFAULT '[]' NOT NULL,
	"entitlements" text DEFAULT '{}' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"display_order" integer DEFAULT 100 NOT NULL,
	"metadata" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "promotion_campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_id" uuid NOT NULL,
	"organization_id" uuid,
	"product_key" text NOT NULL,
	"status" text DEFAULT 'pending_payment' NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"amount_rwf" integer DEFAULT 0 NOT NULL,
	"currency" text DEFAULT 'RWF' NOT NULL,
	"transaction_id" uuid,
	"placement" text DEFAULT 'search' NOT NULL,
	"labelled" boolean DEFAULT true NOT NULL,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_order_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_order_id" uuid NOT NULL,
	"actor_staff_id" uuid,
	"actor_user_id" uuid,
	"status" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_request_id" uuid,
	"quote_id" uuid,
	"organization_id" uuid,
	"requester_user_id" uuid,
	"requester_phone" text,
	"listing_id" uuid,
	"product_key" text NOT NULL,
	"status" text DEFAULT 'submitted' NOT NULL,
	"payment_status" text DEFAULT 'unpaid' NOT NULL,
	"fulfillment_status" text DEFAULT 'not_started' NOT NULL,
	"amount_rwf" integer DEFAULT 0 NOT NULL,
	"currency" text DEFAULT 'RWF' NOT NULL,
	"transaction_id" uuid,
	"assigned_staff_id" uuid,
	"notes" text,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_request_id" uuid,
	"organization_id" uuid,
	"customer_user_id" uuid,
	"product_key" text NOT NULL,
	"scope" text NOT NULL,
	"deliverables" text DEFAULT '[]' NOT NULL,
	"exclusions" text DEFAULT '[]' NOT NULL,
	"amount_rwf" integer NOT NULL,
	"currency" text DEFAULT 'RWF' NOT NULL,
	"valid_until" timestamp with time zone,
	"payment_terms" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_by_staff_id" uuid,
	"accepted_by_user_id" uuid,
	"accepted_at" timestamp with time zone,
	"metadata" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid,
	"requester_user_id" uuid,
	"requester_phone" text,
	"listing_id" uuid,
	"product_key" text NOT NULL,
	"status" text DEFAULT 'submitted' NOT NULL,
	"details" text,
	"requested_scope" text,
	"assigned_staff_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "unlocks" ADD COLUMN "transaction_id" uuid;--> statement-breakpoint
ALTER TABLE "unlocks" ADD COLUMN "product_key" text;--> statement-breakpoint
ALTER TABLE "billing_transactions" ADD CONSTRAINT "billing_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "billing_transactions" ADD CONSTRAINT "billing_transactions_organization_id_landlord_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."landlord_organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_credit_ledgers" ADD CONSTRAINT "contact_credit_ledgers_transaction_id_billing_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."billing_transactions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_credit_ledgers" ADD CONSTRAINT "contact_credit_ledgers_unlock_id_unlocks_id_fk" FOREIGN KEY ("unlock_id") REFERENCES "public"."unlocks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "landlord_subscription_events" ADD CONSTRAINT "landlord_subscription_events_subscription_id_landlord_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."landlord_subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "landlord_subscription_events" ADD CONSTRAINT "landlord_subscription_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "landlord_subscriptions" ADD CONSTRAINT "landlord_subscriptions_organization_id_landlord_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."landlord_organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "landlord_subscriptions" ADD CONSTRAINT "landlord_subscriptions_product_id_pricing_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."pricing_products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "landlord_subscriptions" ADD CONSTRAINT "landlord_subscriptions_last_transaction_id_billing_transactions_id_fk" FOREIGN KEY ("last_transaction_id") REFERENCES "public"."billing_transactions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pricing_product_prices" ADD CONSTRAINT "pricing_product_prices_product_id_pricing_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."pricing_products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pricing_product_prices" ADD CONSTRAINT "pricing_product_prices_created_by_staff_id_staff_id_fk" FOREIGN KEY ("created_by_staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_campaigns" ADD CONSTRAINT "promotion_campaigns_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_campaigns" ADD CONSTRAINT "promotion_campaigns_organization_id_landlord_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."landlord_organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_campaigns" ADD CONSTRAINT "promotion_campaigns_transaction_id_billing_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."billing_transactions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_campaigns" ADD CONSTRAINT "promotion_campaigns_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_order_events" ADD CONSTRAINT "service_order_events_service_order_id_service_orders_id_fk" FOREIGN KEY ("service_order_id") REFERENCES "public"."service_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_order_events" ADD CONSTRAINT "service_order_events_actor_staff_id_staff_id_fk" FOREIGN KEY ("actor_staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_order_events" ADD CONSTRAINT "service_order_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_service_request_id_service_requests_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_quote_id_service_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."service_quotes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_organization_id_landlord_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."landlord_organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_requester_user_id_users_id_fk" FOREIGN KEY ("requester_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_transaction_id_billing_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."billing_transactions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_assigned_staff_id_staff_id_fk" FOREIGN KEY ("assigned_staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_quotes" ADD CONSTRAINT "service_quotes_service_request_id_service_requests_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_quotes" ADD CONSTRAINT "service_quotes_organization_id_landlord_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."landlord_organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_quotes" ADD CONSTRAINT "service_quotes_customer_user_id_users_id_fk" FOREIGN KEY ("customer_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_quotes" ADD CONSTRAINT "service_quotes_created_by_staff_id_staff_id_fk" FOREIGN KEY ("created_by_staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_quotes" ADD CONSTRAINT "service_quotes_accepted_by_user_id_users_id_fk" FOREIGN KEY ("accepted_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_organization_id_landlord_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."landlord_organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_requester_user_id_users_id_fk" FOREIGN KEY ("requester_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_assigned_staff_id_staff_id_fk" FOREIGN KEY ("assigned_staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "billing_transactions_reference_uq" ON "billing_transactions" USING btree ("reference");--> statement-breakpoint
CREATE UNIQUE INDEX "billing_transactions_idempotency_uq" ON "billing_transactions" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "billing_transactions_status_idx" ON "billing_transactions" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "billing_transactions_org_idx" ON "billing_transactions" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "billing_transactions_phone_idx" ON "billing_transactions" USING btree ("seeker_phone");--> statement-breakpoint
CREATE INDEX "contact_credit_ledgers_phone_idx" ON "contact_credit_ledgers" USING btree ("seeker_phone","created_at");--> statement-breakpoint
CREATE INDEX "landlord_subscription_events_sub_idx" ON "landlord_subscription_events" USING btree ("subscription_id","created_at");--> statement-breakpoint
CREATE INDEX "landlord_subscriptions_org_idx" ON "landlord_subscriptions" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "landlord_subscriptions_period_end_idx" ON "landlord_subscriptions" USING btree ("current_period_end");--> statement-breakpoint
CREATE INDEX "pricing_product_prices_product_idx" ON "pricing_product_prices" USING btree ("product_id","effective_from");--> statement-breakpoint
CREATE UNIQUE INDEX "pricing_products_key_uq" ON "pricing_products" USING btree ("key");--> statement-breakpoint
CREATE INDEX "pricing_products_category_idx" ON "pricing_products" USING btree ("category","active");--> statement-breakpoint
CREATE INDEX "promotion_campaigns_listing_idx" ON "promotion_campaigns" USING btree ("listing_id","status");--> statement-breakpoint
CREATE INDEX "promotion_campaigns_org_idx" ON "promotion_campaigns" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "promotion_campaigns_ends_idx" ON "promotion_campaigns" USING btree ("ends_at");--> statement-breakpoint
CREATE INDEX "service_order_events_order_idx" ON "service_order_events" USING btree ("service_order_id","created_at");--> statement-breakpoint
CREATE INDEX "service_orders_org_idx" ON "service_orders" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "service_orders_payment_idx" ON "service_orders" USING btree ("payment_status");--> statement-breakpoint
CREATE INDEX "service_quotes_org_idx" ON "service_quotes" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "service_requests_org_idx" ON "service_requests" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "service_requests_requester_idx" ON "service_requests" USING btree ("requester_phone");