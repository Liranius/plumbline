# Verify generated projects and knowledge continuity

[简体中文](new-projects.zh-CN.md) · [Trial and restore](verification.md#trial) · [Quick start](quickstart.md)

Run from the Plumbline root with Python 3.10+, Git, Node.js 24.21.0, pnpm 12.4.2 and Chromium. The first dependency and browser install needs network access. On Linux, prepare the Playwright system libraries as well.

## 1. Exercise all layouts

```sh
node verification/new-projects.mjs --install-browser
```

Omit `--install-browser` if Chromium is ready. Use `--offline` instead with a populated pnpm package and metadata cache. Select one layout with `--layout single`, `--layout workspace` or `--layout nx`.

The [verifier](../verification/new-projects.mjs) only handles temporary samples. It rebuilds the ZIP, checks the reviewed hashes and installs both Skills in a temporary directory. It invokes the installed generator, verifies a read-only preview and rejects a second generation into the populated directory. The seed resolves dependencies, runs formatting and commits its lockfile. A separate clone with no remote or node_modules then runs `pnpm install --frozen-lockfile`. The lock applies to this generated project. Future independent resolutions can select different transitive versions.

Compare the lock digests with the [dependency audit](verification.md). The independent checkout mounts a Vue component and checks the HTML after a click. Vue Test Utils can use bundled formatting code, so the verifier separately runs its js-beautify CLI dependency. It checks matching at the probe root and in a subdirectory with a space, two indentation settings and preservation of unmatched files and node_modules. It then removes the probes. Nx checks cover project inclusion and exclusion by wildcard, task execution and caching.

| Check | Required evidence |
| --- | --- |
| Normal operation | A missing knowledge runtime prompts for setup. Formatting, linting, Vitest, type checks and production build pass. Chromium opens the production output on a dedicated port and clicks Count 0 to reach Count 1 |
| Installation | A Vue manifest mismatch fails a frozen install. An incompatible Node range blocks installation, scripts and exec |
| Source and tests | Floating promises in TS and Vue, a missing template key, an unknown template property, invalid CSS, an E2E type error, a focused test and broken unit and browser assertions produce the expected diagnostics |
| Recovery | Each probe restores the original bytes. Repeat root checks and Chromium, then compare file hashes and Git status |
| Commits | Real Lefthook commits in the seed cover partial staging, keeping a draft out of the commit, renames, deletion, no matching files, bad messages, syntax errors and recovery |
| Nx | Inspect the actual Web target, bypass cache, confirm a hit and invalidate it with a root config change |

The [history check](../verification/continuity.mjs) creates accepted, superseded and open decisions linked to the Playwright, TypeScript and ESLint configurations. It finds an uncommitted source change and recovers it across an unrelated commit. A message-only amend leaves the old commit readable with an identical tree. The old non-ancestor must fail `--since`. HEAD, a verified ancestor and `--all` remain usable. Review leaves decisions and review markers untouched.

## 2. Exercise the live service

```sh
node verification/new-projects.mjs --layout single --live
```

Install uv separately. Omit the layout to run all three. [Live verification](../verification/live-memory.mjs) invokes the generated `pnpm knowledge:setup`. Provisioning Python 3.12, Basic Memory 0.24.1 and the embedding model may require network access and significant cache space. The default cache is temporary. To reuse a runtime, set `PLUMBLINE_TEST_CACHE` to an absolute path dedicated to test data. It retains databases and probes. Keep it separate from business knowledge. The `--offline` option applies only to pnpm installation. The runtime, model and Codex have independent network requirements.

The verifier checks the assigned project, knowledge path, tool inventory and SessionStart output. It starts the configured MCP server from a nested application directory. Two independent clones sharing history get separate databases. Each writes a unique probe and can only retrieve its own. A new MCP process searches for the decision and checks its marker and sources. A deliberately absent term returns an empty full-text search, followed by a bounded local lookup of the current decision. Generated Vitest tests separately exercise linked Git worktree paths.

## 3. Ask a fresh Codex session

```sh
node verification/new-projects.mjs --layout single --live --session
```

Only `--session` invokes a signed-in Codex CLI and consumes model usage. It opens one ephemeral read-only session per selected layout. The command passes the generated MCP launch settings and test cache explicitly for that invocation. It leaves user trust settings alone. Runtime diagnostics verify SessionStart separately. Automatic host discovery, trust and long-term recall require separate evidence.

The [reader](../verification/readback.mjs) receives no answer key. It must search and then read the note containing the new random marker through MCP. The policy, marker, source paths and three statuses must match. Local file hits or a correct-looking answer alone are insufficient. Files, Git index, status and HEAD must remain unchanged.

Temporary files are cleaned up by default. Add `--keep` to retain the printed directory with the ZIP, installed Skills, generated projects, test commits, build outputs and synthetic notes. Regular CI runs the lightweight assertions. Manual workflow dispatch also exercises all three projects. CI never starts a knowledge runtime or model session.

## Local run on 2026-12-13

This historical run used the previous compressed archive. The [current candidate](release-candidate.md) uses uncompressed entries and updated diagnostics. The live results below apply to the earlier version.

Windows with Git 2.51.0, Node.js 24.21.0, pnpm 12.4.2 and Python 3.14.5. All three projects used the Skills 1.1.0 ZIP with SHA-256 `90a1e03df1d896f5a4495bdd101b320760ee2bd53020a36272a7f49ccca59c4a` and a populated pnpm cache. The prefixes identify the lockfiles for this run.

| Layout | First 12 digits of lockfile SHA-256 | Clean install, faults and recovery | Rewritten history and new read-only session |
| --- | --- | --- | --- |
| Single package | `9eb12917bfa3` | Passed | Passed |
| pnpm workspace | `f144f4e52a24` | Passed | Passed |
| Nx workspace | `f760311094d7` | Passed | Passed |

All three ran real commit checks and the Chromium counter interaction. A separate installation used uv 0.13.6, Python 3.12.16 and cached dependencies for Basic Memory 0.24.1. Diagnostics returned 27 tools and project startup context. Fresh Codex CLI 0.177.4 sessions used the rewritten checkouts. Each was checked for actual MCP calls and its unique marker. Remote gates, cold downloads, other operating systems and long-term automatic capture remain untested.
