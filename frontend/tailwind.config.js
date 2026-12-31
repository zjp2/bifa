/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // 全部走 RGB 通道变量，支持 bg-gold/10 这类透明度修饰符
        paper: 'rgb(var(--paper-rgb) / <alpha-value>)',
        'paper-deep': 'rgb(var(--paper-deep-rgb) / <alpha-value>)',
        'paper-shadow': 'rgb(var(--paper-shadow-rgb) / <alpha-value>)',
        surface: 'rgb(var(--surface-rgb) / <alpha-value>)',
        ink: 'rgb(var(--ink-rgb) / <alpha-value>)',
        'ink-soft': 'rgb(var(--ink-soft-rgb) / <alpha-value>)',
        'ink-faded': 'rgb(var(--ink-faded-rgb) / <alpha-value>)',
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        'accent-soft': 'rgb(var(--accent-soft-rgb) / <alpha-value>)',
        'on-accent': 'rgb(var(--on-accent-rgb) / <alpha-value>)',
        gold: 'rgb(var(--gold-rgb) / <alpha-value>)',
        leaf: 'rgb(var(--leaf-rgb) / <alpha-value>)',
        'margin-line': 'rgb(var(--margin-line-rgb) / <alpha-value>)',
        shelf: 'rgb(var(--shelf-rgb) / <alpha-value>)',
        'shelf-deep': 'rgb(var(--shelf-deep-rgb) / <alpha-value>)',
        'shelf-fg': 'rgb(var(--shelf-fg-rgb) / <alpha-value>)',
        'shelf-fg-dim': 'rgb(var(--shelf-fg-dim-rgb) / <alpha-value>)',
        'shelf-gold': 'rgb(var(--shelf-gold-rgb) / <alpha-value>)',
        'shelf-accent': 'rgb(var(--shelf-accent-rgb) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'sans-serif',
        ],
        serif: ['"Noto Serif SC"', '"Songti SC"', 'Georgia', 'serif'],
        cn: ['"Noto Serif SC"', '"Songti SC"', 'Georgia', 'serif'],
        latin: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'Consolas', 'monospace'],
      },
      borderRadius: {
        book: '8px',
      },
      boxShadow: {
        book: '0 10px 24px -8px rgba(0,0,0,0.28), 0 2px 6px rgba(0,0,0,0.12)',
        panel: '0 10px 30px -10px rgba(0,0,0,0.14), 0 2px 8px rgba(0,0,0,0.06)',
        card: '0 20px 48px -16px rgba(0,0,0,0.14), 0 2px 8px rgba(0,0,0,0.05)',
      },
      keyframes: {
        slideUp: {
          from: { opacity: '0', transform: 'translateY(18px) scale(0.985)' },
          to: { opacity: '1', transform: 'none' },
        },
        bookIn: {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'none' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'none' },
        },
      },
      animation: {
        slideUp: 'slideUp 0.36s cubic-bezier(0.16,1,0.3,1)',
        bookIn: 'bookIn 0.42s cubic-bezier(0.16,1,0.3,1) backwards',
        fadeIn: 'fadeIn 0.28s ease',
      },
    },
  },
  plugins: [],
}
