import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    base: './',
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api/grid': {
          target: 'https://api-op.grid.gg',
          changeOrigin: true,
          rewrite: () => '/central-data/graphql',
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              const serverKey = env.GRID_API_KEY;
              if (serverKey && !proxyReq.getHeader('x-api-key')) {
                proxyReq.setHeader('x-api-key', serverKey);
              }
            });
          },
        },
      },
    },
  };
});
