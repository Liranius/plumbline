# Plumbline

[简体中文](README.zh-CN.md) · [Quick start](docs/quickstart.md) · [Scope](docs/scope.md) · [Acceptance examples](docs/acceptance.md) · [First release candidate](docs/release-candidate.md)

**Plumbline helps developers and AI coding agents agree on what counts as done and verify that the project enforces those decisions.** It is for independent developers, engineers reviewing changes and small teams. Start with an existing codebase or use the same standards to set up a new one.

A Vue app can build because it picks up dependencies declared only at the workspace root. An agent can add a new test suite outside the reach of existing checks. Find out what the project already covers, choose what to change, verify the result and leave the reasoning for the next maintainer.

The first release targets Vue 3, Vite, TypeScript and pnpm in single packages, workspaces and Nx. In mixed repositories it covers repository governance and the Vue applications. See [scope and limits](docs/scope.md).

## Start with your own project

If your coding assistant has loaded [engineering-standards](skills/engineering-standards/SKILL.md), open **your project** and ask it to do the following.

> Use engineering-standards for a read-only review of this project. Prioritize risks to delivery, cite the files and tell me what remains unverified. Propose the smallest changes. Do not install dependencies, run project scripts or edit files.

You can also [inspect your repository directly](docs/quickstart.md#your-project) or [install both Skills](docs/distribution.md). Request a review explicitly. Once you adopt checks, your scripts and CI determine when they run. Installing a Skill alone does not schedule a review on every merge.

## Choose a task

| Task | Start here | Outcome |
| --- | --- | --- |
| Agree on delivery requirements | [Standards](standards/README.md) · [Clause map](docs/standards-map.md) | Check requirements, applicability and acceptance criteria for the repository, apps and toolchain |
| Ask an agent to update an existing project | [Adoption and verification](docs/quickstart.md#adopt) · [Existing projects](docs/quickstart.md#existing-projects) | Merge selected changes, preserve working conventions and check that the same fault is caught |
| Leave evidence for the next session | [basic-memory-setup](skills/basic-memory-setup/SKILL.md) · [Project knowledge](docs/quickstart.md#knowledge) | Bind the repository, record decisions and sources, and identify decisions to revisit when files change |
| Start in an empty directory | [Templates](skills/engineering-standards/assets/) · [Preview and generate](docs/quickstart.md#new-project) | Create and verify a single package, pnpm workspace or Nx project |
| Compare working implementations | [Vue single package](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) · [Nx workspace](https://github.com/Liranius/vue-nest-baseline/tree/e5d536e914efb2abe10fd72bb307f8bae3060eaf) | Compare scripts, configuration and boundaries in pinned, independently maintained projects |
| Reproduce the results | [Acceptance examples](docs/acceptance.md) · [Generated projects](docs/new-projects.md) | Compare successful runs with deliberate failures and recovery |

## Try a sample

Use Git and Node.js 24.21.0 at the **Plumbline source root**, where you can see `skills/`, `examples/` and `verification/` together. Read-only inspection requires no dependency installation.

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary en
```

Would you merge the new keyboard tests? Find `typescript, eslint, forbidOnly` under `test:keyboard` and use the [walkthrough](docs/quickstart.md#walkthrough) to assess the risk. With pnpm 12.4.2, network access and Chromium system libraries, verify the repair.

```sh
node verification/dual-suite.mjs --install-browser
```

The experiment changes only a disposable copy. A final `PASS` confirms that the verifier reproduced the gap, caught the same faults after repair and restored the test files. The original sample retains the gap.

## Maintenance and distribution

To contribute, read the [repository checks and maintenance policy](docs/engineering-governance.md) and [agent instructions](AGENTS.md). Run `pnpm install --frozen-lockfile`, `pnpm hooks:install` and `pnpm check` at the root. Read-only inspection still works without installing these development tools.

This repository maintains the public standards, Skills, tools, templates and acceptance materials. The reference projects have their own repositories. Source includes samples and verifiers. The Skills ZIP contains the two Skills and a manifest. See [packaging, backups and restoration](docs/distribution.md) and the [candidate checklist](docs/release-candidate.md). The Skills (1.1.2), standards (v1.18) and product releases have separate versions. The standards, Skill instructions and generated guides are primarily in Chinese.

## Licenses

- [MIT](LICENSE) covers Plumbline's original tools, two Skills, examples, reusable templates and configuration, and supporting guides. Keep the MIT notice with copied material.
- [CC BY 4.0](standards/LICENSE) covers the independent standards prose and clause map. Preserve attribution and identify changes. Reusable code and configuration examples in the standards use MIT.
- [AGPL-3.0-or-later](skills/basic-memory-setup/assets/vue-baseline/schemas/LICENSE) applies to three derived Basic Memory schemas and to the five official Skills if separately imported. The default ZIP omits those five Skills.

Generated projects carry `LICENSE` and `THIRD_PARTY_NOTICES.md` at the root and the schema license in `docs/knowledge/schemas/`. See [sources and changes](THIRD_PARTY_NOTICES.md). You choose the license for your own business code.
