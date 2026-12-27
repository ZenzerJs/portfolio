import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const getArg = (prefix, fallback) => {
  const hit = args.find((arg) => arg.startsWith(`${prefix}=`));
  return hit ? hit.slice(prefix.length + 1) : fallback;
};

const baseUrlArg = getArg("--base-url", "").replace(/\/+$/, "");
const outDir = path.resolve(process.cwd(), getArg("--out-dir", ".lighthouse"));
const mobileRuns = Number(getArg("--runs", "3"));
if (!Number.isSafeInteger(mobileRuns) || mobileRuns < 1) {
  throw new Error("--runs must be a positive integer");
}
const port = Number(getArg("--port", "3099")) || 3099;

const CHECKS = [
  {
    name: "Homepage (mobile)",
    route: "/",
    preset: "mobile",
    runs: mobileRuns,
    budget: {
      performance: 90,
      accessibility: 100,
      bestPractices: 100,
      seo: 100,
      lcpMs: 2500,
      tbtMs: 200,
      cls: 0.1,
    },
  },
  {
    name: "Homepage (desktop)",
    route: "/",
    preset: "desktop",
    runs: 1,
    budget: {
      performance: 95,
      accessibility: 100,
      bestPractices: 100,
      seo: 100,
      lcpMs: 1800,
      tbtMs: 150,
      cls: 0.1,
    },
  },
  {
    name: "Project archive (mobile)",
    route: "/projects",
    preset: "mobile",
    runs: mobileRuns,
    budget: {
      performance: 95,
      accessibility: 100,
      bestPractices: 100,
      seo: 100,
      lcpMs: 2500,
      tbtMs: 200,
      cls: 0.1,
    },
  },
  {
    name: "Ripple case study (mobile)",
    route: "/projects/ripple",
    preset: "mobile",
    runs: mobileRuns,
    budget: {
      performance: 95,
      accessibility: 100,
      bestPractices: 100,
      seo: 100,
      lcpMs: 2500,
      tbtMs: 200,
      cls: 0.1,
    },
  },
];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function findChromePath() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
        ]
      : [
          "/usr/bin/google-chrome",
          "/usr/bin/chromium",
          "/usr/bin/chromium-browser",
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        ];
  return candidates.find((candidate) => fs.existsSync(candidate)) ?? "";
}

async function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Server still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

