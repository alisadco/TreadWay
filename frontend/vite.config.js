/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'node:path'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8080' } },
  test: {
    coverage: {
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/stories/**', 'src/test/**', 'src/main.jsx', '**/*.stories.*', '**/*.test.*'],
      reporter: ['text', 'html'],
    },
    projects: [
      { extends: true, test: { name: 'unit', environment: 'jsdom', testTimeout: 30000, include: ['src/**/*.test.{js,jsx}'] } },
      {
        extends: true,
        plugins: [
          storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})