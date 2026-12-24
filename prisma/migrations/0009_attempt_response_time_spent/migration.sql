-- Add optional per-question time tracking for Time-Sink Detector & Analyser
ALTER TABLE "attempt_responses"
ADD COLUMN IF NOT EXISTS "time_spent_seconds" INTEGER NOT NULL DEFAULT 0;
