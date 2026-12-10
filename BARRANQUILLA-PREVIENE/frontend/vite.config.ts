import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // En desarrollo, Vite pasa las peticiones a /api al servidor de FastAPI. Para el
    // navegador todo viene de localhost:5173, así que la cookie de sesión funciona sin más.
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
