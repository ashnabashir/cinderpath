/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'ember-coral': '#E95F4D',
        'ember-coral-dark': '#D44935',
        'mint-accent': '#5FE9A0',
        'ink': '#0F1419',
        'surface-base': '#1A1F27',
        'surface-elevated': '#252B35',
        'surface-hover': '#2F3741',
        'border': '#3A4149',
        'text-primary': '#E6EDF3',
        'text-secondary': '#9BA3AD',
        'text-tertiary': '#6B7280',
      },
    },
  },
  plugins: [],
};
