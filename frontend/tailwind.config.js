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
        serif: ['Spectral', 'Noto Serif SC', 'Georgia', 'serif'],
        cn: ['Noto Serif SC', 'serif'],
        brush: ['"Ma Shan Zheng"', 'serif'],
        latin: ['"Cormorant Garamond"', 'serif'],
        hand: ['Caveat', 'cursive'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'Consolas', 'monospace'],
      },
      borderRadius: {
        book: '2px',
      },
      boxShadow: {
        book: '4px 6px 16px rgba(0,0,0,0.3), 8px 10px 24px rgba(0,0,0,0.15)',
        panel: '0 6px 20px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.1)',
        card: '0 20px 50px rgba(60,40,20,0.15), inset 0 0 0 6px rgba(255,255,255,0.4)',
      },
      keyframes: {
        slideUp: {
          from: { opacity: '0', transform: 'translateY(30px) scale(0.97)' },
          to: { opacity: '1', transform: 'none' },
        },
        bookIn: {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'none' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'none' },
        },
      },
      animation: {
        slideUp: 'slideUp 0.55s cubic-bezier(0.16,1,0.3,1)',
        bookIn: 'bookIn 0.5s ease backwards',
        fadeIn: 'fadeIn 0.4s ease',
      },
    },
  },
  plugins: [],
}
