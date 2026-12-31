# workflows

Reusable GitHub Actions workflows for my projects.

`bun-site.yml` is the full pipeline for a site. It runs the four stages below, sets their order, and cancels a run when a newer one starts on the same branch or pull request.

| Workflow         | Jobs                                     | Scripts it runs                      | What else the project needs                                             |
| ---------------- | ---------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------- |
| `bun-checks.yml` | Lint and format check, type check        | `lint`, `fmt:check`, `check`         | Nothing                                                                 |
| `bun-test.yml`   | Unit tests, [coverage report](#coverage) | `test:coverage`                      | Write permissions for the coverage report                               |
| `bun-build.yml`  | Build                                    | `build`, which must write to `dist/` | Nothing                                                                 |
| `bun-e2e.yml`    | Playwright tests in Chromium             | `test:e2e`                           | `bun-build.yml` in the same run, and `@playwright/test` as a dependency |

They all need `packageManager` in `package.json` set to `bun@1.5.0` or later, and a committed `bun.lock`. Workflows for other toolchains get their own prefix.

This repository is public so that public projects can call the workflows. Don't put secrets or private details in it.

## What goes where

This repository decides how each job runs, which jobs make up a pipeline, and their order. A project decides when CI runs, which pipeline it uses, and what each script does.

## Use it in a project

Add this `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  ci:
    uses: AndrewWeinmann/workflows/.github/workflows/bun-site.yml@<commit SHA> # main
    permissions:
      contents: write
      pull-requests: write
```

Keep the `# main` comment: Renovate reads it to know which branch the SHA follows.

A project that needs a different set of jobs can call the stage files directly in the same way. It then sets its own order and `concurrency`; `bun-e2e.yml` needs `needs: build`.

## Scripts

A project with Bun's own tools needs these in `package.json`, plus its own `build` and `test:e2e`:

```json
"lint": "bun lint",
"fmt:check": "bun fmt --check",
"check": "bun check",
"test:coverage": "bun test --coverage"
```

To use another linter, formatter or type checker, change the script. `test:coverage` must run `bun test --coverage`, because the coverage report reads Bun's table. If `bunfig.toml` sets `coverageReporter`, it must include `"text"`.

A missing script fails its job. When a stage starts to need a new script, Renovate's pull request fails in each project until the project adds it.

If a project has Playwright tests, set `root` under `[test]` in `bunfig.toml` to a folder without them, such as `src`; otherwise `bun test` runs them and fails.

E2E tests get the output of the `build` script in `dist/`, so Playwright can serve either that or a dev server.

## Coverage

Each run shows Bun's full test and coverage output in its summary. On pull requests, CI also comments with the total coverage and a collapsed table by file, and updates that comment on later pushes. The unit test job fails if Bun prints no coverage table.

The write permissions are for this report; GitHub rejects the workflow without them. Only the report job gets a write token, and it runs no project code.

On the default branch, CI writes `coverage.svg` to a `badges` branch, replacing whatever that branch held. The number is the line coverage from the table, rounded down. To show it in the project's README:

```markdown
![Coverage](/../badges/coverage.svg)
```

The badge commit is marked `[skip ci]` so that Cloudflare Pages doesn't build the `badges` branch. Workers Builds may ignore that marker, so if a project has preview builds on, add `coverage.svg` to the excluded paths under **Settings** > **Build** > **Build watch paths**.

To fail CI on low coverage, set `coverageThreshold` under `[test]` in `bunfig.toml`.

## CI for this repository

`ci.yml` runs on every pull request, including Renovate's:

- **Actionlint** checks the workflow files, and runs shellcheck on their scripts. It doesn't check the inputs of actions pinned to a SHA.
- **Test site** runs `bun-site.yml` from the same commit on the small site in `test-site/`. The site's `package.json` and config files are in the root because the stages run there.

The pipeline doesn't get tested on job reruns. To check a change that affects them, rerun a single job on the pull request; "Re-run all jobs" starts without the old artifacts.

## How updates spread

Projects get updates through [Renovate](https://docs.renovatebot.com), using one of the [presets in tool-chest](https://github.com/AndrewWeinmann/tool-chest/tree/main/configs/renovate). When `main` moves, Renovate opens one PR per project that updates the pinned SHA. In projects that extend the `automerge-ci` preset, it merges that PR on a later run if CI passes, and leaves it open if CI fails. In projects that extend `base`, merge it by hand.

Renovate also opens PRs here for the third-party actions. Merge them by hand once CI passes; they then spread like any other change.
