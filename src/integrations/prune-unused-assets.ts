import type { AstroIntegration } from "astro";
import { readdir, readFile, stat, unlink } from "node:fs/promises";
import path from "node:path";

/**
 * Deletes files in the build's asset folder that nothing in the build links to.
 *
 * Astro already tries to do this: after resizing an image it removes the
 * original, unless something marked it as used as-is. Resolving a content
 * collection reads the properties of every image on an entry, and that read is
 * what counts as marking it. So every photo's full-size original survives into
 * dist/, well over a gigabyte of JPEGs that no page references, alongside the
 * resized variants that are actually served.
 *
 * Rather than work around it at each call site, this sweeps the output once at
 * the end: read every page and stylesheet, then drop any asset whose file name
 * never appears in them. An asset that nothing names cannot be fetched.
 *
 * If a future Astro release fixes the original-pruning, this becomes a no-op
 * and can be removed.
 */
export function pruneUnusedAssets(): AstroIntegration {
  return {
    name: "prune-unused-assets",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const outDir = dir.pathname;

        const files = await walk(outDir);
        const assetsDir = path.join(outDir, "_astro");

        // Anything that can name an asset: pages, stylesheets, scripts, and
        // the plain-text routes.
        const referrers = files.filter((file) =>
          /\.(html|css|js|mjs|json|txt|xml|webmanifest)$/i.test(file),
        );

        const corpus = (await Promise.all(referrers.map((file) => readFile(file, "utf-8")))).join(
          "\n",
        );

        const assets = files.filter((file) => file.startsWith(assetsDir + path.sep));
        let removed = 0;
        let bytes = 0;

        for (const asset of assets) {
          const name = path.basename(asset);
          if (corpus.includes(name)) continue;

          bytes += (await stat(asset)).size;
          await unlink(asset);
          removed++;
        }

        if (removed > 0) {
          const mb = (bytes / 1024 / 1024).toFixed(1);
          logger.info(`Removed ${removed} unreferenced asset(s) from the build (${mb} MB).`);
        }
      },
    },
  };
}

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : Promise.resolve([full]);
    }),
  );
  return nested.flat();
}
