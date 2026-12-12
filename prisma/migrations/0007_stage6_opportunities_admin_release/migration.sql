-- CreateTable
CREATE TABLE "scholarships" (
    "id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "title_en" TEXT NOT NULL,
    "title_te" TEXT NOT NULL,
    "sponsor" TEXT NOT NULL,
    "states" TEXT[],
    "level" TEXT NOT NULL,
    "award_terms" TEXT NOT NULL,
    "eligibility" TEXT NOT NULL,
    "documents" TEXT[],
    "deadline_kind" TEXT NOT NULL,
    "closes_at" TIMESTAMP(3),
    "application_url" TEXT NOT NULL,
    "source_title" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "rights_basis" TEXT NOT NULL,
    "verified_at" TIMESTAMP(3),
    "reviewer_id" TEXT,
    "status" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "valid_until" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scholarships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_scholarship_tracking" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "scholarship_id" TEXT NOT NULL,
    "saved" BOOLEAN NOT NULL DEFAULT false,
    "applied" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_scholarship_tracking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_listings" (
    "id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "title_en" TEXT NOT NULL,
    "title_te" TEXT NOT NULL,
    "organizer" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "tags" TEXT[],
    "age_rules" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "district" TEXT,
    "venue" TEXT,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "fee_terms" TEXT NOT NULL,
    "register_by" TIMESTAMP(3),
    "registration_url" TEXT NOT NULL,
    "source_title" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "rights_basis" TEXT NOT NULL,
    "verified_at" TIMESTAMP(3),
    "reviewer_id" TEXT,
    "status" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "is_canceled" BOOLEAN NOT NULL DEFAULT false,
    "change_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "event_listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_event_tracking" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "saved" BOOLEAN NOT NULL DEFAULT false,
    "reported_suspicious" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_event_tracking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_audit_logs" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "actor_role" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "resource_id" TEXT NOT NULL,
    "details_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_run_logs" (
    "id" TEXT NOT NULL,
    "job_name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_run_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "scholarships_external_id_key" ON "scholarships"("external_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_scholarship_tracking_user_id_scholarship_id_key" ON "student_scholarship_tracking"("user_id", "scholarship_id");

-- CreateIndex
CREATE UNIQUE INDEX "event_listings_external_id_key" ON "event_listings"("external_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_event_tracking_user_id_event_id_key" ON "student_event_tracking"("user_id", "event_id");

-- AddForeignKey
ALTER TABLE "student_scholarship_tracking" ADD CONSTRAINT "student_scholarship_tracking_scholarship_id_fkey" FOREIGN KEY ("scholarship_id") REFERENCES "scholarships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_event_tracking" ADD CONSTRAINT "student_event_tracking_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "event_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ============================================================
-- Stage 6 RLS & Role Grants
-- ============================================================

REVOKE ALL ON TABLE "scholarships", "event_listings" FROM PUBLIC;
GRANT SELECT ON TABLE "scholarships", "event_listings" TO margam_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "scholarships", "event_listings" TO margam_auth;

ALTER TABLE "scholarships" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "scholarships" FORCE ROW LEVEL SECURITY;
CREATE POLICY scholarships_published_only ON "scholarships"
  FOR SELECT TO margam_runtime USING (status = 'PUBLISHED');
CREATE POLICY scholarships_owner_admin_all ON "scholarships"
  FOR ALL TO margam_owner, margam_auth USING (true) WITH CHECK (true);

ALTER TABLE "event_listings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "event_listings" FORCE ROW LEVEL SECURITY;
CREATE POLICY event_listings_published_only ON "event_listings"
  FOR SELECT TO margam_runtime USING (status = 'PUBLISHED');
CREATE POLICY event_listings_owner_admin_all ON "event_listings"
  FOR ALL TO margam_owner, margam_auth USING (true) WITH CHECK (true);

-- Student tracking tables: strict RLS deny-by-default
REVOKE ALL ON TABLE "student_scholarship_tracking", "student_event_tracking" FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "student_scholarship_tracking", "student_event_tracking" TO margam_runtime;

ALTER TABLE "student_scholarship_tracking" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "student_scholarship_tracking" FORCE ROW LEVEL SECURITY;
CREATE POLICY student_scholarship_tracking_isolation ON "student_scholarship_tracking"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

ALTER TABLE "student_event_tracking" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "student_event_tracking" FORCE ROW LEVEL SECURITY;
CREATE POLICY student_event_tracking_isolation ON "student_event_tracking"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

-- Admin audit & job run logs isolated from student runtime role
REVOKE ALL ON TABLE "admin_audit_logs", "job_run_logs" FROM PUBLIC, margam_runtime;
GRANT SELECT, INSERT ON TABLE "admin_audit_logs", "job_run_logs" TO margam_auth, margam_maintenance;

GRANT SELECT ON TABLE "scholarships", "event_listings", "student_scholarship_tracking", "student_event_tracking", "admin_audit_logs", "job_run_logs" TO margam_maintenance;
