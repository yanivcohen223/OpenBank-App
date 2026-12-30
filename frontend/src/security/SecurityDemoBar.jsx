// Floating control for the Homework 8 security demo. Only mounted when
// VITE_SECURITY_DEMO=true. Lets you flip the XSS defense on/off during a single
// video take; reloading applies the CSP + safe-render path cleanly.
import React, { useState } from 'react';
import { isXssDefenseOn, setXssDefense } from './xssDemo';

export default function SecurityDemoBar() {
    const [on, setOn] = useState(isXssDefenseOn());

    const toggle = () => {
        const next = !on;
        setXssDefense(next);
        setOn(next);
        window.location.reload(); // re-render history + (de)apply CSP
    };

    return (
        <div style={{
            position: 'fixed', bottom: 16, right: 16, zIndex: 99999,
            background: '#111827', color: '#fff', padding: '10px 14px',
            borderRadius: 12, fontFamily: 'system-ui, sans-serif', fontSize: 13,
            boxShadow: '0 6px 24px rgba(0,0,0,.35)', maxWidth: 260,
        }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>HW8 - XSS defense</div>
            <div style={{ marginBottom: 8 }}>
                Status:{' '}
                <b style={{ color: on ? '#34d399' : '#f87171' }}>{on ? 'ON (safe)' : 'OFF (vulnerable)'}</b>
            </div>
            <button onClick={toggle} style={{
                background: on ? '#f87171' : '#34d399', color: '#111', border: 'none',
                padding: '7px 10px', borderRadius: 8, cursor: 'pointer', fontWeight: 700, width: '100%',
            }}>
                {on ? 'Disable defenses' : 'Enable defenses'}
            </button>
            <div style={{ marginTop: 6, opacity: .7, fontSize: 11 }}>
                sanitize + escape + CSP
            </div>
        </div>
    );
}
