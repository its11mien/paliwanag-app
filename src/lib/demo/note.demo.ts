import type { GeneratedNotes } from "@/lib/types/notes.types";

export const DEMO_NOTES: GeneratedNotes = {
  repoFullName: "sample-dev/task-queue",
  generatedAt: "2026-12-26T00:00:00.000Z",
  provider: "demo",
  model: "sample-fixture",
  branch: "main",
  commitSha: "sample",
  filesAnalyzed: 6,
  source: "demo",
  tldr: {
    oneLiner:
      "A PostgreSQL-backed TypeScript job queue using FOR UPDATE SKIP LOCKED to avoid running a separate Redis or RabbitMQ broker.",
    pitch30s:
      "This service implements a durable background job queue directly on PostgreSQL. Producers submit jobs to an idempotent Fastify endpoint validated with Zod, workers claim one row per transaction using FOR UPDATE SKIP LOCKED so concurrent replicas never double-process, and transient failures retry with capped jittered exponential backoff before moving to a dead-letter state.",
  },
  architecture: {
    folderTree: [
      {
        path: "db/schema.sql",
        purpose: "Defines the jobs table, idempotency constraint, and partial pending index.",
      },
      {
        path: "src/api/enqueue.ts",
        purpose: "Fastify HTTP edge validating job payloads with Zod and upserting rows.",
      },
      {
        path: "src/queue/worker.ts",
        purpose: "Transactional job claiming (SKIP LOCKED) and failure state transitions.",
      },
      {
        path: "src/queue/retryPolicy.ts",
        purpose: "Capped exponential backoff with random jitter to prevent retry storms.",
      },
    ],
    requestLifecycle:
      "HTTP POST /jobs → Zod schema validation → Postgres upsert on idempotency_key → Worker transaction claims oldest due pending row with SKIP LOCKED → Execution succeeds or reschedules via retryPolicy / dead-letters.",
  },
  readFirst: [
    {
      path: "db/schema.sql",
      why: "Shows the entire queue state machine and partial index in 20 lines.",
      readTime: "2 min",
    },
    {
      path: "src/api/enqueue.ts",
      why: "Explains request validation and idempotent conflict handling.",
      readTime: "3 min",
    },
    {
      path: "src/queue/worker.ts",
      why: "Contains the FOR UPDATE SKIP LOCKED transaction and failure handling.",
      readTime: "4 min",
    },
    {
      path: "src/queue/retryPolicy.ts",
      why: "Shows how backoff and jitter prevent thundering-herd retries.",
      readTime: "1 min",
    },
  ],
  glossary: [
    {
      term: "FOR UPDATE SKIP LOCKED",
      definition:
        "A PostgreSQL row-locking clause that locks matching rows while skipping rows already locked by concurrent transactions.",
    },
    {
      term: "Partial index",
      definition:
        "A B-tree index scoped by a WHERE predicate (status = 'pending') so completed historical rows never bloat queue lookups.",
    },
    {
      term: "Idempotency key",
      definition:
        "A client-supplied unique token allowing safe request retries without creating duplicate jobs.",
    },
    {
      term: "Dead-letter state (DLQ)",
      definition:
        "Terminal status ('dead') for jobs that exceed max_attempts so poison pills do not block healthy queue traffic.",
    },
  ],
  gaps: [
    "No visibility-timeout sweeper query was found in the fetched files to recover jobs stuck in 'processing' if a worker crashes mid-flight.",
    "Runtime throughput benchmarks and production connection-pool limits are not present in the repository.",
  ],
  sections: [
    {
      key: "overview",
      title: "What — Project Overview",
      summary:
        "A PostgreSQL-backed background job queue built in TypeScript that eliminates a separate message broker while preserving atomic job claiming and retry guarantees.",
      items: [
        {
          title: "PostgreSQL as the job queue",
          detail:
            "Stores queued, processing, and dead-lettered jobs inside a single relational `jobs` table instead of introducing Redis or RabbitMQ.",
          fileRef: "db/schema.sql",
          tag: "found_in_code",
        },
        {
          title: "Idempotent HTTP ingestion API",
          detail:
            "Exposes `POST /jobs` with Zod payload validation and optional `idempotencyKey` deduplication returning HTTP 202.",
          fileRef: "src/api/enqueue.ts",
          tag: "found_in_code",
        },
        {
          title: "Built for small-to-medium SaaS workloads",
          detail:
            "Targets teams that want transactional enqueueing alongside application writes without managing extra queue infrastructure.",
          tag: "inferred",
        },
      ],
    },
    {
      key: "stack",
      title: "How — Architecture & Stack",
      summary:
        "Minimal Node.js ESM service combining Fastify, node-postgres (`pg`), Zod, and Vitest.",
      items: [
        {
          title: "Fastify + Zod request boundary",
          detail:
            "Validates incoming `jobType`, `payload`, and `idempotencyKey` strictly at the HTTP edge before touching the database.",
          fileRef: "src/api/enqueue.ts",
          tag: "found_in_code",
        },
        {
          title: "Raw SQL over `pg.Pool`",
          detail:
            "Uses parameterized SQL queries directly through `pg` for full control over row-level locking (`FOR UPDATE SKIP LOCKED`) and partial indexes.",
          fileRef: "src/queue/worker.ts",
          tag: "found_in_code",
        },
        {
          title: "Partial index for fast polling",
          detail:
            "Indexes only `WHERE status = 'pending'` ordered by `run_after` so completed and dead jobs do not bloat queue scans.",
          fileRef: "db/schema.sql",
          tag: "found_in_code",
        },
      ],
    },
    {
      key: "data_flow",
      title: "How — Core Data Flow",
      summary:
        "Producers enqueue rows with optional idempotency keys; worker replicas claim one row per transaction, execute it, and reschedule failures with exponential backoff.",
      items: [
        {
          title: "1. Enqueue with conflict handling",
          detail:
            "`INSERT INTO jobs ... ON CONFLICT (idempotency_key) DO UPDATE` safely returns the existing job ID if a client retries the same request.",
          fileRef: "src/api/enqueue.ts",
          tag: "found_in_code",
        },
        {
          title: "2. Non-blocking atomic claim",
          detail:
            "Workers open a transaction, run `SELECT ... WHERE status = 'pending' AND run_after <= NOW() FOR UPDATE SKIP LOCKED LIMIT 1`, flip status to `processing`, and commit.",
          fileRef: "src/queue/worker.ts",
          tag: "found_in_code",
        },
        {
          title: "3. Retry & dead-letter transition",
          detail:
            "Failed jobs increment `attempts`; below `max_attempts` they return to `pending` with jittered exponential backoff, otherwise they transition to `dead`.",
          fileRef: "src/queue/retryPolicy.ts",
          tag: "found_in_code",
        },
      ],
      dataFlow: {
        nodes: [
          {
            id: "enqueue-api",
            title: "Enqueue API",
            subtitle: "Fastify + Zod",
            kind: "api",
            summary:
              "Validates incoming job payloads and deduplicates retries via idempotency_key.",
            explanation:
              "Producers submit jobs to POST /jobs where Zod validates jobType, payload, and optional idempotencyKey before touching Postgres. An upsert on the unique idempotency_key constraint safely returns the existing job ID with HTTP 202 when a client retries a timed-out request.",
            codeSnippet: `INSERT INTO jobs (job_type, payload, idempotency_key, status)
VALUES ($1, $2::jsonb, $3, 'pending')
ON CONFLICT (idempotency_key)
DO UPDATE SET idempotency_key = EXCLUDED.idempotency_key
RETURNING id;`,
            codeLanguage: "sql",
            interviewTakeaway:
              "Enforcing idempotency at the database constraint layer prevents duplicate jobs on network retries without requiring a distributed lock or separate cache.",
            fileRef: "src/api/enqueue.ts",
            tag: "found_in_code",
            position: { x: 0, y: 40 },
          },
          {
            id: "jobs-table",
            title: "Postgres Queue",
            subtitle: "Partial Index",
            kind: "database",
            summary:
              "Persists pending, processing, and dead jobs with a partial index on run_after.",
            explanation:
              "All queue states live in a single relational jobs table. A partial B-tree index scoped strictly to WHERE status = 'pending' ordered by run_after keeps worker polls fast even as millions of completed or dead rows accumulate.",
            codeSnippet: `CREATE INDEX idx_jobs_pending_run_after
  ON jobs (run_after)
  WHERE status = 'pending';`,
            codeLanguage: "sql",
            interviewTakeaway:
              "A partial index avoids index bloat from historical jobs and lets application code enqueue work inside the same ACID transaction as domain writes.",
            fileRef: "db/schema.sql",
            tag: "found_in_code",
            position: { x: 280, y: 40 },
          },
          {
            id: "worker-claim",
            title: "Worker Claim",
            subtitle: "Atomic Lock",
            kind: "worker",
            summary:
              "Claims one due job per transaction without blocking concurrent worker replicas.",
            explanation:
              "Each worker opens a transaction, selects the oldest eligible row using FOR UPDATE SKIP LOCKED LIMIT 1, updates status to processing with a locked_at timestamp, and commits. Other replicas immediately skip locked rows instead of waiting.",
            codeSnippet: `SELECT id, job_type, payload
FROM jobs
WHERE status = 'pending'
  AND run_after <= NOW()
ORDER BY run_after ASC
FOR UPDATE SKIP LOCKED
LIMIT 1;`,
            codeLanguage: "sql",
            interviewTakeaway:
              "FOR UPDATE SKIP LOCKED is the core concurrency primitive that turns Postgres into a lock-free multi-worker queue with zero double-processing.",
            fileRef: "src/queue/worker.ts",
            tag: "found_in_code",
            position: { x: 560, y: 40 },
          },
          {
            id: "retry-dlq",
            title: "Retry & DLQ",
            subtitle: "Backoff Policy",
            kind: "retry",
            summary:
              "Reschedules transient failures with jittered backoff or transitions exhausted jobs to dead.",
            explanation:
              "When execution throws, markJobFailed increments attempts. If attempts < max_attempts (default 5), computeNextRetryAt schedules run_after with capped exponential backoff plus random jitter; otherwise status transitions to dead with last_error preserved for inspection.",
            codeSnippet: `const baseDelayMs = Math.min(1_000 * 2 ** attempts, 60_000);
const jitterMs = Math.floor(Math.random() * 250);
const nextRunAfter = new Date(Date.now() + baseDelayMs + jitterMs);`,
            codeLanguage: "ts",
            interviewTakeaway:
              "Adding random jitter to capped exponential backoff prevents thundering-herd retry spikes, while dead-lettering isolates poison pills from healthy traffic.",
            fileRef: "src/queue/retryPolicy.ts",
            tag: "found_in_code",
            position: { x: 840, y: 40 },
          },
        ],
        edges: [
          {
            id: "edge-enqueue-jobs",
            source: "enqueue-api",
            target: "jobs-table",
            label: "POST /jobs",
          },
          {
            id: "edge-jobs-worker",
            source: "jobs-table",
            target: "worker-claim",
            label: "SKIP LOCKED",
          },
          {
            id: "edge-worker-retry",
            source: "worker-claim",
            target: "retry-dlq",
            label: "Retry / DLQ",
          },
        ],
        flows: [
          {
            id: "enqueue-flow",
            title: "How a job gets in",
            trigger: "A producer calls POST /jobs with a payload and optional idempotency key.",
            outcome: "Postgres stores one deduplicated pending job and returns HTTP 202.",
            nodes: [
              {
                id: "enqueue-api",
                title: "Enqueue API",
                subtitle: "Fastify + Zod",
                kind: "api",
                summary:
                  "Validates incoming job payloads and deduplicates retries via idempotency_key.",
                explanation:
                  "Producers submit jobs to POST /jobs where Zod validates jobType, payload, and optional idempotencyKey before touching Postgres.",
                codeSnippet: `INSERT INTO jobs (job_type, payload, idempotency_key, status)
VALUES ($1, $2::jsonb, $3, 'pending')
ON CONFLICT (idempotency_key)
DO UPDATE SET idempotency_key = EXCLUDED.idempotency_key
RETURNING id;`,
                codeLanguage: "sql",
                interviewTakeaway:
                  "Enforcing idempotency at the database constraint layer prevents duplicate jobs on network retries.",
                fileRef: "src/api/enqueue.ts",
                tag: "found_in_code",
              },
              {
                id: "jobs-table",
                title: "Postgres Queue",
                subtitle: "Partial Index",
                kind: "database",
                summary:
                  "Persists pending jobs with a partial index on run_after.",
                explanation:
                  "All queue states live in a single relational jobs table with a partial B-tree index scoped to WHERE status = 'pending'.",
                codeSnippet: `CREATE INDEX idx_jobs_pending_run_after
  ON jobs (run_after)
  WHERE status = 'pending';`,
                codeLanguage: "sql",
                interviewTakeaway:
                  "A partial index avoids index bloat from historical jobs.",
                fileRef: "db/schema.sql",
                tag: "found_in_code",
              },
              {
                id: "worker-claim",
                title: "Worker Claim",
                subtitle: "Atomic Lock",
                kind: "worker",
                summary:
                  "Claims one due job per transaction without blocking concurrent workers.",
                explanation:
                  "Each worker runs SELECT ... FOR UPDATE SKIP LOCKED LIMIT 1 and marks the row as processing inside one transaction.",
                codeSnippet: `SELECT id, job_type, payload
FROM jobs
WHERE status = 'pending' AND run_after <= NOW()
ORDER BY run_after ASC
FOR UPDATE SKIP LOCKED
LIMIT 1;`,
                codeLanguage: "sql",
                interviewTakeaway:
                  "FOR UPDATE SKIP LOCKED turns Postgres into a lock-free multi-worker queue.",
                fileRef: "src/queue/worker.ts",
                tag: "found_in_code",
              },
              {
                id: "retry-dlq",
                title: "Retry & DLQ",
                subtitle: "Backoff Policy",
                kind: "retry",
                summary:
                  "Reschedules transient failures with jittered backoff or marks exhausted jobs dead.",
                explanation:
                  "When execution throws, markJobFailed increments attempts and either reschedules run_after with exponential backoff + jitter or sets status = 'dead'.",
                codeSnippet: `const baseDelayMs = Math.min(1_000 * 2 ** attempts, 60_000);
const jitterMs = Math.floor(Math.random() * 250);`,
                codeLanguage: "ts",
                interviewTakeaway:
                  "Jitter prevents thundering-herd retry spikes while dead-lettering isolates poison pills.",
                fileRef: "src/queue/retryPolicy.ts",
                tag: "found_in_code",
              },
            ],
            edges: [
              {
                id: "edge-enqueue-jobs",
                source: "enqueue-api",
                target: "jobs-table",
                label: "POST /jobs -> 202",
              },
              {
                id: "edge-jobs-worker",
                source: "worker-claim",
                target: "jobs-table",
                label: "Worker pulls (SKIP LOCKED)",
              },
              {
                id: "edge-worker-retry",
                source: "worker-claim",
                target: "retry-dlq",
                label: "Retry / DLQ",
              },
            ],
            steps: [
              {
                title: "Enqueue API validates request",
                plain: "Fastify checks the job payload and ignores duplicate retries.",
                technical:
                  "Zod validates jobType, payload, and optional idempotencyKey before executing an ON CONFLICT upsert.",
                node: "enqueue-api",
                edge: "edge-enqueue-jobs",
                dataIn: { jobType: "send_email", idempotencyKey: "ord-42" },
                dataOut: {
                  jobType: "send_email",
                  idempotencyKey: "ord-42",
                  status: "pending",
                },
                changed: ["status"],
                file: "src/api/enqueue.ts",
                lines: "12-24",
              },
              {
                title: "Postgres indexes pending row",
                plain: "Postgres saves the job in a fast pending-only index.",
                technical:
                  "The partial index idx_jobs_pending_run_after indexes only status = 'pending' rows ordered by run_after.",
                node: "jobs-table",
                edge: "edge-jobs-worker",
                dataIn: { status: "pending", attempts: 0 },
                dataOut: { status: "pending", attempts: 0, indexed: true },
                changed: ["indexed"],
                file: "db/schema.sql",
                lines: "16-18",
              },
              {
                title: "Worker claims atomically",
                plain: "One worker locks the oldest ready job while others skip past it.",
                technical:
                  "claimNextJob opens a transaction, runs FOR UPDATE SKIP LOCKED LIMIT 1, sets status = 'processing' and increments attempts.",
                node: "worker-claim",
                edge: "edge-worker-retry",
                dataIn: { status: "pending", attempts: 0 },
                dataOut: { status: "processing", attempts: 1 },
                changed: ["status", "attempts"],
                file: "src/queue/worker.ts",
                lines: "5-32",
              },
              {
                title: "Failure triggers backoff or DLQ",
                plain: "Failed jobs wait longer each try, or move to dead after 5 attempts.",
                technical:
                  "markJobFailed computes jittered exponential backoff via computeNextRetryAt or transitions exhausted rows to status = 'dead'.",
                node: "retry-dlq",
                dataIn: { status: "processing", attempts: 5 },
                dataOut: { status: "dead", attempts: 5, lastError: "timeout" },
                changed: ["status", "lastError"],
                file: "src/queue/retryPolicy.ts",
                lines: "4-8",
              },
            ],
          },
        ],
      },
    },
    {
      key: "trade_offs",
      title: "Why — Key Trade-Offs & Decisions",
      summary:
        "Prioritizes operational simplicity and ACID transactional safety over ultra-high throughput pub/sub.",
      items: [
        {
          title: "PostgreSQL instead of Redis / BullMQ",
          detail:
            "Removes an operational moving part and allows enqueueing jobs inside the same SQL transaction as business writes.",
          whatYouGiveUp:
            "Sub-millisecond in-memory throughput, pub/sub fan-out, and high-frequency write isolation from your primary transactional database.",
          whatWouldChangeNext:
            "Move high-volume ephemeral workloads to a dedicated broker once polling load competes with OLTP queries.",
          fileRef: "src/queue/worker.ts",
          tag: "found_in_code",
        },
        {
          title: "Polling vs. LISTEN/NOTIFY",
          detail:
            "Workers poll the partial index on a fixed interval so dropped connections recover automatically without missed notifications.",
          whatYouGiveUp:
            "Instant job pickup latency and idle database quietness—polling adds steady read queries even when the queue is empty.",
          whatWouldChangeNext:
            "Pair `LISTEN/NOTIFY` as a wake-up signal with a slower fallback poll to cut idle queries without losing crash resilience.",
          tag: "inferred",
        },
        {
          title: "Stale lock recovery gap",
          detail:
            "Records `locked_at` when claiming a job, keeping the claim query minimal inside a single transaction.",
          whatYouGiveUp:
            "Automatic recovery if a worker crashes mid-flight—jobs stay stuck in `processing` until manually reset or swept.",
          whatWouldChangeNext:
            "Add a periodic visibility-timeout sweeper that resets `processing` rows whose `locked_at` exceeds the job timeout back to `pending`.",
          fileRef: "src/queue/worker.ts",
          tag: "inferred",
        },
      ],
    },
  ],
  qas: [
    {
      id: "qa-1",
      question: "How are duplicates avoided?",
      answer:
        "Workers lock rows with SKIP LOCKED. Inside `claimNextJob`, each worker selects a pending job using `FOR UPDATE SKIP LOCKED LIMIT 1` inside a transaction so concurrent workers skip already-locked rows, while `idempotency_key` deduplicates retried enqueue requests.",
      fileRef: "src/queue/worker.ts",
      tag: "found_in_code",
    },
    {
      id: "qa-2",
      question: "Why use PostgreSQL instead of Redis or RabbitMQ for a job queue?",
      answer:
        "Using PostgreSQL eliminates an extra broker to deploy and monitor, gives durable disk-backed storage by default, and allows application code to enqueue jobs atomically inside the same database transaction as domain writes.",
      fileRef: "README.md",
      tag: "found_in_code",
    },
    {
      id: "qa-3",
      question: "How does the queue stay fast as the `jobs` table grows?",
      answer:
        "The schema defines a partial index `idx_jobs_pending_run_after ON jobs (run_after) WHERE status = 'pending'`, keeping the index small and scoped strictly to claimable jobs rather than historical completed rows.",
      fileRef: "db/schema.sql",
      tag: "found_in_code",
    },
    {
      id: "qa-4",
      question: "How do retries avoid thundering-herd spikes?",
      answer:
        "`computeNextRetryAt` uses capped exponential backoff (`1s * 2^attempts`, capped at 60s) plus random jitter up to 250ms so batches of failing jobs do not all retry on the exact same millisecond.",
      fileRef: "src/queue/retryPolicy.ts",
      tag: "found_in_code",
    },
    {
      id: "qa-5",
      question: "What happens when a job fails repeatedly?",
      answer:
        "`markJobFailed` compares `attempts` against `max_attempts` (default 5). Once exhausted, the row status changes to `dead`, preserving `last_error` for inspection without blocking the pending queue.",
      fileRef: "src/queue/worker.ts",
      tag: "found_in_code",
    },
    {
      id: "qa-6",
      question: "What happens if a worker process crashes after claiming a job?",
      answer:
        "The job stays in `processing` with a `locked_at` timestamp. In production, a visibility-timeout sweeper should periodically reset rows whose `locked_at` exceeds the timeout back to `pending`.",
      fileRef: "src/queue/worker.ts",
      tag: "inferred",
    },
    {
      id: "qa-7",
      question: "How does the API handle duplicate client submissions?",
      answer:
        "`POST /jobs` accepts an optional `idempotencyKey` backed by a `UNIQUE` constraint on `jobs.idempotency_key` and uses `ON CONFLICT DO UPDATE` to return the original job ID idempotently.",
      fileRef: "src/api/enqueue.ts",
      tag: "found_in_code",
    },
    {
      id: "qa-8",
      question: "Why validate payloads with Zod before inserting into PostgreSQL?",
      answer:
        "Zod enforces runtime shape guarantees at the HTTP boundary before allocating a database connection or storing malformed JSONB payloads that would later poison workers.",
      fileRef: "src/api/enqueue.ts",
      tag: "found_in_code",
    },
    {
      id: "qa-9",
      question: "At what scale would you outgrow this PostgreSQL queue design?",
      answer:
        "Once sustained throughput exceeds several thousand jobs per second or heavy MVCC churn causes vacuum pressure on the primary DB, migrating hot queues to a dedicated broker like Redis Streams, SQS, or Kafka makes sense.",
      tag: "inferred",
    },
    {
      id: "qa-10",
      question: "How would you improve delivery latency without increasing database polling load?",
      answer:
        "Emit a PostgreSQL `NOTIFY jobs_channel` on enqueue so idle workers wake immediately via `LISTEN`, keeping a low-frequency fallback poll for scheduled `run_after` retries.",
      tag: "inferred",
    },
  ],
};
