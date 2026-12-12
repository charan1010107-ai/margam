# Margam — Build Status

Authoritative specification: `docs/BUILD_BRIEF.md`

## Stages 1–6 — COMPLETE

- **Stage 1 | Art direction, landing page and foundation**: White & Blue theme, centered cursive **"Margam."** gold-medal intro reveal, SuperTutor-inspired landing page, interactive notebook preview, feature journey with `<dialog>` login modal, bilingual `en.json`/`te.json`, standalone PostgreSQL + Better Auth.
- **Stage 2 | Authentication, consent and a speaking Margi**: `/login`, `/signup`, `/auth/callback`, `/forgot-password`, `/reset-password`, `/onboarding`, `/settings`, `/consent/verify`, minor guardian approval flow, speaking Margi SVG + voice player + `AskMargiPanel`.
- **Stage 3 | Dashboard and daily practice**: `/dashboard` with editorial notebook layout, IST streak tracking, Question of the Day, locked first attempts + unscored retries, bookmarks, issue reporting, and performance denominators (`0004_stage3_dashboard_daily_practice`).
- **Stage 4 | Tests and review**: `/tests`, `/tests/[id]`, `/attempts/[attemptId]`, `/attempts/[attemptId]/result` (`0005_stage4_tests_and_review`) with server deadlines, collapsible palette, revision-checked autosave, atomic finalization, and blueprint scoring.
- **Stage 5 | Revision and videos**: `/flashcards` (`ts-fsrs`, retry deduplication, keyboard reveal/rate, suspend/resume) and `/playlists` (consent-gated click-to-load `youtube-nocookie.com` embeds, direct YouTube fallback, watched vs mastered) (`0006_stage5_revision_and_videos`).
- **Stage 6 | Scholarships, Events & Workshops, administration and release**: Numbered migration `0007_stage6_opportunities_admin_release` with `scholarships`, `student_scholarship_tracking`, `event_listings`, `student_event_tracking`, `admin_audit_logs`, and `job_run_logs`; `/scholarships`, `/explore` (interest ranking + `.ics` calendar export in `Asia/Kolkata`), protected `/admin` review queue with audit trail, `JOB_SECRET`-protected `/api/jobs/run`, SSRF-safe URL validator (`src/lib/url-safety.ts`), `scripts/bootstrap-admin.ts`, Content Contract templates (`content-templates/`) & `scripts/import-content.ts`, and Settings authenticated JSON export + reauthenticated account deletion.

## Verification Results

- `npm run locale:check`: Passed (`182` structural keys match).
- `npm run typecheck` & `npm run lint`: Passed (`0` errors).
- `npm run content:import -- --type=scholarships --file=content-templates/scholarships.csv --dry-run`: Passed.
- `npm test`: Passed (`14/14` Vitest tests across 6 suites).
- `npm run build`: Passed (`30` static/dynamic entries across `39` routes).
- `npm run test:e2e`: Passed (`11/11` Playwright + `@axe-core/playwright` WCAG 2.2 AA tests).

## Release Status

- **Local / Staging Evaluation**: **GO**
- **Public Production**: **NO-GO** pending human owner sign-offs tracked in `docs/RELEASE.md` (policy copy, `te.json` educator review, licensed content import, physical mobile audio check, and production TLS/SMTP secrets).
