// Read only. Candidate URLs go to the run summary, never directly into the site.
import { appendFile, readFile } from "node:fs/promises";
const headers = { Accept: "application/vnd.github+json" };
if (process.env.GH_TOKEN)
  headers.Authorization = "Bearer " + process.env.GH_TOKEN;
async function list(endpoint, search = false) {
  const all = new Map();
  for (let page = 1; ; page++) {
    const response = await fetch(
      "https://api.github.com/" + endpoint + "&per_page=100&page=" + page,
      { headers },
    );
    if (!response.ok)
      throw new Error(
        "GitHub returned " + response.status + " for " + endpoint,
      );
    const data = await response.json();
    if (data.incomplete_results) throw new Error("Incomplete GitHub search");
    const rows = search ? data.items : data;
    for (const item of rows) all.set(item.id, item);
    if (!response.headers.get("link")?.includes('rel="next"'))
      return [...all.values()];
  }
}
const [repos, prs, catalog, merged] = await Promise.all([
  list("users/ZenzerJs/repos?type=owner"),
  list(
    "search/issues?q=" +
      encodeURIComponent(
        "author:ZenzerJs is:pr is:merged is:public -user:ZenzerJs",
      ),
    true,
  ),
  readFile("src/content/projects.ts", "utf8"),
  readFile("src/content/upstream.json", "utf8").then(JSON.parse),
]);
const ignored = new Set([
  "portfolio",
  "ZenzerJs",
  "odin-recipes",
  "shan-transversal-r9",
]);
const missing = repos.filter(
  (r) =>
    !r.private &&
    !r.fork &&
    !r.archived &&
    !ignored.has(r.name) &&
    !catalog.includes('"' + r.html_url + '"'),
);
const upstream = prs.filter(
  (p) =>
    !merged.some(
      (m) =>
        p.html_url === "https://github.com/" + m.repo + "/pull/" + m.number,
    ),
);
// A merged change in someone's fork does not count as an upstream contribution.
const urls = [];
for (const api of new Set(upstream.map((p) => p.repository_url))) {
  const response = await fetch(api, { headers });
  if (!response.ok) throw new Error("Repository lookup failed for " + api);
  const repo = await response.json();
  if (!repo.fork && !repo.private)
    urls.push(
      ...upstream
        .filter((p) => p.repository_url === api)
        .map((p) => p.html_url),
    );
}
const report = [
  "## Public repositories",
  ...missing.map((r) => "- " + r.html_url),
  "## Merged upstream contributions",
  ...urls.map((url) => "- " + url),
  "",
  "Found " +
    missing.length +
    " projects and " +
    urls.length +
    " contributions to review.",
].join("\n");
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY)
  await appendFile(process.env.GITHUB_STEP_SUMMARY, report + "\n");
