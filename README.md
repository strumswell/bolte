# bolte.id

Personal site. One static page: a short intro, a project carousel, a work
history, and a timeline of photographs. Built with Astro and Tailwind.

## Commands

| Command             | Action                                              |
| :------------------ | :-------------------------------------------------- |
| `npm install`       | Install dependencies                                 |
| `npm run dev`       | Dev server on localhost:4321                         |
| `npm run build`     | Build to `./dist/`                                   |
| `npm run preview`   | Serve the build locally                              |

`astro dev --background` runs the dev server detached; manage it with
`astro dev stop`, `astro dev status` and `astro dev logs`.

A cold build resizes the whole photo set and takes a few minutes. It is cached
in `node_modules/.astro/` afterwards, so later builds are fast. Set
`PHOTOS_LIMIT=12` to skip most of the photos while working on anything else.

The build is around 200MB, nearly all of it photo variants. A visitor only
downloads the handful they actually look at: the timeline loads tiles a few
hundred pixels wide, and the lightbox fetches a full-size photo only when it is
opened.

## Layout

```text
assets-originals/     Sources, never deployed
  photos/             The photo originals, read for their EXIF at build time
  fonts/              D-DIN as TTF, for drawing the social card
  me.jpg              Full-size avatar
public/               Shipped byte for byte: PDFs, favicons, robots.txt
src/
  assets/             Images and fonts Astro processes
  components/         One per section of the page
  data/               Profile, experience, projects, photo helpers
  loaders/photos.ts   Reads photo EXIF into a content collection
  pages/
    index.astro
    og.jpg.ts         The social card, drawn at build time
    llms.txt.ts       Plain-text version of the site for assistants
```

## Photos

Drop a JPEG into `assets-originals/photos/` and it appears on the site. Date,
camera, focal length, aperture, shutter and ISO are read from its EXIF; the
timeline groups by year and the lightbox shows the settings.

The originals are kept at a 2560px long edge, which is the largest variant the
lightbox emits (`FULL_LONG_EDGES` in `Lightbox.astro`). Pixels beyond that are
never served, so they would only cost repository size. Raising that list past
2560 means the originals can no longer fill it.

The camera records no GPS, so locations are the one thing kept by hand, in
`assets-originals/photos/locations.json`, keyed by file name without the
extension:

```json
{
  "DSCF0102": "Tenerife, Spain",
  "DSCF1250": "Leipzig"
}
```

Anything missing there falls back to showing just the year.

## Notes

Fonts, images and everything else are self-hosted; the page makes no
third-party requests at runtime. The build emits a Content Security Policy
into each page. `frame-ancestors` cannot be set from a `<meta>` tag, so add it
as a response header at the host if you want clickjacking protection too.
