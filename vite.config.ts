import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devtools: {
        disableAuthorization: true, // <-- Añade esta línea
      },
      manifest: {
        name: 'Facturación Viveres',
        short_name: 'Viveres',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#0a7a6b',
        icons: []
      }
    })
  ]
});