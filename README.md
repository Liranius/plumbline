# Plumbline

[简体中文](README.zh-CN.md) · [Quick start](docs/quickstart.md) · [Scope](docs/scope.md) · [Acceptance examples](docs/acceptance.md) · [First release candidate](docs/release-candidate.md)

Plumbline helps developers and coding agents check which tests their engineering rules actually cover. The first example is a Vue counter with two green Chromium suites. One suite can still admit a type error and a focused test.

Use it on Vue 3, Vite and TypeScript projects in a single package, a pnpm workspace or Nx. The [candidate checklist](docs/release-candidate.md) separates results from outstanding release decisions. The Skills version (1.1.1) and standards revision (v1.18) have their own numbering.

## Try the read-only inspection

Open a trusted source checkout with Git and Node.js 24.21.0. Run this at its root.

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary en
```

Find `apps/web/e2e/playwright.config.ts` and its review list `typescript, eslint, forbidOnly`. Ignore the auxiliary documentation example. Inspection needs no package installation. The [walkthrough](docs/quickstart.md) demonstrates each gap, applies a [small repair](verification/cover-keyboard.patch) in a temporary copy and verifies both suites against a production build.

With pnpm 12.4.2, network access and Chromium system libraries, reproduce all three failures and their recovery.

```sh
node verification/dual-suite.mjs --install-browser
```

The last line should start with `PASS`. [Compare the actual diagnostics](docs/acceptance.md) before applying any changes in your own project.

## Existing applications

Compare the [single package](examples/existing-single/) and the [Nx workspace](examples/existing-nx/). The [existing project walkthrough](docs/quickstart.md#existing-projects) checks an independent Nx target, undeclared application imports and repository identity. It runs adoption twice in each of the three layouts and checks for changes to files, the Git index, status and HEAD.

## Scope

- The [example](examples/dual-suite/) uses Vue 3, Vite, TypeScript and a pnpm workspace. Its incomplete coverage is intentional.
- The inspector reads files and Git metadata. It follows explicit Nx targets and flags uncertain plugin or dynamic configuration for review.
- The [fault checks](verification/dual-suite.mjs) and [adoption checks](verification/existing.mjs) run in temporary copies of the bundled scenarios. Neither accepts a user project as its target.

## Install the Skills

Read the [standards](standards/README.md) and [clause map](docs/standards-map.md) in Chinese. The [distribution guide](docs/distribution.md) covers verification, a trial installation, repeat installs, backups and restoration. Use Python 3.10+ (`python3` on Ubuntu) and a new trial directory.

```sh
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py verify
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
```

Keep [engineering-standards](skills/engineering-standards/SKILL.md) and [basic-memory-setup](skills/basic-memory-setup/SKILL.md) together. The inspector runs without installation. The knowledge runtime is installed separately.

## Verify generated applications

[Exercise all three layouts](docs/new-projects.md) from the installed ZIP. Clean clones test frozen installation, failure handling, commit hooks and production browser behavior. Live knowledge services and fresh read-only Codex sessions are opt-in.

## Licenses

- [MIT](LICENSE) covers Plumbline's original tools, two Skills, examples, reusable templates and configuration, and supporting guides. Keep the MIT notice with copied material.
- [CC BY 4.0](standards/LICENSE) covers the independent standards prose and clause map. Preserve attribution and identify changes. Reusable code and configuration examples in the standards use MIT.
- [AGPL-3.0-or-later](skills/basic-memory-setup/assets/vue-baseline/schemas/LICENSE) applies to three derived Basic Memory schemas and to the five official Skills if separately imported. The default ZIP omits those five Skills.

Generated projects carry `LICENSE` and `THIRD_PARTY_NOTICES.md` at the root and the schema license in `docs/knowledge/schemas/`. See [sources and changes](THIRD_PARTY_NOTICES.md). You choose the license for your own business code.
