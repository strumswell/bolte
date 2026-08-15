import type { Loader } from "astro/loaders";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import exifr from "exifr";

/**
 * Where the curated originals live. Outside src/ and public/, so the files
 * themselves are never copied into the build. Astro reads them through the
 * `image()` schema helper and emits only the resized variants.
 */
const PHOTO_DIR = "assets-originals/photos";

/**
 * Hand-written places, keyed by file name without extension. The X100VI has no
 * GPS, so this is the one bit of photo metadata that cannot come from EXIF.
 * Missing entries are fine: the label falls back to the year.
 */
const LOCATIONS_FILE = "assets-originals/photos/locations.json";

/** EXIF tags worth reading. Everything else in the block is noise for us. */
const EXIF_TAGS = [
  "DateTimeOriginal",
  "OffsetTimeOriginal",
  "Make",
  "Model",
  "LensModel",
  "FocalLength",
  "FNumber",
  "ExposureTime",
  "ISO",
] as const;

interface RawExif {
  DateTimeOriginal?: Date;
  OffsetTimeOriginal?: string;
  Make?: string;
  Model?: string;
  LensModel?: string;
  FocalLength?: number;
  FNumber?: number;
  ExposureTime?: number;
  ISO?: number;
}

/** The instant the shutter fired, or null if the file does not record one. */
function takenAt(exif: RawExif): Date | null {
  const utc = exif.DateTimeOriginal;
  return utc && !Number.isNaN(utc.getTime()) ? utc : null;
}

/**
 * The year as the photographer experienced it, which is the one the timeline
 * groups by. A shot taken at 00:30 on January 1st in Berlin belongs to the new
 * year even though it is still December 31st in UTC.
 *
 * EXIF stores wall-clock time and its UTC offset separately, and exifr returns
 * a Date built from both. Adding the offset back produces a Date whose *UTC*
 * fields read as the original wall clock, so the year has to be read with
 * getUTCFullYear. Reading it locally would re-apply the build machine's own
 * timezone and move photos across the boundary in either direction.
 */
function localYear(instant: Date, offset: string | undefined): number {
  const match = /^([+-])(\d{2}):(\d{2})$/.exec(offset ?? "");
  if (!match) return instant.getUTCFullYear();

  const [, sign, hours, minutes] = match;
  const offsetMinutes = (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(minutes));
  return new Date(instant.getTime() + offsetMinutes * 60_000).getUTCFullYear();
}

/** "FUJIFILM" + "X100VI" reads better as "Fujifilm X100VI". */
function formatCamera(make?: string, model?: string): string | undefined {
  if (!model) return make || undefined;
  const brand = make?.trim().split(/\s+/)[0];
  if (!brand) return model;
  const pretty = brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase();
  // Some makers already repeat the brand in the model ("NIKON Z 6").
  return model.toLowerCase().startsWith(brand.toLowerCase()) ? model : `${pretty} ${model}`;
}

/** 0.00909… seconds is unreadable; photographers expect "1/110". */
function formatShutter(seconds?: number): string | undefined {
  if (!seconds || seconds <= 0) return undefined;
  if (seconds >= 1) return `${Number(seconds.toFixed(1))}s`;
  return `1/${Math.round(1 / seconds)}`;
}

async function readLocations(root: URL): Promise<Record<string, string>> {
  try {
    const raw = await readFile(new URL(LOCATIONS_FILE, root), "utf-8");
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    // No sidecar yet, or it is not valid JSON. Locations are optional.
    return {};
  }
}

/**
 * Reads the photo originals and turns their EXIF into collection entries.
 *
 * Nothing here is hand-maintained except locations.json: drop a JPEG into
 * assets-originals/photos and it appears on the site, dated and captioned from
 * its own metadata. exifr only reads file headers, so scanning the whole set
 * costs a couple of seconds even though the originals are hundreds of MB.
 */
export function photosLoader(): Loader {
  return {
    name: "photos-loader",

    async load({ store, parseData, generateDigest, logger, config, watcher }) {
      const root = config.root;
      const dir = fileURLToPath(new URL(`${PHOTO_DIR}/`, root));

      let files: string[];
      try {
        files = (await readdir(dir)).filter((file) => /\.jpe?g$/i.test(file));
      } catch {
        logger.error(`Could not read ${PHOTO_DIR}. No photos will be rendered.`);
        return;
      }

      // Processing the whole set takes minutes on a cold cache. `PHOTOS_LIMIT`
      // trims it for a fast dev loop when you are working on anything other
      // than the photos themselves. Never set it for a production build.
      const limit = Number(process.env.PHOTOS_LIMIT) || 0;
      if (limit > 0) {
        files = files.slice(0, limit);
        logger.warn(`PHOTOS_LIMIT is set: rendering only ${limit} of the available photos.`);
      }

      const locations = await readLocations(root);
      const skipped: string[] = [];

      const parsed = await Promise.all(
        files.map(async (file) => {
          const id = path.basename(file, path.extname(file));
          const exif: RawExif =
            (await exifr
              .parse(path.join(dir, file), { pick: EXIF_TAGS as unknown as string[] })
              .catch(() => null)) ?? {};

          const instant = takenAt(exif);
          if (!instant) {
            skipped.push(file);
            return null;
          }

          return {
            id,
            file,
            takenAt: instant,
            data: {
              // Resolved against the entry's filePath, set on store.set() below.
              image: `./${file}`,
              file,
              takenAt: instant,
              year: localYear(instant, exif.OffsetTimeOriginal),
              location: locations[id],
              camera: formatCamera(exif.Make, exif.Model),
              lens: exif.LensModel,
              focalLength: exif.FocalLength ? `${Math.round(exif.FocalLength)}mm` : undefined,
              aperture: exif.FNumber ? `f/${Number(exif.FNumber.toFixed(1))}` : undefined,
              shutter: formatShutter(exif.ExposureTime),
              iso: exif.ISO,
            },
          };
        }),
      );

      if (skipped.length) {
        logger.warn(
          `Skipped ${skipped.length} photo(s) with no EXIF capture date: ${skipped.join(", ")}`,
        );
      }

      // Newest first. The timeline reads the store in insertion order, so the
      // sort happens once here rather than in every consumer.
      const entries = parsed
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
        .sort((a, b) => b.takenAt.getTime() - a.takenAt.getTime());

      store.clear();

      for (const entry of entries) {
        const data = await parseData({ id: entry.id, data: entry.data });
        store.set({
          id: entry.id,
          data,
          // Gives image() a directory to resolve "./DSCF0102.jpg" against, and
          // is what makes the original a build-time asset rather than a public
          // path passed through untouched.
          filePath: `${PHOTO_DIR}/${entry.file}`,
          digest: generateDigest(entry.data),
        });
      }

      logger.info(`Loaded ${entries.length} photos from ${PHOTO_DIR}`);

      // Dev only: adding or removing an original should not need a restart.
      watcher?.add(dir);
    },
  };
}
