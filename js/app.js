// js/app.js
// SABÔR Core Bootstrapper & Utilities
// Load order: app.js -> tw-theme.js -> mock-data.js -> others -> main.js

window.SABOR_DEBUG = false; // Set to true for development

window.AppLog = {
    info: (...args) => window.SABOR_DEBUG && console.log('[SABÔR INFO]', ...args),
    warn: (...args) => window.SABOR_DEBUG && console.warn('[SABÔR WARN]', ...args),
    error: (...args) => window.SABOR_DEBUG && console.error('[SABÔR ERROR]', ...args)
};

// Global Error Boundary for raw exceptions
window.addEventListener('error', (e) => {
    window.AppLog.error('Unhandled Exception:', e.message, 'at', e.filename, 'line', e.lineno);
});

// Utility to safely access DOM elements
window.safeQS = (selector, context = document) => {
    try {
        const el = context.querySelector(selector);
        if (!el) window.AppLog.warn(`Element not found: ${selector}`);
        return el;
    } catch (err) {
        window.AppLog.error(`Invalid selector: ${selector}`, err);
        return null;
    }
};

window.AppLog.info('Core app.js initialized.');
