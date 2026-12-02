import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'TÁ JUNTO',
        short_name: 'Tá Junto',
        description: 'Conexões que fazem acontecer. Encontre profissionais perto de você.',
        lang: 'pt-BR',
        theme_color: '#302B78',
        background_color: '#F7EBD8',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
        ]
      }
    })
  ]
})
