// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import { pruneUnusedAssets } from './src/integrations/prune-unused-assets';

export default defineConfig({
  // Needed for the canonical link and the absolute og:/twitter: URLs that
  // social scrapers require. Update this if the domain ever changes.
  site: 'https://bolte.id',

  // Drops the full-size photo originals Astro copies in alongside the resized
  // variants. See the integration for why they end up there.
  integrations: [pruneUnusedAssets()],

  fonts: [
    {
      // Local provider: the woff2 files ship from src/assets and are emitted
      // with a content hash. Nothing is fetched from a font CDN at runtime,
      // which is the GDPR-relevant part.
      provider: fontProviders.local(),
      name: 'D-DIN',
      cssVariable: '--font-d-din',
      // D-DIN (DIN 1451 digitization, SIL OFL 1.1, licence at
      // /fonts/OFL-1.1.txt). Only Regular and Bold exist; listing just these
      // two weights keeps the browser from synthesising anything in between.
      weights: [400, 700],
      styles: ['normal'],
      // Ending on a generic family lets Astro measure D-DIN and emit a
      // metric-matched fallback (size-adjust, ascent-override, …), so the swap
      // from Helvetica to D-DIN does not shift the page.
      fallbacks: ['Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      options: {
        variants: [
          { src: ['./src/assets/fonts/D-DIN.woff2'], weight: 400, style: 'normal' },
          { src: ['./src/assets/fonts/D-DIN-Bold.woff2'], weight: 700, style: 'normal' },
        ],
      },
    },
  ],

  image: {
    // Only applies to images that opt into a layout; the photo timeline sets
    // its own widths and sizes and is left alone.
    responsiveStyles: true,
  },

  security: {
    // Astro hashes its own bundled scripts and styles and writes the policy
    // into a <meta> tag. The site loads nothing from another origin, so the
    // policy can stay this tight.
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        // Images and fonts are all self-hosted and content-hashed.
        "img-src 'self'",
        "font-src 'self'",
        "base-uri 'none'",
        "form-action 'none'",
        "object-src 'none'",
        // Nothing on the page talks to a server after load.
        "connect-src 'none'",
        // frame-ancestors is deliberately absent: it is ignored in a <meta>
        // policy and has to be sent as a response header by the host.
      ],
      styleDirective: {
        resources: [
          // Covers the bundled stylesheet. Astro's own <style> hashes are
          // added to style-src-elem alongside it.
          { resource: "'self'", kind: 'element' },
          // The components carry inline style attributes: tile widths derived
          // from each photo's aspect ratio, per-element animation delays.
          // Every one is a different string, so hashing them is not workable.
          // Scoping this to attributes leaves real <style> blocks governed by
          // hashes, and an attribute style cannot execute script.
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
    },
  },

  vite: {
    plugins: [tailwindcss()]
  }
});
