import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so the build works under github.io/PORTFOLIO/ and on any other host.
export default defineConfig({ base: './', plugins: [react()], build: { chunkSizeWarningLimit: 700 } })
