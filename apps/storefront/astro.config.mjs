// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const NOINDEX_PREFIXES = ['/cart', '/checkout', '/my-account', '/auth'];

export default defineConfig({
  site: 'https://mygrandpasgarden.com',
  devToolbar: {
    enabled: false,
  },
  integrations: [
    react(),
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;
        return !NOINDEX_PREFIXES.some((prefix) => pathname.startsWith(prefix));
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