function runLighthouseOnce(url, preset, outputFile, chromePath) {
  const localCli = path.resolve(
    process.cwd(),
    "node_modules",
    "lighthouse",
    "cli",
    "index.js",
  );
  const hasLocalCli = fs.existsSync(localCli);

  const lhArgs = [
    url,
    "--output=json",
    `--output-path=${outputFile}`,
    "--quiet",
    "--chrome-flags=--headless=new --disable-dev-shm-usage",
    ...(preset === "desktop" ? ["--preset=desktop"] : []),
  ];

  const [command, cliArgs] = hasLocalCli
    ? [process.execPath, [localCli, ...lhArgs]]
    : process.env.npm_execpath
      ? [process.execPath, [process.env.npm_execpath, "exec", "--yes", "--", "lighthouse@13", ...lhArgs]]
      : ["npx", ["--yes", "lighthouse@13", ...lhArgs]];

  const env = { ...process.env };
  if (chromePath) env.CHROME_PATH = chromePath;

  const result = spawnSync(command, cliArgs, {
    stdio: ["ignore", "pipe", "pipe"],
    env,
  });

  if (result.status !== 0 || !fs.existsSync(outputFile)) {
    const stderr = result.stderr?.toString("utf8") ?? "";
    throw new Error(
      `Lighthouse failed for ${url} (${preset}): ${stderr.slice(0, 600)}`,
    );
  }

  const report = JSON.parse(fs.readFileSync(outputFile, "utf8"));
  const transferBytes = (
    report.audits["network-requests"]?.details?.items ?? []
  ).reduce((sum, item) => sum + (item.transferSize ?? 0), 0);

  return {
    performance: Math.round((report.categories.performance?.score ?? 0) * 100),
    accessibility: Math.round(
      (report.categories.accessibility?.score ?? 0) * 100,
    ),
    bestPractices: Math.round(
      (report.categories["best-practices"]?.score ?? 0) * 100,
    ),
    seo: Math.round((report.categories.seo?.score ?? 0) * 100),
    lcpMs: Math.round(
      report.audits["largest-contentful-paint"]?.numericValue ?? 0,
    ),
    tbtMs: Math.round(
      report.audits["total-blocking-time"]?.numericValue ?? 0,
    ),
    cls: Number(
      (report.audits["cumulative-layout-shift"]?.numericValue ?? 0).toFixed(4),
    ),
    transferKB: Math.round(transferBytes / 1024),
  };
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const chromePath = findChromePath();

  let server = null;
  const baseUrl = baseUrlArg || `http://127.0.0.1:${port}`;

  if (!baseUrlArg) {
    const nextCli = path.resolve(
      process.cwd(),
      "node_modules",
      "next",
      "dist",
      "bin",
      "next",
    );
    server = spawn(
      process.execPath,
      [nextCli, "start", "-H", "127.0.0.1", "-p", String(port)],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
  }

  const rows = [];
  const failures = [];

  try {
    await waitForServer(baseUrl);
    for (const check of CHECKS) {
      const slug = check.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const samples = [];
      for (let i = 0; i < check.runs; i++) {
        const outputFile = path.join(outDir, `${slug}-run-${i + 1}.json`);
        samples.push(
          runLighthouseOnce(
            `${baseUrl}${check.route}`,
            check.preset,
            outputFile,
            chromePath,
          ),
        );
      }

      const summary = {
        name: check.name,
        runs: check.runs,
        performance: Math.round(median(samples.map((s) => s.performance))),
        accessibility: Math.min(...samples.map((s) => s.accessibility)),
        bestPractices: Math.min(...samples.map((s) => s.bestPractices)),
        seo: Math.min(...samples.map((s) => s.seo)),
        lcpMs: Math.round(median(samples.map((s) => s.lcpMs))),
        tbtMs: Math.round(median(samples.map((s) => s.tbtMs))),
        cls: Number(median(samples.map((s) => s.cls)).toFixed(4)),
        transferKB: Math.round(median(samples.map((s) => s.transferKB))),
      };
      rows.push(summary);

      const b = check.budget;
      if (summary.performance < b.performance)
        failures.push(
          `${check.name}: Performance ${summary.performance} < ${b.performance}`,
        );
      if (summary.accessibility < b.accessibility)
        failures.push(
          `${check.name}: Accessibility ${summary.accessibility} < ${b.accessibility}`,
        );
      if (summary.bestPractices < b.bestPractices)
        failures.push(
          `${check.name}: Best Practices ${summary.bestPractices} < ${b.bestPractices}`,
        );
      if (summary.seo < b.seo)
        failures.push(`${check.name}: SEO ${summary.seo} < ${b.seo}`);
      if (summary.lcpMs > b.lcpMs)
        failures.push(`${check.name}: LCP ${summary.lcpMs}ms > ${b.lcpMs}ms`);
      if (summary.tbtMs > b.tbtMs)
        failures.push(`${check.name}: TBT ${summary.tbtMs}ms > ${b.tbtMs}ms`);
      if (summary.cls > b.cls)
        failures.push(`${check.name}: CLS ${summary.cls} > ${b.cls}`);
    }
  } finally {
    if (server) {
      server.kill("SIGTERM");
    }
  }

  const lines = [
    "## Lighthouse Performance Report",
    "",
    "| Check | Runs | Perf | A11y | BP | SEO | LCP | TBT | CLS | Transfer |",
    "| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...rows.map(
      (r) =>
        `| ${r.name} | ${r.runs} | ${r.performance} | ${r.accessibility} | ${r.bestPractices} | ${r.seo} | ${(r.lcpMs / 1000).toFixed(2)}s | ${r.tbtMs}ms | ${r.cls} | ${r.transferKB} KB |`,
    ),
    "",
  ];

  const markdown = lines.join("\n");
  fs.writeFileSync(path.join(outDir, "summary.md"), markdown, "utf8");
  console.log(markdown);

  const summaryPath =
    process.env.LIGHTHOUSE_SUMMARY_PATH || process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    fs.appendFileSync(summaryPath, markdown + "\n");
  }

  if (failures.length > 0) {
    console.error("Lighthouse budget checks failed:");
    for (const failure of failures) {
      console.error(`  - ${failure}`);
    }
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
