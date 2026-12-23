import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ACTIONLINT_IMAGE = "rhysd/actionlint:1.7.7";
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function normalizeArgs(args) {
  return args.map((arg) => {
    if (arg.startsWith("-")) {
      return arg;
    }
    const resolved = path.isAbsolute(arg) ? arg : path.resolve(repoRoot, arg);
    const relative = path.relative(repoRoot, resolved);
    if (!relative.startsWith("..") && !path.isAbsolute(relative)) {
      return relative.split(path.sep).join("/");
    }
    return arg.replaceAll("\\", "/");
  });
}

function commandExists(command, probeArgs) {
  const probe = spawnSync(command, probeArgs, { stdio: "ignore" });
  return !probe.error && probe.status === 0;
}

const args = normalizeArgs(process.argv.slice(2));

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
    ["run", "--rm", "-v", `${repoRoot}:/repo`, "-w", "/repo", ACTIONLINT_IMAGE, ...args],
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
