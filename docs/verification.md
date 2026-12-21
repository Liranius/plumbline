# Maintainer guide · Distribution and engineering checks

[简体中文](verification.zh-CN.md) · [Acceptance evidence](acceptance.md) · [Generated projects](new-projects.md) · [Release checklist](release-candidate.md) · [Repository governance](engineering-governance.md)

<a id="start"></a>

Use this page to verify implementations and troubleshoot distribution. For everyday work, [ask your assistant](quickstart.md). Record engineering checks and human use separately.

[Pinned installation](#controlled) · [Trial and restore](#trial) · [CLI boundaries](#your-project) · [Generator preview](#new-project) · [Dual suite](#walkthrough) · [Existing projects](#existing-projects) · [Generated projects](#verify-new)

Use Git, Node.js 24.21.0 and a trusted checkout. To get the source, run the following command. Confirm the revision and enter the `plumbline` root. Install dependencies, apply repairs and inject faults for samples only in disposable copies.

```sh
git clone https://github.com/Liranius/plumbline.git
```

<a id="controlled"></a>

## Install a specific revision from trusted source or ZIP

Work at the root of a **trusted Plumbline checkout** with Python 3.10 or later. Packaging uses the standard library. On Ubuntu you can use `python3` for `python`. Choose one path below.

Replace `SKILLS_PARENT` with the absolute path to the Skills directory your assistant reads. For example, if a personal Skill is listed at `…/skills/example/SKILL.md`, use the path through `…/skills`. Avoid individual Skill directories, the Plumbline source tree and the target project root. If you have customized copies, read about [trials and restoration](#trial) first.

**With trusted source alone**, check and build, then install the default ZIP.

```sh
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py verify
```

```sh
python -B -X utf8 scripts/bundle/bundle.py install --dest "SKILLS_PARENT"
```

**With a Skills ZIP**, replace `ZIP_PATH` with its path. Use the matching verifier and both snapshots from trusted source. Stop and check versions and provenance if verification fails.

```sh
python -B -X utf8 scripts/bundle/bundle.py verify --archive "ZIP_PATH"
python -B -X utf8 scripts/bundle/bundle.py install --archive "ZIP_PATH" --dest "SKILLS_PARENT"
```

Look for `verified 69` during verification (the file count for this candidate). After installation, [confirm discovery](distribution.md#loaded). The backup and restore behavior below applies only to the bundled Python tool.

<a id="trial"></a>

## Try an isolated installation

Use a fresh trial directory and the default ZIP built from source above. The `.trial/skills` steps check installation and CLI use. You still need to confirm discovery by your assistant. Use Git and Node.js 24.21.0. On Windows, keep the full destination path short. If writing a staged file fails with a file-not-found error on a deeply nested path, retry closer to the drive root. No knowledge service is required.

```sh
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
node .trial/skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary en
```

The second install should print `unchanged` twice and create no backup. Inspection should report the independent Nx browser target and three missing dependencies. For a live installation set `--dest` to the parent directory of your Skills. Keep the two directories together. Installation leaves unrelated Skills alone and does not install a knowledge runtime.

For changes, the installer verifies staged copies and moves the complete original directories, including local additions, to a sibling `standards-backup-*` directory. Record the printed path. On error it undoes replacements in reverse order. If recovery is blocked, it reports the remaining backup. Check manually after power loss or forced termination.

To restore, replace BACKUP_PATH with the trusted backup path and keep the original destination. For a live installation replace `.trial/skills` below with the Skills parent used at install time.

```sh
python -B -X utf8 scripts/bundle/bundle.py restore --backup BACKUP_PATH --dest .trial/skills
```

Only Skills present in the backup are restored. Any differing current version is saved separately, leaving the source backup available. Review local customizations before merging them.

## Check distribution contents as a maintainer

The default output is `scripts/bundle/.runtime/plumbline-skills-1.1.6.zip`. Use `--archive PATH` to select another location. The top level contains manifest.json and both Skill directories. Verification checks the manifest, inventory and each file against trusted [sources.json](../scripts/bundle/sources.json) and [skills.json](../scripts/bundle/skills.json). Authenticate the publisher independently. The [candidate ZIP](release-candidate.md) stores files uncompressed in a fixed order. The Skills, standards v1.18 and product releases have independent versions.

The read-only `check` compares seven sources, section mappings, guide and asset paths, notices and the two Skill trees. Standards use SHA-256 after LF normalization. Payload hashes cover exact bytes. After reviewing the clauses, implementation, licenses and failure cases, maintainers can run `python -B -X utf8 scripts/bundle/bundle.py snapshot` and inspect both JSON diffs. CI never refreshes them.

## Templates and tests

Task execution tests also need pnpm 12.4.2.

### Check dependency security

Install the maintenance tools with `pnpm install --frozen-lockfile` at the Plumbline root first. Use a trusted registry. The audit sends public dependency names and versions to the configured registry.

```sh
pnpm test:dependencies
```

The [audit](../verification/dependencies.mjs) checks the root lockfile and copies of the three examples. It generates single-package, workspace and Nx projects from the verified ZIP and resolves fresh locks with `--lockfile-only --ignore-scripts`. All seven checks use `pnpm audit --json` and include development dependencies. Compare the printed lock digests with the full engineering runs. Review any differences when resolution changes.

The check compares workspace and lockfile `overrides` and verifies the resolved child version for every peer variant of each pinned parent. A missing parent or ineffective override fails the check. Evaluate removing it and resolve again. Any advisory, failed query or incomplete report also fails the check. Offline tests cover known version regressions only. Leave the online audit unverified when offline. The command accepts no user project and applies no fixes. Review existing projects against their own lockfiles.

### Verify templates

The [generator](../skills/engineering-standards/scripts/scaffold.mjs) accepts a new directory, an empty directory or one containing only .git. Use [read-only inspection](quickstart.md) for existing projects. All three layouts can be generated offline. Application installs and live knowledge services require separate checks. The five official bm-* Skills are an [optional local import](../skills/engineering-standards/references/repository.md) from a pinned copy. Three derived schemas ship with their AGPL license.

```sh
python -B -X utf8 -m unittest discover -s scripts/bundle -v
node --test verification/dual-suite.test.mjs verification/existing.test.mjs verification/new-projects.test.mjs verification/efficiency.test.mjs
```

These tests use disposable directories for archive corruption, repeat installation, backups, restoration, interruption during the second replacement and generated project checks. See the [dual-suite checks](#walkthrough) for browser verification.

See [generated project verification](new-projects.md) for the full three-layout run.

<a id="your-project"></a>

## Verify CLI boundaries in an adjacent disposable project

**From a terminal.** Suppose your project and `plumbline` share a parent directory. Stay at **your project root**. The quoted path points to Plumbline and `.` selects the current project for inspection. For a different layout, replace the quoted path with the absolute path to the script.

```sh
node "../plumbline/skills/engineering-standards/scripts/inspect.mjs" . --summary en
```

The inspector reads files and Git metadata in scope without loading project configuration code. Exit `0` means the inspection completed. Read each `Review` list and trace the calls before drawing conclusions. For example, an app may build with dependencies available at the workspace root. Compare its direct imports with its own `package.json`.

Omit `--summary en` for JSON. Check `runtimeDependencies` for application imports, `e2eSuites[].review` and `unmatchedE2E` for test coverage clues and `evidence.records` for earlier decisions. An empty `problems` array means no read or parse issues were recorded. Review local paths and Git data before sharing.

**Before executing checks**, confirm that the disposable project has its dependencies installed and that the selected scripts are trusted. This command runs the project’s type checks and build. Missing scripts are marked as not run.

```sh
node "../plumbline/skills/engineering-standards/scripts/verify.mjs" . type-check build
```

### Check compact output

Replace `--summary en` with `--compact` for static Git state, declarations, independent targets, review items and local dependency candidates. For nonempty `omitted` or dynamic configuration, remove the option and check the relevant full JSON fields and source files. Blocked Git access cannot establish a clean checkout. Candidates are never applied automatically.

Put `--compact` after the verification script path to return each exit status, bounded excerpts and the full log location. A successful exit cannot establish test coverage. Check warnings, skips, cancellations, failures and actual test selection and counts. Use this mode only when temporary logs outside the project are allowed. Raw logs may contain local information. Clean them up after review as needed. Keep scratch checkouts outside the project tree. Generated-project tests also check that Vitest excludes nested `.validation` copies.

<a id="new-project"></a>

## Preview and generate a new project

Return to the Plumbline source root and [install the pair in a trial directory](#trial). This command previews the plan. You can also choose `workspace` or `nx`.

```sh
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader --dry-run
```

Confirm that `reader` next to the checkout is empty or does not exist. Remove `--dry-run` to create the project, keeping the layout you previewed.

```sh
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader
```

Review the generated README, repository identity and notices before the first install. In the new project, follow the generated README to install dependencies, run checks, build and run end-to-end tests. Commit the reviewed lockfile and use frozen installation for subsequent clones. To reproduce Plumbline's checks across all three layouts, jump to [generated project verification](#verify-new).

<a id="walkthrough"></a>

## Dual-suite coverage and recovery

A contributor added keyboard tests in a new directory. Clicks and keyboard interactions both pass. Before merging, check whether the existing safeguards catch mistakes in the new directory. For instance, leaving `test.only` after debugging can skip other tests in the suite. This small example has one test per suite and checks whether that marker is rejected.

**Switch to the Plumbline source root now.** Open the folder that contains `examples/`, `skills/` and `verification/` together. Open a terminal there and check the path.

```sh
node -p "require('node:fs').existsSync('skills/engineering-standards/scripts/inspect.mjs')"
```

Continue when you see `true`. If you see `false` or a missing `inspect.mjs` module, check the working directory and source contents. No tests have run yet. Run the remaining commands here.

### 1. Identify the entry point to review

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary en
```

The report lists three `playwright.config.ts` files. The `project` label classifies a configuration. Check the script and [workflow call](../examples/dual-suite/.github/workflows/ci.yml) for evidence of use. Matching files and executed tests are different counts.

| Entry                                                                                  | How to read it                                                                                          |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [Click](../examples/dual-suite/playwright.config.ts) · `test:e2e`                      | CI calls it. The root type check, dedicated lint rule and focus guard are present. Keep it as a control |
| [Keyboard](../examples/dual-suite/apps/web/e2e/playwright.config.ts) · `test:keyboard` | CI calls it too, but the report lists `typescript, eslint, forbidOnly`. Start here                      |
| [Documentation](../examples/dual-suite/docs/example/playwright.config.ts)              | No script or workflow call. Leave this auxiliary example alone                                          |

### 2. Assess the risk and choose a change

A dash (`—`) indicates missing evidence of coverage. The keyboard directory has a [local tsconfig](../examples/dual-suite/apps/web/e2e/tsconfig.json), but the [root type command](../examples/dual-suite/package.json) misses it. [ESLint](../examples/dual-suite/eslint.config.mjs) can parse the file while the dedicated focused-test rule matches only the root suite. The keyboard configuration also disables `forbidOnly`.

[Read the patch](../verification/cover-keyboard.patch). It includes the directory in the first two checks, rejects focused tests in CI and records the decision and its sources. The browser test count stays the same. Stop here for a read-only review. To verify the change, predict what each command should do with the same fault before and after repair.

<a id="verify-repair"></a>

### 3. Verify the change in a disposable copy

Use pnpm 12.4.2 and allow initial dependency and browser downloads. Linux also needs Chromium system libraries. The verifier copies the sample and applies the patch for you.

```sh
node verification/dual-suite.mjs --install-browser
```

Omit `--install-browser` if you already have the matching Chromium. If you also have the pnpm packages and registry metadata cached, use this offline alternative.

```sh
node verification/dual-suite.mjs --offline
```

**Find `apps/web/e2e/keyboard.spec.ts` under both `BEFORE` and `AFTER`.** The word `incomplete` describes a gap in coverage. The verifier inserts one fault at a time and removes it before building and running the browser tests.

| Finding in step 1 | Experiment                                          | `BEFORE` original                                              | `AFTER` repaired                                    |
| ----------------- | --------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------- |
| `typescript`      | Assign a number to a string in the keyboard test    | `0  TS2322 missed as expected`, the type check lets it through | `2  TS2322 rejected`, the error points to that file |
| `eslint`          | Leave `test.only` and run both direct and root lint | Both exit 0                                                    | Both report `playwright/no-focused-test`            |
| `forbidOnly`      | List focused tests in Playwright in CI mode         | Lists the focused test                                         | `forbidOnly` rejects the marker                     |

The number is the command exit code. `missed as expected` means the experiment reproduced the original gap. `rejected` means the tool caught the same mistake. The verifier requires the expected file and diagnostic. Startup failures do not qualify.

### 4. Decide whether to adopt the repair

The click control must reject the faults in both phases. Look for the two passing `Chromium` lines, `Restored` and a final `PASS`. These confirm the fix in the copy and both interactions after recovery. **The original sample still has three findings.** Repeat step 1 to check. For your own merge decision, apply the agreed changes to your own configuration and verify them there.

## Optional verification

Each check below stands on its own. Work at the Plumbline source root. Jump to [existing projects](#existing-projects) or [generated projects](#verify-new) as needed.

<a id="troubleshooting"></a>

### Troubleshoot the dual-suite example

- Add `--keep` to retain the temporary directory. In that directory, run `git diff` for the three configuration changes and read the new decision file. The original files are staged in this disposable repository. Remove the retained copy when finished. Otherwise the script removes its temporary directory even after a failure. Package and browser caches persist.
- A missing offline package or metadata entry requires a run with registry access. If Chromium is missing, use `--install-browser`. The verifier needs a free loopback port and does not reuse another server.
- To exercise the inspector, patch and failure checks without pnpm or Chromium, run the tests below. They do not run the browser experiment.

```sh
node --test verification/dual-suite.test.mjs
```

For another project, pass its root only to `inspect.mjs`. Review dynamic configuration, workspace filters and Nx targets manually. The verifier accepts no target directory.

<a id="existing-projects"></a>

### Verify adoption in existing projects

Run the two read-only checks from the Plumbline source root.

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-single --summary en
node skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary en
```

| Example                                            | Expected finding                                                                                                    | Preserve                                                                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [Vue single package](../examples/existing-single/) | The app imports Vue but declares it only as a development dependency. The pnpm settings define no workspace members | `daybook`, `sample-org/notes` and the historical standards record                                            |
| [pnpm workspace](../examples/dual-suite/)          | The keyboard suite misses three checks                                                                              | The working click suite and original application boundaries                                                  |
| [Mixed Nx workspace](../examples/existing-nx/)     | The app imports Pinia, Vue and Vue Router, all declared only at the root. CI runs a separate browser project        | `reader-web`, `sample-org/reader`, the backend task and the browser project's exclusion from pnpm membership |

Follow `@reader/web-e2e:e2e` from the [workflow](../examples/existing-nx/.github/workflows/ci.yml) to the [target](../examples/existing-nx/apps/web-e2e/project.json) and its [configuration](../examples/existing-nx/apps/web-e2e/playwright.config.mts) relative to the working directory. Omit the summary option to inspect `e2eSuites[].nxTargets` and `nxReview`. Review plugin inference, conflicting definitions and dynamic calls separately. The unreferenced documentation example remains auxiliary.

`runtimeDependencies` compares common literal imports under the app's `src/`, including Vue script blocks, with its own manifest. It skips type-only imports and tests. Check custom aliases, other source layouts and computed names separately. `evidence.knowledge` reports existing bindings and compares them with HEAD at a Git root. Removing a remote does not change an identity. Incomplete bindings, differences from HEAD or conflicting current governance records stop the example repair.

To verify repeat adoption, add pnpm 12.4.2 and matching Chromium. Add `--install-browser` for a first browser install or `--offline` when packages and metadata are cached.

```sh
node verification/existing.mjs
```

The [verifier](../verification/existing.mjs) creates a baseline commit, a partially staged file and an untracked draft in each disposable repository without a remote. Select one layout with `--layout single`, `--layout workspace` or `--layout nx`. Add `--keep` to inspect the copies. Single and Nx repairs reuse existing versions, update the lockfile, enable the focused-test guard in CI and extend the decision record. The pnpm workspace uses the dual-suite patch.

Expect `changed 4` for the single package and `changed 5` for the workspace and Nx on the first pass. The workspace updates both browser scripts. The Nx target declares the application build as a dependency. All three must report `changed 0` on the second pass. Both passes run a frozen install, root checks and Chromium. Nx also checks the effective project graph, an uncached browser target and the backend test. A temporary `TS2322` in application code must fail the root task and recover after restoration. A final `PASS` means source hashes, Git index, working tree status and HEAD matched across passes. No Basic Memory service is started.

The stale build probe calls each standalone entry directly after breaking the button. Expect `stale build missed as expected` in the original copies. After adoption, all five entries run without existing output, then with a good build present for each separate behavior and build fault. Each fault must be removed and the entry must pass before continuing. Look for `cold build, stale assets, failed build and recovery passed`. The dual-suite patch alone addresses keyboard coverage. Use this section's command to test full adoption.

For dependency-free inspection and failure tests only, run

```sh
node --test verification/dual-suite.test.mjs verification/existing.test.mjs
```

<a id="verify-new"></a>

### Verify three generated layouts

Run this at the Plumbline source root with Python 3.10+, pnpm 12.4.2 and matching Chromium. Add `--install-browser` for a first browser download. The verifier installs both Skills and creates three projects in temporary directories. Expect one `PASS` per layout. You can run it without generating your own project first.

```sh
node verification/new-projects.mjs
```

The [new project guide](new-projects.md) covers clean clones, install failures, real commits, Chromium and rewritten Git history for all three layouts. Live knowledge services and a fresh Codex session are opt-in.

## Reference implementations

[Single Vue app](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) · [Nx workspace](https://github.com/Liranius/vue-nest-baseline/tree/e5d536e914efb2abe10fd72bb307f8bae3060eaf). These pinned revisions are maintained separately. The checks above use the bundled samples.

[Back to verification](#start)
