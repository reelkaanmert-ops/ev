import { defineConfig } from 'vite';

export default defineConfig({
  base: '/ev/',
  test: { environment: 'jsdom' },
});
