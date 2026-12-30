import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// GitHub Pages serves the site under /SeoulAura/. The router reads the same value from
// import.meta.env.BASE_URL, so this is the single place the base path is written.
export default defineConfig({
  base: '/SeoulAura/',
  define: { __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()) },
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    include: ['tests/{unit,component}/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/domain/**', 'src/data/**'],
      exclude: ['src/domain/quiz/**', '**/*.json', '**/types.ts'],
      thresholds: {
        'src/domain/**': { branches: 100 },
      },
    },
  },
});
