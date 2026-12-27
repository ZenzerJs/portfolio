export type Experience = {
  period: string;
  company: string;
  role: string;
  description: string;
  caseStudy?: string;
};

export const profile = {
  name: "Jayden Saha",
  shortRole: "CS Student · Full-Stack & AI Systems",
  location: "Waterloo / GTA, ON",
  availability:
    "Open to 2027 internships in software engineering, data and finance",
  email: "jayden.saha.dev@gmail.com",
  available: true,
};

export const links = {
  github: "https://github.com/ZenzerJs",
  linkedin: "https://www.linkedin.com/in/jayden-saha/",
  resume: "/resume.pdf",
};

export const navSections = [
  { id: "top", label: "Overview" },
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills & experiments" },
  { id: "open-source", label: "Open source" },
  { id: "education", label: "Education" },
  { id: "contact", label: "Contact" },
] as const;

export const experiences: Experience[] = [
  {
    period: "May 2026 – Aug. 2026",
    company: "Trillium Health Partners",
    role: "Student – IT Operations (Software Development Co-op)",
    description:
      "I replaced spreadsheets tracking 1,000+ clinical software licenses with an internal portal and an on-premises assistant.",
    caseStudy: "clinical-license-tracker",
  },
  {
    period: "Feb. 2024 – June 2024",
    company: "Career Education Council",
    role: "App Developer",
    description:
      "Developed an iOS academic resource app in Swift and Xcode through mentored weekly sprints.",
  },
  {
    period: "Mar. 2022 – Present",
    company: "Volunteering MBC",
    role: "SAVVY Volunteer & Community Lead",
    description:
      "Facilitated biweekly cross-generational community sessions and coordinated regional volunteer events across Peel Region.",
  },
];

export const educationEntries = [
  {
    school: "Wilfrid Laurier University",
    country: "Waterloo, ON, Canada",
    degree: "Honours BSc — Computer Science",
    yearRange: "2025 – Expected April 2029",
  },
];
