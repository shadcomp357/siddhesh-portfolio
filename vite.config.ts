import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative paths, so the build works at a domain root or in a sub-folder such as GitHub Pages.
export default defineConfig(({ isSsrBuild }) => ({
  base: './',
  plugins: [react()],
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200, copyPublicDir: !isSsrBuild },
}))
