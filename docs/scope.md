# What Plumbline covers

[简体中文](scope.zh-CN.md) · [Quick start](quickstart.md) · [Installation](distribution.md)

Invoke `$engineering-standards` to apply [engineering standards](../standards/README.md) to repository governance and Vue 3 applications using Vite, TypeScript and pnpm. The [clause map](standards-map.md) lists requirements and when they apply.

| Task | Supported path | Boundary |
| --- | --- | --- |
| [Apply standards](quickstart.md#adopt) | Ask the assistant to review conventions and approved exceptions, merge each authorized change and verify it | Preserve business logic, history, project identity and unrelated work. In mixed repositories, limit changes to governance and Vue, keeping backend tasks intact |
| [Create a project](quickstart.md#new-project) | Preview and create a single package, pnpm workspace or Nx workspace | Choose a new directory, an empty one or one containing only `.git`. Review the first lockfile before frozen installs |
| [Review without edits](quickstart.md#your-project) | Ask the assistant to read files and Git metadata, rank findings and cite evidence and unknowns | No dependency installation, configuration code execution, edits or project tests. Review local paths, repository names and Git metadata before sharing |
| [Carry decisions forward](quickstart.md#knowledge) | Check project identity, sources and review conditions | Local records cannot guarantee automatic discovery, automatic capture or long-term recall |

## Where human review matters

- The inspector follows explicit Playwright calls and Nx targets. Type coverage follows literal CI commands and the root scripts `check`, `type-check`, `typecheck`, `check:types` and `ci:types`, including supported aliases and pnpm filters. Check custom entry points, ESLint overrides, plugin inference, computed paths, filters, conflicts and CI conditions against the actual project graph and logs. A workflow file alone cannot establish a passing run or a merge restriction.
- Dependency checks compare common literal imports under the application's `src/` with its own manifest. Review computed imports, custom aliases and other roots. The mixed Nx fixture preserves the backend task. It provides no backend framework assessment.
- Keep the [standards' adoption rules](standards-map.md), including Lefthook and commitlint. Document any allowed equivalent with coverage, failure propagation and recovery. Record remaining gaps explicitly, even if the static report is empty.
- React, SSR, backend-specific rules, deployment, full support for other assistants and long-term outcomes are outside this candidate. The English guides cover usage and verification. The standards, Skill instructions and generated guidance are primarily in Chinese.

<a id="requirements"></a>

## What to install

The engineering Skill needs Git and Node.js 24.21.0. Add pnpm 12.4.2 for project checks, and matching Chromium and host libraries for browser tests. First downloads require network access. Basic Memory, uv, optional upstream Skills and a signed-in Codex CLI are separate from normal checks.

The [license inventory](../THIRD_PARTY_NOTICES.md) distinguishes original MIT material, CC BY 4.0 standards and the three derived AGPL schemas. Review those files before redistribution. Project owners choose terms for their own code.
