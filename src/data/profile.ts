export const profile = {
  name: "Philipp Bolte",
  title: "Software Engineer",
  location: "Leipzig, Germany",
  /** ISO 3166-1 alpha-2, for the Person schema's postal address. */
  countryCode: "DE",
  email: "philipp@bolte.id",
  cv: "/cv-bolte.pdf",
  intro: {
    greeting: "Hello, I'm Philipp!",
    tagline: "Full-stack software engineer from Leipzig, Germany.",
  },
  // One paragraph per entry, rendered in order below the greeting.
  about: [
    "I work across mobile, web, backend, and infrastructure with a strong interest in the product side of engineering. I'm happiest in small teams that like to get things done properly.",
    "Outside of work I'm working on my weather app Oscar and often out taking photos. Some of them you can find in the timeline below.",
  ],
  // Order is the order they appear in the footer. The labels are also what
  // llms.txt prints, so they are written out properly rather than derived.
  social: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/philipp-bolte-5148601a3/" },
    { label: "GitHub", href: "https://github.com/strumswell" },
    { label: "Bluesky", href: "https://bsky.app/profile/bolte.id" },
    { label: "Instagram", href: "https://www.instagram.com/strumswell/" },
  ],
};
