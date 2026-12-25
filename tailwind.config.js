/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#09090E',
        surface: { DEFAULT: '#111118', raised: '#1C1C28' },
        gym: { border: '#2A2A3A' },
        charge: {
          DEFAULT: '#39FF14',
          dim: 'rgba(57,255,20,0.12)',
          glow: 'rgba(57,255,20,0.3)',
        },
        snow: '#F0F0FF',
        muted: '#7070A0',
        alert: '#FF4A4A',
        warm: '#FFB347',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        'charge': '0 0 20px rgba(57,255,20,0.25)',
        'charge-sm': '0 0 10px rgba(57,255,20,0.2)',
      }
    },
  },
  plugins: [],
}
