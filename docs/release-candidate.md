# First release candidate

[简体中文](release-candidate.zh-CN.md) · [Scope](scope.md) · [Acceptance examples](acceptance.md) · [Distribution](distribution.md)

Local candidate, 2026-12-14. No product version or publication channel has been assigned. Keep the source with its verifier, two reviewed JSON snapshots, examples, guides and [license inventory](../THIRD_PARTY_NOTICES.md). The separate Skills archive contains 69 files plus the manifest. Skill version 1.1.1 and standards revision v1.18 identify different components.

**plumbline-skills-1.1.1.zip** · SHA-256 `ccdf3c973e52a5aa2aefc9469a20b808234b8afaf8eb977549c4733714873192`

Version 1.1.1 updates the engineering Skill, its generated README and inspection guidance. It keeps the same seven standards and licenses. The ZIP stores entries uncompressed with fixed order and metadata. Compare the checksum against a trusted copy. The verifier separately checks the manifest and file contents.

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

## Local acceptance record

The same source tree goes into two independent Git clones with no remote, personal Skill directory or research checkout required. Both use Node.js 24.21.0 and pnpm 12.4.2. A clean checkout can reuse dependency caches.

| Environment | Local result |
| --- | --- |
| Windows 11, Git 2.51.0, Python 3.14.5 | Passed with cached pnpm dependencies and Chromium |
| Ubuntu 22.04 on WSL2, Git 2.34.1, Python 3.10.12 | Passed on the Linux filesystem with native Linux tools and Chromium, registry access and cached packages |

Each platform matched the seven-source snapshot and 69-file payload, produced the same ZIP checksum and passed **28 Python tests and 28 Node tests**. Each checkout finished clean with all source hashes unchanged. Local clones used a snapshot of the fixes on top of `4ad967c`. The [four additional probes](acceptance.md) check type command reachability, warning and disabled rules, and per-call focus guards.

| Scenario | Observed on each system |
| --- | --- |
| Dual suite | All four additional probes passed. The keyboard test escaped three checks before repair. TypeScript, direct and root lint and Playwright rejected the injected faults after repair. Both production interactions and all 25 restored file hashes matched |
| Existing single, workspace and Nx | Four changes then zero on every layout. The index, status, HEAD and source hashes were stable. The independent Nx target and backend ran on both passes |
| Generated single, workspace and Nx | All three passed frozen installs, root checks, fault recovery, real commit hooks, Chromium and Git history review. Nx also passed cache invalidation. The lock prefixes matched the [previous run](new-projects.md) |
| Unpacked source without `.git` | Repeat installation reported two unchanged Skills. Six localized summaries agreed, and the installed generator previewed and created all three layouts. A standalone verifier with trusted snapshots also installed the ZIP |

On Windows an additional optional import checked all 20 files from the pinned upstream copy in each layout, including five licenses. These files remain outside the default ZIP.

The [license tests](../scripts/bundle/test_bundle.py) cover MIT copies, CC BY 4.0 attribution and AGPL schema provenance through source, ZIP, installation and all generated layouts. The [guide tests](../scripts/bundle/test_guides.py) check command parity, actual summary excerpts and local links. Live Basic Memory and Codex sessions are separate [earlier Windows evidence](new-projects.md).

## Before publication

- An independent agent completed the first example on `4ad967c` with no extra hints. The guide now explains `problems` and `ESLint —`. Ask a developer who did not build Plumbline to use only the quick start. Record which gaps they identified, their reasoning, whether they reproduced the repair and any prompts needed.
- Choose the product version, tag, canonical URL and channel. Rebuild the source archive and checksums from the selected commit. Confirm public access to the pinned references and the attribution URL. Review notices for any added materials. Decide how to authenticate the source, ZIP and checksums.
- Run the hosted Windows and Ubuntu 24.04 workflow against the selected commit, including manual browser checks. Verify cold downloads and any required merge restrictions independently. Local WSL results cover Ubuntu 22.04 only.
- Confirm the claims to make about optional live integrations. Linux live discovery, host trust, automatic capture and long-term recall are unverified. Decide when to switch maintenance to the released source and retain the research history separately.
