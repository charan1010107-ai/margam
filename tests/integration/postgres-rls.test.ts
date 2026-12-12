import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { Pool } from "pg";

const runtimeUrl = process.env.DATABASE_URL;
const ownerUrl = process.env.DIRECT_MIGRATION_URL;

const canRunDbTests = Boolean(runtimeUrl && ownerUrl);

describe.skipIf(!canRunDbTests)(
  "PostgreSQL RLS and role isolation",
  () => {
    let runtimePool: Pool;
    let ownerPool: Pool;

    const userAId = "rls-test-user-a";
    const userBId = "rls-test-user-b";

    beforeAll(async () => {
      runtimePool = new Pool({ connectionString: runtimeUrl, max: 1 });
      ownerPool = new Pool({ connectionString: ownerUrl, max: 1 });

      // Seed two test users & profiles as owner
      await ownerPool.query(
        `INSERT INTO "user" (id, name, email, email_verified, role, updated_at)
         VALUES ($1, 'Student A', 'rls-a@margam.test', true, 'student', NOW()),
                ($2, 'Student B', 'rls-b@margam.test', true, 'student', NOW())
         ON CONFLICT (id) DO NOTHING`,
        [userAId, userBId]
      );

      const rtClient = await runtimePool.connect();
      try {
        for (const [profId, uid, nick, loc] of [
          ["prof-rls-a", userAId, "Anu", "en"],
          ["prof-rls-b", userBId, "Ravi", "te"],
        ] as const) {
          await rtClient.query("BEGIN");
          await rtClient.query(
            `SELECT set_config('app.current_user_id', $1, true)`,
            [uid]
          );
          await rtClient.query(
            `INSERT INTO student_profiles (id, user_id, nickname, preferred_locale, updated_at)
             VALUES ($1, $2, $3, $4, NOW())
             ON CONFLICT (user_id) DO NOTHING`,
            [profId, uid, nick, loc]
          );
          await rtClient.query("COMMIT");
        }
      } finally {
        rtClient.release();
      }
    });

    afterAll(async () => {
      const rtClient = await runtimePool.connect();
      try {
        for (const uid of [userAId, userBId]) {
          await rtClient.query("BEGIN");
          await rtClient.query(
            `SELECT set_config('app.current_user_id', $1, true)`,
            [uid]
          );
          await rtClient.query(
            `DELETE FROM student_profiles WHERE user_id = $1`,
            [uid]
          );
          await rtClient.query("COMMIT");
        }
      } finally {
        rtClient.release();
      }
      await ownerPool.query(`DELETE FROM "user" WHERE id IN ($1, $2)`, [
        userAId,
        userBId,
      ]);
      await runtimePool.end();
      await ownerPool.end();
    });

    it("denies student_profiles access by default when app.current_user_id is absent", async () => {
      const res = await runtimePool.query(
        `SELECT id, user_id FROM student_profiles`
      );
      expect(res.rows).toHaveLength(0);
    });

    it("isolates rows across User A, User B, and subsequent pooled queries", async () => {
      // Query as User A on single-connection pool
      const clientA = await runtimePool.connect();
      try {
        await clientA.query("BEGIN");
        await clientA.query(
          `SELECT set_config('app.current_user_id', $1, true)`,
          [userAId]
        );
        const resA = await clientA.query(
          `SELECT user_id, nickname FROM student_profiles`
        );
        expect(resA.rows).toHaveLength(1);
        expect(resA.rows[0]?.user_id).toBe(userAId);
        await clientA.query("COMMIT");
      } finally {
        clientA.release();
      }

      // Reuse same pooled connection WITHOUT setting context -> must return 0 rows!
      const resNoCtx = await runtimePool.query(
        `SELECT user_id FROM student_profiles`
      );
      expect(resNoCtx.rows).toHaveLength(0);

      // Query as User B on same pooled connection
      const clientB = await runtimePool.connect();
      try {
        await clientB.query("BEGIN");
        await clientB.query(
          `SELECT set_config('app.current_user_id', $1, true)`,
          [userBId]
        );
        const resB = await clientB.query(
          `SELECT user_id, nickname FROM student_profiles`
        );
        expect(resB.rows).toHaveLength(1);
        expect(resB.rows[0]?.user_id).toBe(userBId);
        await clientB.query("COMMIT");
      } finally {
        clientB.release();
      }
    });

    it("prevents margam_runtime from reading Better Auth account secrets", async () => {
      await expect(
        runtimePool.query(`SELECT id, password FROM account LIMIT 1`)
      ).rejects.toThrow();
    });
  }
);
