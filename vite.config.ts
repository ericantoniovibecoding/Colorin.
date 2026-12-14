import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  base: './', plugins: [react()], worker: { format: 'es' },
  build: { rollupOptions: { input: {
    app: new URL('./index.html', import.meta.url).pathname,
    docs: new URL('./docs/index.html', import.meta.url).pathname
  } } }
});
