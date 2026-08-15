import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { photosLoader } from "./loaders/photos";

/**
 * Photos are not files in src/content: they are the JPEG originals in
 * assets-originals/, read for their EXIF by a custom loader. The `image()`
 * helper turns each one into a build-time asset, so the timeline and the
 * lightbox get real srcsets instead of one fixed-size file.
 *
 * Note that Astro also copies the untouched original of every image on a
 * collection entry into the build, whether or not anything links to it: it
 * reads each image's properties while resolving the collection, which is what
 * marks an image as "used as-is". Across the whole photo set that is over a
 * gigabyte of dead weight, so the pruneUnusedAssets integration in
 * astro.config.mjs removes them once the build has finished.
 */
const photos = defineCollection({
  loader: photosLoader(),
  schema: ({ image }) =>
    z.object({
      image: image(),
      /** File name with extension, for reading the original back off disk. */
      file: z.string(),
      takenAt: z.date(),
      year: z.number(),
      /** From locations.json. Everything below comes from EXIF. */
      location: z.string().optional(),
      camera: z.string().optional(),
      lens: z.string().optional(),
      focalLength: z.string().optional(),
      aperture: z.string().optional(),
      shutter: z.string().optional(),
      iso: z.number().optional(),
    }),
});

export const collections = { photos };
