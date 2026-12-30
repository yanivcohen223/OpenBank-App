import './index.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { applyCspIfDefenseOn } from './security/xssDemo'

// HW8 security demo: when the XSS defense is enabled, install the CSP meta tag
// before anything renders. No-op in a normal run (VITE_SECURITY_DEMO unset).
applyCspIfDefenseOn()

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
)
