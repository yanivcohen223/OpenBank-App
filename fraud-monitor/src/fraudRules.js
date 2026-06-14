/**
 * src/fraudRules.js — the detection rules.
 *
 * Every rule is a pure function: it takes a transaction (plus, where needed,
 * that sender's recent history and the thresholds) and returns either an
 * alert object { rule, reason, details } or null. No I/O, no shared state —
 * which makes each rule independently unit-testable and the whole module
 * safe to reason about.
 */

/**
 * Parse Spring's LocalDateTime strings into epoch milliseconds.
 *
 * Jackson serializes LocalDateTime WITHOUT a timezone designator, e.g.
 * "2026-06-11T14:32:05.123456". We must NOT hand that to Date.parse and
 * hope: the fractional part can carry up to 9 digits (nanoseconds), which
 * the ISO grammar doesn't cover, so behavior would depend on engine
 * quirks. Instead we split the fields ourselves and build the Date with
 * the multi-argument constructor, which is defined to use LOCAL time —
 * correct here because monitor and bank run on the same host/clock.
 */
function parseLocalDateTime(ts) {
  if (typeof ts !== 'string') return null;
  const m = ts.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d+))?$/
  );
  if (!m) return null;
  const [, year, month, day, hour, minute, second, frac] = m;
  // Nanosecond fractions: keep only the first 3 digits (milliseconds).
  const ms = frac ? Number(frac.slice(0, 3).padEnd(3, '0')) : 0;
  return new Date(
    Number(year),
    Number(month) - 1, // JS months are 0-based
    Number(day),
    Number(hour),
    Number(minute),
    Number(second || 0),
    ms
  ).getTime();
}

/**
 * Rule A — absolute high amount.
 * Flags any transaction whose amount exceeds the configured threshold.
 */
function highAmount(tx, config) {
  const amount = Number(tx.amount);
  if (Number.isNaN(amount)) return null;
  if (amount > config.highAmountThreshold) {
    return {
      rule: 'HIGH_AMOUNT',
      reason: `Amount ${amount} exceeds threshold ${config.highAmountThreshold}`,
      details: { amount, threshold: config.highAmountThreshold },
    };
  }
  return null;
}

/**
 * Rule B — velocity (rapid-fire transactions).
 * Flags when the same sender has more than N transactions inside the sliding
 * time window ending at this transaction's timestamp. `senderHistory` is the
 * sender's PRIOR transactions as [{ id, amount, timestampMs }].
 */
function velocity(tx, senderHistory, config) {
  const txTime = parseLocalDateTime(tx.timestamp);
  if (txTime === null) return null; // unparseable timestamp → can't judge velocity

  const windowStart = txTime - config.velocityWindowMs;
  const recentCount = senderHistory.filter(
    (h) => h.timestampMs !== null && h.timestampMs >= windowStart && h.timestampMs <= txTime
  ).length;

  // +1 counts the current transaction itself.
  if (recentCount + 1 > config.velocityMaxTx) {
    return {
      rule: 'VELOCITY',
      reason: `${recentCount + 1} transactions from ${tx.senderAccountNumber} within ${config.velocityWindowMs / 1000}s (max ${config.velocityMaxTx})`,
      details: {
        sender: tx.senderAccountNumber,
        countInWindow: recentCount + 1,
        windowSeconds: config.velocityWindowMs / 1000,
        max: config.velocityMaxTx,
      },
    };
  }
  return null;
}

/**
 * Rule C — deviation from the sender's own baseline.
 * Flags a TRANSFER abnormally large versus that sender's recent average.
 * Only activates once we have a minimum sample size, so a brand-new sender
 * doesn't get flagged on their first few transfers.
 */
function abnormalVsAverage(tx, senderHistory, config) {
  if (tx.type !== 'TRANSFER') return null;
  if (senderHistory.length < config.deviationMinSamples) return null;

  const amount = Number(tx.amount);
  if (Number.isNaN(amount)) return null;

  const sum = senderHistory.reduce((acc, h) => acc + h.amount, 0);
  const average = sum / senderHistory.length;
  if (average <= 0) return null;

  if (amount > average * config.deviationMultiplier) {
    return {
      rule: 'ABNORMAL_VS_AVERAGE',
      reason: `Transfer of ${amount} is ${(amount / average).toFixed(1)}x the sender's recent average of ${average.toFixed(2)}`,
      details: {
        sender: tx.senderAccountNumber,
        amount,
        recentAverage: Number(average.toFixed(2)),
        multiplierThreshold: config.deviationMultiplier,
        sampleSize: senderHistory.length,
      },
    };
  }
  return null;
}

/**
 * Run every rule against one transaction and return all alerts it raised
 * (empty array when the transaction looks clean).
 */
function evaluate(tx, senderHistory, config) {
  return [
    highAmount(tx, config),
    velocity(tx, senderHistory, config),
    abnormalVsAverage(tx, senderHistory, config),
  ].filter((alert) => alert !== null);
}

module.exports = {
  parseLocalDateTime,
  highAmount,
  velocity,
  abnormalVsAverage,
  evaluate,
};
