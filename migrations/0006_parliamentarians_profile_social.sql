CREATE TABLE "citizen_proposal_votes" (
	"id" serial PRIMARY KEY NOT NULL,
	"proposal_id" integer NOT NULL,
	"user_id" varchar NOT NULL,
	"vote_type" varchar NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "citizen_proposals" (
	"id" serial PRIMARY KEY NOT NULL,
	"author_id" varchar NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"body" text NOT NULL,
	"category" varchar NOT NULL,
	"status" varchar DEFAULT 'published' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"published_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "parliamentarian_acts" (
	"id" serial PRIMARY KEY NOT NULL,
	"parliamentarian_id" integer NOT NULL,
	"source" varchar NOT NULL,
	"external_id" varchar NOT NULL,
	"action" varchar NOT NULL,
	"title" text NOT NULL,
	"act_code" varchar,
	"presented_at" timestamp,
	"official_url" text,
	"license" varchar,
	"fetched_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "parliamentarian_comment_votes" (
	"id" serial PRIMARY KEY NOT NULL,
	"comment_id" integer NOT NULL,
	"user_id" varchar NOT NULL,
	"value" varchar NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "parliamentarian_comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"parliamentarian_id" integer NOT NULL,
	"user_id" varchar NOT NULL,
	"parent_comment_id" integer,
	"body" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "parliamentarians" ADD COLUMN "biography" text;--> statement-breakpoint
ALTER TABLE "parliamentarians" ADD COLUMN "biography_source" text;--> statement-breakpoint
ALTER TABLE "parliamentarians" ADD COLUMN "biography_license" varchar;--> statement-breakpoint
ALTER TABLE "parliamentarians" ADD COLUMN "biography_updated_at" timestamp;--> statement-breakpoint
ALTER TABLE "parliamentarians" ADD COLUMN "birth_date" varchar(10);--> statement-breakpoint
ALTER TABLE "parliamentarians" ADD COLUMN "birth_place" text;--> statement-breakpoint
ALTER TABLE "parliamentarians" ADD COLUMN "residence" text;--> statement-breakpoint
ALTER TABLE "parliamentarians" ADD COLUMN "acts_synced_at" timestamp;--> statement-breakpoint
ALTER TABLE "citizen_proposal_votes" ADD CONSTRAINT "citizen_proposal_votes_proposal_id_citizen_proposals_id_fk" FOREIGN KEY ("proposal_id") REFERENCES "public"."citizen_proposals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citizen_proposal_votes" ADD CONSTRAINT "citizen_proposal_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "citizen_proposals" ADD CONSTRAINT "citizen_proposals_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parliamentarian_acts" ADD CONSTRAINT "parliamentarian_acts_parliamentarian_id_parliamentarians_id_fk" FOREIGN KEY ("parliamentarian_id") REFERENCES "public"."parliamentarians"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parliamentarian_comment_votes" ADD CONSTRAINT "parliamentarian_comment_votes_comment_id_parliamentarian_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."parliamentarian_comments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parliamentarian_comment_votes" ADD CONSTRAINT "parliamentarian_comment_votes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parliamentarian_comments" ADD CONSTRAINT "parliamentarian_comments_parliamentarian_id_parliamentarians_id_fk" FOREIGN KEY ("parliamentarian_id") REFERENCES "public"."parliamentarians"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parliamentarian_comments" ADD CONSTRAINT "parliamentarian_comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parliamentarian_comments" ADD CONSTRAINT "parliamentarian_comments_parent_comment_id_parliamentarian_comments_id_fk" FOREIGN KEY ("parent_comment_id") REFERENCES "public"."parliamentarian_comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "citizen_proposal_votes_proposal_user_unique" ON "citizen_proposal_votes" USING btree ("proposal_id","user_id");--> statement-breakpoint
CREATE INDEX "citizen_proposal_votes_proposal_idx" ON "citizen_proposal_votes" USING btree ("proposal_id");--> statement-breakpoint
CREATE INDEX "citizen_proposals_author_idx" ON "citizen_proposals" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "citizen_proposals_created_idx" ON "citizen_proposals" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "parliamentarian_acts_member_external_action_unique" ON "parliamentarian_acts" USING btree ("parliamentarian_id","external_id","action");--> statement-breakpoint
CREATE INDEX "parliamentarian_acts_member_idx" ON "parliamentarian_acts" USING btree ("parliamentarian_id");--> statement-breakpoint
CREATE UNIQUE INDEX "parliamentarian_comment_votes_comment_user_unique" ON "parliamentarian_comment_votes" USING btree ("comment_id","user_id");--> statement-breakpoint
CREATE INDEX "parliamentarian_comment_votes_comment_idx" ON "parliamentarian_comment_votes" USING btree ("comment_id");--> statement-breakpoint
CREATE INDEX "parliamentarian_comments_member_idx" ON "parliamentarian_comments" USING btree ("parliamentarian_id");--> statement-breakpoint
CREATE INDEX "parliamentarian_comments_created_idx" ON "parliamentarian_comments" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "parliamentarian_comments_parent_idx" ON "parliamentarian_comments" USING btree ("parent_comment_id");