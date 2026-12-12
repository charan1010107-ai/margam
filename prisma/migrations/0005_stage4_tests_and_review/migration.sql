-- CreateEnum
CREATE TYPE "TestMode" AS ENUM ('FULL_MOCK', 'SUBJECT_TEST', 'CHAPTER_PRACTICE', 'CUSTOM_PRACTICE');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'EXPIRED');

-- CreateTable
CREATE TABLE "test_definitions" (
    "id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "title_te" TEXT NOT NULL,
    "mode" "TestMode" NOT NULL,
    "exam_target" "ExamTarget" NOT NULL,
    "year" INTEGER NOT NULL DEFAULT 2027,
    "subject" "Subject",
    "chapter_id" TEXT,
    "difficulty" TEXT,
    "duration_minutes" INTEGER NOT NULL,
    "total_questions" INTEGER NOT NULL,
    "marks_per_correct" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "negative_marks" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "is_exam_pattern" BOOLEAN NOT NULL DEFAULT false,
    "blueprint_json" JSONB NOT NULL,
    "language_coverage" TEXT[] DEFAULT ARRAY['en', 'te']::TEXT[],
    "status" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_attempts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "test_id" TEXT NOT NULL,
    "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadline_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "blueprint_snapshot" JSONB NOT NULL,
    "question_order_json" JSONB NOT NULL,
    "score" DOUBLE PRECISION,
    "max_score" DOUBLE PRECISION,
    "attempted_count" INTEGER,
    "skipped_count" INTEGER,
    "correct_count" INTEGER,
    "incorrect_count" INTEGER,
    "topic_breakdown_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attempt_responses" (
    "id" TEXT NOT NULL,
    "attempt_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "selected_option_id" TEXT,
    "marked_for_review" BOOLEAN NOT NULL DEFAULT false,
    "visited" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "attempt_responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "test_definitions_external_id_key" ON "test_definitions"("external_id");

-- CreateIndex
CREATE UNIQUE INDEX "attempt_responses_attempt_id_question_id_key" ON "attempt_responses"("attempt_id", "question_id");

-- AddForeignKey
ALTER TABLE "test_attempts" ADD CONSTRAINT "test_attempts_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "test_definitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempt_responses" ADD CONSTRAINT "attempt_responses_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "test_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ============================================================
-- Stage 4 RLS & Role Grants
-- ============================================================

REVOKE ALL ON TABLE "test_definitions" FROM PUBLIC;
GRANT SELECT ON TABLE "test_definitions" TO margam_runtime;
ALTER TABLE "test_definitions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "test_definitions" FORCE ROW LEVEL SECURITY;

CREATE POLICY test_definitions_published_only ON "test_definitions"
  FOR SELECT
  TO margam_runtime
  USING (status = 'PUBLISHED');

CREATE POLICY test_definitions_owner_all ON "test_definitions"
  FOR ALL
  TO margam_owner
  USING (true)
  WITH CHECK (true);

REVOKE ALL ON TABLE "test_attempts", "attempt_responses" FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "test_attempts", "attempt_responses" TO margam_runtime;

ALTER TABLE "test_attempts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "test_attempts" FORCE ROW LEVEL SECURITY;
CREATE POLICY test_attempts_isolation ON "test_attempts"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

ALTER TABLE "attempt_responses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "attempt_responses" FORCE ROW LEVEL SECURITY;
CREATE POLICY attempt_responses_isolation ON "attempt_responses"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

GRANT SELECT ON TABLE "test_definitions", "test_attempts", "attempt_responses" TO margam_maintenance;
