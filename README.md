# Margam

Independent bilingual study companion for AP and Telangana Engineering EAPCET (EAMCET) aspirants.

## Stack

- **Framework**: Next.js 16 App Router, React 19, strict TypeScript, Tailwind CSS 4
- **Database**: Standalone PostgreSQL 16 + Prisma ORM + Row-Level Security (RLS)
- **Authentication**: Better Auth (Prisma adapter, database-backed sessions, SMTP via Nodemailer/Mailpit)
- **Math & SRS**: KaTeX (`trust: false`), `ts-fsrs`
- **Testing**: Vitest, Playwright, `@axe-core/playwright`

## Local Setup

1. Copy `.env.example` to `.env` and fill in secrets (`BETTER_AUTH_SECRET`, `JOB_SECRET`).
2. Start PostgreSQL and Mailpit:
   - **Docker Compose**: `docker compose up -d`
   - **Local PostgreSQL**: run `scripts/db/init-roles.sql` and create the `margam` database owned by `margam_owner`.
3. Install dependencies: `npm install`
4. Generate Prisma client and run migrations:
   ```bash
   npm run db:generate
   npm run db:migrate:deploy
   ```
5. Seed development sample preview questions (non-production only):
   ```bash
   npm run db:seed
   ```
6. Start development server: `npm run dev`

## Database Operations

- **Backup**: `pg_dump "$DIRECT_MIGRATION_URL" --format=custom --file=margam_backup.dump`
- **Restore**: `pg_restore --dbname="$DIRECT_MIGRATION_URL" --clean --if-exists margam_backup.dump`
- **Rollback**: Restore from the pre-migration `pg_dump` snapshot or apply a compensating numbered migration (`npx prisma migrate dev --name rollback_<change>`).

## Verification Gates

- `npm run locale:check` — verify `en.json` and `te.json` key parity
- `npm run typecheck` — strict TypeScript check
- `npm run lint` — ESLint
- `npm test` — Vitest unit & PostgreSQL RLS integration tests
- `npm run build` — production build
- `npm run test:e2e` — Playwright + axe-core responsive & accessibility tests
