# Plumbline

[简体中文](README.zh-CN.md) · [Quick start](docs/quickstart.md) · [中文快速开始](docs/quickstart.zh-CN.md)

Plumbline helps developers and coding agents check which tests their engineering rules actually cover. The first example is a Vue counter with two green Chromium suites. One suite can still admit a type error and a focused test.

## Try the read-only inspection

From the checkout root with Node.js 24.21.0 and Git, run

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary en
```

Look for `typescript, eslint, forbidOnly` under the keyboard suite. Inspection needs no package installation. The [walkthrough](docs/quickstart.md) demonstrates each gap, applies a [small repair](verification/cover-keyboard.patch) in a temporary copy and verifies both suites against a production build.

## Existing applications

Compare the [single package](examples/existing-single/) and the [Nx workspace](examples/existing-nx/). The [existing project walkthrough](docs/quickstart.md#existing-projects) checks an independent Nx target, undeclared application imports and repository identity. It runs adoption twice in each of the three layouts and checks for changes to files, the Git index, status and HEAD.

## Scope

- The [example](examples/dual-suite/) uses Vue 3, Vite, TypeScript and a pnpm workspace. Its incomplete coverage is intentional.
- The inspector reads files and Git metadata. It follows explicit Nx targets and flags uncertain plugin or dynamic configuration for review.
- The [fault checks](verification/dual-suite.mjs) and [adoption checks](verification/existing.mjs) run in temporary copies of the bundled scenarios. Neither accepts a user project as its target.

## Install the Skills

Read the [standards](standards/README.md) and [clause map](docs/standards-map.md) in Chinese. The [distribution guide](docs/distribution.md) covers verification, a trial installation, repeat installs, backups and restoration. From this checkout with Python 3.10+ run

```sh
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
```

Keep [engineering-standards](skills/engineering-standards/SKILL.md) and [basic-memory-setup](skills/basic-memory-setup/SKILL.md) together. The inspector runs without installation. The knowledge runtime is installed separately.

## Verify generated applications

[Exercise all three layouts](docs/new-projects.md) from the installed ZIP. Clean clones test frozen installation, failure handling, commit hooks and production browser behavior. Live knowledge services and fresh read-only Codex sessions are opt-in.

## Licenses

Original tools, Skills, examples, reusable configuration and supporting guides use [MIT](LICENSE). Independent standards prose uses [CC BY 4.0](standards/LICENSE). Preserve the notices for copied materials. Three derived Basic Memory schemas retain [AGPL-3.0-or-later](skills/basic-memory-setup/assets/vue-baseline/schemas/LICENSE). The five official Skills are an optional separate import. See [sources and changes](THIRD_PARTY_NOTICES.md). You choose the license for your own business code.
