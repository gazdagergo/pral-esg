import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // the sample companies are bundled from ../hackathon
  server: { fs: { allow: ['..'] } },
})
