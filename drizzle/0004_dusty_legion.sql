CREATE TABLE "exam_mistakes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mock_exam_id" uuid NOT NULL,
	"subject_code" "subject_code" NOT NULL,
	"topic_id" uuid,
	"mistake_reason" "mistake_reason" NOT NULL,
	"question_count" smallint DEFAULT 1 NOT NULL,
	"question_card_id" uuid,
	"note" text,
	CONSTRAINT "exam_mistakes_question_count_positive" CHECK ("exam_mistakes"."question_count" >= 1)
);
--> statement-breakpoint
CREATE TABLE "mock_exam_scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mock_exam_id" uuid NOT NULL,
	"subject_code" "subject_code" NOT NULL,
	"max_questions" smallint NOT NULL,
	"correct" smallint NOT NULL,
	"wrong" smallint NOT NULL,
	"blank" smallint NOT NULL,
	"net" numeric(5, 2) NOT NULL,
	CONSTRAINT "mock_exam_scores_counts_valid" CHECK ("mock_exam_scores"."correct" >= 0 AND "mock_exam_scores"."wrong" >= 0 AND "mock_exam_scores"."blank" >= 0 AND "mock_exam_scores"."correct" + "mock_exam_scores"."wrong" + "mock_exam_scores"."blank" = "mock_exam_scores"."max_questions")
);
--> statement-breakpoint
CREATE TABLE "mock_exams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entered_by_user_id" text NOT NULL,
	"period" "study_period" NOT NULL,
	"exam_format" "exam_format" NOT NULL,
	"title" text NOT NULL,
	"exam_date" date NOT NULL,
	"total_questions" smallint NOT NULL,
	"total_correct" smallint NOT NULL,
	"total_wrong" smallint NOT NULL,
	"total_blank" smallint NOT NULL,
	"total_net" numeric(6, 2) NOT NULL,
	"shared_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mock_exams_counts_valid" CHECK ("mock_exams"."total_correct" >= 0 AND "mock_exams"."total_wrong" >= 0 AND "mock_exams"."total_blank" >= 0 AND "mock_exams"."total_correct" + "mock_exams"."total_wrong" + "mock_exams"."total_blank" = "mock_exams"."total_questions")
);
--> statement-breakpoint
ALTER TABLE "exam_mistakes" ADD CONSTRAINT "exam_mistakes_mock_exam_id_mock_exams_id_fk" FOREIGN KEY ("mock_exam_id") REFERENCES "public"."mock_exams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_mistakes" ADD CONSTRAINT "exam_mistakes_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_mistakes" ADD CONSTRAINT "exam_mistakes_question_card_id_question_cards_id_fk" FOREIGN KEY ("question_card_id") REFERENCES "public"."question_cards"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_exam_scores" ADD CONSTRAINT "mock_exam_scores_mock_exam_id_mock_exams_id_fk" FOREIGN KEY ("mock_exam_id") REFERENCES "public"."mock_exams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_exams" ADD CONSTRAINT "mock_exams_entered_by_user_id_users_id_fk" FOREIGN KEY ("entered_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exam_mistakes_subject_reason_idx" ON "exam_mistakes" USING btree ("subject_code","mistake_reason");--> statement-breakpoint
CREATE INDEX "exam_mistakes_topic_idx" ON "exam_mistakes" USING btree ("topic_id");--> statement-breakpoint
CREATE UNIQUE INDEX "mock_exam_scores_exam_subject_uniq" ON "mock_exam_scores" USING btree ("mock_exam_id","subject_code");--> statement-breakpoint
CREATE INDEX "mock_exams_exam_date_idx" ON "mock_exams" USING btree ("exam_date");--> statement-breakpoint
ALTER TABLE "question_cards" ADD CONSTRAINT "question_cards_mock_exam_id_mock_exams_id_fk" FOREIGN KEY ("mock_exam_id") REFERENCES "public"."mock_exams"("id") ON DELETE set null ON UPDATE no action;