# Scale README — Firebase Backend Architecture

## How This Scales to 100k Users

### Firebase Cloud Functions (Stateless Horizontal Scaling)
Each Cloud Function instance handles one request at a time and auto-scales to thousands of concurrent instances. The singleton Firebase Admin init in `config/firebase.ts` ensures connection pooling per instance. At 100k users with moderate activity (~10 req/s peak), default Cloud Functions scaling handles the load without configuration.

### Firestore Design for Scale
- **User-scoped subcollections** (`/journals/{userId}/entries/`) eliminate cross-user query contention and allow Firestore to shard data automatically.
- **Cursor-based pagination** in `journal.repository.ts` avoids expensive offset scans — critical for large collections.
- **Batched writes** (`executeBatch`) keep write throughput high and reduce round-trips.
- **No N+1 reads**: repositories always fetch by direct document reference or bounded queries.

### AI Cost Control
- **LRU in-memory cache** in `llm.client.ts` and `sentiment.client.ts` deduplicates identical prompts within a function instance's lifetime, reducing OpenAI costs significantly for repeated entries.
- **Fallback chains**: LLM failures return degraded (not error) responses, keeping user experience intact.
- **Prompt length caps** (4000 chars for LLM, 2000 for sentiment) prevent runaway token costs.

### Rate Limiting
- **Token bucket per UID** in `rate_limit.middleware.ts` protects both the backend and AI APIs from abuse.
- Current implementation is per-instance (in-memory). For strict cross-instance limits at 100k+ users, replace with **Cloud Memorystore (Redis)** — just swap `consumeTokenInMemory` with a Redis EVAL script.

---

## What Changes at 1M Users

| Concern | Solution |
|---|---|
| Rate limiting | Redis (Memorystore) — distributed token buckets |
| LLM caching | Shared Redis cache (cross-instance dedup) |
| Background AI jobs | Move `analyzeEntry` to **Cloud Tasks / Pub/Sub** — return jobId immediately, poll or push via FCM |
| Firestore costs | Aggregate analytics with **Cloud Dataflow** or BigQuery exports |
| Cold starts | Set `minInstances: 5` on hot functions; use `--concurrency 80` (Cloud Run-backed functions) |
| Multi-region | Deploy to `us-central1 + europe-west1`; use Firebase Hosting rewrites to nearest region |
| Auth token revocation | Enable `checkRevoked: true` (already done) + short-lived tokens |

---

## Caching Strategy

```
Request → In-Memory LRU (per instance, hot path)
        → Redis / Memorystore (cross-instance, 1M+ users)
        → Firestore (source of truth)
```

Add Redis layer by wrapping `LLMClient.complete()` with a Redis GET/SET around the Firestore + LLM calls.

---

## Background Processing (Pub/Sub / Cloud Tasks)

For AI-heavy flows, decouple the HTTP response from AI processing:

1. HTTP function creates Firestore entry, publishes `journal.analyze` Pub/Sub message, returns `{ jobId }`.
2. A Pub/Sub-triggered Cloud Function runs sentiment + LLM analysis asynchronously.
3. Client polls `GET /journal/:id` or receives push via **Firebase Cloud Messaging** on completion.

This keeps HTTP latency under 200ms even with 15s LLM calls.

---

## Observability & Monitoring

- **Structured JSON logs** (Cloud Logging) — all logger calls emit JSON with severity, timestamp, userId.
- **Cloud Monitoring alerts**: set up on `functions/execution_count`, `functions/user_code_error_count`, and LLM latency custom metrics.
- **Error Reporting**: unhandled errors in `error.middleware.ts` are automatically captured by Cloud Error Reporting.
- **Distributed Tracing**: add `@google-cloud/trace-agent` for request-level traces across Firestore + AI calls.

---

## CI/CD Checklist

- [ ] `npm run lint` → ESLint enforced in `predeploy` hook
- [ ] `npm run test` → Jest unit tests gate all PRs
- [ ] `npm run build` → TypeScript strict compilation
- [ ] Firebase App Check enabled for all HTTPS functions
- [ ] Secret Manager for `LLM_API_KEY`, `SENTIMENT_API_KEY` (not `.env` in production)
- [ ] Firestore indexes (`firestore.indexes.json`) deployed alongside rules
- [ ] Emulator smoke tests in CI via `firebase emulators:exec`
- [ ] Function memory/timeout tuned: journal analyze → 512MB / 60s; scheduled jobs → 256MB / 540s

---

## Production Ops Checklist

- [ ] Set `GOOGLE_CLOUD_PROJECT` and enable VPC connector if using Redis
- [ ] Enable Cloud Armor WAF on Load Balancer if exposing functions publicly
- [ ] Set `minInstances` to avoid cold starts on critical paths
- [ ] Configure budget alerts for AI API spend
- [ ] Enable Firestore Point-in-Time Recovery (PITR)
- [ ] Review and tighten Firestore security rules before launch
