# Find a missed Playwright suite

[简体中文](quickstart.zh-CN.md) · [Plumbline](../README.md) · [Scope](scope.md) · [Acceptance examples](acceptance.md)

Both browser suites can pass while the keyboard tests escape three checks. Start at the Plumbline checkout root. Steps 1 and 2 need no install. Stop after step 2 for a read-only review.

Use a trusted source checkout containing `examples/`, `skills/` and `verification/`. The standalone Skills ZIP omits the examples and verifiers. Extract the matching source archive or run `git clone --no-local . ../plumbline-trial` in an existing checkout and open the new directory. Git clones include only committed changes.

## 1. Inspect before installing

Use Node.js 24.21.0 and Git. No agent, Python environment or external checkout is needed.

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary en
```

The inspector reads the directory you supply, even when it sits inside a larger Git repository. It writes to stdout without importing project configuration. Omit `--summary en` for JSON. The main fields are `e2eSuites`, `unmatchedE2E`, `evidence.records` and `problems`. The full report also contains local paths, Git metadata and broader governance hints. Review it before sharing.

Read `e2eSuites[].review` for gaps in each suite. An empty `problems` array means no reading or parsing problems were recorded. The keyboard suite still has three gaps. `ESLint —` means the inspector could not confirm a blocking Playwright rule. A general lint task may still scan the file.

| Suite | Evidence | What to check |
| --- | --- | --- |
| [Click](../examples/dual-suite/playwright.config.ts) | One file, `test:e2e`, root tsconfig, Playwright lint rule, `forbidOnly: true` | Keep this as the control |
| [Keyboard](../examples/dual-suite/apps/web/e2e/playwright.config.ts) | One file, `test:keyboard`, `forbidOnly: false` | Look for `typescript, eslint, forbidOnly` |
| [Documentation](../examples/dual-suite/docs/example/playwright.config.ts) | One file with no script or workflow call | Keep it auxiliary |

Both project commands appear in the [example workflow](../examples/dual-suite/.github/workflows/ci.yml). These are static references. The workflow belongs to the sample and does not run automatically from its nested location in Plumbline. File counts are not executed test counts.

## 2. Review the proposed change

The [local tsconfig](../examples/dual-suite/apps/web/e2e/tsconfig.json) exists, but the [root type command](../examples/dual-suite/package.json) never selects it. The [ESLint configuration](../examples/dual-suite/eslint.config.mjs) parses TypeScript in both locations and applies the focused-test rule only under the root `e2e/`.

Read the [repair patch](../verification/cover-keyboard.patch). It adds the keyboard files to the root type check and the dedicated lint rule, turns on `forbidOnly` in CI for the keyboard suite, and records the decision and its sources in `docs/engineering-governance.md`. You can stop here for read-only use.

## 3. Prove the difference in a disposable copy

Use pnpm 12.4.2. For the first run, allow package and browser downloads. On Linux, the host also needs Chromium's system libraries.

```sh
node verification/dual-suite.mjs --install-browser
```

With the matching Chromium already installed, omit `--install-browser`. If the pnpm package store and registry metadata are also cached, use this offline alternative.

```sh
node verification/dual-suite.mjs --offline
```

The verifier creates a temporary Git repository without a remote, checks repeated inspection, installs from the frozen lockfile and sets `CI=true`. It injects one fault at a time, restores the original bytes, and runs Chromium against the production build. It then applies the patch, checks that a second application makes no edits, and repeats the experiment. The repository copy in `examples/` stays intentionally incomplete.

| Keyboard probe | Before repair | After repair | Restored |
| --- | --- | --- | --- |
| Assign a number to a string | Exit 0 | Nonzero, `TS2322` in the keyboard file | Exit 0 |
| Use `test.only` with ESLint, directly and via root lint | Exit 0 | Nonzero, `playwright/no-focused-test` in that file | Exit 0 |
| Run Playwright with `--list` on that focused test | Exit 0 | Nonzero, `forbidOnly` names the keyboard test | Exit 0, one test listed |

The verifier also tries an unused type script, a warning, a later rule override and mixed CI calls. See the [expected results](acceptance.md). The click suite must reject all faults in both phases. Each phase must end with two passing Chromium tests and matching source hashes. The final line starts with `PASS`. An unrelated error, missing dependency, empty normal selection or failed recovery fails the run.

## 4. Inspect the result or troubleshoot

- Add `--keep` to retain the temporary directory. In that directory, run `git diff` for the three configuration changes and read the new decision file. The original files are staged in this disposable repository. Remove the retained copy when finished. Otherwise the script removes its temporary directory even after a failure. Package and browser caches persist.
- A missing offline package or metadata entry requires a run with registry access. If Chromium is missing, use `--install-browser`. The verifier needs a free loopback port and does not reuse another server.
- To exercise the inspector, patch and failure checks without pnpm or Chromium, run the tests below. They do not run the browser experiment.

```sh
node --test verification/dual-suite.test.mjs
```

For another project, pass its root only to `inspect.mjs`. Review dynamic configuration, workspace filters and Nx targets manually. The verifier accepts no target directory.

<a id="existing-projects"></a>

## 5. Verify adoption in existing projects

Run the two read-only checks from the checkout root.

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-single --summary en
node skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary en
```

