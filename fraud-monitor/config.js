/**
 * config.js — single source of truth for all configuration.
 *
 * Reads everything from .env (via dotenv) so no URL, credential or threshold
 * is ever hardcoded. Every other module imports this object instead of
 * touching process.env directly, which keeps configuration concerns in one
 * place and makes the rest of the code trivially testable.
 */
require('dotenv').config();

// Small helpers: read an env var, fall back to a default, and coerce numbers
// with validation so a typo in .env fails fast at startup instead of
// producing NaN-driven behavior at runtime.
function str(name, fallback) {
  const v = process.env[name];
  return v !== undefined && v !== '' ? v : fallback;
}

function num(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (Number.isNaN(n)) {
    throw new Error(`Config error: ${name}="${raw}" is not a number`);
  }
  return n;
}

const config = {
  // Where the Spring Boot backend lives (the monitor's only data source)
  springBaseUrl: str('SPRING_BASE_URL', 'http://localhost:9090'),

  // Credentials for the regular bank user the monitor observes.
  // No defaults on purpose: secrets must come from the environment.
  bankEmail: str('BANK_EMAIL', undefined),
  bankPassword: str('BANK_PASSWORD', undefined),

  // Polling cadence and the monitor's own status port
  pollIntervalMs: num('POLL_INTERVAL_SECONDS', 10) * 1000,
  statusPort: num('STATUS_PORT', 4000),

  // Fraud rule thresholds (see .env.example for what each one means)
  highAmountThreshold: num('HIGH_AMOUNT_THRESHOLD', 5000),
  velocityMaxTx: num('VELOCITY_MAX_TX', 3),
  velocityWindowMs: num('VELOCITY_WINDOW_SECONDS', 60) * 1000,
  deviationMultiplier: num('DEVIATION_MULTIPLIER', 3),
  deviationMinSamples: num('DEVIATION_MIN_SAMPLES', 3),
};

// Fail fast if the only true secrets are missing — better than a cryptic
// 401 loop at runtime.
if (!config.bankEmail || !config.bankPassword) {
  throw new Error(
    'Config error: BANK_EMAIL and BANK_PASSWORD must be set in .env (see .env.example)'
  );
}

module.exports = config;
