/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#D4726A',
          light: '#E8A09A',
          dark: '#B85A53',
          bg: '#FFF0ED',
        },
        warm: {
          bg: '#FAF6F3',
          surface: '#FFFFFF',
          text: '#2D2424',
          'text-secondary': '#8C7B7B',
          'text-hint': '#B8AAAA',
          border: '#E8DDD8',
          divider: '#F0E8E4',
        },
        success: '#7EBF8E',
        warning: '#E8B86D',
        error: '#D46A6A',
        bubble: {
          character: '#FFF5F0',
          'character-border': '#F5E0D8',
          user: '#D4726A',
        },
        accent: {
          niannian: '#F4A4B8',
          lingshuang: '#8B7EB8',
          xiaorou: '#A8C4A0',
        },
      },
      fontFamily: {
        heading: ['"Noto Serif SC"', '"Source Han Serif SC"', 'STSong', 'serif'],
        body: ['"Noto Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', 'sans-serif'],
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '14px',
        xl: '18px',
      },
      boxShadow: {
        sm: '0 1px 2px rgba(45, 36, 36, 0.05)',
        md: '0 2px 8px rgba(45, 36, 36, 0.08)',
        lg: '0 4px 16px rgba(45, 36, 36, 0.1)',
        card: '0 2px 12px rgba(45, 36, 36, 0.06)',
      },
    },
  },
  plugins: [],
};
