import type { GeneratedNotes } from "@/lib/types/notes.types";

export const DEMO_NOTES: GeneratedNotes = {
  repoFullName: "sample-dev/task-queue",
  generatedAt: "2026-12-26T00:00:00.000Z",
  provider: "demo",
  source: "demo",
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
            "Removes an operational moving part and allows enqueueing jobs inside the same SQL transaction as business writes, trading away sub-millisecond in-memory throughput.",
          fileRef: "src/queue/worker.ts",
          tag: "found_in_code",
        },
        {
          title: "Polling vs. LISTEN/NOTIFY",
          detail:
            "Polling with a partial index is resilient to dropped connections, though adding `LISTEN/NOTIFY` later would lower idle DB queries and tail latency.",
          tag: "inferred",
        },
        {
          title: "Stale lock recovery gap",
          detail:
            "Records `locked_at` when claiming a job, so a sweeper query is needed in production to reclaim jobs stuck in `processing` if a worker crashes mid-flight.",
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
