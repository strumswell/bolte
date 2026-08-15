## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

The photo set is large enough that a cold build spends several minutes resizing
images. Set `PHOTOS_LIMIT` to work on anything else:

```
PHOTOS_LIMIT=12 astro dev --background
```

## Images

Nothing that should be resized lives in `public/`. Astro only optimizes images
it can see as imports, so:

- **Photos** are the JPEG originals in `assets-originals/photos/`. They are not
  copied into the build; only the resized variants are. To add one, drop the
  JPEG in and it appears on the site, dated and captioned from its own EXIF.
- **Everything else** (avatar, project cards, company logos) lives in
  `src/assets/` and is imported, not referenced by path.
- `public/` is for files that must ship byte for byte: the PDFs, the favicons,
  `robots.txt`.

Photo metadata comes from `src/loaders/photos.ts`, which reads EXIF at build
time. There is no hand-maintained photo list. The one thing EXIF cannot supply
is where a photo was taken (the X100VI records no GPS), so that is keyed by
file name in `assets-originals/photos/locations.json`.

The social card at `/og.jpg` is drawn at build time by `src/pages/og.jpg.ts`
from `src/data/profile.ts` and the photo collection. It needs no regeneration
step.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
