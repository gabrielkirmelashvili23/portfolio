import { defineConfig } from 'astro/config';

import react from '@astrojs/react';

export default defineConfig({
  // Set this to your real domain once you have it (used for share previews).
  site: 'https://gabrielkirmelashvili.pages.dev',

  devToolbar: { enabled: false },
  integrations: [react()],
});