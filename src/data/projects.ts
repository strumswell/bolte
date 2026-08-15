import oscar from "../assets/projects/oscar.webp";
import server1 from "../assets/projects/server1.webp";
import serverlistmotd from "../assets/projects/serverlistmotd.webp";

export interface Project {
  slug: string;
  title: string;
  description: string;
  link?: { label: string; href: string };
  /**
   * Card artwork, ideally 1220x760 (2x the rendered 610x380 card). Imported
   * rather than referenced by path so Astro resizes it and the card gets a
   * srcset instead of one fixed file.
   */
  image: ImageMetadata;
  imageAlt: string;
}

export const projects: Project[] = [
  {
    slug: "oscar",
    title: "Oscar°",
    description:
      "A SwiftUI weather app for Germany with detailed forecasts, radar maps, and rain alerts. Built on open weather data and a Swift backend.",
    link: { label: "testflight", href: "https://testflight.apple.com/join/xf5iJcHh" },
    image: oscar,
    imageAlt: "Oscar weather app",
  },
  {
    slug: "oscar-server",
    title: "Oscar Server",
    description:
      "Oscar's server component written in Swift on Vapor, directly ingesting data from national weather services to power custom map layers and notifications for rain and weather alerts.",
    link: { label: "testflight", href: "https://testflight.apple.com/join/xf5iJcHh" },
    image: server1,
    imageAlt: "Oscar server",
  },
  {
    slug: "serverlistmotd",
    title: "ServerlistMOTD",
    description:
      "A Minecraft server plugin with over 100,000 downloads. My first programming project, written at 15 to learn Java.",
    link: {
      label: "github.com/strumswell",
      href: "https://github.com/strumswell/ServerlistMOTD-X",
    },
    image: serverlistmotd,
    imageAlt: "ServerlistMOTD Minecraft plugin",
  },
];
