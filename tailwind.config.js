/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts,scss}'],
  theme: {
    extend: {
      colors: {
        'shop-bg':        'var(--shop-bg)',
        'shop-surface':   'var(--shop-surface)',
        'shop-surface-2': 'var(--shop-surface-2)',
        'shop-stone':     'var(--shop-stone)',
        'shop-line':      'var(--shop-line)',
        'shop-ink':       'var(--shop-ink)',
        'shop-muted':     'var(--shop-muted)',
        'shop-tuf':       'var(--shop-tuf)',
        'shop-tuf-dark':  'var(--shop-tuf-dark)',
        'shop-on-tuf':    'var(--shop-on-tuf)',
        'shop-ok':        'var(--shop-ok)',
        'shop-ok-bg':     'var(--shop-ok-bg)',
        'shop-mto-bg':    'var(--shop-mto-bg)',
      },
      fontFamily: {
        'shop-display': ['"Noto Serif Armenian"', '"Noto Serif Display"', '"Noto Serif"', 'serif'],
        'shop-ui':      ['"Noto Sans Armenian"', '"Inter Tight"', '"Noto Sans"', 'sans-serif'],
      },
      maxWidth: {
        'shop': '1280px',
      },
      spacing: {
        'shop-px': '32px',
      },
    },
  },
  plugins: [],
};
