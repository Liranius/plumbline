# Find a missed Playwright suite

[简体中文](quickstart.zh-CN.md) · [Plumbline](../README.md)

Both browser suites can pass while the keyboard tests escape three checks. Start at the Plumbline checkout root. Only the verification step installs dependencies or runs the sample.

## 1. Inspect before installing

Use Node.js 24.21.0 and Git. No agent, Python environment or external checkout is needed.

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary en
```

The inspector reads the directory you supply, even when it sits inside a larger Git repository. It writes to stdout without importing project configuration. Omit `--summary en` for JSON. The main fields are `e2eSuites`, `unmatchedE2E`, `evidence.records` and `problems`. The full report also contains local paths, Git metadata and broader governance hints. Review it before sharing.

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

The click suite must reject all faults in both phases. Each phase must end with two passing Chromium tests and matching source hashes. The final line starts with `PASS`. An unrelated error, missing dependency, empty normal selection or failed recovery fails the run.

## 4. Inspect the result or troubleshoot

- Add `--keep` to retain the temporary directory. In that directory, run `git diff` for the three configuration changes and read the new decision file. The original files are staged in this disposable repository. Remove the retained copy when finished. Otherwise the script removes its temporary directory even after a failure. Package and browser caches persist.
- A missing offline package or metadata entry requires a run with registry access. If Chromium is missing, use `--install-browser`. The verifier needs a free loopback port and does not reuse another server.
- To exercise the inspector, patch and failure checks without pnpm or Chromium, run the tests below. They do not run the browser experiment.

```sh
node --test verification/dual-suite.test.mjs
```

For another project, pass its root only to `inspect.mjs`. Review dynamic configuration, workspace filters and Nx targets manually. The verifier accepts no target directory.