| Example | Expected finding | Preserve |
| --- | --- | --- |
| [Vue single package](../examples/existing-single/) | The app imports Vue but declares it only as a development dependency. The pnpm settings define no workspace members | `daybook`, `sample-org/notes` and the historical standards record |
| [pnpm workspace](../examples/dual-suite/) | The keyboard suite misses three checks | The working click suite and original application boundaries |
| [Mixed Nx workspace](../examples/existing-nx/) | The app imports Pinia, Vue and Vue Router, all declared only at the root. CI runs a separate browser project | `reader-web`, `sample-org/reader`, the backend task and the browser project's exclusion from pnpm membership |

Follow `@reader/web-e2e:e2e` from the [workflow](../examples/existing-nx/.github/workflows/ci.yml) to the [target](../examples/existing-nx/apps/web-e2e/project.json) and its [configuration](../examples/existing-nx/apps/web-e2e/playwright.config.mts) relative to the working directory. Omit the summary option to inspect `e2eSuites[].nxTargets` and `nxReview`. Review plugin inference, conflicting definitions and dynamic calls separately. The unreferenced documentation example remains auxiliary.

`runtimeDependencies` compares common literal imports under the app's `src/`, including Vue script blocks, with its own manifest. It skips type-only imports and tests. Check custom aliases, other source layouts and computed names separately. `evidence.knowledge` reports existing bindings and compares them with HEAD at a Git root. Removing a remote does not change an identity. Incomplete bindings, differences from HEAD or conflicting current governance records stop the example repair.

Use the same Node, pnpm, Git and Chromium setup as above. Add `--install-browser` for a first browser install or `--offline` when packages and metadata are cached.

```sh
node verification/existing.mjs
```

The [verifier](../verification/existing.mjs) creates a baseline commit, a partially staged file and an untracked draft in each disposable repository without a remote. Select one layout with `--layout single`, `--layout workspace` or `--layout nx`. Add `--keep` to inspect the copies. Single and Nx repairs reuse existing versions, update the lockfile, enable the focused-test guard in CI and extend the decision record. The pnpm workspace uses the dual-suite patch.

Expect `changed 4` on the first pass and `changed 0` on the second for each example. Both passes run a frozen install, root checks and Chromium. Nx also checks the effective project graph, an uncached browser target and the backend test. A temporary `TS2322` in application code must fail the root task and recover after restoration. A final `PASS` means source hashes, Git index, working tree status and HEAD matched across passes. No Basic Memory service is started.

For dependency-free inspection and failure tests only, run

```sh
node --test verification/dual-suite.test.mjs verification/existing.test.mjs
```

## 6. Verify newly generated applications

Add Python 3.10+ and reuse the browser from step 3. The verifier installs both Skills in a temporary directory and checks three new projects. Expect one `PASS` per layout.

```sh
node verification/new-projects.mjs
```

To keep a new project, follow the [trial installation](distribution.md) and choose a new directory next to the checkout. Review the preview before running the second command. Replace `single` with `workspace` or `nx` for the other layouts.

```sh
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader --dry-run
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader
```

Review the generated README, repository identity and notices before the first install. Commit the reviewed lockfile and use frozen installation for subsequent clones.

The [new project guide](new-projects.md) covers clean clones, install failures, real commits, Chromium and rewritten Git history for all three layouts. Live knowledge services and a fresh Codex session are opt-in.
