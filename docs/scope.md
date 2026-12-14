# What Plumbline covers

[简体中文](scope.zh-CN.md) · [Quick start](quickstart.md) · [Acceptance examples](acceptance.md) · [Release checklist](release-candidate.md)

Use Plumbline to review repository practices and Vue 3 applications built with Vite, TypeScript and pnpm. The [Chinese standards](../standards/README.md) define the requirement levels. The [clause map](standards-map.md) connects them to guidance and checks. Record applicability, implementation and execution evidence separately.

| Task | Supported path | Boundary |
| --- | --- | --- |
| Inspect your repository | Point [inspect.mjs](../skills/engineering-standards/scripts/inspect.mjs) at a directory. It reads files and Git metadata and writes a summary or JSON to stdout | No installation, configuration code execution, repair or test run. Review local paths, repository names and Git metadata before sharing |
| Adopt in an existing repository | Review each finding, agree on changes and merge them with local policy. Preserve existing history, project identity and unrelated work | The automated repairs and fault injections accept only bundled fixtures in disposable copies |
| Create a project | Use the [installed generator](distribution.md) for a single package, a pnpm workspace or an Nx workspace | Choose a new directory, an empty one or one containing only `.git`. Review the first lockfile before using frozen installs |
| Maintain knowledge | Check the configured identity, decision sources and Git ancestry. Opt into a [live runtime and readback](new-projects.md) separately | Local checks do not demonstrate discovery by a host, automatic capture or recall over time |

## Where human review matters

- The inspector follows explicit Playwright calls and Nx targets. Type coverage follows literal CI commands and the root scripts `check`, `type-check`, `typecheck`, `check:types` and `ci:types`, including supported aliases and pnpm filters. Check custom entry points, ESLint overrides, plugin inference, computed paths, filters, conflicts and CI conditions against the actual project graph and logs. A workflow file alone cannot establish a passing run or a merge restriction.
- Dependency checks compare common literal imports under the application's `src/` with its own manifest. Review computed imports, custom aliases and other roots. The mixed Nx fixture preserves the backend task. It provides no backend framework assessment.
- Keep the [standards' adoption rules](standards-map.md), including Lefthook and commitlint. Document any allowed equivalent with coverage, failure propagation and recovery. Record remaining gaps explicitly, even if the static report is empty.
- React, SSR, backend-specific rules, deployment, other agent integrations and long-term outcomes are outside this candidate. The English guides cover usage and verification. The standards, Skill instructions and generated guidance are primarily in Chinese.

## What to install

Read-only inspection needs Git and Node.js 24.21.0. Add Python 3.10+ for the ZIP, pnpm 12.4.2 for project checks, and matching Chromium and host libraries for browser tests. First downloads require network access. Basic Memory, uv, optional upstream Skills and a signed-in Codex CLI are separate from normal checks.

The [license inventory](../THIRD_PARTY_NOTICES.md) distinguishes original MIT material, CC BY 4.0 standards and the three derived AGPL schemas. Review those files before redistribution. Project owners choose terms for their own code.
