CREATE TYPE "public"."industry" AS ENUM('consumer_goods', 'pharmacy', 'electronics', 'fashion', 'building_materials');--> statement-breakpoint
CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"industry" "industry" NOT NULL,
	"brand_color" text NOT NULL,
	"approval_limit" bigint NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "companies_slug_unique" UNIQUE("slug"),
	CONSTRAINT "companies_brand_color_valid" CHECK ("companies"."brand_color" ~ '^#[0-9a-f]{6}$'),
	CONSTRAINT "companies_approval_limit_non_negative" CHECK ("companies"."approval_limit" >= 0)
);
--> statement-breakpoint
ALTER TABLE "customers" DROP CONSTRAINT "customers_code_unique";--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT "products_sku_unique";--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT "products_barcode_unique";--> statement-breakpoint
ALTER TABLE "sales_channels" DROP CONSTRAINT "sales_channels_code_unique";--> statement-breakpoint
ALTER TABLE "suppliers" DROP CONSTRAINT "suppliers_code_unique";--> statement-breakpoint
ALTER TABLE "warehouses" DROP CONSTRAINT "warehouses_code_unique";--> statement-breakpoint
ALTER TABLE "stock_transfers" DROP CONSTRAINT "stock_transfers_number_unique";--> statement-breakpoint
ALTER TABLE "sales_orders" DROP CONSTRAINT "sales_orders_number_unique";--> statement-breakpoint
ALTER TABLE "goods_receipts" DROP CONSTRAINT "goods_receipts_number_unique";--> statement-breakpoint
ALTER TABLE "purchase_orders" DROP CONSTRAINT "purchase_orders_number_unique";--> statement-breakpoint
DROP INDEX "audit_logs_created_at_index";--> statement-breakpoint
DROP INDEX "sales_orders_status_order_date_index";--> statement-breakpoint
ALTER TABLE "document_sequences" DROP CONSTRAINT "document_sequences_doc_type_year_pk";--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "document_sequences" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "sales_channels" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "suppliers" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "warehouses" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "sales_orders" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD COLUMN "company_id" uuid;--> statement-breakpoint
-- Existing rows are assigned to a single company, created only when the database has users.
INSERT INTO "companies" ("slug", "name", "industry", "brand_color", "approval_limit", "is_demo")
SELECT 'aurora', 'Aurora Consumer Goods', 'consumer_goods', '#ffc717', 10000000,
  EXISTS (SELECT 1 FROM "user" WHERE "email" = 'admin@aurora.test')
WHERE EXISTS (SELECT 1 FROM "user");--> statement-breakpoint
UPDATE "user" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "audit_logs" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "document_sequences" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "customers" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "products" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "sales_channels" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "suppliers" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "warehouses" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "stock_transfers" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "sales_orders" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "goods_receipts" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
UPDATE "purchase_orders" SET "company_id" = (SELECT "id" FROM "companies" WHERE "slug" = 'aurora');--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "audit_logs" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "document_sequences" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "sales_channels" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "warehouses" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "stock_transfers" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "sales_orders" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "goods_receipts" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "purchase_orders" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "document_sequences" ADD CONSTRAINT "document_sequences_company_id_doc_type_year_pk" PRIMARY KEY("company_id","doc_type","year");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_sequences" ADD CONSTRAINT "document_sequences_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_channels" ADD CONSTRAINT "sales_channels_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "warehouses" ADD CONSTRAINT "warehouses_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_orders" ADD CONSTRAINT "sales_orders_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_logs_company_id_id_index" ON "audit_logs" USING btree ("company_id","id");--> statement-breakpoint
CREATE INDEX "sales_orders_company_id_status_order_date_index" ON "sales_orders" USING btree ("company_id","status","order_date");--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_companyId_code_unique" UNIQUE("company_id","code");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_companyId_sku_unique" UNIQUE("company_id","sku");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_companyId_barcode_unique" UNIQUE("company_id","barcode");--> statement-breakpoint
ALTER TABLE "sales_channels" ADD CONSTRAINT "sales_channels_apiKeyHash_unique" UNIQUE("api_key_hash");--> statement-breakpoint
ALTER TABLE "sales_channels" ADD CONSTRAINT "sales_channels_companyId_code_unique" UNIQUE("company_id","code");--> statement-breakpoint
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_companyId_code_unique" UNIQUE("company_id","code");--> statement-breakpoint
ALTER TABLE "warehouses" ADD CONSTRAINT "warehouses_companyId_code_unique" UNIQUE("company_id","code");--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_companyId_number_unique" UNIQUE("company_id","number");--> statement-breakpoint
ALTER TABLE "sales_orders" ADD CONSTRAINT "sales_orders_companyId_number_unique" UNIQUE("company_id","number");--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_companyId_number_unique" UNIQUE("company_id","number");--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_companyId_number_unique" UNIQUE("company_id","number");