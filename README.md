# workflows

Shared CI for my Bun web projects:

- `.github/workflows/site-ci.yml`: a reusable GitHub Actions workflow that runs lint, type check, unit tests, build and E2E tests, and reports coverage.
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
    permissions:
      contents: write
      pull-requests: write
```

Keep the `# main` comment: Renovate reads it to know which branch the SHA follows. Keep triggers and `concurrency` in the project. A called workflow sees the caller's `github` context, so the same concurrency group in both would make a run cancel itself.

The write permissions are for the coverage report; GitHub rejects the workflow without them. Only that job gets a write token, and it runs no project code.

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

CI also runs `bun lint`, `bun fmt --check`, `bun check` and `bun test --coverage`. These are Bun commands, so they need no scripts. A project that uses other tools can define a `lint`, `fmt` or `check` script, which Bun runs instead of its own command. `bun test` always runs Bun's test runner.

E2E tests run in Chromium only.

## Coverage

Each run shows Bun's full test and coverage output in its summary. On pull requests, CI also comments with the total coverage and a collapsed table by file, and updates that comment on later pushes.

On the default branch, CI writes `coverage.svg` to a `badges` branch, replacing whatever that branch held. The number is the line coverage from the table, rounded down. To show it in the project's README:

```markdown
![Coverage](/../badges/coverage.svg)
```

To fail CI on low coverage, set `coverageThreshold` under `[test]` in `bunfig.toml`.

## How updates spread

- **Workflow:** when `main` moves, Renovate opens a PR in each project that updates the pinned SHA. Renovate merges it on a later run if that project's CI passes, and leaves it open if CI fails.
- **Preset:** projects read `default.json` from `main` each time Renovate runs, so a change applies everywhere at once, with no PR.
- **Third-party actions:** Renovate opens PRs here on Fridays. Merge them by hand; they then spread like any other workflow change.
