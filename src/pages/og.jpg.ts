import type { APIRoute } from "astro";
import { readFile } from "node:fs/promises";
import path from "node:path";
import satori from "satori";
import sharp, { type OverlayOptions } from "sharp";
import { profile } from "../data/profile";
import { getPhotos, photoSize } from "../data/photos";

/**
 * The 1200x630 social card, drawn at build time from the same data the page
 * uses, so it never needs a regeneration step.
 *
 * satori lays the card out and hands back SVG with the text already converted
 * to paths, so nothing depends on fonts being installed. sharp rasterizes it.
 */
export const prerender = true;

const WIDTH = 1200;
const HEIGHT = 630;
const BAND_H = 160;
/** Enough to overfill 1200px at band height; buildBand stops when it is full. */
const BAND_TILES = 9;
const AVATAR = 112;

const INK = "#231f20"; // --color-ink
const GREY = "#888888"; // --color-grey

/** Sources live outside src/ and public/, so they are never deployed. */
const root = process.cwd();
const asset = (...parts: string[]) => path.join(root, "assets-originals", ...parts);

/**
 * Minimal element builders for satori, which wants React-shaped objects.
 * This file is .ts rather than .tsx so it needs no JSX pragma of its own.
 */
type Node = { type: string; props: Record<string, unknown> };

const box = (style: Record<string, unknown>, children: Node[] | string): Node => ({
  // satori only lays out flexbox, so every container declares it.
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

const text = (style: Record<string, unknown>, content: string): Node => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children: content },
});

const img = (src: string, style: Record<string, unknown>): Node => ({
  type: "img",
  props: { src, style },
});

/**
 * The bottom strip: the newest landscape photos at band height, laid end to
 * end and cut off at the card's edge. It echoes the timeline on the page.
 */
async function buildBand(files: string[]): Promise<Buffer> {
  const tiles: OverlayOptions[] = [];
  let x = 0;

  for (const file of files) {
    if (x >= WIDTH) break;

    // rotate() with no argument applies the EXIF orientation.
    let tile = sharp(file).rotate().resize({ height: BAND_H });
    let { width = 0 } = await sharp(await tile.toBuffer()).metadata();

    // The last tile is cropped rather than allowed to overflow the canvas,
    // which sharp rejects.
    const remaining = WIDTH - x;
    if (width > remaining) {
      tile = sharp(await tile.toBuffer()).extract({
        left: 0,
        top: 0,
        width: remaining,
        height: BAND_H,
      });
      width = remaining;
    }

    tiles.push({ input: await tile.toBuffer(), left: x, top: 0 });
    x += width;
  }

  return sharp({
    create: { width: WIDTH, height: BAND_H, channels: 3, background: "#ffffff" },
  })
    .composite(tiles)
    .png()
    .toBuffer();
}

/** Circular crop, done in sharp so it does not rely on SVG clip support. */
async function buildAvatar(): Promise<Buffer> {
  const mask = Buffer.from(
    `<svg width="${AVATAR}" height="${AVATAR}"><circle cx="${AVATAR / 2}" cy="${AVATAR / 2}" r="${AVATAR / 2}" fill="#fff"/></svg>`,
  );

  return sharp(asset("me.jpg"))
    .resize(AVATAR, AVATAR, { fit: "cover" })
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

const dataUri = (buffer: Buffer, type = "image/png") =>
  `data:${type};base64,${buffer.toString("base64")}`;

export const GET: APIRoute = async () => {
  const photos = await getPhotos();

  // Sampled at an even stride across the whole archive rather than taken from
  // the front: the newest handful are usually one trip, which makes the band
  // look like a single holiday instead of the range of work below it.
  const landscape = photos.filter((photo) => photoSize(photo).ratio > 1);
  const stride = Math.max(1, Math.floor(landscape.length / BAND_TILES));
  const bandFiles = Array.from({ length: BAND_TILES }, (_, i) => landscape[i * stride])
    .filter(Boolean)
    .map((photo) => asset("photos", photo.data.file));

  const [band, avatar, regular, bold] = await Promise.all([
    buildBand(bandFiles),
    buildAvatar(),
    readFile(asset("fonts", "D-DIN.ttf")),
    readFile(asset("fonts", "D-DIN-Bold.ttf")),
  ]);

  const card = box(
    {
      width: WIDTH,
      height: HEIGHT,
      flexDirection: "column",
      backgroundColor: "#ffffff",
      fontFamily: "D-DIN",
    },
    [
      box({ flexDirection: "column", flexGrow: 1, paddingLeft: 100, paddingTop: 110 }, [
        img(dataUri(avatar), { width: AVATAR, height: AVATAR }),
        text({ fontSize: 56, fontWeight: 700, color: INK, marginTop: 42 }, profile.name),
        text({ fontSize: 28, color: GREY, marginTop: 14, maxWidth: 900 }, profile.intro.tagline),
        text({ fontSize: 26, color: INK, marginTop: 40 }, "bolte.id"),
      ]),
      img(dataUri(band), { width: WIDTH, height: BAND_H }),
    ],
  );

  const svg = await satori(
    card as never,
    {
      width: WIDTH,
      height: HEIGHT,
      embedFont: true,
      fonts: [
        { name: "D-DIN", data: regular, weight: 400, style: "normal" },
        { name: "D-DIN", data: bold, weight: 700, style: "normal" },
      ],
    },
  );

  const jpeg = await sharp(Buffer.from(svg))
    .jpeg({ quality: 88, progressive: true, mozjpeg: true })
    .toBuffer();

  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": "image/jpeg" },
  });
};
