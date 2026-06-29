/// <reference types="vitest" />
import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5295, host: true },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
