CREATE TABLE "topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"period" "study_period" NOT NULL,
	"subject_code" "subject_code" NOT NULL,
	"theme_title" text NOT NULL,
	"title" text NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"status" "topic_status" DEFAULT 'not_started' NOT NULL,
	"concept_learned" boolean DEFAULT false NOT NULL,
	"basic_solved" boolean DEFAULT false NOT NULL,
	"new_gen_solved" boolean DEFAULT false NOT NULL,
	"needs_review" boolean DEFAULT false NOT NULL,
	"coach_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "topics_period_subject_sort_idx" ON "topics" USING btree ("period","subject_code","sort_order");