// Security Homework 8 - XSS demo switch (lecture deck sec_N4, slides 88-89, 63-70).
//
// OpenBank stores a transfer's free-text "note" as the transaction's category
// and shows it in the recipient's history. That means an attacker who sends the
// victim a transfer can plant arbitrary text in a page the victim later views -
// a classic STORED XSS vector, IF the app renders that text unsafely.
//
// This module is the single switch the demo flips:
//   * defense OFF (default) -> the note is written to the DOM with
//     dangerouslySetInnerHTML, so an <img onerror=...> payload runs and can
//     read the JWT from localStorage and ship it to the attacker server.
//   * defense ON             -> the note is sanitized (DOMPurify) and rendered
//     as text (React auto-escaping), and a Content-Security-Policy meta tag is
//     installed - the "Encode on output / Sanitize / CSP" defenses from the deck.
//
// The whole demo UI only appears when VITE_SECURITY_DEMO=true, so it never
// shows up in a normal run of the app.

export const SECURITY_DEMO = import.meta.env.VITE_SECURITY_DEMO === 'true';

const KEY = 'ob_xss_defense';

export function isXssDefenseOn() {
    return localStorage.getItem(KEY) === 'on';
}

export function setXssDefense(on) {
    localStorage.setItem(KEY, on ? 'on' : 'off');
}

// Install a CSP that blocks inline event handlers / inline scripts (so the
// injected <img onerror=...> cannot execute) as a defense-in-depth layer.
// Called from main.jsx BEFORE React renders, so it is in force when the
// vulnerable markup would otherwise run.
export function applyCspIfDefenseOn() {
    if (!SECURITY_DEMO) return;
    if (isXssDefenseOn() && !document.getElementById('ob-demo-csp')) {
        const meta = document.createElement('meta');
        meta.id = 'ob-demo-csp';
        meta.httpEquiv = 'Content-Security-Policy';
        // No 'unsafe-inline' => inline handlers like onerror are refused.
        meta.content = "script-src 'self'; object-src 'none'; base-uri 'self'";
        document.head.appendChild(meta);
    }
}
