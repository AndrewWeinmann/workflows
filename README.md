# workflows

Shared CI for my Bun web projects:

- `.github/workflows/site-ci.yml`: a reusable GitHub Actions workflow that runs lint, type check, unit tests, build and E2E tests.
- `default.json`: a [Renovate](https://docs.renovatebot.com) preset.

This repository is public so that public projects can call the workflow. Don't put secrets or private details in it.

## Use it in a project

`.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

permissions:
  contents: read

jobs:
  ci:
    uses: AndrewWeinmann/workflows/.github/workflows/site-ci.yml@<commit SHA> # main
    secrets:
      CODECOV_TOKEN: ${{ secrets.CODECOV_TOKEN }}
```

Keep the `# main` comment: Renovate reads it to know which branch the SHA follows. Keep triggers and `concurrency` in the project. A called workflow sees the caller's `github` context, so the same concurrency group in both would make a run cancel itself.

`renovate.json`:

```json
{
	"$schema": "https://docs.renovatebot.com/renovate-schema.json",
	"extends": ["github>AndrewWeinmann/workflows"]
}
```

The [Renovate GitHub App](https://github.com/apps/renovate) needs access to the project.

## What a project needs

| File | Requirement |
| --- | --- |
| `package.json` | `packageManager` set to `bun@1.5.0` or later, a `build` script that writes to `dist/`, a `test:e2e` script, and `@playwright/test` as a dependency |
| `bun.lock` | Committed; CI installs with `--frozen-lockfile` |
| `bunfig.toml` | `coverageReporter = ["text", "lcov"]` under `[test]`, for the coverage summary and Codecov |

CI also runs `bun lint`, `bun fmt --check`, `bun check` and `bun test --coverage`. These are Bun commands, so they need no scripts. A project that uses other tools can define a `lint`, `fmt` or `check` script, which Bun runs instead of its own command. `bun test` always runs Bun's test runner.

E2E tests run in Chromium only. `CODECOV_TOKEN` is optional; without it, CI still passes but Codecov rejects uploads from private repositories.

## How updates spread

- **Workflow:** when `main` moves, Renovate opens a PR in each project that updates the pinned SHA. Renovate merges it on a later run if that project's CI passes, and leaves it open if CI fails.
- **Preset:** projects read `default.json` from `main` each time Renovate runs, so a change applies everywhere at once, with no PR.
- **Third-party actions:** Renovate opens PRs here on Fridays. Merge them by hand; they then spread like any other workflow change.
