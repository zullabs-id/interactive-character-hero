import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' so the build also works from a sub-path (e.g. GitHub Pages)
export default defineConfig({
  base: './',
  plugins: [react()],
})
