import bcgplatinion from "../assets/logos/bcgplatinion.webp";
import petsapp from "../assets/logos/petsapp.webp";
import spherity from "../assets/logos/spherity.webp";
import thb from "../assets/logos/thb.webp";

/** A plain line, or a linked one (e.g. a PDF or external page). */
export type Highlight = string | { text: string; href: string };

export interface Job {
  /**
   * Study entries render identically but describe a different relationship,
   * which the Person schema and llms.txt both need to get right (worksFor vs
   * alumniOf). Defaults to work when omitted.
   */
  kind?: "work" | "education";
  company: string;
  url: string;
  /** Small square logo shown next to the company name, rendered at 24px. */
  logo: ImageMetadata;
  role: string;
  period: string;
  /** Shown as bullet points inside the accordion when a job is expanded. */
  highlights: Highlight[];
}

export const jobs: Job[] = [
  {
    company: "PetsApp",
    url: "https://petsapp.com",
    logo: petsapp,
    role: "Full Stack Software Engineer",
    period: "2026 – Present",
    highlights: [
      "Ownership of the mobile app stack serving 250,000+ monthly active users",
      "Major React Native codebase upgrade with zero regressions",
      "Feature work across the React frontend and NestJS backend",
      "Platform direction towards Expo and native",
    ],
  },
  {
    company: "Spherity",
    url: "https://www.spherity.com",
    logo: spherity,
    role: "Full Stack Software Engineer",
    period: "2022 – 2026",
    highlights: [
      "Architected and built caro.vc, a B2B identity SaaS for pharma compliance",
      "Led the React frontend rewrite: component library, animations, testing stack",
      "Authored ERC-7506 “Trusted Hint Registry”, funded by the Ethereum Foundation",
      "Advanced W3C-aligned standards in the Open-Credentialing Initiative",
    ],
  },
  {
    kind: "education",
    company: "TH Brandenburg",
    url: "https://www.th-brandenburg.de",
    logo: thb,
    role: "M.Sc. Business and Information Systems Engineering",
    period: "2019 – 2021",
    highlights: [
      "GPA 1.0, best of year",
      {
        text: "Thesis: an implementation-based evaluation framework for verifiable credential SDKs (1.0)",
        href: "/ssi_master_thesis.pdf",
      },
    ],
  },
  {
    company: "BCG Platinion",
    url: "https://www.bcgplatinion.com",
    logo: bcgplatinion,
    role: "Blockchain Engineer Intern",
    period: "2019 – 2020",
    highlights: [
      "Built prototype blockchain solutions for clients in several industries, from concept to presentation",
      "Supply chain and IoT demonstrator for aerospace",
      "Decentralized land register, an energy trading platform, and an Airbnb-style flat rental prototype",
      "ERC-20 token and a private Ethereum network used to show how the technology works",
    ],
  },
];
