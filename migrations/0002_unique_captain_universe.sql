CREATE TABLE "bills" (
	"id" serial PRIMARY KEY NOT NULL,
	"source" varchar NOT NULL,
	"bill_type" varchar NOT NULL,
	"bill_uri" text NOT NULL,
	"bill_code" varchar,
	"title" text NOT NULL,
	"presented_at" timestamp,
	"current_status" text,
	"last_action_at" timestamp,
	"official_url" text,
	"document_url" text,
	"is_active" boolean DEFAULT true,
	"last_synced_at" timestamp DEFAULT now(),
	CONSTRAINT "bills_bill_uri_unique" UNIQUE("bill_uri")
);
