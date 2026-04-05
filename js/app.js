// js/app.js
// SABÔOR Core Bootstrapper & Utilities
// Load order: app.js -> tw-theme.js -> mock-data.js -> others -> main.js

window.SABOR_DEBUG = false; // Set to true for development

window.AppLog = {
    info: (...args) => window.SABOR_DEBUG && console.log('[SABÔOR INFO]', ...args),
    warn: (...args) => window.SABOR_DEBUG && console.warn('[SABÔOR WARN]', ...args),
    error: (...args) => window.SABOR_DEBUG && console.error('[SABÔOR ERROR]', ...args)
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

window.SaborUI = (() => {
    const activeScrollLocks = new Set();

    function syncScrollLock() {
        const isLocked = activeScrollLocks.size > 0;
        document.documentElement.style.overflow = isLocked ? 'hidden' : '';
        document.body.style.overflow = isLocked ? 'hidden' : '';
    }

    return {
        announceLayerWillOpen(layer) {
            document.dispatchEvent(new CustomEvent('ui:layer-will-open', {
                detail: { layer }
            }));
        },
        lockScroll(key) {
            if (!key) return;
            activeScrollLocks.add(String(key));
            syncScrollLock();
        },
        unlockScroll(key) {
            if (!key) return;
            activeScrollLocks.delete(String(key));
            syncScrollLock();
        },
        isScrollLocked() {
            return activeScrollLocks.size > 0;
        },
        getActiveScrollLocks() {
            return Array.from(activeScrollLocks);
        }
    };
})();

window.AppLog.info('Core app.js initialized.');
