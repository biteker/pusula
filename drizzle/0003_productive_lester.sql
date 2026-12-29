CREATE TABLE "question_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_by_user_id" text NOT NULL,
	"subject_code" "subject_code" DEFAULT 'MAT' NOT NULL,
	"topic_id" uuid,
	"mock_exam_id" uuid,
	"source_label" text,
	"question_image_path" text NOT NULL,
	"student_note" text,
	"status" "question_card_status" DEFAULT 'ask_dad' NOT NULL,
	"solution_note" text,
	"solution_image_path" text,
	"next_review_date" date,
	"retry_count" smallint DEFAULT 0 NOT NULL,
	"last_reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "question_cards" ADD CONSTRAINT "question_cards_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_cards" ADD CONSTRAINT "question_cards_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "question_cards_status_next_review_idx" ON "question_cards" USING btree ("status","next_review_date");--> statement-breakpoint
CREATE INDEX "question_cards_subject_topic_idx" ON "question_cards" USING btree ("subject_code","topic_id");