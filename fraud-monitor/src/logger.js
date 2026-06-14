/**
 * src/logger.js — alert persistence and console reporting.
 *
 * Responsibility: every flagged transaction is appended to fraud-alerts.log
 * as ONE structured JSON line (easy to grep, tail, or ship to a SIEM later),
 * and a human-readable summary is printed to the console. Writing failures
 * are reported but never crash the monitor.
 */
const fs = require('fs');
const path = require('path');

// The log lives next to the service, not in the banking app's tree.
const LOG_FILE = path.join(__dirname, '..', 'fraud-alerts.log');

/**
 * Persist one alert. `tx` is the offending transaction, `alert` is the
 * { rule, reason, details } object produced by a fraud rule.
 */
async function logAlert(tx, alert) {
  const entry = {
    detectedAt: new Date().toISOString(), // when the MONITOR flagged it
    transactionId: tx.id,
    transactionTimestamp: tx.timestamp, // when the BANK recorded it
    rule: alert.rule,
    reason: alert.reason,
    sender: tx.senderAccountNumber,
    receiver: tx.receiverAccountNumber,
    amount: tx.amount,
    type: tx.type,
    details: alert.details,
  };

  try {
    // appendFile is atomic enough for single-process line-oriented logging.
    await fs.promises.appendFile(LOG_FILE, JSON.stringify(entry) + '\n');
  } catch (err) {
    console.error(`[logger] Could not write to ${LOG_FILE}: ${err.message}`);
  }

  // Readable one-liner so a human watching the console sees alerts live.
  console.warn(
    `🚨 [${alert.rule}] tx#${tx.id} ${tx.type} ${tx.amount} from ${tx.senderAccountNumber} → ${tx.receiverAccountNumber} — ${alert.reason}`
  );
}

module.exports = { logAlert, LOG_FILE };
