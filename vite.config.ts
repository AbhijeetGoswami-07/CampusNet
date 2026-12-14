import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('services-extra.json')) return 'services-data'
          if (id.includes('listings.json')) return 'listings-data'
          if (id.includes('node_modules')) {
            if (id.includes('/leaflet/') || id.includes('\\leaflet\\')) return 'maps-vendor'
            if (id.includes('gsap') || id.includes('/motion') || id.includes('\\motion')) return 'motion-vendor'
            if (id.includes('@supabase')) return 'supabase-vendor'
            if (id.includes('@radix-ui') || id.includes('lucide-react') || id.includes('cmdk')) return 'ui-vendor'
          }
        },
      },
    },
  },
})
