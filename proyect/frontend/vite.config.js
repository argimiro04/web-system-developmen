import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.js',
    // Los tests de páginas usan los mocks del cliente de API (REQ-FE-09)
    env: { VITE_USE_MOCKS: 'true', VITE_API_URL: 'http://localhost:3000/api' },
  },
})
