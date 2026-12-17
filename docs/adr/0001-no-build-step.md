# 0001. No build step, no runtime libraries

**Context.** The brief allows vanilla JavaScript and CSS only. Edge Delivery serves the repository as it is, and module scripts load on demand per block.

**Decision.** No bundler, no transpiler, no runtime dependencies. Shared code lives in `/scripts` as ES modules; `package.json` has dev dependencies only (ESLint, Stylelint).

**Consequences.** What you read in the repo is what runs. Lighthouse's "minify JavaScript" (about 3 KiB) is accepted. Tests use Node's built-in `node:test`, so they add no dependency either.
