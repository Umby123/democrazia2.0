CREATE TABLE "bill_status_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"bill_id" integer NOT NULL,
	"status" text NOT NULL,
	"status_date" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "bills" ADD COLUMN "last_seen_at" timestamp;--> statement-breakpoint
ALTER TABLE "bills" ADD COLUMN "archived_at" timestamp;--> statement-breakpoint
ALTER TABLE "bill_status_history" ADD CONSTRAINT "bill_status_history_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE no action ON UPDATE no action;