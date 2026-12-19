import { defineConfig } from 'vite';
// Relative paths, so the build works on Vercel, GitHub Pages or any subfolder.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 6000 } });
