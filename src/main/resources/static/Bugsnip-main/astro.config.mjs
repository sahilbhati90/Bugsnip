import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  output: 'server',
  adapter: node({
    mode: 'standalone',
  }),
  redirects: {
    '/ai/exif-viewer': '/media/exif-viewer',
    '/ai/view-metadata': '/media/exif-viewer',
    '/ai/flip-image': '/media/flip-image',
    '/ai/black-white-filter': '/media/black-white-filter',
    '/ai/add-border-to-image': '/media/add-border-to-image',
    '/problems': '/dashboard/courses/dsa',
    '/submissions': '/dashboard/courses/dsa?tab=submissions',
  },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: [
        'papaparse',
        'xlsx',
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
      ]
    },
    server: {
      watch: {
        ignored: [
          '**/server-tools/tmp/**',
          '**\\server-tools\\tmp\\**',
          (p) => typeof p === 'string' && (p.includes('server-tools/tmp') || p.includes('server-tools\\tmp')),
        ],
      },
    },
  },
});
