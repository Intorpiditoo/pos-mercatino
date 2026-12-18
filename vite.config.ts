import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// BASE_PATH serve per GitHub Pages (es. "/pos-mercatino/"); in locale resta "/".
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
