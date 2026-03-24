// ./js/tw-theme.js
(() => {
  const themeCss = `
@theme {
  /* Colors - Backgrounds (Dark/Premium) */
  --color-surface-page: #0d0d0f;
  --color-surface-section-alt: #141416;
  --color-surface-card: #1a1a1e;
  --color-surface-hero: #0d0d0f;
  --color-surface-dark: #080808;

  /* Colors - Text */
  --color-text-primary: #f0ebe5;
  --color-text-secondary: rgba(240, 235, 229, 0.75);
  --color-text-muted: rgba(240, 235, 229, 0.5);
  --color-text-on-accent: #0d0d0f;

  /* Colors - Accent & Status (Logo-derived) */
  --color-accent-primary: #C07B3A;
  --color-accent-hover: #7A4A1E;
  --color-accent-highlight: #D4924F;
  --color-accent-subtle: rgba(192, 123, 58, 0.1);
  --color-status-success: #5bbd8a;
  --color-status-error: #e94b35;
  --color-white: #f0ebe5;

  /* Colors - Borders */
  --color-border-subtle: rgba(240, 235, 229, 0.08);
  --color-border-strong: rgba(240, 235, 229, 0.2);

  /* Typography */
  --font-display: 'Cormorant Garamond', serif;
  --font-body: 'Inter', sans-serif;

  /* Geometry */
  --radius-card: 18px;
  --radius-button: 14px;
  --radius-input: 14px;
  --radius-badge: 999px;

  /* Shadows (glow-on-dark) */
  --shadow-card: 0 4px 12px rgba(0, 0, 0, 0.3), 0 1px 3px rgba(0, 0, 0, 0.2);
  --shadow-nav: 0 2px 8px rgba(0, 0, 0, 0.4);
  --shadow-float: 0 8px 24px rgba(0, 0, 0, 0.4);
  --shadow-cta: 0 0 20px rgba(192, 123, 58, 0.35);
}
`;

  const style = document.createElement("style");
  style.type = "text/tailwindcss";
  style.textContent = themeCss;
  document.head.appendChild(style);
})();