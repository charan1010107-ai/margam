# Margam — Build Status

Authoritative specification: `docs/BUILD_BRIEF.md`

## Stages 1–4 — COMPLETE

- **Stage 1 | Art direction, landing page and foundation**: Cursive **"Margam."** calligraphy hero with gold medal fullstop, Margi interactive notebook preview, feature journey with accessible `<dialog>` login modal, bilingual `en.json`/`te.json`, light/dark themes, and standalone PostgreSQL + Better Auth.
- **Stage 2 | Authentication, consent and a speaking Margi**: `/login`, `/signup`, `/auth/callback`, `/forgot-password`, `/reset-password`, `/onboarding` (5-step conversational flow + age-band & guardian approval flow), `/settings`, `/consent/verify`, reusable speaking Margi SVG + voice player + `AskMargiPanel`.
- **Stage 3 | Dashboard and daily practice**: `/dashboard` with editorial notebook layout, IST streak tracking, Question of the Day per chosen subject, locked first attempts + unscored retries, bookmarks, issue reporting, and performance denominators (`0004_stage3_dashboard_daily_practice`).
- **Stage 4 | Tests and review**: Numbered migration `0005_stage4_tests_and_review` with `test_definitions`, `test_attempts`, and `attempt_responses` under `FORCE ROW LEVEL SECURITY`; `/tests`, `/tests/[id]`, `/attempts/[attemptId]` (server-enforced deadline, collapsible mobile palette, revision-checked autosave, atomic/idempotent finalization, Ask Margi suppressed), and `/attempts/[attemptId]/result` (hand-calculated blueprint scoring, topic breakdown, mistake filter, revision bookmark, retry).

## Verification Results

- `npm run locale:check`: Passed (`182` structural keys match).
- `npm run typecheck` & `npm run lint`: Passed (`0` errors).
- `npm test`: Passed (`11/11` Vitest tests: IST midnight boundary, Stage 4 hand-calculated Blueprint A & Blueprint B + zero-denominator guard, locale parity, production sample exclusion, KaTeX safety, and PostgreSQL RLS isolation).
- `npm run build`: Passed (`29` routes compiled).
- `npm run test:e2e`: Passed (`9/9` Playwright + `@axe-core/playwright` WCAG 2.2 AA tests).

## Next Stage
- **Stage 5 | Revision and videos** (`/flashcards` with `ts-fsrs` and `/playlists`)
