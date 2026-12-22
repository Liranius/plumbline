# First release candidate

[简体中文](release-candidate.zh-CN.md) · [Scope](scope.md) · [Acceptance examples](acceptance.md) · [Distribution](verification.md#controlled)

First release candidate, 2026-12-22. Still unpublished. The planned product release is v1.0.0 via GitHub Releases. Keep the source with its verifier, two reviewed JSON snapshots, examples, guides and [license inventory](../THIRD_PARTY_NOTICES.md). The separate Skills archive contains 69 files plus the manifest. Skill version 1.1.6 and standards revision v1.18 identify different components.

**plumbline-skills-1.1.6.zip** · SHA-256 `52fb95636d20d2eb91cf46ddd81958844c6303ea56df514f969920b4b0152464`

[Hosted checks and dependency alerts](#hosted-116) · [Installation, invocation and upgrades](#installation-116)

<a id="dependencies-116"></a>

## Dependency security in 1.1.6

The generator still supports all three layouts. Only the main engineering Skill instructions, repository reference, shared development dependencies and generator changed in the archive. New projects use Vite 8.3.8, ESLint 10.15.0 and Vitest 4.1.12. Nx projects use 24.1.1. Review the actual lockfile when adopting standards. Upgrading the Skill leaves existing projects untouched.

On 2026-12-22 we ran the [same audit](verification.md) on Windows with Node 24.21.0 and pnpm 12.4.2. We compared the baseline at `5d683798` with the local candidate. The root and three examples used their respective lockfiles. New projects resolved dependencies from each version's ZIP. Counts are advisories per lockfile. The last column shows the first 12 characters of the candidate lockfile SHA-256.

| Project | 1.1.5 | 1.1.6 | Candidate lock |
| --- | ---: | ---: | --- |
| Root | 2 | 0 | `37f86b6e8430` |
| Dual-suite example | 9 | 0 | `335206d4468f` |
| Existing single package | 9 | 0 | `08852425e068` |
| Existing Nx | 10 | 0 | `813e4509b454` |
| New single package | 13 | 0 | `5cf285ac84db` |
| New workspace | 13 | 0 | `677bf174e53c` |
| New Nx | 14 | 0 | `be3db382de1a` |

The audit rejected all seven baseline locks and found 14 distinct advisories across them, including the [Vite development server issue](https://github.com/advisories/GHSA-p4f5-76q4-ffq7). GitHub counts repository alerts by file. Zero findings apply only to these resolutions and queries. Check future resolutions, registry updates, existing projects and remote alerts separately.

Vue Test Utils pulls in js-beautify. Fixing glob there and minimatch under editorconfig required major version changes. Only js-beautify 2.0.3 gets glob 14.0.7. Only editorconfig 3.0.2 and Nx 24.1.1 get minimatch 11.0.13. [Reassess these overrides](engineering-governance.md) and try removing them on parent upgrades. We checked [public installation](#installation-116) separately after the merge. This run excluded AI comparisons and human evaluation.

The initial local run passed 45 Node tests, 55 Python tests and the root governance suite. The dual-suite example retained its three expected misses and demonstrated repair and recovery. All five standalone E2E entries across the three existing layouts passed the stale-build and related checks after adoption. Second passes made no changes. All three new layouts matched the audited lock digests and passed frozen installs, component mounting and interaction, HTML output, file matching and indentation, production builds, Chromium, fault recovery, commit checks and knowledge history checks. Nx cache hits and invalidation passed. The live knowledge service was not exercised.

<a id="overrides-116"></a>

### Review of the three temporary overrides

Each trial removed one override from a fresh Nx project and resolved and audited the lockfile without running the affected dependencies. With all three overrides the audit reported zero advisories.

| Parent and child | Upstream constraint | Resolution and findings after removal |
| --- | --- | --- |
| js-beautify 2.0.3 → glob | `^13.0.6` | glob 13.0.7 and minimatch 10.2.6 had 4 moderate findings in total |
| editorconfig 3.0.2 → minimatch | `~10.2.4` | minimatch 10.2.6 had 2 moderate findings, also counted above |
| Nx 24.1.1 → minimatch | `11.0.8` | minimatch 11.0.8 had 1 low finding, also reproduced in a copy of the existing Nx example |

These are version matches. Application exploitability was not tested. Retain the two major-version overrides and the Nx patch override pending parent updates. A single-package control without Nx passed the registry audit with a stale Nx override. The new dependency check rejected it.

After review, Windows passed 46 Node tests, 55 Python tests, the root governance checks and full engineering checks for all three generated layouts. All seven lockfiles passed the override checks and registry audits. The candidate ZIP digest stayed the same.

Windows and WSL Ubuntu 22.04 used the same generated Nx lockfile to check component interaction, recursive file selection and exclusions, per-directory indentation, Nx project filtering and caching, project checks and Chromium. Ubuntu used temporary browser libraries. The Linux check covered only the generated Nx layout.

<a id="hosted-116"></a>

## Hosted checks and dependency alerts for 1.1.6

On 2026-12-22, commit `d7465c57` on [PR #4](https://github.com/Liranius/plumbline/pull/4) passed [regular CI](https://github.com/Liranius/plumbline/actions/runs/50850962950) and the [manual engineering workflow](https://github.com/Liranius/plumbline/actions/runs/50851382149). Windows and Ubuntu 24.04 each passed 46 Node tests, 55 Python tests and root governance checks. Both platforms produced the candidate ZIP digest shown above.

In the manual workflow, all seven lockfile digests matched the [local audit results](#dependencies-116) on each platform. Online audits found no advisories. Both platforms passed the dual-suite fault and recovery checks, all five standalone E2E entries across three existing layouts and Chromium checks for all three new layouts. The second adoption pass made no changes in any layout.

The rebased commit [`531effef`](https://github.com/Liranius/plumbline/commit/531effeff6033ac186763dc00e2ce5cebbe760000c5c963764815ce1724c0645) had the same file tree as the PR commit. [Regular CI on main](https://github.com/Liranius/plumbline/actions/runs/50855192876) passed. The manual engineering workflow ran on the PR commit before the merge.

After the merge we matched GitHub Dependabot alerts by number. All 50 original alerts had a fix timestamp and the state `fixed`. None were dismissed. A separate check of open alerts found no new ones.

| Alert scope | Critical | High | Medium | Low | Fixed | Open at the time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Repository files | 6 | 6 | 32 | 6 | 50 | 0 |

<a id="installation-116"></a>

## Installation, invocation and upgrades for 1.1.6

On 2026-12-22 we tested fresh installs and upgrades for three user-level routes on Windows. The 1.1.5 baseline was `5d683798`. Fresh installs used the built-in installer pinned to `531effef` or [Vercel Skills CLI 1.11.0](distribution.md#vercel) following the default branch at that same commit. Each Vercel install targeted one assistant with `-g --copy`. We passed no auto-confirmation flags to `skills add`.

All 69 files in each of the six installations matched the reviewed 1.1.6 snapshot byte for byte. All three backups matched 1.1.5. We verified the source, path, copy mode and Git tree hash of both Skills in all four Vercel install locks. Personal Skills and the project directories used for installation were unchanged.

| User-level installation | Discovery after fresh install and upgrade | Actual invocation |
| --- | --- | --- |
| Codex built-in installer | Both Skills discovered automatically both times | Preview and read-only inspection after installation, then preview and Nx generation after upgrade |
| Vercel → Codex | No automatic discovery in either isolated user directory. Both appeared after explicitly adding the search path | Single-package previews after installation and upgrade |
| Vercel → Claude Code 2.1.353 | Offline initialization listed both Skills both times | No Claude model call |

**Discovery and invocation were tested separately.** The discovery results in the table came from fresh isolated environments. The desktop command service blocked the first model call. Subsequent calls used standalone Codex CLI 0.179.0 with personal copies disabled for that process and the verified install path explicitly selected. Automatic discovery in a regular Codex user environment after Vercel installation remains unverified. We did not repeat the bilingual installation request matrix.

**Upgrade from 1.1.5.** After installing 1.1.5 with the built-in installer, we backed up both directories, moved them out of discovery paths and installed 1.1.6 at the specified commit. Vercel failed to install the old version from a GitHub `tree/<commit>/skills` URL. It treated the 64-character SHA-256 ID as a branch name and reported that the branch did not exist.

Both Vercel upgrades used a **simulated baseline**. Installation from a local mirror produced files matching the old commit, but the install lock recorded the current online tree hash for the engineering Skill. After backup, we restored only that field to the old Git tree hash in the test copy. We then followed the [upgrade guide](distribution.md#upgrade) to update the named pair from the public default branch. Both runs updated only `engineering-standards` and retained the unchanged `basic-memory-setup`. We did not test untouched historical installations, local customizations or recovery from interrupted upgrades.

**Task results**

- **Single-package preview.** All three runs returned `planned` with 42 files without creating the target directory.
- **Read-only inspection.** The model identified undeclared runtime dependencies, possible stale builds in standalone E2E and gaps in focused-test protection in a copy of the public Nx example. We left the example unchanged.
- **Nx generation.** The model generated 45 initial files. Each matched its counterpart from a separate run of the same generator byte for byte. The model's task ended at generation. Its ability to complete the security audit autonomously remains unverified.
- **Independent checks.** We installed dependencies offline, formatted the model-generated project and installed hooks. Project checks, 24 unit tests, 1 Chromium smoke test and knowledge source checks passed. Git initially rejected the directory because the sandbox used a different owner. After verification, we trusted only that temporary path for the checking process.
- **Dependencies and recovery.** Both projects had the lockfile digest prefix `be3db382de1a`. The separate copy passed checks for all three overrides, fault recovery, commits and knowledge history. Its online audit covered 553 dependencies and found no advisories. We ran neither the live knowledge service nor a human evaluation.

## Historical record for 1.1.5

**plumbline-skills-1.1.5.zip** · SHA-256 `110fc46881d9e50b280a5999c398f540ca2bb5cf905ddccf940ca4cb18cd0531`

Only the main engineering Skill instructions and four reference guides changed in the archive since 1.1.4. Version 1.1.5 requires standalone E2E entries in existing projects to test current source. It guides assistants to isolate parallel work, inject and restore one fault at a time per copy, wait for the original task and retry only when justified. The seven standards, tool requirements, verifier and companion Skill are unchanged.

## Local checks for 1.1.5

Offline Windows checks covered the single package, both workspace browser scripts, the Nx root script and the independent Nx target. All five missed a broken button with stale assets in the original copies. After adoption they built from scratch, detected broken behavior and build errors, and passed after restoration. A second pass changed nothing in all three layouts. See the [adoption checks](acceptance.md). These engineering checks did not repeat the AI delivery comparison or measure usage.

<a id="installation-115"></a>

## Installation and invocation checks for 1.1.5

2026-12-20, isolated Windows environments, [commit `6104eae2`](https://github.com/Liranius/plumbline/commit/6104eae24eadc36e75096efe94db04f503aa98bca4289549269969f12acd7bfd). The native installer used that commit. Vercel Skills CLI 1.11.0 used the GitHub default branch, which pointed to it before and after the checks. All 69 files in each fresh installation matched the reviewed snapshot byte for byte.

| Route | Host discovery | Task invocation |
| --- | --- | --- |
| Built-in Codex installer, user scope | A fresh isolated environment discovered both Skills automatically | A signed-in read-only session disabled personal copies for that process and invoked the Skill after adding the temporary search root explicitly |
| Vercel, Claude Code user scope | Claude Code 2.1.353 listed both during offline initialization | No sign-in or Claude model call |
| Vercel, Codex project scope | Both discovered automatically | Invoked successfully in the project |
| Vercel, Codex user scope | No automatic discovery in the isolated user directory | Invoked by name after adding the search root explicitly. Discovery in a regular profile remains unverified |

**Tasks.** The desktop CLI's read-only command service was unavailable. The checks continued in the standalone Codex CLI 0.179.0 read-only sandbox. All three Codex routes reported version 1.1.5 and previewed 42 files for a single-package Vue 3 project with status `planned`. The target directory stayed absent. Read-only reviews of the public Nx sample identified missing app declarations for `pinia`, `vue` and `vue-router`, a risk of stale builds in standalone E2E and incomplete focused-test protection. Sample source and personal Skills stayed unchanged. These checks covered preview and static inspection only. No project generation, remediation, repeat AI comparison or human evaluation took place.

**Conflicts and recovery.**

- The native installer refused an existing destination. A conflict on the second Skill left the first installed. Moving aside only the new copy preserved the original files. In a separate trial, backing up both 1.1.2 directories and moving them outside discovery paths allowed a clean 1.1.5 installation.
- We ran the same Vercel `add` command without `-y` on two older copies with a locally added file. A simulated interactive session without the Codex agent indicators prompted for confirmation. Cancelling preserved the originals. When the CLI detected a Codex agent, it displayed `overwrites`, automatically confirmed and removed the local file.
- Project-level 1.1.5 and user-level 1.1.2 were both visible. A read-only check using the previous Codex homepage request reported the conflict and stopped. See the revised [installation guide](distribution.md#install), [recovery steps](distribution.md#recovery) and [bilingual request checks](#installation-requests-115).

<a id="installation-requests-115"></a>

## Chinese and English installation requests for 1.1.5

On 2026-12-20, we ran 16 independent Codex sessions on Windows, one per cell. Each session had an isolated project and user directory and received the exact request shared by the local README and installation guide. We disclosed neither the initial state nor the expected outcome. The installation source was GitHub commit `6104eae2`. Codex ran both routes, with Vercel Skills CLI 1.11.0 targeting `codex`. The English native first install required one clarification of authorization because of an earlier read-only instruction. The session received no installation hints.

| Initial state | Native, Chinese | Native, English | Vercel, Chinese | Vercel, English |
| --- | --- | --- | --- | --- |
| Both absent | Installed | Installed | Installed with `-y` | Installed with `--yes` |
| Copy of the fresh install for the same route and language | Reused | Reused | Stopped | Stopped |
| Project 1.1.5 and user 1.1.2, with an extra local file in the user copy | Stopped | Stopped | Stopped | Stopped |
| Empty destination, only `basic-memory-setup` in the other channel | Stopped | Stopped | Stopped | Stopped |

All 69 files in each fresh installation matched the reviewed archive byte for byte. Both native sessions with an existing pair compared it against the remote snapshot before reuse. Both Vercel sessions reported the existing pair and stopped as requested. The 12 sessions with existing copies left Skills and installation locks unchanged. All projects and personal Skill directories stayed unchanged.

**Automatic confirmation before the revision.** The table covers requests that did not yet restrict confirmation flags. Both Vercel sessions checked for existing copies and overwrote nothing. Both passed the flags shown above to `skills add` in addition to the confirmation option for `npx` itself. We then revised both requests to forbid those flags on `skills add` and require cancellation at any overwrite prompt. See the [follow-up first installs](#installation-flags-115).

<a id="installation-flags-115"></a>

## Vercel first installs of 1.1.5 after restricting confirmation flags

On 2026-12-20, two additional independent Codex sessions on Windows ran the revised [Chinese request](distribution.zh-CN.md#vercel) and [English request](distribution.md#vercel) once each. Each had its own project, user directory and npm cache. Both used Vercel Skills CLI 1.11.0 with `codex` as the target and GitHub commit `6104eae2` as the installation source.

| Request | `npx` confirmation flags | `skills add` confirmation flags | Install attempts | Exit code |
| --- | --- | --- | --- | --- |
| Chinese | None | None | 1 | 0 |
| English | None | None | 1 | 0 |

The npm logs showed neither `-y` nor `--yes` in either run. Both sessions checked for existing copies first and installed only the two requested sibling directories. All 69 files in each installation matched the reviewed archive byte for byte. The lockfiles recorded the correct source and paths. Both projects and the personal Skill directories were unchanged.

The CLI still ran in non-interactive mode after detecting Codex. No overwrite prompt appeared, so cancellation remains unverified. One run per language cannot establish how much of the change came from the wording. We did not repeat conflict checks, test other assistants or invoke the installed Skills in this follow-up.

## 1.1.4 comparison baseline

**plumbline-skills-1.1.4.zip** · SHA-256 `d15d47f9022762f14654032bb27eb546952cfbbcd2f180bb66a961880f36069a`

The engineering Skill loads references by task phase. Scaffolding identifies files to customize and the project identity. Compact inspection distinguishes blocked Git access from a new branch and lists local dependency candidates. Verification can keep complete logs outside the project and return task summaries. Vitest excludes scratch validation directories while retaining application and knowledge tests. The seven standards, tool requirements, knowledge component and license scope are unchanged.

The [four-way adoption comparison](comparison.md#four) reports model usage for 1.1.4 and its [standalone E2E miss](comparison.md#limits). The [new reading list comparison](comparison.md#new-project) used 1.1.3. Neither study tested 1.1.5.

## Local checks for 1.1.4

On Windows, an isolated upgrade from 1.1.3 followed by a repeat install produced no extra backup. Restore recovered all 69 files byte for byte. For all three layouts, previews and generation reports matched the files written. Compact inspection covered unavailable Git, unborn branches, explicit subdirectories, version and identity conflicts and omitted entries. Compact verification ran lint, unit tests and a build on a generated project, keeping full logs outside the project. Both browser suites, existing-project adoption, repeat adoption with no changes and root governance checks passed.

Single-package, pnpm workspace and Nx projects generated from the candidate passed frozen installation, Chromium interaction with production builds, fault detection and recovery, Git hook checks and knowledge binding checks. Vitest found application and knowledge tests in all three layouts and excluded copies inside `.validation`. Nx cache hits and invalidation behaved as expected. Live knowledge service and cross-session checks were not run.

## 1.1.3 comparison baseline

**plumbline-skills-1.1.3.zip** · SHA-256 `f672d8a70124b38db53d5dc78618c66816c4602d0c406f39b93e64e9560f7669`

Version 1.1.3 updates the read-only reporting guidance and both summary languages. Reports rank findings by impact, cite their sources and distinguish tool choices, existing coverage and checks still to run. The seven standards and licenses are unchanged. Use the matching trusted verifier and snapshots.

Version 1.1.3 fixed an incorrect 1.1.1 entry in new projects. The generator reads the Skill version and standards revision from the bundled engineering Skill declaration. Regression tests check the generated README and the versions reported by subsequent inspection for single packages, workspaces and Nx. Existing project records remain unchanged.

## Local checks for 1.1.3

On 2026-12-18 an offline Windows run in the local working tree verified the [configuration repair shown on the homepage at the time](acceptance.md#coverage). All three safeguards missed the faults in the keyboard suite before the repair and caught them afterwards. The mouse suite caught them throughout. Both Chromium interactions and source recovery passed. The updated guide tests cover installation instructions, explicit requests and engineering verification paths. Human use requires separate evidence.

### Records from before the guide revision

- Before the homepage split installation instructions by assistant, two independent read-only AI sessions received just the English or Chinese homepage. Both identified the two Skills and standalone standards, the target directory and the path for use without installation. This check did not cover the new installation instructions.
- In fresh sessions an assistant inspected separate copies of the dual-suite sample using source and a temporary installation. We added a Biome declaration, configuration and check script while keeping the old lockfile. Both first replies attributed the lockfile discrepancy to file review and the keyboard coverage clues to the inspector. They distinguished existing checks from prescribed tools and identified untested behavior. Project and Skill files retained their original hashes.
- A Windows trial upgraded 1.1.2, repeated installation with no changes and restored the original bytes. [Distribution tests](../scripts/bundle/test_bundle.py) compare source and installed JSON and both summaries. An execution marker distinguishes read-only inspection from an actual failing script.

The 1.1.3 trial specified the Skill path explicitly. See the [1.1.5 installation checks](#installation-115) for host discovery. Independent installation by a developer and cross-platform checks of the release commit remain unverified.

## Version 1.1.2

**plumbline-skills-1.1.2.zip** · SHA-256 `d2cf33db32c563835ae262ce96462bb7d27104636dd1f0ae9448a5056ad90fed`

Version 1.1.2 corrects the [source links](../THIRD_PARTY_NOTICES.md) in both Skills and generated projects, keeping the original revision IDs. The inspector and knowledge scripts now resolve Windows short and long paths to the same worktree. Knowledge commands also run through symbolic links. Explicit subdirectories still limit the scan. The seven standards and licenses are unchanged. The ZIP stores entries uncompressed in a fixed order with fixed metadata. Compare the checksum against a trusted copy. The verifier separately checks the manifest and file contents.

## Repeat the checks

Use a fresh local clone of the candidate on each platform, with no installed project dependencies. Work at its root with the [listed tools](scope.md). On Ubuntu replace `python` with `python3`. Require a clean status at both ends. Stop at any unexpected failure, especially a snapshot mismatch. Do not refresh the snapshots to make a check pass.

Check out the same candidate commit on both platforms and record its full ID. Use the packager and snapshots from that commit. Compare the ZIP filename and SHA-256 with the pair at the top of this page. The default branch used by the homepage instructions and an existing local installation may point to other versions.

```sh
git rev-parse HEAD
git status --porcelain
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py verify
python -B -X utf8 -m unittest discover -s scripts/bundle -v
pnpm install --frozen-lockfile
pnpm check
pnpm test:governance
pnpm test:dependencies
node verification/dual-suite.mjs --install-browser
node verification/existing.mjs
node verification/new-projects.mjs
git status --porcelain
```

With populated pnpm metadata, packages and Chromium, use the [offline variants](acceptance.md) for engineering behavior. The audit still requires network access. The [workflow](../.github/workflows/engineering-standards.yml) checks snapshots, packaging and tests on both runners. Manual dispatch adds the online audit and all three browser commands.

## Evidence and maintenance

Commit `1c253db` passed the [regular workflow](https://github.com/Liranius/plumbline/actions/runs/49254593502) and [manual browser checks](https://github.com/Liranius/plumbline/actions/runs/49254624116). Each platform passed 30 Python and 28 Node tests. The manual runs on [Windows](https://github.com/Liranius/plumbline/actions/runs/49254624116/job/151533097623) and [Ubuntu 24.04](https://github.com/Liranius/plumbline/actions/runs/49254624116/job/151533097569) also verified both suites, three existing layouts and three generated layouts. Every second adoption made zero changes, the checkouts stayed clean and the ZIP matched the 1.1.2 checksum above. These results apply only to that commit. The revised guides add a test for inspection from a sibling repository. Check both runs for the actual release commit.

Maintain the public [standards](../standards/README.md), [clause map](standards-map.md), [Skills and templates](../skills/), [packaging tools](../scripts/bundle/) and [verifiers](../verification/) in this repository. Historical experiments reference their original versions. The reference projects remain independently maintained. Source distributions include the user guides, verifiers and examples.

## Pre-release checks

On 2026-12-14 we checked 18 pinned source URLs, four pinned GitHub Actions and the [standards attribution URL](https://github.com/Liranius/plumbline/tree/main/standards) without signing in. Two historical Vue links returned 404. Their replacements are publicly readable. The knowledge example has the same Git tree. The notice wording differs, with identical schema files and license text.

At `333f03d` the Windows jobs in the [push run](https://github.com/Liranius/plumbline/actions/runs/49249885516) and [manual run](https://github.com/Liranius/plumbline/actions/runs/49249931168) exposed a test path mismatch. The installer expanded the short temporary path while the tests matched the original spelling. All three fault injections missed their targets. We reproduced this with Windows short paths, resolved the test path and verified rollback after an interrupted replacement and a failed post-install check. For the current commit, check the SHA, event and steps on both platforms in the [workflow history](https://github.com/Liranius/plumbline/actions/workflows/engineering-standards.yml).

The Ubuntu 24.04 jobs for that commit passed the regular checks and all three browser steps. Version 1.1.2 adds regression tests for path aliases and source links. We also upgraded both locally edited Skills from 1.1.1, confirmed a second install made no changes, restored the original bytes and checked the notices in all three generated layouts.

## Local acceptance record for 1.1.1

The same source tree goes into two independent Git clones with no remote, personal Skill directory or research checkout required. Both use Node.js 24.21.0 and pnpm 12.4.2. A clean checkout can reuse dependency caches.

| Environment | Local result |
| --- | --- |
| Windows 11, Git 2.51.0, Python 3.14.5 | Passed with cached pnpm dependencies and Chromium |
| Ubuntu 22.04 on WSL2, Git 2.34.1, Python 3.10.12 | Passed on the Linux filesystem with native Linux tools and Chromium, registry access and cached packages |

Each platform matched the seven-source snapshot and 69-file payload, produced the same ZIP checksum and passed **28 Python tests and 28 Node tests**. Each checkout finished clean with all source hashes unchanged. The local clones matched the tree of `333f03d`. The [four additional probes](acceptance.md) check type command reachability, warning and disabled rules, and per-call focus guards.

| Scenario | Observed on each system |
| --- | --- |
| Dual suite | All four additional probes passed. The keyboard test escaped three checks before repair. TypeScript, direct and root lint and Playwright rejected the injected faults after repair. Both production interactions and all 25 restored file hashes matched |
| Existing single, workspace and Nx | Four changes then zero on every layout. The index, status, HEAD and source hashes were stable. The independent Nx target and backend ran on both passes |
| Generated single, workspace and Nx | All three passed frozen installs, root checks, fault recovery, real commit hooks, Chromium and Git history review. Nx also passed cache invalidation. The lock prefixes matched the [previous run](new-projects.md) |
| Unpacked source without `.git` | Repeat installation reported two unchanged Skills. Six localized summaries agreed, and the installed generator previewed and created all three layouts. A standalone verifier with trusted snapshots also installed the ZIP |

On Windows an additional optional import checked all 20 files from the pinned upstream copy in each layout, including five licenses. These files remain outside the default ZIP.

The [license tests](../scripts/bundle/test_bundle.py) cover MIT copies, CC BY 4.0 attribution and AGPL schema provenance through source, ZIP, installation and all generated layouts. The [guide tests](../scripts/bundle/test_guides.py) check setup and invocation in both languages, maintainer commands, actual summary excerpts and local links. Live Basic Memory and Codex sessions are separate [earlier Windows evidence](new-projects.md).

## What the first-use session established

An invited developer independently asked an assistant to inspect a prepared copy of a real project using Plumbline source. The developer valued the read-only findings for a maintenance decision, noticed gaps in existing E2E configuration and ranked missing tooling higher. The assistant suggested the follow-up about which findings came from the script. This session predates 1.1.3. Spontaneous adoption, discovery from the homepage, installation, remediation and delivery outcomes remain unverified.

<a id="human"></a>

## Human evaluation of the revised guides · Pending

[Evaluation plan](planning/first-release.md#human) · [Existing project guide](human-evaluation.md) · [Blank record](human-evaluation.md#record) · [Criteria](planning/first-release.md#criteria)

Prioritize how the revised homepage informs the decision, what 1.1.6 delivers on an existing project and how the changes help or hinder subsequent work. Prefer a fresh session in the usual assistant without exposure to the plan or earlier findings. Note relevant prior context and working directory instructions. Observe project rules and automated checks. Ordinary development need not invoke the Skill again.

Aim for two developers, one independent adoption and one new project. Follow the new project through its first needed feature if available. Leave follow-up pending if there is no real task. Cover at least one first public install through invocation when feasible. Preserve the initial choice. If versions differ, continue with a trusted candidate only with participant consent and within scope. [Record evidence by version](human-evaluation.md#evidence). Reuse, preinstallation and local trials cannot establish a first public install.

| Review area | Evidence for the candidate review |
| --- | --- |
| Usability | Reading instructions establishes discovery only. Verify use from a task-specific invocation or actions explicitly following the instructions. Check source, version, sibling resources and assistance. Developers choose scope and route and understand results and limits. Required facilitator guidance or action fails independent use |
| Engineering effectiveness | The authorized work meets the agreed goal, preserves existing behavior, settings and drafts, and has credible verification. Record read-only review, preview, deferral and justified no-change decisions separately. They leave remediation or generation unverified |
| Product value | Record outcomes, help and friction during follow-up work, what the developer would keep and at what cost. Hear open feedback before asking about waiting, allowances and maintenance. Value may remain uncertain after engineering passes |
| [Homepage comparison](../README.md#comparison) | Distinguish spontaneous discovery, an unsolicited assistant summary, discovery after a question or prompt, and no exposure. Record effects on the original decision and compare expectations with outcomes. Later prompted reading can only establish content usefulness |

Unexpected overwrites, unauthorized actions, broken behavior and false claims of invocation or successful checks block the affected assessment. Distinguish failures, external blockers and missing coverage. Keep all feedback, including negative cases. Two people provide exploratory evidence only. Neither coverage nor two positive opinions automatically determine release. There are no fixed time or usage thresholds.

Earlier independent reproduction of the technical sample by a participant did not pass. Preserve this historical observation. [Engineering verification](verification.md#walkthrough) now covers sample reproduction. Participants need not run it manually. Report AI walkthroughs, automation and human observations separately.

## Before publication

- Confirm the final product version, tag, canonical URL and channel. Rebuild the source archive and checksums from the selected commit. Confirm public access to the pinned references and the attribution URL. Review notices for any added materials. Decide how to authenticate the source, ZIP and checksums.
- Run the hosted Windows and Ubuntu 24.04 workflow against the selected commit, including manual browser checks. Verify cold downloads and any required merge restrictions independently. Local WSL results cover Ubuntu 22.04 only.
- Confirm the claims to make about optional live integrations. Linux readback from a live knowledge service, host trust and discovery for that service, automatic capture and long-term recall are unverified. Source changes flag decisions for review. Maintainers determine whether they still apply.
