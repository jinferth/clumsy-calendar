import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base './' ensures smooth deployment on GitHub Pages, Vercel, and Capacitor mobile builds
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
});
