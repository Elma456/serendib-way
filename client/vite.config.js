import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // used by `npm test`
  test: {
    environment: 'jsdom',
    setupFiles: './test/setup.js',
    // tests must not depend on the address in .env
    env: { VITE_API_URL: '/api' },
  },
})
