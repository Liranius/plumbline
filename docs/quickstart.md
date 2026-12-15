# Quick start · Taking over an existing project

[简体中文](quickstart.zh-CN.md) · [Plumbline](../README.md) · [Scope](scope.md) · [Acceptance examples](acceptance.md)

Pick one path. You need Git and Node.js 24.21.0. Read-only inspection needs no project dependencies.

- **Review your project** → [Ask an agent or run the inspector](#your-project) to decide what to change.
- **Try a complete example first** → [Review a proposed merge](#walkthrough) using a trusted copy of the Plumbline source. The standalone Skills ZIP omits the examples.
- **Other tasks** → [Adopt selected changes](#adopt), [record decisions](#knowledge), [compare existing layouts](#existing-projects) or [generate a project](#new-project).

**Get the source.** Skip this if you already have trusted source or use only the installed Skills. Otherwise run this in the **parent directory of your project**, then open the directory for your chosen path.

```sh
git clone https://github.com/Liranius/plumbline.git
```

<a id="your-project"></a>

## Start inside your repository

**With an agent.** Open your project and check that your assistant can find `engineering-standards`. If needed, follow the [distribution guide](distribution.md) to verify and install both Skills under the directory your assistant actually reads. The `.trial/skills` directory is for local trials. You can also skip installation and use the command below.

> Use engineering-standards for a read-only review. Check whether each app declares the dependencies it uses, whether delivery checks cover the active test suites and whether project decisions conflict. Rank the findings by impact. Cite files, suggest minimal changes and identify what remains unverified. Do not install dependencies, run project scripts or edit files.

**From a terminal.** Suppose your project and `plumbline` share a parent directory. Stay at **your project root**. The quoted path points to Plumbline and `.` selects the current project for inspection. For a different layout, replace the quoted path with the absolute path to the script.

```sh
node "../plumbline/skills/engineering-standards/scripts/inspect.mjs" . --summary en
```

The inspector reads files and Git metadata in scope without loading project configuration code. Exit `0` means the inspection completed. Read each `Review` list and trace the calls before drawing conclusions. For example, an app may build with dependencies available at the workspace root. Compare its direct imports with its own `package.json`.

Omit `--summary en` for JSON. Check `runtimeDependencies` for application imports, `e2eSuites[].review` and `unmatchedE2E` for test coverage clues and `evidence.records` for earlier decisions. An empty `problems` array means no read or parse issues were recorded. Review local paths and Git data before sharing.

<a id="adopt"></a>

### Choose one change and ask for evidence

Use the [clause map](standards-map.md) to identify applicable requirements. Agree on the scope with your assistant. For example, if the application lacks dependency declarations, follow up with this request.

> Only add missing runtime dependencies that the web app imports directly. Reuse verified versions and update the lockfile. Preserve workspace boundaries, knowledge identity and unrelated changes. Check a clean install and the app build. Report the diff, checks you could not run and whether repeating the change makes further edits.

You or the agent merge changes and review the project commands. [verify.mjs](../skills/engineering-standards/scripts/verify.mjs) executes the named pnpm scripts. If you have installed dependencies and confirmed that this project has trusted `type-check` and `build` scripts, run the following from the same project root. A missing script is reported as `未运行` (not run).

```sh
node "../plumbline/skills/engineering-standards/scripts/verify.mjs" . type-check build
```

Check critical business behavior separately. Your CI runs the checks you configure. Installing a Skill does not schedule reviews. Ask for another review when directories or entry points change. The experiments below accept only bundled samples and cannot target your project.

<a id="knowledge"></a>

### Leave evidence for the next session

Record the decision, rationale, configuration paths and review triggers in the project's existing governance docs. For initial knowledge setup, ask for [basic-memory-setup](../skills/basic-memory-setup/SKILL.md).

> Check the existing knowledge binding and authoritative documents. Preserve project identity. Propose a Basic Memory setup and identify runtime or trust settings I need to configure. Leave historical material in place.

Once configured, use the project's own maintenance instructions. In a fresh session ask, “Find the decision in this repository, cite the configuration and identify changes that require another check.” [Generated projects](../skills/engineering-standards/assets/common/docs/project-knowledge.md.tpl) support `pnpm knowledge:check --all` to list review candidates. Maintainers decide whether an earlier conclusion still holds. [Live services and fresh-session retrieval](new-projects.md) have separate checks.

<a id="walkthrough"></a>

## Review a proposed merge using the sample

A contributor added keyboard tests in a new directory. Clicks and keyboard interactions both pass. Before merging, check whether the existing safeguards catch mistakes in the new directory. For instance, leaving `test.only` after debugging can skip other tests in the suite. This small example has one test per suite and checks whether that marker is rejected.

**Switch to the Plumbline source root now.** Open the folder that contains `examples/`, `skills/` and `verification/` together. Open a terminal there and check the path.

```sh
node -p "require('node:fs').existsSync('skills/engineering-standards/scripts/inspect.mjs')"
```

Continue when you see `true`. If you see `false` or a missing `inspect.mjs` module, check the working directory and source contents. No tests have run yet. Run the remaining commands here.

## 1. Identify the entry point to review

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary en
```

The report lists three `playwright.config.ts` files. The `project` label classifies a configuration. Check the script and [workflow call](../examples/dual-suite/.github/workflows/ci.yml) for evidence of use. Matching files and executed tests are different counts.

| Entry | How to read it |
| --- | --- |
| [Click](../examples/dual-suite/playwright.config.ts) · `test:e2e` | CI calls it. The root type check, dedicated lint rule and focus guard are present. Keep it as a control |
| [Keyboard](../examples/dual-suite/apps/web/e2e/playwright.config.ts) · `test:keyboard` | CI calls it too, but the report lists `typescript, eslint, forbidOnly`. Start here |
| [Documentation](../examples/dual-suite/docs/example/playwright.config.ts) | No script or workflow call. Leave this auxiliary example alone |

## 2. Assess the risk and choose a change

A dash (`—`) indicates missing evidence of coverage. The keyboard directory has a [local tsconfig](../examples/dual-suite/apps/web/e2e/tsconfig.json), but the [root type command](../examples/dual-suite/package.json) misses it. [ESLint](../examples/dual-suite/eslint.config.mjs) can parse the file while the dedicated focused-test rule matches only the root suite. The keyboard configuration also disables `forbidOnly`.

[Read the patch](../verification/cover-keyboard.patch). It includes the directory in the first two checks, rejects focused tests in CI and records the decision and its sources. The browser test count stays the same. Stop here for a read-only review. To verify the change, predict what each command should do with the same fault before and after repair.

## 3. Verify the change in a disposable copy

Use pnpm 12.4.2 and allow initial dependency and browser downloads. Linux also needs Chromium system libraries. The verifier copies the sample and applies the patch for you.

```sh
node verification/dual-suite.mjs --install-browser
```

Omit `--install-browser` if you already have the matching Chromium. If you also have the pnpm packages and registry metadata cached, use this offline alternative.

```sh
node verification/dual-suite.mjs --offline
```

**Find `apps/web/e2e/keyboard.spec.ts` under both `BEFORE` and `AFTER`.** The word `incomplete` describes a gap in coverage. The verifier inserts one fault at a time and removes it before building and running the browser tests.

| Finding in step 1 | Experiment | `BEFORE` original | `AFTER` repaired |
| --- | --- | --- | --- |
| `typescript` | Assign a number to a string in the keyboard test | `0  TS2322 missed as expected`, the type check lets it through | `2  TS2322 rejected`, the error points to that file |
| `eslint` | Leave `test.only` and run both direct and root lint | Both exit 0 | Both report `playwright/no-focused-test` |
| `forbidOnly` | List focused tests in Playwright in CI mode | Lists the focused test | `forbidOnly` rejects the marker |

The number is the command exit code. `missed as expected` means the experiment reproduced the original gap. `rejected` means the tool caught the same mistake. The verifier requires the expected file and diagnostic. Startup failures do not qualify.

## 4. Decide whether to adopt the repair

The click control must reject the faults in both phases. Look for the two passing `Chromium` lines, `Restored` and a final `PASS`. These confirm the fix in the copy and both interactions after recovery. **The original sample still has three findings.** Repeat step 1 to check. For your own merge decision, apply the agreed changes to your own configuration and verify them there.

See [acceptance examples](acceptance.md) for more controls.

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

<a id="new-project"></a>

## 6. Preview a new project or verify all three layouts

Switch to the Plumbline source root. Add Python 3.10+ and use the pnpm and browser setup from step 3 for full verification. The verifier installs both Skills in a temporary directory and checks three new projects. Expect one `PASS` per layout.

```sh
node verification/new-projects.mjs
```

To keep a new project, follow the [trial installation](distribution.md) and choose an empty or new directory next to the checkout. For existing projects follow the adoption steps above. Review the preview before running the second command. Replace `single` with `workspace` or `nx` for the other layouts.

```sh
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader --dry-run
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader
```

Review the generated README, repository identity and notices before the first install. Commit the reviewed lockfile and use frozen installation for subsequent clones.

The [new project guide](new-projects.md) covers clean clones, install failures, real commits, Chromium and rewritten Git history for all three layouts. Live knowledge services and a fresh Codex session are opt-in.
