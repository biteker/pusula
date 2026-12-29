CREATE TYPE "public"."exam_format" AS ENUM('FULL_LGS', 'GRADE7_TRIAL', 'BRANCH_TRIAL');--> statement-breakpoint
CREATE TYPE "public"."mistake_reason" AS ENUM('concept_gap', 'reasoning_new_gen', 'careless_calculation', 'misread_question', 'time_pressure');--> statement-breakpoint
CREATE TYPE "public"."question_card_status" AS ENUM('ask_dad', 'solved', 'retry_scheduled', 'mastered');--> statement-breakpoint
CREATE TYPE "public"."session_type" AS ENUM('math_lesson', 'lgs_coaching');--> statement-breakpoint
CREATE TYPE "public"."study_period" AS ENUM('GRADE_7', 'SUMMER_7_TO_8', 'GRADE_8_LGS');--> statement-breakpoint
CREATE TYPE "public"."subject_code" AS ENUM('MAT', 'FEN', 'TUR', 'SOS_INK', 'DIN', 'ING');--> statement-breakpoint
CREATE TYPE "public"."task_status" AS ENUM('pending', 'done', 'moved');--> statement-breakpoint
CREATE TYPE "public"."task_type" AS ENUM('topic_study', 'question_practice', 'reading_paragraph', 'exam_review');--> statement-breakpoint
CREATE TYPE "public"."topic_status" AS ENUM('not_started', 'in_progress', 'mastered');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('coach', 'student', 'viewer');--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"username" text NOT NULL,
	"display_username" text,
	"role" "user_role" DEFAULT 'viewer' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_settings" (
	"id" text PRIMARY KEY DEFAULT 'default' NOT NULL,
	"student_display_name" text DEFAULT 'Kızım' NOT NULL,
	"active_period" "study_period" DEFAULT 'GRADE_7' NOT NULL,
	"target_lgs_date" date,
	"show_countdown_to_student" boolean DEFAULT false NOT NULL,
	"weekly_question_goal" smallint DEFAULT 250 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "accounts_user_id_idx" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verifications_identifier_idx" ON "verifications" USING btree ("identifier");