<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Local Verification

Before committing or opening a pull request, run the same verification commands executed by the CI `verify` job (`.github/workflows/ci.yml`), in order:

1. `npm run typecheck` — TypeScript type checking (`tsc --noEmit`)
2. `npm run lint` — ESLint with zero warnings allowed (`eslint --max-warnings 0`)
3. `npm test` — Vitest unit test suite (`vitest run`)
4. `npm run build` — Production Next.js build (`next build`)

When modifying files under `.github/`, also run `actionlint` locally using `npm run lint:workflows`, the pinned CI Docker image, or a local `actionlint` binary:

```bash
npm run lint:workflows
# or directly with the pinned CI Docker image:
docker run --rm --network=none -v "$(pwd):/repo:ro" --workdir /repo rhysd/actionlint:1.7.7
# or, if installed locally:
actionlint
```
