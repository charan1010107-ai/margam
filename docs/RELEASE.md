# Margam — Release & Operations Guide

## Go / No-Go Decision

- **Current Readiness**: **NO-GO for public production** until the human owner checks below are signed off. **GO for local/staging evaluation** across Stages 1–6.

## Outstanding Human Checks Before Production Launch

1. **Legal & Policy Copy**: Review and approve `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`, and `src/app/support/page.tsx` (remove `draftBanner` only after sign-off).
2. **Telugu Copy Review**: Complete educator review of `src/locales/te.json` tracked in `docs/te-review.md`.
3. **Licensed Content & Official Notices**:
   - Import licensed teacher-reviewed `questions.jsonl`, `exams.csv`, `decks.csv`, `cards.csv`, `playlists.csv`, `scholarships.csv`, and `events.csv` using `npm run content:import`.
   - Set `ALLOW_SAMPLE_FIXTURES="false"` and `NODE_ENV="production"` (production automatically rejects/excludes `isSample=true`).
4. **Audio Verification**: Record physical Android & iPhone voice verification in `docs/margi-audio.md`.
5. **Infrastructure Secrets**: Provision TLS PostgreSQL (`DATABASE_URL`, `DIRECT_MIGRATION_URL`, `AUTH_DATABASE_URL`), production SMTP credentials, `BETTER_AUTH_SECRET`, and `JOB_SECRET`.

## Operations & Maintenance

- **Bootstrap First Admin**: `npm run admin:bootstrap -- --email=owner@example.com --role=admin`
- **Nightly Scheduled Job**: `curl -X POST https://your-domain/api/jobs/run -H "Authorization: Bearer $JOB_SECRET"`
- **Backup**: `pg_dump "$DIRECT_MIGRATION_URL" --format=custom --file=margam_$(date +%F).dump`
- **Restore**: `pg_restore --dbname="$DIRECT_MIGRATION_URL" --clean --if-exists margam_backup.dump`
- **Health Check**: `GET /api/health`
