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

The current deliverable is a standalone example and inspection scripts. There is no dependency on an installed agent Skill or knowledge service. See [MIT](LICENSE) and [material sources](THIRD_PARTY_NOTICES.md).
