/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        wbn: {
          navy: '#0B1120',
          ink: '#0B1120',
          paper: '#F7F5F0',
          paperAlt: '#EFECE4',
          blue: '#1E3A8A',
          cobalt: '#1D4ED8',
          crimson: '#C81E1E',
          slate: '#57534E',
          grayLight: '#F1F5F9',
          bg: '#F7F5F0',
          red: '#C81E1E',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        editorial: ['"Newsreader"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
