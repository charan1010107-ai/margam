-- CreateTable
CREATE TABLE "questions" (
    "id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "exam_tags" "ExamTarget"[],
    "subject" "Subject" NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "chapter_en" TEXT NOT NULL,
    "chapter_te" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "stem_en" TEXT NOT NULL,
    "stem_te" TEXT NOT NULL,
    "options_json" JSONB NOT NULL,
    "diagram_ref" TEXT,
    "alt_text" TEXT,
    "source_title" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "rights_basis" TEXT NOT NULL,
    "verified_at" TIMESTAMP(3) NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_keys" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "correct_option_id" TEXT NOT NULL,
    "explanation_en" TEXT NOT NULL,
    "explanation_te" TEXT NOT NULL,

    CONSTRAINT "question_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_assignments" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "exam_target" "ExamTarget" NOT NULL,
    "target_year" INTEGER NOT NULL DEFAULT 2027,
    "subject" "Subject" NOT NULL,
    "ist_date" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "question_version" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_submissions" (
    "id" TEXT NOT NULL,
    "assignment_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "selected_option_id" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_day_activities" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ist_date" TEXT NOT NULL,
    "source_kind" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_day_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_bookmarks" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "question_bookmarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_reports" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "question_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "questions_external_id_key" ON "questions"("external_id");

-- CreateIndex
CREATE UNIQUE INDEX "question_keys_question_id_key" ON "question_keys"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_assignments_user_id_exam_target_target_year_subject_i_key" ON "daily_assignments"("user_id", "exam_target", "target_year", "subject", "ist_date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_submissions_assignment_id_key" ON "daily_submissions"("assignment_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_day_activities_user_id_ist_date_key" ON "student_day_activities"("user_id", "ist_date");

-- CreateIndex
CREATE UNIQUE INDEX "question_bookmarks_user_id_question_id_key" ON "question_bookmarks"("user_id", "question_id");

-- AddForeignKey
ALTER TABLE "question_keys" ADD CONSTRAINT "question_keys_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_assignments" ADD CONSTRAINT "daily_assignments_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_submissions" ADD CONSTRAINT "daily_submissions_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "daily_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_bookmarks" ADD CONSTRAINT "question_bookmarks_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_reports" ADD CONSTRAINT "question_reports_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ============================================================
-- Stage 3 RLS & Role Grants
-- ============================================================

REVOKE ALL ON TABLE "questions", "question_keys" FROM PUBLIC;
GRANT SELECT ON TABLE "questions", "question_keys" TO margam_runtime;
ALTER TABLE "questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "questions" FORCE ROW LEVEL SECURITY;

CREATE POLICY questions_published_only ON "questions"
  FOR SELECT
  TO margam_runtime
  USING (status = 'PUBLISHED');

CREATE POLICY questions_owner_all ON "questions"
  FOR ALL
  TO margam_owner
  USING (true)
  WITH CHECK (true);

-- Student-owned Stage 3 tables: strict RLS deny-by-default
REVOKE ALL ON TABLE "daily_assignments", "daily_submissions", "student_day_activities", "question_bookmarks", "question_reports" FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "daily_assignments", "daily_submissions", "student_day_activities", "question_bookmarks", "question_reports" TO margam_runtime;

ALTER TABLE "daily_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "daily_assignments" FORCE ROW LEVEL SECURITY;
CREATE POLICY daily_assignments_isolation ON "daily_assignments"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

ALTER TABLE "daily_submissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "daily_submissions" FORCE ROW LEVEL SECURITY;
CREATE POLICY daily_submissions_isolation ON "daily_submissions"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

ALTER TABLE "student_day_activities" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "student_day_activities" FORCE ROW LEVEL SECURITY;
CREATE POLICY student_day_activities_isolation ON "student_day_activities"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

ALTER TABLE "question_bookmarks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "question_bookmarks" FORCE ROW LEVEL SECURITY;
CREATE POLICY question_bookmarks_isolation ON "question_bookmarks"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

ALTER TABLE "question_reports" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "question_reports" FORCE ROW LEVEL SECURITY;
CREATE POLICY question_reports_isolation ON "question_reports"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

GRANT SELECT ON TABLE "questions", "question_keys", "daily_assignments", "daily_submissions", "student_day_activities", "question_bookmarks", "question_reports" TO margam_maintenance;
