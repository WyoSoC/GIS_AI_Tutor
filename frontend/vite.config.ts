import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/gis_tutor/',
  server: {
    proxy: {
      '/gis_tutor/api': { target: 'http://localhost:8010', rewrite: (p) => p.replace('/gis_tutor', '') },
    },
  },
})
