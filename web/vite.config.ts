import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const pages = process.env.PAGES === '1';

export default defineConfig({
  base: pages ? '/headway/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://127.0.0.1:8000' }
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
});
