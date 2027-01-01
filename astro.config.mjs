import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Adresse par défaut : GitHub Pages. Pour un nom de domaine : SITE=https://… BASE=/ npm run build
export default defineConfig({
  site: process.env.SITE || 'https://intimeconviction1-hue.github.io',
  base: process.env.BASE || '/art-du-polar',
  trailingSlash: 'always',
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  vite: { build: { chunkSizeWarningLimit: 900 } },
});
