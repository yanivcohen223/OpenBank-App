/**
 * src/auth.js — authentication against the Spring backend.
 *
 * Responsibility: log in once with the configured credentials, cache the JWT
 * in memory, and hand it to callers. If the backend ever rejects the token
 * (expiry, restart, secret rotation), the poller calls invalidateToken() and
 * the next getToken() transparently re-authenticates.
 *
 * The monitor holds no long-lived secrets besides the login credentials from
 * .env — the token itself lives only in this module's memory.
 */
const axios = require('axios');
const config = require('../config');

// The cached JWT. `null` means "we need to log in (again)".
let cachedToken = null;

// Guard against a thundering herd: if several callers need a token at the
// same moment, they all await the same in-flight login instead of each
// firing their own POST /api/auth/login.
let loginInFlight = null;

/**
 * Returns a valid JWT, logging in first if we don't have one cached.
 */
async function getToken() {
  if (cachedToken) return cachedToken;

  if (!loginInFlight) {
    loginInFlight = login().finally(() => {
      loginInFlight = null;
    });
  }
  return loginInFlight;
}

/**
 * Forget the cached token. Called by the poller when Spring answers 401,
 * so the next getToken() performs a fresh login.
 */
function invalidateToken() {
  cachedToken = null;
}

/**
 * The actual login flow: POST /api/auth/login with { email, password }.
 * Spring's AuthResponse is { token, role, fullName } — the JWT is in `token`.
 */
async function login() {
  const url = `${config.springBaseUrl}/api/auth/login`;
  try {
    const res = await axios.post(
      url,
      { email: config.bankEmail, password: config.bankPassword },
      { timeout: 5000 }
    );

    const token = res.data && res.data.token;
    if (!token) {
      // The request succeeded but the body isn't what we expect — treat it
      // as an error rather than caching garbage.
      throw new Error('Login response did not contain a "token" field');
    }

    cachedToken = token;
    console.log(`[auth] Logged in to ${config.springBaseUrl} as ${config.bankEmail}`);
    return token;
  } catch (err) {
    // Normalize the error message; the caller (poller) decides what to do —
    // we never crash the process from here.
    const detail = err.response
      ? `HTTP ${err.response.status}`
      : err.message;
    throw new Error(`Login failed (${detail})`);
  }
}

module.exports = { getToken, invalidateToken };
