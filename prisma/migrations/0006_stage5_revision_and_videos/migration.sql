-- CreateTable
CREATE TABLE "flashcard_decks" (
    "id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "subject" "Subject" NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "chapter_en" TEXT NOT NULL,
    "chapter_te" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "title_te" TEXT NOT NULL,
    "description_en" TEXT NOT NULL,
    "description_te" TEXT NOT NULL,
    "language" "Locale" NOT NULL DEFAULT 'en',
    "source_title" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "verified_at" TIMESTAMP(3) NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "flashcard_decks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flashcards" (
    "id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "deck_id" TEXT NOT NULL,
    "front_en" TEXT NOT NULL,
    "front_te" TEXT NOT NULL,
    "back_en" TEXT NOT NULL,
    "back_te" TEXT NOT NULL,
    "explanation_en" TEXT NOT NULL,
    "explanation_te" TEXT NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "flashcards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flashcard_schedules" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "card_id" TEXT NOT NULL,
    "due" TIMESTAMP(3) NOT NULL,
    "stability" DOUBLE PRECISION NOT NULL,
    "difficulty" DOUBLE PRECISION NOT NULL,
    "elapsed_days" INTEGER NOT NULL,
    "scheduled_days" INTEGER NOT NULL,
    "reps" INTEGER NOT NULL DEFAULT 0,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "state" INTEGER NOT NULL DEFAULT 0,
    "last_review" TIMESTAMP(3),
    "is_suspended" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "flashcard_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flashcard_review_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "card_id" TEXT NOT NULL,
    "client_mutation_id" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "state_before" INTEGER NOT NULL,
    "state_after" INTEGER NOT NULL,
    "due_after" TIMESTAMP(3) NOT NULL,
    "reviewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flashcard_review_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playlists" (
    "id" TEXT NOT NULL,
    "external_id" TEXT NOT NULL,
    "subject" "Subject" NOT NULL,
    "chapter_id" TEXT NOT NULL,
    "chapter_en" TEXT NOT NULL,
    "chapter_te" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "title_te" TEXT NOT NULL,
    "creator" TEXT NOT NULL,
    "medium" TEXT NOT NULL,
    "youtube_id" TEXT NOT NULL,
    "youtube_url" TEXT NOT NULL,
    "duration_minutes" INTEGER,
    "source_title" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "embed_checked_at" TIMESTAMP(3) NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'PUBLISHED',
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "playlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playlist_progress" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "playlist_id" TEXT NOT NULL,
    "saved" BOOLEAN NOT NULL DEFAULT false,
    "watched" BOOLEAN NOT NULL DEFAULT false,
    "mastered" BOOLEAN NOT NULL DEFAULT false,
    "last_video_id" TEXT,
    "position_seconds" INTEGER NOT NULL DEFAULT 0,
    "last_watched_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "playlist_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "flashcard_decks_external_id_key" ON "flashcard_decks"("external_id");

-- CreateIndex
CREATE UNIQUE INDEX "flashcards_external_id_key" ON "flashcards"("external_id");

-- CreateIndex
CREATE UNIQUE INDEX "flashcard_schedules_user_id_card_id_key" ON "flashcard_schedules"("user_id", "card_id");

-- CreateIndex
CREATE UNIQUE INDEX "flashcard_review_logs_client_mutation_id_key" ON "flashcard_review_logs"("client_mutation_id");

-- CreateIndex
CREATE UNIQUE INDEX "playlists_external_id_key" ON "playlists"("external_id");

-- CreateIndex
CREATE UNIQUE INDEX "playlist_progress_user_id_playlist_id_key" ON "playlist_progress"("user_id", "playlist_id");

-- AddForeignKey
ALTER TABLE "flashcards" ADD CONSTRAINT "flashcards_deck_id_fkey" FOREIGN KEY ("deck_id") REFERENCES "flashcard_decks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_schedules" ADD CONSTRAINT "flashcard_schedules_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "flashcards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flashcard_review_logs" ADD CONSTRAINT "flashcard_review_logs_card_id_fkey" FOREIGN KEY ("card_id") REFERENCES "flashcards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playlist_progress" ADD CONSTRAINT "playlist_progress_playlist_id_fkey" FOREIGN KEY ("playlist_id") REFERENCES "playlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ============================================================
-- Stage 5 RLS & Role Grants
-- ============================================================

REVOKE ALL ON TABLE "flashcard_decks", "flashcards", "playlists" FROM PUBLIC;
GRANT SELECT ON TABLE "flashcard_decks", "flashcards", "playlists" TO margam_runtime;

ALTER TABLE "flashcard_decks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "flashcard_decks" FORCE ROW LEVEL SECURITY;
CREATE POLICY flashcard_decks_published_only ON "flashcard_decks"
  FOR SELECT TO margam_runtime USING (status = 'PUBLISHED');
CREATE POLICY flashcard_decks_owner_all ON "flashcard_decks"
  FOR ALL TO margam_owner USING (true) WITH CHECK (true);

ALTER TABLE "flashcards" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "flashcards" FORCE ROW LEVEL SECURITY;
CREATE POLICY flashcards_published_only ON "flashcards"
  FOR SELECT TO margam_runtime USING (status = 'PUBLISHED');
CREATE POLICY flashcards_owner_all ON "flashcards"
  FOR ALL TO margam_owner USING (true) WITH CHECK (true);

ALTER TABLE "playlists" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "playlists" FORCE ROW LEVEL SECURITY;
CREATE POLICY playlists_published_only ON "playlists"
  FOR SELECT TO margam_runtime USING (status = 'PUBLISHED');
CREATE POLICY playlists_owner_all ON "playlists"
  FOR ALL TO margam_owner USING (true) WITH CHECK (true);

-- Student-owned Stage 5 tables: strict RLS deny-by-default
REVOKE ALL ON TABLE "flashcard_schedules", "flashcard_review_logs", "playlist_progress" FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "flashcard_schedules", "flashcard_review_logs", "playlist_progress" TO margam_runtime;

ALTER TABLE "flashcard_schedules" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "flashcard_schedules" FORCE ROW LEVEL SECURITY;
CREATE POLICY flashcard_schedules_isolation ON "flashcard_schedules"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

ALTER TABLE "flashcard_review_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "flashcard_review_logs" FORCE ROW LEVEL SECURITY;
CREATE POLICY flashcard_review_logs_isolation ON "flashcard_review_logs"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

ALTER TABLE "playlist_progress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "playlist_progress" FORCE ROW LEVEL SECURITY;
CREATE POLICY playlist_progress_isolation ON "playlist_progress"
  FOR ALL TO margam_runtime
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), ''))
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), ''));

GRANT SELECT ON TABLE "flashcard_decks", "flashcards", "flashcard_schedules", "flashcard_review_logs", "playlists", "playlist_progress" TO margam_maintenance;
