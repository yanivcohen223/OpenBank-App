/**
 * index.js — entry point.
 *
 * Responsibility: wire the pieces together. Starts (1) the background poller
 * that observes the banking API, and (2) a minimal Express status server so
 * an operator (or a probe) can check the monitor's own health. The Express
 * app exposes READ-ONLY introspection of the monitor itself — it has no
 * endpoint that touches the bank.
 */
const express = require('express');
const config = require('./config'); // loads and validates .env first
const poller = require('./src/poller');
const logger = require('./src/logger');

// --- Minimal status server ---

const app = express();
// No body parsers, no routers, no middleware stack: this service accepts no
// input, so the smallest possible surface is the safest one.

// GET /status → JSON snapshot: uptime, poll counters, last error, alert count.
app.get('/status', (req, res) => {
  res.json({
    service: 'fraud-monitor',
    mode: 'read-only observer',
    watching: `${config.springBaseUrl}/api/transactions/history`,
    alertLog: logger.LOG_FILE,
    ...poller.getStats(),
  });
});

// Anything else is a 404 — explicitly: there is nothing else to expose.
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// app.listen binds the HTTP server; the callback runs once the port is open.
app.listen(config.statusPort, () => {
  console.log(`[index] Status server on http://localhost:${config.statusPort}/status`);
});

// --- Background poller ---
// Started after the server so a failed bind (port in use) fails loudly
// before we begin observing.
poller.startPolling();
