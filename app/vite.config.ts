import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

// Dev server: /tour/ and /landing/ are folders in public/; without this Vite answers them with the app.
// (The Docker server already serves a folder's index.html.)
const folderIndex: Plugin = {
  name: 'public-folder-index',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const m = req.url?.match(/^\/(tour|landing)\/?(\?.*)?$/)
      if (m) req.url = `/${m[1]}/index.html${m[2] ?? ''}`
      next()
    })
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), folderIndex],
  // the sample companies are bundled from ../hackathon
  server: {
    fs: { allow: ['..'] },
    // AI routes: run `npm start` in a second terminal (after `npm run build`) to get them in dev;
    // without it the app sees "no AI" and works by hand.
    proxy: { '/api': { target: 'http://127.0.0.1:8080', changeOrigin: false } },
  },
})
