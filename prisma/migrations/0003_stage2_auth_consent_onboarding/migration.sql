-- CreateEnum
CREATE TYPE "AgeBand" AS ENUM ('UNDER_18', 'ADULT_18_PLUS');

-- CreateEnum
CREATE TYPE "ConsentStatus" AS ENUM ('PENDING_AGE_GATE', 'PENDING_GUARDIAN', 'APPROVED', 'NOT_REQUIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "GuardianRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REVOKED', 'EXPIRED');

-- AlterTable
ALTER TABLE "student_profiles" ADD COLUMN     "age_band" "AgeBand",
ADD COLUMN     "consent_revoked_at" TIMESTAMP(3),
ADD COLUMN     "consent_scope" TEXT,
ADD COLUMN     "consent_status" "ConsentStatus" NOT NULL DEFAULT 'PENDING_AGE_GATE',
ADD COLUMN     "difficult_topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "district" TEXT,
ADD COLUMN     "onboarding_step" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "preferred_video_lang" TEXT,
ADD COLUMN     "study_minutes" INTEGER,
ADD COLUMN     "voice_speed" DOUBLE PRECISION NOT NULL DEFAULT 1.0;

-- CreateTable
CREATE TABLE "guardian_consent_requests" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "guardian_email" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "policy_version" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "status" "GuardianRequestStatus" NOT NULL DEFAULT 'PENDING',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "approved_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "guardian_consent_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_facts" (
    "id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "exam_code" "ExamTarget" NOT NULL,
    "year" INTEGER NOT NULL,
    "fact_type" TEXT NOT NULL,
    "value_en" TEXT NOT NULL,
    "value_te" TEXT NOT NULL,
    "official_notice_page" TEXT NOT NULL,
    "source_title" TEXT NOT NULL,
    "verified_at" TIMESTAMP(3) NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exam_facts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "guardian_consent_requests_token_hash_key" ON "guardian_consent_requests"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "exam_facts_external_id_key" ON "exam_facts"("external_id");

-- AddForeignKey
ALTER TABLE "guardian_consent_requests" ADD CONSTRAINT "guardian_consent_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "student_profiles"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ============================================================
-- Stage 2 RLS & Role Grants
-- ============================================================

REVOKE ALL ON TABLE "guardian_consent_requests" FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "guardian_consent_requests" TO margam_runtime;
GRANT SELECT, UPDATE ON TABLE "guardian_consent_requests" TO margam_auth;
GRANT SELECT (user_id, consent_status), UPDATE (consent_status, consent_granted_at, consent_revoked_at, consent_policy_version, consent_scope, updated_at) ON TABLE "student_profiles" TO margam_auth;

ALTER TABLE "guardian_consent_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "guardian_consent_requests" FORCE ROW LEVEL SECURITY;

CREATE POLICY guardian_consent_student_isolation ON "guardian_consent_requests"
  FOR ALL
  TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

CREATE POLICY guardian_consent_auth_verify ON "guardian_consent_requests"
  FOR ALL
  TO margam_auth
  USING (true)
  WITH CHECK (true);

REVOKE ALL ON TABLE "exam_facts" FROM PUBLIC;
GRANT SELECT ON TABLE "exam_facts" TO margam_runtime;
ALTER TABLE "exam_facts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "exam_facts" FORCE ROW LEVEL SECURITY;

CREATE POLICY exam_facts_published_only ON "exam_facts"
  FOR SELECT
  TO margam_runtime
  USING (status = 'PUBLISHED');

CREATE POLICY exam_facts_owner_all ON "exam_facts"
  FOR ALL
  TO margam_owner
  USING (true)
  WITH CHECK (true);

GRANT SELECT ON TABLE "guardian_consent_requests", "exam_facts" TO margam_maintenance;
