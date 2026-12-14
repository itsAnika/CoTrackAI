import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Dev: forward API calls to the Express backend (same origin → httpOnly session cookie works)
    proxy: { '/api': 'http://localhost:5000' },
  },
  preview: {
    proxy: { '/api': 'http://localhost:5000' },
  },
})
