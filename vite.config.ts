import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

function emitNamedSingleFile() {
  return {
    name: 'emit-named-single-file',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const indexHtml = path.join(distDir, 'index.html');
      const namedHtml = path.join(distDir, 'ivy-sparkle.html');
      if (fs.existsSync(indexHtml)) {
        // Keep dist/index.html for Netlify Drop / GitHub Pages / Cloudflare Pages,
        // and also emit dist/ivy-sparkle.html for offline double-click sharing.
        fs.copyFileSync(indexHtml, namedHtml);
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [viteSingleFile(), emitNamedSingleFile()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    outDir: 'dist',
    emptyOutDir: true,
  },
});
