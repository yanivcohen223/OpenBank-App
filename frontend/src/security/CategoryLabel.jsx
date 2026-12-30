// Renders a transaction's category/note. This is the XSS sink for Homework 8.
//
// The value comes from a transfer's user-controlled "note" (stored as the
// transaction category), so it is UNTRUSTED input from another user.
//
// SAFE BY DEFAULT: in a normal run (VITE_SECURITY_DEMO not "true") this renders
// exactly like the original app did - plain, React-escaped text. The vulnerable
// (dangerouslySetInnerHTML) path can ONLY happen inside the demo build, and only
// while the demo's defense toggle is OFF. Nothing here weakens the real app in
// its default state.
import React from 'react';
import DOMPurify from 'dompurify';
import { SECURITY_DEMO, isXssDefenseOn } from './xssDemo';

export default function CategoryLabel({ value, className }) {
    const text = value || 'Uncategorized';

    // Normal run (no demo flag): behave exactly like the original app.
    if (!SECURITY_DEMO) {
        return <span className={className}>{text}</span>;
    }

    if (isXssDefenseOn()) {
        // DEFENSE (deck slides 64-66): sanitize the input and render it as plain
        // text. DOMPurify strips all tags/attributes; React then escapes it.
        const clean = DOMPurify.sanitize(text, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
        return <span className={className}>{clean}</span>;
    }

    // DEMO + defense OFF only. VULNERABLE: untrusted note written straight into
    // the DOM as HTML, so a payload like  <img src=x onerror="...steal token..."> runs.
    return <span className={className} dangerouslySetInnerHTML={{ __html: text }} />;
}
