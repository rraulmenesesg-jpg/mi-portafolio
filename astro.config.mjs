import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://raulmenesesdev.com',
  output: 'static',
  adapter: cloudflare({
    prerenderEnvironment: 'node',
  }),
});
