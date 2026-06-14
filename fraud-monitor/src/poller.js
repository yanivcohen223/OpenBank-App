/**
 * src/poller.js — the heart of the monitor.
 *
 * Responsibility: every N seconds, pull the transaction feed from Spring
 * (GET /api/transactions/history with the cached JWT), figure out which
 * transactions are NEW, run the fraud rules on each, and hand alerts to the
 * logger. All state (seen IDs, per-sender history) is in memory — this
 * service is an observer, it owns no durable data of its own besides the
 * alert log.
 *
 * Resilience contract: a failed poll (Spring down, network blip, 401) is
 * logged and retried on the next tick. The loop never throws out and the
 * process never crashes because the bank is unreachable.
 */
const axios = require('axios');
const config = require('../config');
const auth = require('./auth');
const rules = require('./fraudRules');
const logger = require('./logger');

// --- In-memory state ---

// IDs of transactions already analyzed, so each one is processed exactly once.
const seenIds = new Set();

// Per-sender recent history used by the velocity and deviation rules:
// Map<senderAccountNumber, Array<{ id, amount, timestampMs }>>
const historyBySender = new Map();
const HISTORY_LIMIT = 100; // keep memory bounded per sender

// Stats surfaced by the /status endpoint in index.js.
const stats = {
  startedAt: new Date().toISOString(),
  pollCount: 0,
  lastPollAt: null,
  lastPollOk: null,
  lastError: null,
  transactionsSeen: 0,
  alertsRaised: 0,
  baselined: false,
};

// The very first successful poll is treated as BASELINE: the feed returns up
// to 30 days of history, and flooding the alert log with old transactions on
// every restart would be noise, not detection. We seed the seen-set and the
// per-sender averages from it, then only ALERT on transactions that appear
// after startup.
let baselineDone = false;

/**
 * Fetch the transaction feed. On a 401 (expired/rotated JWT) we invalidate
 * the cached token, re-authenticate, and retry exactly once — any further
 * failure bubbles up to the poll loop's catch.
 */
async function fetchTransactions() {
  const url = `${config.springBaseUrl}/api/transactions/history`;

  const doGet = async () => {
    const token = await auth.getToken();
    const res = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` }, // standard JWT bearer scheme
      timeout: 5000,
    });
    return res.data;
  };

  try {
    return await doGet();
  } catch (err) {
    if (err.response && err.response.status === 401) {
      console.warn('[poller] Got 401 — token expired or rotated, re-authenticating…');
      auth.invalidateToken();
      return doGet(); // one retry with a fresh login
    }
    throw err;
  }
}

/**
 * Record a transaction into its sender's rolling history (used as the
 * baseline for the velocity and deviation rules of LATER transactions).
 */
function remember(tx) {
  const sender = tx.senderAccountNumber;
  if (!historyBySender.has(sender)) historyBySender.set(sender, []);
  const list = historyBySender.get(sender);
  list.push({
    id: tx.id,
    amount: Number(tx.amount) || 0,
    timestampMs: rules.parseLocalDateTime(tx.timestamp),
  });
  if (list.length > HISTORY_LIMIT) list.shift(); // drop the oldest
}

/**
 * Analyze one new transaction: run all rules against the sender's PRIOR
 * history, log any alerts, then add the transaction to that history.
 */
async function analyze(tx) {
  const senderHistory = historyBySender.get(tx.senderAccountNumber) || [];
  const alerts = rules.evaluate(tx, senderHistory, config);
  for (const alert of alerts) {
    stats.alertsRaised += 1;
    await logger.logAlert(tx, alert);
  }
  remember(tx);
}

/**
 * One poll cycle: fetch, diff against seen IDs, analyze the new ones.
 */
async function pollOnce() {
  stats.pollCount += 1;
  stats.lastPollAt = new Date().toISOString();

  const transactions = await fetchTransactions();
  if (!Array.isArray(transactions)) {
    throw new Error('Unexpected response shape from /api/transactions/history');
  }

  // The endpoint returns newest-first; we process oldest-first so that
  // history-based rules see events in chronological order.
  const ordered = [...transactions].reverse();
  const fresh = ordered.filter((tx) => tx && tx.id != null && !seenIds.has(tx.id));

  for (const tx of fresh) {
    seenIds.add(tx.id);
    stats.transactionsSeen += 1;

    if (!baselineDone) {
      // First poll: learn, don't alert (see baseline note above).
      remember(tx);
    } else {
      await analyze(tx);
    }
  }

  if (!baselineDone) {
    baselineDone = true;
    stats.baselined = true;
    console.log(
      `[poller] Baseline complete: ${fresh.length} historical transaction(s) learned. Now watching for new activity…`
    );
  } else if (fresh.length > 0) {
    console.log(`[poller] Analyzed ${fresh.length} new transaction(s).`);
  }

  stats.lastPollOk = true;
  stats.lastError = null;
}

/**
 * Start the polling loop. A recursive setTimeout (rather than setInterval)
 * guarantees cycles never overlap: the next tick is only scheduled after the
 * current one fully finishes, even if Spring responds slowly.
 */
function startPolling() {
  const tick = async () => {
    try {
      await pollOnce();
    } catch (err) {
      // Spring being down is an expected condition for a monitor, not a
      // crash: record it, say so once per tick, and try again next tick.
      stats.lastPollOk = false;
      stats.lastError = err.message;
      console.error(`[poller] Poll failed: ${err.message} — retrying in ${config.pollIntervalMs / 1000}s`);
    } finally {
      setTimeout(tick, config.pollIntervalMs);
    }
  };

  console.log(
    `[poller] Polling ${config.springBaseUrl}/api/transactions/history every ${config.pollIntervalMs / 1000}s`
  );
  tick();
}

/** Snapshot of runtime stats for the /status endpoint. */
function getStats() {
  return {
    ...stats,
    uptimeSeconds: Math.round(process.uptime()),
    sendersTracked: historyBySender.size,
  };
}

module.exports = { startPolling, getStats };
