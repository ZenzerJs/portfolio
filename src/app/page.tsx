import { ViewTransition } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ArrowUp, GitMerge } from "lucide-react";
import { Hero } from "@/components/hero/Hero";
import { Experiment } from "@/components/winter/Experiments";
import { CopyEmailButton } from "@/components/layout/CopyEmailButton";
import {
  profile,
  links,
  experiences,
  educationEntries,
} from "@/data/portfolio";
import { DemoNavigator } from "@/components/winter/DemoNavigator";
import { Playground } from "@/components/winter/Playground";
import { Valley } from "@/components/winter/Valley";
import { getHomepageProjects, projects } from "@/content/projects";
import contributions from "@/content/upstream.json";
import { siteConfig } from "@/lib/site";

const structuredData = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  url: siteConfig.url.toString(),
  jobTitle: profile.shortRole,
  email: profile.email,
  sameAs: [links.github, links.linkedin],
};

const stories = {
  resumeforge: [
    "Local-first editor",
    "Can a résumé editor defend its edits?",
    "ResumeForge checks résumé edits against the original notes. Main CI passes 1,374 unit, 18 PostgreSQL integration, and 10 browser tests. See what happens when you add an unsupported claim.",
  ],
  "ai-lab": [
    "Agent evaluation",
    "When is a plan worth the extra tokens?",
    "I ran each coding task with and without a structured workflow across 1,008 recorded runs, 41 tasks, and 9 models. Both approaches passed here, but the cheaper one varied by task.",
  ],
  ripple: [
    "Financial ML",
    "Does a better forecast pay off?",
    "Drag through a four-ETF replay with trading costs included. Equal weighting finished ahead of my supervised models in this exploratory test on previously studied data.",
  ],
  "open-math-lab": [
    "Combinatorics",
    "How few vertices can touch every edge?",
    "Each oval represents an edge containing nine vertices. Try covering both edges with a single point. This small example illustrates one of the problems I study with written proofs and Lean 4.",
  ],
} as const;
export default function HomePage() {
  const education = educationEntries[0];
  return (
    <main id="main-content" className="portfolio-home">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <Hero />
      <div className="journal">
        <section id="work" tabIndex={-1}>
          <div className="chapter">
            <div>
              <div className="eyebrow">Selected work</div>
              <h2>
                What I put <i>to the test</i>
              </h2>
            </div>
            <Link className="journal-link" href="/projects">
              All projects <ArrowRight size={19} />
            </Link>
          </div>
          <DemoNavigator>
            {getHomepageProjects().map(
              ({ slug, image, title, repoUrl, liveUrl }, index) => {
                const [field, question, summary] =
                  stories[slug as keyof typeof stories];
                return (
                  <article className={"story vista-" + slug} key={slug}>
                    <Valley index={index} />
                    <div className="story-copy">
                      <div className="eyebrow">{field}</div>
                      <ViewTransition
                        name={"title-" + slug}
                        share="winter-title"
                        default="none"
                      >
                        <h3>{title}</h3>
                      </ViewTransition>
                      <h4>{question}</h4>
                      <p>{summary}</p>
                      <div className="journal-links">
                        <Link
                          transitionTypes={["nav-forward"]}
                          href={"/projects/" + slug}
                        >
                          Case study <ArrowRight size={17} />
                        </Link>
                        {liveUrl && (
                          <a
                            href={liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Visit <ArrowUpRight size={16} />
                          </a>
                        )}
                        <a
                          href={repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          GitHub <ArrowUpRight size={16} />
                        </a>
                      </div>
                    </div>
                    <Experiment
                      navigable
                      slug={slug}
                      image={image}
                      title={title}
                    />
                  </article>
                );
              },
            )}
            <section id="skills" tabIndex={-1}>
              <div className="chapter">
                <div>
                  <div className="eyebrow">Experiments</div>
                  <h2>
                    On the <i>side</i>
                  </h2>
                </div>
                <Link className="journal-link" href="/projects">
                  Explore the archive <ArrowRight size={18} />
                </Link>
              </div>
              <Playground
                links={Object.fromEntries(
                  projects.map((p) => [p.slug, p.liveUrl ?? p.repoUrl ?? ""]),
                )}
              />
            </section>
          </DemoNavigator>
        </section>
        <section className="chapter-block" id="open-source">
          <div>
            <div className="eyebrow">Merged pull requests</div>
            <h2>
              Open <i>source</i>
            </h2>
          </div>
          <div>
            {contributions.map(({ repo, number, title }) => (
              <a
                target="_blank"
                rel="noopener noreferrer"
                key={repo + number}
                className="entry"
                href={"https://github.com/" + repo + "/pull/" + number}
              >
                <div>
                  <small>
                    <GitMerge size={15} />
                    {repo.split("/")[1]} #{number}
                  </small>
                  <strong>{title}</strong>
                </div>
                <ArrowUpRight />
              </a>
            ))}
          </div>
        </section>
        <section className="chapter-block" id="experience" tabIndex={-1}>
          <div>
            <div className="eyebrow">Experience & education</div>
            <h2>
              My <i>background</i>
            </h2>
          </div>
          <div>
            {experiences.map((job, i) => (
              <div className="entry" key={job.company}>
                <div>
                  <small>{job.period}</small>
                  <strong>{job.company}</strong>
                  <p>{job.role}</p>
                  <p>
                    {i === 0
                      ? "I replaced spreadsheets tracking 1,000+ clinical software licenses with an internal portal and an on-premises assistant."
                      : job.description}
                  </p>
                  {i === 0 && (
                    <Link
                      className="journal-link"
                      href="/projects/clinical-license-tracker"
                    >
                      Read the case study <ArrowRight size={17} />
                    </Link>
                  )}
                </div>
              </div>
            ))}
            <div id="education" tabIndex={-1} className="entry">
              <div>
                <small>{education.yearRange}</small>
                <strong>{education.school}</strong>
                <p>
                  {education.degree} · {education.country}
                </p>
              </div>
            </div>
          </div>
        </section>
        <footer id="contact" tabIndex={-1}>
          <div className="eyebrow">Contact</div>
          <h2>
            Get in <i>touch</i>
          </h2>
          {profile.available && (
            <p className="availability">
              {profile.availability} · {profile.location}
            </p>
          )}
          <div className="journal-links">
            <a href={"mailto:" + profile.email}>{profile.email}</a>
            <CopyEmailButton email={profile.email} />
          </div>
          <div className="chapter">
            <div className="journal-links">
              <a
                href={links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn <ArrowUpRight size={16} />
              </a>
              <a href={links.github} target="_blank" rel="noopener noreferrer">
                GitHub <ArrowUpRight size={16} />
              </a>
              <a href={links.resume} target="_blank" rel="noopener noreferrer">
                Résumé <ArrowUpRight size={16} />
              </a>
            </div>
            <a className="journal-link" href="#top">
              Back to the cabin <ArrowUp size={17} />
            </a>
          </div>
        </footer>
      </div>
    </main>
  );
}
