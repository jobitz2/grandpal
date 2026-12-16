import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves the site at /grandpal/
  base: process.env.GITHUB_PAGES ? '/grandpal/' : '/',
})
