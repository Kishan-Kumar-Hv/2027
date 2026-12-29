/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        canvas: '#FAF9F6',
        ink: '#1F2421',
        muted: '#6B6F6C',
        line: '#E8E6E1',
      },
      boxShadow: {
        card: '0 1px 2px rgba(31,36,33,0.04), 0 4px 14px rgba(31,36,33,0.03)',
        lift: '0 4px 16px rgba(31,36,33,0.08)',
      },
    },
  },
  plugins: [],
};
