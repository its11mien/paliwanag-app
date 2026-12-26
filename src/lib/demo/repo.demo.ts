import type { ScannedRepo } from "@/lib/types/repo.types";

export const DEMO_REPO: ScannedRepo = {
  owner: "sample-dev",
  name: "task-queue",
  url: "https://github.com/sample-dev/task-queue",
  isPrivate: false,
  defaultBranch: "main",
  highSignalFiles: [
    {
      path: "README.md",
      size: 1420,
      signalReason: "Project overview documentation",
      estimatedTokens: 355,
      content: `# task-queue

A lightweight, PostgreSQL-backed background job queue for Node.js services.

## Highlights
- Zero external broker (uses PostgreSQL \`FOR UPDATE SKIP LOCKED\`)
- Exponential backoff with jitter and dead-letter table
- Idempotency keys to deduplicate retried HTTP enqueue requests
`,
    },
    {
      path: "package.json",
      size: 780,
      signalReason: "Package manifest and dependency graph",
      estimatedTokens: 195,
      content: `{
  "name": "task-queue",
  "version": "1.2.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "worker": "tsx src/queue/worker.ts",
    "test": "vitest run"
  },
  "dependencies": {
    "fastify": "^5.2.0",
    "pg": "^8.13.1",
    "zod": "^3.24.1"
  },
  "devDependencies": {
    "tsx": "^4.19.2",
    "typescript": "^5.7.2",
    "vitest": "^3.0.4"
  }
}`,
    },
    {
      path: "db/schema.sql",
      size: 1180,
      signalReason: "Data schema and domain contracts",
      estimatedTokens: 295,
      content: `CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT UNIQUE,
  job_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INT NOT NULL DEFAULT 0,
  max_attempts INT NOT NULL DEFAULT 5,
  run_after TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_jobs_pending_run_after
  ON jobs (run_after)
  WHERE status = 'pending';`,
    },
    {
      path: "src/queue/worker.ts",
      size: 1840,
      signalReason: "Entry point, route, or core workflow",
      estimatedTokens: 460,
      content: `import type { Pool } from "pg";
import { computeNextRetryAt } from "./retryPolicy";

export const claimNextJob = async (pool: Pool) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      \`SELECT * FROM jobs
       WHERE status = 'pending' AND run_after <= NOW()
       ORDER BY run_after ASC
       FOR UPDATE SKIP LOCKED
       LIMIT 1\`,
    );

    if (rows.length === 0) {
      await client.query("COMMIT");
      return null;
    }

    const job = rows[0];
    await client.query(
      \`UPDATE jobs
       SET status = 'processing', locked_at = NOW(), attempts = attempts + 1
       WHERE id = $1\`,
      [job.id],
    );
    await client.query("COMMIT");
    return job;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const markJobFailed = async (
  pool: Pool,
  jobId: string,
  attempts: number,
  maxAttempts: number,
  reason: string,
) => {
  const isDead = attempts >= maxAttempts;
  const nextRun = computeNextRetryAt(attempts);
  await pool.query(
    \`UPDATE jobs
     SET status = $2, run_after = $3, last_error = $4, locked_at = NULL
     WHERE id = $1\`,
    [jobId, isDead ? "dead" : "pending", nextRun, reason],
  );
};`,
    },
    {
      path: "src/queue/retryPolicy.ts",
      size: 560,
      signalReason: "Entry point, route, or core workflow",
      estimatedTokens: 140,
      content: `const BASE_DELAY_MS = 1_000;
const MAX_DELAY_MS = 60_000;

export const computeNextRetryAt = (attempts: number): Date => {
  const expDelay = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** attempts);
  const jitter = Math.floor(Math.random() * 250);
  return new Date(Date.now() + expDelay + jitter);
};`,
    },
    {
      path: "src/api/enqueue.ts",
      size: 1090,
      signalReason: "Entry point, route, or core workflow",
      estimatedTokens: 273,
      content: `import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";

const enqueueSchema = z.object({
  idempotencyKey: z.string().min(1).max(128).optional(),
  jobType: z.string().min(1),
  payload: z.record(z.unknown()),
});

export const registerEnqueueRoute = (app: FastifyInstance, pool: Pool) => {
  app.post("/jobs", async (request, reply) => {
    const parsed = enqueueSchema.parse(request.body);
    const { rows } = await pool.query(
      \`INSERT INTO jobs (idempotency_key, job_type, payload)
       VALUES ($1, $2, $3)
       ON CONFLICT (idempotency_key) DO UPDATE SET idempotency_key = EXCLUDED.idempotency_key
       RETURNING id, status\`,
      [parsed.idempotencyKey ?? null, parsed.jobType, parsed.payload],
    );
    return reply.code(202).send(rows[0]);
  });
};`,
    },
  ],
  excludedNoise: [
    {
      category: "dependencies",
      count: 412,
      samplePaths: [
        "node_modules/pg/lib/client.js",
        "node_modules/fastify/fastify.js",
        "node_modules/zod/lib/types.js",
      ],
    },
    {
      category: "build_output",
      count: 28,
      samplePaths: ["dist/server.js", "dist/queue/worker.js", "coverage/index.html"],
    },
    {
      category: "lockfiles",
      count: 1,
      samplePaths: ["package-lock.json"],
    },
    {
      category: "images_media",
      count: 4,
      samplePaths: ["docs/architecture.png", "public/favicon.ico"],
    },
    {
      category: "git_metadata",
      count: 19,
      samplePaths: [".git/HEAD", ".git/config"],
    },
  ],
  totalFilesScanned: 470,
  queuedTokens: 1718,
  tokenBudgetCap: 40_000,
  isTruncated: false,
  source: "demo",
};
