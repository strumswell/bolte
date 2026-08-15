import { getCollection, type CollectionEntry } from "astro:content";

export type Photo = CollectionEntry<"photos">;

/** The image behind a photo entry. */
export function photoImage(photo: Photo): ImageMetadata {
  return photo.data.image;
}

/**
 * Dimensions of a photo, already corrected for its EXIF orientation.
 *
 * Read through `clone` rather than off the metadata directly. Astro hands back
 * a Proxy that treats any property access as "this image is used as-is" and
 * keeps its full-size original in the build. `clone` is the same escape hatch
 * Astro's own <Image> uses internally, so measuring a photo does not by itself
 * drag a 25MB JPEG into dist/. (The prune-unused-assets integration sweeps up
 * the ones Astro marks on its own regardless.)
 */
export function photoSize(photo: Photo): { width: number; height: number; ratio: number } {
  const image = photoImage(photo) as ImageMetadata & { clone?: ImageMetadata };
  const { width, height } = image.clone ?? image;
  return { width, height, ratio: width / height };
}

/**
 * Every photo, newest first. The loader already inserts them in this order;
 * the sort here means a consumer never depends on store iteration order.
 */
export async function getPhotos(): Promise<Photo[]> {
  const photos = await getCollection("photos");
  return photos.sort((a, b) => b.data.takenAt.getTime() - a.data.takenAt.getTime());
}

/** What screen readers announce, and the lightbox caption's first line. */
export function photoLabel(photo: Photo): string {
  const { location, year } = photo.data;
  return location ? `${location}, ${year}` : `Photo from ${year}`;
}

/** The EXIF line's fields, in the order they are shown. */
export const EXIF_FIELDS = ["camera", "focalLength", "aperture", "shutter", "iso"] as const;
export type ExifField = (typeof EXIF_FIELDS)[number];

/** One field's display text, e.g. "f/2.8" or "ISO 500". Empty when unrecorded. */
export function photoExifValue(photo: Photo, field: ExifField): string {
  const { camera, focalLength, aperture, shutter, iso } = photo.data;
  switch (field) {
    case "camera":
      return camera ?? "";
    case "focalLength":
      return focalLength ?? "";
    case "aperture":
      return aperture ?? "";
    case "shutter":
      return shutter ?? "";
    case "iso":
      return iso ? `ISO ${iso}` : "";
  }
}

/** The whole line as one string, for alt text and anywhere without layout. */
export function photoExif(photo: Photo): string {
  return EXIF_FIELDS.map((field) => photoExifValue(photo, field))
    .filter(Boolean)
    .join(" · ");
}

/**
 * How many characters to reserve for each field, measured across every photo.
 *
 * The caption is centered, so any change in its width moves the whole line
 * sideways. Aperture, shutter and ISO all vary ("f/4" to "f/2.8", "1/60" to
 * "1/2700", "ISO 125" to "ISO 10000"), enough to shift the line by around 15px
 * between photos. Giving each field a fixed width keeps the line one size for
 * every photo, so stepping through the viewer moves nothing.
 *
 * D-DIN cannot solve this with font-variant-numeric: it has no tabular
 * figures, so its "1" is 3.95px against 6.15px for "8".
 */
export function exifReserve(photos: Photo[]): Record<ExifField, number> {
  const widest = (field: ExifField) =>
    Math.max(0, ...photos.map((photo) => photoExifValue(photo, field).length));

  return Object.fromEntries(EXIF_FIELDS.map((field) => [field, widest(field)])) as Record<
    ExifField,
    number
  >;
}
