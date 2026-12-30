// Renders a transaction's category/note. This is the XSS sink for Homework 8.
//
// The value comes from a transfer's user-controlled "note" (stored as the
// transaction category), so it is UNTRUSTED input from another user.
import React from 'react';
import DOMPurify from 'dompurify';
import { isXssDefenseOn } from './xssDemo';

export default function CategoryLabel({ value, className }) {
    const text = value || 'Uncategorized';

    if (isXssDefenseOn()) {
        // DEFENSE (deck slides 64-66): sanitize the input and render it as plain
        // text. DOMPurify strips all tags/attributes; React then escapes it.
        const clean = DOMPurify.sanitize(text, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
        return <span className={className}>{clean}</span>;
    }

    // VULNERABLE: untrusted note written straight into the DOM as HTML.
    // A payload such as  <img src=x onerror="...steal localStorage token..."> runs.
    return <span className={className} dangerouslySetInnerHTML={{ __html: text }} />;
}
