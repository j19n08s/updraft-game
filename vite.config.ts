import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // Eigener Port = eigener Ursprung: die Spielstände der anderen Spiele bleiben unberührt.
  server: { port: 5177, strictPort: true },
  preview: { port: 4177, strictPort: true },
  build: { chunkSizeWarningLimit: 1600 },
});
