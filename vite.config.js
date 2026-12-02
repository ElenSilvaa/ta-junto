import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Service worker próprio (src/sw.js) para poder receber avisos (push)
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg'],
      injectManifest: { maximumFileSizeToCacheInBytes: 3 * 1024 * 1024 },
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
