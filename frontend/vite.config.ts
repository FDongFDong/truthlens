import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Backup solution: Override Host header for ngrok support
    {
      name: 'ngrok-host-override',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          // If request comes from ngrok, rewrite Host header to localhost
          const host = req.headers.host || '';
          if (host.includes('ngrok-free.app') || host.includes('ngrok.app') || host.includes('ngrok.io')) {
            req.headers.host = 'localhost:3010';
          }
          next();
        });
      }
    }
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@/components': resolve(__dirname, './src/components'),
      '@/lib': resolve(__dirname, './src/shared/lib'),
      '@/utils': resolve(__dirname, './src/shared/utils'),
      '@/api': resolve(__dirname, './src/shared/api'),
      '@/types': resolve(__dirname, './src/shared/types'),
      '@/stores': resolve(__dirname, './src/app/stores'),
      '@/mcp': resolve(__dirname, './src/mcp')
    }
  },
  server: {
    port: 3010,
    host: '0.0.0.0', // Listen on all network interfaces
    strictPort: false,
    // Allow all hosts for ngrok support in development
    allowedHosts: ['all'],
    // Optional HTTPS support (자체 서명 인증서 사용)
    // https: true,
    // Disable HMR for ngrok compatibility (prevents WebSocket errors)
    hmr: false,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false
      }
    }
  },
  preview: {
    host: '0.0.0.0',
    port: 3010,
    strictPort: false,
    allowedHosts: ['all']
  },
  build: {
    target: 'esnext',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'tanstack-vendor': ['@tanstack/react-router', '@tanstack/react-query'],
          'ui-vendor': ['@radix-ui/react-dialog', '@radix-ui/react-alert-dialog', '@radix-ui/react-toast']
        }
      }
    }
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      '@tanstack/react-router',
      '@tanstack/react-query'
    ]
  },
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development')
  },
  esbuild: {
    target: 'esnext',
    logOverride: { 'this-is-undefined-in-esm': 'silent' }
  }
});
