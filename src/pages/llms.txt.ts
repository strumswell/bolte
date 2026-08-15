import type { APIRoute } from "astro";
import { profile } from "../data/profile";
import { jobs, type Highlight } from "../data/experience";
import { projects } from "../data/projects";
import { getPhotos } from "../data/photos";

/**
 * https://llmstxt.org — a plain-text version of the site for assistants, which
 * would otherwise have to infer all of this from a single-page layout built
 * around a photo strip. Generated from src/data, so it stays accurate on its
 * own.
 */
export const GET: APIRoute = async ({ site }) => {
  const url = (path: string) => new URL(path, site ?? "https://bolte.id").href;
  const line = (highlight: Highlight) =>
    typeof highlight === "string" ? `- ${highlight}` : `- ${highlight.text}: ${url(highlight.href)}`;

  const photos = await getPhotos();
  const years = photos.map((photo) => photo.data.year);

  const work = jobs.filter((job) => job.kind !== "education");
  const education = jobs.filter((job) => job.kind === "education");

  const section = (heading: string, entries: typeof jobs) =>
    entries.length
      ? [
          `## ${heading}`,
          "",
          ...entries.flatMap((job) => [
            `### ${job.role}, ${job.company} (${job.period})`,
            job.url,
            "",
            ...job.highlights.map(line),
            "",
          ]),
        ]
      : [];

  const body = [
    `# ${profile.name}`,
    "",
    `> ${profile.intro.tagline}`,
    "",
    ...profile.about,
    "",
    "## Contact",
    "",
    `- Email: ${profile.email}`,
    `- Location: ${profile.location}`,
    `- CV (PDF): ${url(profile.cv)}`,
    ...profile.social.map((link) => `- ${link.label}: ${link.href}`),
    "",
    ...section("Experience", work),
    ...section("Education", education),
    "## Projects",
    "",
    ...projects.flatMap((project) => [
      `### ${project.title}`,
      project.description,
      ...(project.link ? [project.link.href] : []),
      "",
    ]),
    "## Photography",
    "",
    `${photos.length} photographs taken between ${Math.min(...years)} and ${Math.max(...years)}, shot on a Fujifilm X100VI and shown as a timeline on the homepage.`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
