<div align="center">

# Jayden Saha — Personal Engineering Portfolio

**A home for software projects, AI systems case studies, and engineering experience.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![WebGL2](https://img.shields.io/badge/Graphics-WebGL2-82cbbb)](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext)
[![Vercel](https://img.shields.io/badge/Deployment-Vercel-000000?style=flat&logo=vercel&logoColor=white)](https://vercel.com/)

**[Open live project](https://jaydens-dev-portfolio.vercel.app/)**

<img src="public/winter/share.jpg" alt="The illustrated cabin under the northern lights" width="900" />

</div>

---

## Contents

- [Overview](#overview)
- [Key Capabilities](#key-capabilities)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Verification](#verification)
- [Repository Layout](#repository-layout)

---

## Overview

Jayden Saha’s software engineering portfolio uses Next.js, React, TypeScript and custom WebGL2 shaders. The homepage pairs a winter landscape with four interactive studies and four smaller demos. The side projects include a touch-based spellcaster, sample flashcards, the generated Stacktris board and a city distance map.

## Winter scene and project data

- Run `npm run generate:winter` to rebuild the SVG-derived textures, still skies and social artwork from `scripts/winter.mjs`. Commit the output in `public/winter/`. The CSS fallback and WebGL2 renderer share framing and texture assets.
- Use the search button or Ctrl/⌘ K for the project palette, snowfall, aurora strength and hearth. System reduced motion uses the still illustration.
- `public/winter/stack.svg` is the [generated Stacktris board](https://github.com/ZenzerJs/Stacktris/blob/490ec98c59983776bdf9860ab0f2a43e270508d9/output/stack.svg). When updating it, review the SVG, update the integrity hash in `Stack.tsx` and verify the finale timing.
- Define each homepage study as a `HomepageProject` in `src/content/projects.ts`. Include its `field`, `question` and `summary`, then reference the same object in `homepageProjects` and `projects`. Keep the demo order in `src/components/winter/demos.ts` in sync.
- Add an optional `caseStudy` slug to the corresponding experience in `src/data/portfolio.ts` to link a job to a project.
- Run `npm run generate:tech-sprite` to refresh the technology icons from the development dependency `simple-icons`.
- When editing the catalog, keep the five search fields in `src/content/projectSearchIndex.ts` synchronized. The test suite verifies these entries. Study examples live in `src/components/winter/Experiments.tsx` and `Playground.tsx`. `src/content/ripple-equity.json` contains 390 aligned session dates with equal weight, EWMA and random forest equity values from the [published run](https://github.com/ZenzerJs/Ripple/blob/ac5b51bf3a52c7d0db4df6117501c0448c539550/frontend/public/runs/ripple-phase4b-to-6-lab.json).
- Run `node scripts/review-github.mjs` for candidate public projects and upstream contributions. The weekly workflow writes a review summary. Update `src/content/upstream.json` after reviewing new merges. No live GitHub requests are needed to load the website.

## Key Capabilities

- **Interactive studies** include an evidence check with synthetic text, paired coding-agent runs, exploratory replay results and a selectable hypergraph.
- **Project archive** supports keyword search, domain filters and deep links to individual case studies.
- **Automated SEO & Metadata**: Dynamic `src/app/icon.tsx`, `src/app/opengraph-image.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, and escaped JSON-LD structured data.
- **Security & Caching**: `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy` configured in `next.config.ts`, with `Cache-Control: public, max-age=0, must-revalidate` on PDF assets such as `/resume.pdf`.

---

## Architecture

```mermaid
flowchart LR
    N0["Structured content (projects.ts, portfolio.ts, courses.ts)"] --> N1["Next.js 16 App Router"]
    N1 --> N2["Custom WebGL2 aurora, SVG scenery and native controls"]
    N2 --> N3["Homepage, /projects Archive & /projects/[slug] Case Studies"]
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 16 (`App Router`, Server Components, `next/og`) |
| UI & Styling | React 19, Tailwind CSS v4 (`@tailwindcss/postcss`), `lucide-react` |
| Typography | Newsreader, Manrope and JetBrains Mono |
| Motion & Graphics | Custom WebGL2 shaders, SVG, CSS animations and Lenis |
| Testing & Quality | Vitest, TypeScript 5 (`tsc --noEmit`), ESLint 9 (`eslint-config-next`) |
| Deployment | Vercel (`vercel.json` asset caching and `next.config.ts` security headers) |

---

## Getting Started

### Prerequisites

- **Node.js**: `22.12+` (or `24+`)
- **npm**

### Local Development Setup

```bash
git clone https://github.com/ZenzerJs/portfolio.git
cd portfolio
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Verification

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Next.js development server |
| `npm run build` | Build the production Next.js bundle |
| `npm run start` | Serve the production build locally |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run the Vitest test suite (`vitest run`) |
| `npm run perf:lighthouse` | After building, check the homepage, archive and Ripple in Chrome. Mobile performance uses the median of three runs per page. Accessibility, best practices and SEO must pass every run. |
| `npm run perf:lighthouse -- --base-url=https://jaydens-dev-portfolio.vercel.app` | Run the same checks against the live site. Reports are saved in `.lighthouse/`. |

---

## Repository Layout

```text
portfolio/
├── .github/workflows/ci.yml   # GitHub Actions CI (typecheck, lint, test, build)
├── docs/images/               # Repository preview screenshot
├── public/
│   ├── projects/              # Captured project screenshots
│   └── resume.pdf             # Printable/downloadable resume
├── src/
│   ├── __tests__/             # Vitest unit & data-integrity tests
│   ├── app/                   # Next.js 16 App Router pages & metadata routes
│   │   ├── projects/          # Archive (/projects) and case studies (/projects/[slug])
│   │   ├── globals.css        # Tailwind v4 tokens & component styles
│   │   ├── icon.tsx           # Dynamic 64x64 PNG favicon
│   │   ├── layout.tsx         # Root shell & Newsreader / Manrope / JetBrains Mono fonts
│   │   ├── not-found.tsx      # 404 route
│   │   ├── opengraph-image.tsx# Dynamic 1200x630 Open Graph card
│   │   ├── page.tsx           # Portfolio homepage
│   │   ├── robots.ts          # Dynamic robots.txt
│   │   └── sitemap.ts         # Dynamic XML sitemap
│   ├── components/            # Modular React components (boreal, case-studies, hero, layout, ui, winter)
│   ├── content/               # Project metadata & case study entries (projects.ts)
│   ├── data/                  # Profile, experience, education & coursework data
│   └── lib/                   # Site configuration and URL helpers
├── next.config.ts             # Next.js config & security headers
├── vercel.json                # Vercel asset cache rules
└── vitest.config.mts          # Vitest configuration with @/* path alias
```

<div align="center">

*Built by [@ZenzerJs](https://github.com/ZenzerJs)*

</div>
