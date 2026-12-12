# Margam — Release & Deployment Checklist

## Pre-Release Human Checks (Stage 1)

- [ ] Review and approve `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`, and `src/app/support/page.tsx` (currently marked with owner-review-pending banner).
- [ ] Review Telugu translations in `src/locales/te.json` (tracked in `docs/te-review.md`).
- [ ] Supply licensed, teacher-reviewed public preview questions to replace development `SAMPLE` fixtures (`ALLOW_SAMPLE_FIXTURES=false` in production).
- [ ] Configure production TLS PostgreSQL connection strings (`DATABASE_URL`, `DIRECT_MIGRATION_URL`, `AUTH_DATABASE_URL`) and production SMTP credentials.
