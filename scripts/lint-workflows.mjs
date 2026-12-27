import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ACTIONLINT_IMAGE = "rhysd/actionlint:1.7.7";
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function normalizeArgs(args) {
  return args.map((arg) => {
    const resolved = path.resolve(process.cwd(), arg);
    const relative = path.relative(repoRoot, resolved).split(path.sep).join("/");
    if (!/^\.github\/workflows\/[^/]+\.ya?ml$/.test(relative)) {
      throw new Error(`Expected a workflow file in .github/workflows/, got: ${arg}`);
    }
    return relative;
  });
}

function commandExists(command, probeArgs) {
  const probe = spawnSync(command, probeArgs, { stdio: "ignore" });
  return !probe.error && probe.status === 0;
}

let args;
try {
  args = normalizeArgs(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exit(2);
}

if (commandExists("actionlint", ["-version"])) {
  const result = spawnSync("actionlint", args, {
    cwd: repoRoot,
    stdio: "inherit",
  });
  process.exit(result.status ?? 1);
}

if (commandExists("docker", ["--version"])) {
  const result = spawnSync(
    "docker",
    ["run", "--rm", "--network=none", "-v", `${repoRoot}:/repo:ro`, "-w", "/repo", ACTIONLINT_IMAGE, ...args],
    {
      cwd: repoRoot,
      stdio: "inherit",
    }
  );
  process.exit(result.status ?? 1);
}

process.stderr.write(
  `Error: neither 'actionlint' nor 'docker' was found on PATH.\n` +
    `Install actionlint locally or run Docker with ${ACTIONLINT_IMAGE} to lint .github/workflows/ files.\n`
);
process.exit(1);
