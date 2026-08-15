import { profile } from "./profile";
import { jobs } from "./experience";

/**
 * schema.org Person, built from the same data the page renders so the two can
 * never drift. Search engines and, increasingly, assistants read this to
 * answer "who is Philipp Bolte" without parsing the layout.
 */
export function personSchema(site: URL | undefined) {
  const base = site?.href ?? "https://bolte.id/";
  const absolute = (path: string) => new URL(path, base).href;

  const current = jobs.find((job) => job.kind !== "education" && /present/i.test(job.period));
  const studies = jobs.filter((job) => job.kind === "education");
  const [city] = profile.location.split(",").map((part) => part.trim());

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.title,
    description: profile.intro.tagline,
    url: base,
    image: absolute("/og.jpg"),
    email: `mailto:${profile.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: city,
      addressCountry: profile.countryCode,
    },
    ...(current && {
      worksFor: {
        "@type": "Organization",
        name: current.company,
        url: current.url,
      },
    }),
    ...(studies.length && {
      alumniOf: studies.map((study) => ({
        "@type": "CollegeOrUniversity",
        name: study.company,
        url: study.url,
      })),
    }),
    // The links that let a crawler tie these profiles to one person.
    sameAs: profile.social.map((link) => link.href),
  };
}
