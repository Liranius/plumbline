# Acceptance examples

[简体中文](acceptance.zh-CN.md) · [Maintainer checks](verification.md) · [Scope](scope.md) · [Candidate checklist](release-candidate.md)

This page covers engineering checks on examples. For real tasks, see the [existing project evaluation guide](human-evaluation.md). Participants need not reproduce the examples. For everyday use see the [quick start](quickstart.md).

The table shows the offline Windows run on 2026-12-18 using the same sample before and after the repair. The CI restriction was exercised locally in CI mode. Commands and static summaries support maintainer verification.

<a id="coverage"></a>

## 1. A passing keyboard test with a coverage gap

| Injected change to the keyboard test | Before repair | After repair | After undoing the fault |
| --- | --- | --- | --- |
| Assign a number to a string | Exit 0 | Nonzero, `TS2322` in `keyboard.spec.ts` | Exit 0 |
| Replace `test` with `test.only` | Both lint commands exit 0 | Both report `playwright/no-focused-test` on that file and fail | Both exit 0 |
| List the focused test in CI | One test listed | `forbidOnly` rejects it | One normal test listed |

The click suite must catch every fault throughout. Require both Chromium interactions on the production build before and after repair. A tool startup error, unrelated diagnostic, empty test selection or changed source hash fails the experiment.

### Maintainer checks

Start at the checkout root with Node.js 24.21.0 and Git. The lines below are excerpts in output order. [Guide tests](../scripts/bundle/test_guides.py) replay both languages against the same files. No browser runs during inspection.

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary en
```

```text
Static inspection · no project commands run
Source: inspect.mjs · Declarations and configuration do not establish pass or fail
[project] apps/web/e2e/playwright.config.ts
  Files (1)  apps/web/e2e/keyboard.spec.ts
  forbidOnly  false
  Focus guard .github/workflows/ci.yml:30 test:keyboard missing
  Review  typescript, eslint, forbidOnly
```

Keep the click suite as a control. The [patch](../verification/cover-keyboard.patch) changes three checks and records a decision. With pnpm 12.4.2, network access and Chromium system libraries, run the following command in the same checkout.

```sh
node verification/dual-suite.mjs --install-browser
```

### Four variations on the repaired copy

| Variation | Static evidence | Command result |
| --- | --- | --- |
| Remove the keyboard path from the root tsconfig. Add a working child script without calling it | `typescript` remains in `review` | Root type check exits 0 on the injected error. Calling the child directly and then through the root rejects `TS2322` |
| Set `playwright/no-focused-test` to `warn` | `eslint.issues` records `warn` | Both lint commands warn and exit 0 |
| Add a later matching block with the rule set to `off` | `eslint.issues` records `off` | Both lint commands exit 0 without the diagnostic |
| Disable the configuration guard and give just one of two CI calls `--forbid-only` | `ciRuns` shows `missing` and `cli`. The `forbidOnly` review remains | The original call lists the focused test. The flagged call rejects it by name |

Check each CI file and line. A guard in configuration appears as `config`. Computed guards or rule levels may appear as `unknown` and require review. Every variation restores the source bytes. Confirm the effective ESLint configuration and warning thresholds in your project.

## 2. A package that installs despite a missing declaration

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-single --summary en
```

```text
package.json Missing runtime declarations vue
Knowledge identity preserve daybook sample-org/notes
[project] playwright.config.ts
```

Compare the Vue import with [package.json](../examples/existing-single/package.json). The original declaration is development-only. Keep the existing project and repository identity when moving Vue into runtime dependencies.

## 3. An Nx browser target outside pnpm membership

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary en
```

```text
apps/web/package.json Missing runtime declarations pinia, vue, vue-router
Knowledge identity preserve reader-web sample-org/reader
[project] apps/web-e2e/playwright.config.mts
  Nx  @reader/web-e2e:e2e apps/web-e2e/project.json cwd=apps/web-e2e .github/workflows/ci.yml
```

Follow the [target](../examples/existing-nx/apps/web-e2e/project.json) from the workflow. Verify all three existing projects with the browser installed above.

```sh
node verification/existing.mjs
```

Expect `pass 1 · changed 4` for the single package and `pass 1 · changed 5` for the workspace and Nx. All three must report `pass 2 · changed 0`. Require the expected application type failure to reach the root task, a successful repair, and an unchanged index, status and HEAD across passes. Nx must also run its uncached target and backend test. Preserve draft files and the original workspace membership.

Check all five standalone entries. With a good build left in place, the original samples still test the old page after the button breaks. After adoption, call the single-package script, the two workspace scripts for mouse and keyboard, the Nx root script and the Nx target independently. Each must build from a clean start, catch broken behavior even when old assets exist, and stop before testing if the build fails. Each must pass after restoration.

## 4. A fresh project from the installed Skills

Add Python 3.10+ and use the same browser setup. The verifier builds and installs its own ZIP in a temporary directory.

```sh
node verification/new-projects.mjs
```

Look for `PASS single`, `PASS workspace` and `PASS nx`. Each clean clone must reject a stale lockfile, recover from source and test failures, and change **Count 0** to **Count 1** in Chromium. An old review base with the same tree after a Git amend must be rejected. `live MCP not run` means the [live service and new session](new-projects.md) still need their own run.

For cached pnpm packages, metadata and a matching browser, replace `--install-browser` with `--offline` and append `--offline` to the other two verification commands. When reporting a failure include the layout, tool versions, command, exit code, target file, diagnostic and recovery result. Mark missing prerequisites as blocked. Remove private paths and Git metadata before sharing.
