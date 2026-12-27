import Link from "next/link";
import { ArrowRight, ArrowUpRight, ArrowUp, GitMerge } from "lucide-react";
import { Hero } from "@/components/hero/Hero";
import { Experiment, Stack } from "@/components/winter/Experiments";
import { CopyEmailButton } from "@/components/layout/CopyEmailButton";
import {
  profile,
  links,
  experiences,
  educationEntries,
} from "@/data/portfolio";
import { getHomepageProjects } from "@/content/projects";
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
    "I built ResumeForge to match a résumé to a job without inventing experience. Try adding a claim that the original note can’t support.",
  ],
  "ai-lab": [
    "Agent evaluation",
    "When is a plan worth the extra tokens?",
    "I ran the same coding tasks with and without a structured workflow. In these paired runs both approaches passed, but the cheaper one changed with the task.",
  ],
  ripple: [
    "Financial ML",
    "Does a better forecast pay off?",
    "I replayed four ETFs with identical cost assumptions. In this exploratory backtest, equal weighting finished ahead of my supervised models. The data had been examined before.",
  ],
  "open-math-lab": [
    "Combinatorics",
    "How few vertices can touch every edge?",
    "Each oval represents an edge containing nine vertices. Try removing the shared vertex. This small example illustrates one of the problems I study with written proofs and Lean 4.",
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
          {getHomepageProjects().map(
            ({ slug, image, title, repoUrl, liveUrl }) => {
              const [field, question, summary] =
                stories[slug as keyof typeof stories];
              return (
                <article className="story" key={slug}>
                  <div className="story-copy">
                    <div className="eyebrow">{field}</div>
                    <h3>{title}</h3>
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
                        <a href={liveUrl}>
                          Visit <ArrowUpRight size={16} />
                        </a>
                      )}
                      <a href={repoUrl}>
                        GitHub <ArrowUpRight size={16} />
                      </a>
                    </div>
                  </div>
                  <Experiment slug={slug} image={image} title={title} />
                </article>
              );
            },
          )}
        </section>
        <section className="chapter-block" id="skills" tabIndex={-1}>
          <div>
            <div className="eyebrow">Experiments</div>
            <h2>
              On the <i>side</i>
            </h2>
            <p>A few tools I use for school, play and programming.</p>
          </div>
          <div>
            <Stack />
            {[
              [
                "stacktris",
                "Stacktris",
                "Generate a falling-block SVG for a GitHub README.",
              ],
              [
                "note-creator",
                "NoteCreator",
                "Turn lectures into typeset notes and Anki cards.",
              ],
              [
                "arcane-hand-casting",
                "Arcane Handcasting",
                "Cast spells with hand tracking. Built with a friend.",
              ],
            ].map(([slug, name, desc]) => (
              <Link href={"/projects/" + slug} key={slug} className="entry">
                <div>
                  <strong>{name}</strong>
                  <p>{desc}</p>
                </div>
                <ArrowUpRight />
              </Link>
            ))}
            <Link className="journal-link" href="/projects">
              Browse projects and coursework <ArrowRight size={18} />
            </Link>
          </div>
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
          <div className="journal-links">
            <a href={"mailto:" + profile.email}>{profile.email}</a>
            <CopyEmailButton email={profile.email} />
          </div>
          <div className="chapter">
            <div className="journal-links">
              <a href={links.linkedin}>
                LinkedIn <ArrowUpRight size={16} />
              </a>
              <a href={links.github}>
                GitHub <ArrowUpRight size={16} />
              </a>
              <a href={links.resume}>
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
