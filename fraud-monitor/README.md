# Fraud Monitor

A standalone, **read-only** Node.js microservice that observes transactions from the
Spring Boot banking backend and flags suspicious activity. It lives next to the
banking app but is fully decoupled from it: separate process, separate dependencies,
no shared code, **no database access**.

## What it does

Every N seconds the monitor authenticates against the bank's public REST API
(exactly like a normal client), pulls the transaction feed, and runs each *new*
transaction through three fraud rules:

| Rule | Trigger |
|---|---|
| `HIGH_AMOUNT` | Amount exceeds a configurable absolute threshold |
| `VELOCITY` | More than N transactions from the same sender inside a short sliding window |
| `ABNORMAL_VS_AVERAGE` | A single transfer far larger than that sender's recent average |

Flagged transactions are appended to **`fraud-alerts.log`** as structured JSON lines
(one per alert) and echoed to the console as readable summaries. A minimal status
server exposes the monitor's own health at `GET /status`.

## Design: unidirectional, read-only observation

The architecture mirrors a unidirectional security gateway (data-diode pattern):

- **Data flows one way** — out of the banking system, into the monitor. The monitor
  calls only `POST /api/auth/login` and `GET /api/transactions/history`. It has no
  code path that writes to the bank, and it never connects to the bank's PostgreSQL.
- **Least-privilege access** — it authenticates as a *regular seeded user*, not an
  admin. Consequently it sees exactly what that user is allowed to see:
  `GET /api/transactions/history` returns only that user's **own outgoing TRANSFERs
  from the last 30 days**. That scope is intentionally narrow: the monitor demands
  no new endpoints, no elevated role, and no schema access. Bank-wide coverage would
  require a read-only admin feed on the Spring side and is explicitly out of scope.
  One observed backend quirk: when the user owns several accounts, `/history` picks
  the "first" one without an explicit sort order, so *which* account is being watched
  can change between requests. The monitor tolerates this (an empty or switched feed
  is just a quiet poll), but for deterministic demos send the test transfer from the
  account that currently appears as sender in `/history`.
- **Failure isolation** — if the bank is down, the monitor logs the failure and keeps
  retrying; if the monitor dies, the bank doesn't notice. Neither can corrupt the other.

## Layout

```
fraud-monitor/
├── index.js           # entry point: status server + starts the poller
├── config.js          # all configuration from .env (no hardcoded secrets)
├── src/
│   ├── auth.js        # login, JWT caching, re-auth on 401
│   ├── poller.js      # poll loop, new-transaction detection, in-memory history
│   ├── fraudRules.js  # pure rule functions (unit-testable, no I/O)
│   └── logger.js      # JSON-lines alert log + console summaries
├── .env.example       # template for required configuration
└── fraud-alerts.log   # created at runtime (git-ignored)
```

## How to run

Prerequisites: Node.js 18+, and the Spring backend running on port 9090
(with its PostgreSQL up).

```bash
cd fraud-monitor
npm install
cp .env.example .env    # defaults match the seeded dev user; edit if needed
npm start
```

You should see:

```
[index] Status server on http://localhost:4000/status
[poller] Polling http://localhost:9090/api/transactions/history every 10s
[auth] Logged in to http://localhost:9090 as user@bank.com
[poller] Baseline complete: 12 historical transaction(s) learned. Now watching for new activity…
```

**Baseline behavior:** the first successful poll learns existing history (it seeds
the per-sender averages and the seen-ID set) but does **not** alert on it — otherwise
every restart would re-flag up to 30 days of old transactions. Detection starts from
the second poll onward, so start the monitor *before* making the transactions you
want it to judge.

## Triggering a test alert

1. Start the backend, then the monitor, and wait for the "Baseline complete" line.
2. In the banking app (UI at `localhost:5173`, or via the API), log in as
   `user@bank.com` and make a transfer **larger than `HIGH_AMOUNT_THRESHOLD`**
   (default 5000) to any other account.
3. Within one poll interval (default 10 s) the console prints:

   ```
   🚨 [HIGH_AMOUNT] tx#42 TRANSFER 7500 from IL...001 → IL...002 — Amount 7500 exceeds threshold 5000
   ```

4. Inspect the structured log:

   ```bash
   tail -f fraud-alerts.log
   ```

   Each line is a self-contained JSON object: detection time, transaction id and
   timestamp, the rule that fired, sender/receiver, amount, and rule-specific details.

To exercise the other rules: make 4 quick small transfers within a minute
(`VELOCITY`), or — after a few modest transfers have built up an average — one
transfer more than 3× that average (`ABNORMAL_VS_AVERAGE`).

Monitor health at any time: `curl http://localhost:4000/status`.

## Configuration

All knobs live in `.env` (see `.env.example` for documentation of each):
Spring base URL, monitor credentials, poll interval, status port, and the three
rule thresholds. No secrets are committed; `.env` is git-ignored.

## A note on timestamps

Spring serializes `LocalDateTime` without a timezone (e.g. `2026-06-11T14:32:05`).
The monitor parses these fields manually (`src/fraudRules.js → parseLocalDateTime`)
and interprets them in the **local** timezone, which is correct as long as the
monitor and the bank share a clock (same host in dev). The velocity rule's sliding
window is computed from these parsed values, not from `Date.parse` guesswork.
