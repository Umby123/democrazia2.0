CREATE TABLE "parliamentarians" (
	"id" serial PRIMARY KEY NOT NULL,
	"source" varchar NOT NULL,
	"external_id" varchar NOT NULL,
	"chamber" varchar NOT NULL,
	"legislature" integer NOT NULL,
	"first_name" varchar,
	"last_name" varchar,
	"full_name" text NOT NULL,
	"political_group" text,
	"constituency" text,
	"role" varchar,
	"photo_url" text,
	"official_url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_seen_at" timestamp,
	"last_synced_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX "parliamentarians_source_external_id_unique" ON "parliamentarians" USING btree ("source","external_id");--> statement-breakpoint
CREATE INDEX "parliamentarians_chamber_idx" ON "parliamentarians" USING btree ("chamber");--> statement-breakpoint
CREATE INDEX "parliamentarians_last_name_idx" ON "parliamentarians" USING btree ("last_name");