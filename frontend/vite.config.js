import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

/**
 * Pre-compresses built static assets (.js, .css, .svg, .html > 1 KB) into
 * both .br (Brotli quality 11) and .gz (Gzip level 9) for zero-CPU Nginx serving.
 */
function precompressAssetsPlugin() {
  const exts = new Set(['.js', '.css', '.svg', '.html', '.json']);
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (exts.has(path.extname(entry.name))) {
        const buf = fs.readFileSync(full);
        if (buf.length < 1024) continue;
        const br = zlib.brotliCompressSync(buf, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 },
        });
        if (br.length < buf.length) fs.writeFileSync(`${full}.br`, br);
        const gz = zlib.gzipSync(buf, { level: 9 });
        if (gz.length < buf.length) fs.writeFileSync(`${full}.gz`, gz);
      }
    }
  };
  return {
    name: 'precompress-assets',
    apply: 'build',
    closeBundle() {
      const outDir = path.resolve('dist');
      if (fs.existsSync(outDir)) walk(outDir);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), precompressAssetsPlugin()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/.test(id)) {
            return 'react-vendor';
          }
          if (/node_modules[\\/](react-hook-form|@hookform|zod)[\\/]/.test(id)) {
            return 'forms-vendor';
          }
          if (id.includes('node_modules/@tanstack') || id.includes('node_modules/axios') || id.includes('node_modules/zustand')) {
            return 'data-vendor';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons-vendor';
          }
        },
      },
    },
  },
});
