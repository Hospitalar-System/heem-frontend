/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      screens: {
        // Painel de TV (Epic 31): grade de 24 colunas em 1536 x 900 ou mais; abaixo, 2 colunas (>=1024) ou 1 coluna.
        dash: { raw: '(min-width: 1536px) and (min-height: 900px)' },
      },
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-hi': 'var(--surface-hi)',
        'bg-brand': 'var(--bg-brand)',
        'bg-login': 'var(--bg-login)',
        border: 'var(--border)',
        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted': 'var(--text-muted)',
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          soft: 'var(--primary-soft)',
        },
        danger: 'var(--danger)',
        warning: 'var(--warning)',
        'severity-medium': 'var(--severity-medium)',
        info: 'var(--info)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '8px',
        lg: '8px',
      },
    },
  },
  plugins: [],
}
