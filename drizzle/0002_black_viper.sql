CREATE TABLE "coaching_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_date" date NOT NULL,
	"duration_minutes" smallint,
	"session_type" "session_type" NOT NULL,
	"subject_code" "subject_code" DEFAULT 'MAT' NOT NULL,
	"topic_id" uuid,
	"title" text NOT NULL,
	"shared_summary" text,
	"next_step_note" text,
	"coach_private_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"period" "study_period" NOT NULL,
	"subject_code" "subject_code" NOT NULL,
	"title" text NOT NULL,
	"publisher" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "study_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scheduled_date" date NOT NULL,
	"task_type" "task_type" NOT NULL,
	"subject_code" "subject_code" NOT NULL,
	"topic_id" uuid,
	"resource_id" uuid,
	"title" text NOT NULL,
	"note" text,
	"target_questions" smallint,
	"status" "task_status" DEFAULT 'pending' NOT NULL,
	"solved_questions" smallint,
	"correct_count" smallint,
	"wrong_count" smallint,
	"completed_at" timestamp with time zone,
	"created_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_tasks_target_questions_non_negative" CHECK ("study_tasks"."target_questions" IS NULL OR "study_tasks"."target_questions" >= 0),
	CONSTRAINT "study_tasks_solved_questions_non_negative" CHECK ("study_tasks"."solved_questions" IS NULL OR "study_tasks"."solved_questions" >= 0)
);
--> statement-breakpoint
ALTER TABLE "coaching_sessions" ADD CONSTRAINT "coaching_sessions_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "coaching_sessions_session_date_idx" ON "coaching_sessions" USING btree ("session_date");--> statement-breakpoint
CREATE INDEX "study_tasks_scheduled_date_status_idx" ON "study_tasks" USING btree ("scheduled_date","status");