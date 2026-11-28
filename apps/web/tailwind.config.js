/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Pixel-art design tokens. Single source of truth for the UI palette.
        px: {
          void: '#050B1B',
          map: '#10265A',
          navy: '#173C78',
          blue: '#247DD8',
          cyan: '#49C7F2',
          ice: '#8BE5F5',
          green: '#58B77B',
          mint: '#9AD5A3',
          red: '#F04E49',
          coral: '#FFC4BE',
          orange: '#FFAC43',
          cream: '#FFF1CF',
          ink: '#171914',
          // Supporting shades derived from the palette.
          panel: '#0E1E46',
          panelAlt: '#143067',
          dim: '#6E8FC4',
        },
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        arcade: ['"Pixelify Sans"', '"Press Start 2P"', 'monospace'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'pixel-blink': 'pixelBlink 1.2s steps(2, end) infinite',
        'pixel-pop': 'pixelPop 320ms steps(4, end) 1',
        'pixel-drop': 'pixelDrop 260ms steps(4, end) 1',
        'pixel-slide': 'pixelSlide 240ms steps(4, end) 1',
        'pixel-ring': 'pixelRing 1.6s steps(6, end) infinite',
      },
      keyframes: {
        pixelBlink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.15' },
        },
        pixelPop: {
          '0%': { transform: 'scale(0.4)' },
          '60%': { transform: 'scale(1.2)' },
          '100%': { transform: 'scale(1)' },
        },
        pixelDrop: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        pixelSlide: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        pixelRing: {
          '0%': { transform: 'scale(0.7)', opacity: '0.9' },
          '100%': { transform: 'scale(1.9)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
};
