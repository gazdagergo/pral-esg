import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // the sample companies are bundled from ../hackathon
  server: {
    fs: { allow: ['..'] },
    // AI routes: run `npm start` in a second terminal (after `npm run build`) to get them in dev;
    // without it the app sees "no AI" and works by hand.
    proxy: { '/api': { target: 'http://127.0.0.1:8080', changeOrigin: false } },
  },
})
