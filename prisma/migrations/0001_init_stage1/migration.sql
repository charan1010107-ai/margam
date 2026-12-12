-- CreateEnum
CREATE TYPE "ExamTarget" AS ENUM ('AP', 'TG', 'BOTH');

-- CreateEnum
CREATE TYPE "Locale" AS ENUM ('en', 'te');

-- CreateEnum
CREATE TYPE "ThemePreference" AS ENUM ('system', 'light', 'dark');

-- CreateEnum
CREATE TYPE "Subject" AS ENUM ('MATHS', 'PHYSICS', 'CHEMISTRY');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT', 'VERIFIED', 'PUBLISHED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "role" TEXT NOT NULL DEFAULT 'student',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "user_id" TEXT NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "id_token" TEXT,
    "access_token_expires_at" TIMESTAMP(3),
    "refresh_token_expires_at" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "nickname" TEXT,
    "preferred_locale" "Locale" NOT NULL DEFAULT 'en',
    "theme_preference" "ThemePreference" NOT NULL DEFAULT 'system',
    "exam_target" "ExamTarget" NOT NULL DEFAULT 'AP',
    "target_year" INTEGER,
    "study_stage" TEXT,
    "daily_subjects" TEXT[] DEFAULT ARRAY['MATHS', 'PHYSICS', 'CHEMISTRY']::TEXT[],
    "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "onboarding_completed" BOOLEAN NOT NULL DEFAULT false,
    "voice_opt_in" BOOLEAN NOT NULL DEFAULT false,
    "consent_policy_version" TEXT,
    "consent_granted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "preview_questions" (
    "id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "subject" "Subject" NOT NULL,
    "chapter_en" TEXT NOT NULL,
    "chapter_te" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "stem_en" TEXT NOT NULL,
    "stem_te" TEXT NOT NULL,
    "options_json" JSONB NOT NULL,
    "source_title" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "rights_basis" TEXT NOT NULL,
    "verified_at" TIMESTAMP(3) NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "preview_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "preview_question_keys" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "correct_option_id" TEXT NOT NULL,
    "explanation_en" TEXT NOT NULL,
    "explanation_te" TEXT NOT NULL,

    CONSTRAINT "preview_question_keys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE UNIQUE INDEX "student_profiles_user_id_key" ON "student_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "preview_questions_external_id_key" ON "preview_questions"("external_id");

-- CreateIndex
CREATE UNIQUE INDEX "preview_question_keys_question_id_key" ON "preview_question_keys"("question_id");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preview_question_keys" ADD CONSTRAINT "preview_question_keys_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "preview_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ============================================================
-- Margam Role Separation & Row-Level Security (Stage 1)
-- ============================================================

-- Schema usage
GRANT USAGE ON SCHEMA public TO margam_runtime, margam_auth, margam_maintenance;

-- Isolate Better Auth internals to margam_auth
REVOKE ALL ON TABLE "user", "session", "account", "verification" FROM PUBLIC, margam_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "user", "session", "account", "verification" TO margam_auth;

-- Student profiles: strict RLS with deny-by-default when app.current_user_id is absent
REVOKE ALL ON TABLE "student_profiles" FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "student_profiles" TO margam_runtime;
ALTER TABLE "student_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "student_profiles" FORCE ROW LEVEL SECURITY;

CREATE POLICY student_profiles_isolation ON "student_profiles"
  FOR ALL
  TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

-- Public preview questions: runtime can only read PUBLISHED rows
REVOKE ALL ON TABLE "preview_questions", "preview_question_keys" FROM PUBLIC;
GRANT SELECT ON TABLE "preview_questions", "preview_question_keys" TO margam_runtime;
ALTER TABLE "preview_questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "preview_questions" FORCE ROW LEVEL SECURITY;

CREATE POLICY preview_questions_published_only ON "preview_questions"
  FOR SELECT
  TO margam_runtime
  USING (status = 'PUBLISHED');

-- Maintenance role read access for backups/jobs
GRANT SELECT ON ALL TABLES IN SCHEMA public TO margam_maintenance;
