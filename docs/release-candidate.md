# First release candidate

[简体中文](release-candidate.zh-CN.md) · [Scope](scope.md) · [Acceptance examples](acceptance.md) · [Distribution](distribution.md)

First release candidate, 2026-12-15. No product version or publication channel has been assigned. Keep the source with its verifier, two reviewed JSON snapshots, examples, guides and [license inventory](../THIRD_PARTY_NOTICES.md). The separate Skills archive contains 69 files plus the manifest. Skill version 1.1.2 and standards revision v1.18 identify different components.

**plumbline-skills-1.1.2.zip** · SHA-256 `d2cf33db32c563835ae262ce96462bb7d27104636dd1f0ae9448a5056ad90fed`

Version 1.1.2 corrects the [source links](../THIRD_PARTY_NOTICES.md) in both Skills and generated projects, keeping the original revision IDs. The inspector and knowledge scripts now resolve Windows short and long paths to the same worktree. Knowledge commands also run through symbolic links. Explicit subdirectories still limit the scan. The seven standards and licenses are unchanged. The ZIP stores entries uncompressed in a fixed order with fixed metadata. Compare the checksum against a trusted copy. The verifier separately checks the manifest and file contents.

## Repeat the checks

Use a fresh local clone of the candidate on each platform, with no installed project dependencies. Work at its root with the [listed tools](scope.md). On Ubuntu replace `python` with `python3`. Require a clean status at both ends. Stop at any unexpected failure, especially a snapshot mismatch. Do not refresh the snapshots to make a check pass.

```sh
git status --porcelain
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py verify
python -B -X utf8 -m unittest discover -s scripts/bundle -v
node --test verification/dual-suite.test.mjs verification/existing.test.mjs verification/new-projects.test.mjs
node verification/dual-suite.mjs --install-browser
node verification/existing.mjs
node verification/new-projects.mjs
git status --porcelain
```

With populated pnpm metadata, packages and Chromium, use the [offline variants](acceptance.md). The [workflow](../.github/workflows/engineering-standards.yml) checks snapshots, packaging and tests on both runners. Manual dispatch adds all three browser commands.

## Evidence and maintenance

Commit `1c253db` passed the [regular workflow](https://github.com/Liranius/plumbline/actions/runs/49254593502) and [manual browser checks](https://github.com/Liranius/plumbline/actions/runs/49254624116). Each platform passed 30 Python and 28 Node tests. The manual runs on [Windows](https://github.com/Liranius/plumbline/actions/runs/49254624116/job/151533097623) and [Ubuntu 24.04](https://github.com/Liranius/plumbline/actions/runs/49254624116/job/151533097569) also verified both suites, three existing layouts and three generated layouts. Every second adoption made zero changes, the checkouts stayed clean and the ZIP matched the checksum above. These results apply only to that commit. The revised guides add a test for inspection from a sibling repository. Check both runs for the actual release commit.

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

The [license tests](../scripts/bundle/test_bundle.py) cover MIT copies, CC BY 4.0 attribution and AGPL schema provenance through source, ZIP, installation and all generated layouts. The [guide tests](../scripts/bundle/test_guides.py) check command parity, actual summary excerpts and local links. Live Basic Memory and Codex sessions are separate [earlier Windows evidence](new-projects.md).

## Before publication

- **Independent use of the revised guide is pending.** An earlier walkthrough needed help. Reading a guided case does not establish independent use. Give a developer who did not build Plumbline or see the answers the matching source and [quick start](quickstart.md#walkthrough). With only the guide, can they identify the entry point, explain the risk, reproduce the repair and determine the original sample's state? Record the first obstacle and any prompts.
- Choose the product version, tag, canonical URL and channel. Rebuild the source archive and checksums from the selected commit. Confirm public access to the pinned references and the attribution URL. Review notices for any added materials. Decide how to authenticate the source, ZIP and checksums.
- Run the hosted Windows and Ubuntu 24.04 workflow against the selected commit, including manual browser checks. Verify cold downloads and any required merge restrictions independently. Local WSL results cover Ubuntu 22.04 only.
- Confirm the claims to make about optional live integrations. Linux live discovery, host trust, automatic capture and long-term recall are unverified. Source changes flag decisions for review. Maintainers determine whether they still apply.
