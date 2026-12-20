# Plumbline

[简体中文](README.zh-CN.md) · [Quick start](docs/quickstart.md) · [Installation](docs/distribution.md#install) · [Scope](docs/scope.md)

**Plumbline gives your AI coding assistant engineering standards it can apply directly.** Use `$engineering-standards` to improve safeguards in an existing project or start a Vue 3 project from scratch. Ask the assistant to explain what changed, what it verified and what risks remain.

Plumbline covers Vue 3, Vite, TypeScript and pnpm in single packages, workspaces and Nx. In mixed repositories it covers repository governance and Vue applications.

## Install Plumbline

Send your assistant one of the requests below. [Check for existing copies](docs/distribution.md#install) first and use one channel. Both routes follow the default branch on GitHub, so the installed version can change.

**Codex**

> Use `$skill-installer` to install `Liranius/plumbline` from GitHub. First inspect project and user Skill directories and links without writing. If either exists, report paths, sources and versions. Reuse only one unmodified pair from this source at the intended revision under one parent. Stop on conflicts or uncertainty. Do not overwrite. Only if both are absent, install `skills/engineering-standards` and `skills/basic-memory-setup` together at user scope from the same commit. Verify they share a parent directory. Leave the project unchanged.

**Other supported assistants** · [Manual installation](docs/distribution.md#vercel)

**Check before installing.** Vercel Skills CLI 1.11.0 can automatically confirm installation when it detects an AI agent. Even without `-y`, repeating `add` can overwrite local edits without prompting.

> Install `engineering-standards` and `basic-memory-setup` for this assistant. First confirm the agent ID and inspect project, user and shared Skill directories and links without writing. If either exists or you cannot verify this, stop and report paths, sources and versions. Do not overwrite or update. Only if both are absent, use the `add` command of the Vercel Skills CLI (`npx skills@1.11.0`) to install from `Liranius/plumbline/skills`. Use one `--skill` per name, `-a` for this assistant only and `-g --copy`. Do not pass `-y` or `--yes` to `skills add`. Cancel immediately if prompted to overwrite. Verify both share a parent directory and come from the same commit. Leave the project unchanged.

Both routes install the engineering Skill and its companion `basic-memory-setup`, which new projects need. For everyday use, invoke just the engineering Skill.

## Use Plumbline

Restart Codex or refresh your assistant’s Skill list. [Confirm discovery](docs/distribution.md#loaded), then send one of these requests. In Codex use `$engineering-standards`. In other assistants select the Skill by name.

**Apply standards to an existing project**

> Use `$engineering-standards` to apply engineering standards to this project. Preserve business logic and working configuration. Recommend the first change and explain how to verify it. Wait for me to confirm the scope before editing, then report the actual results.

**Create a Vue 3 project**

> Use `$engineering-standards` to create a single-package Vue 3 project in a new `reader` directory. Show a preview and wait for me to confirm the path and layout before generating files. Report the build and test results.

<a id="comparison"></a>

## What does Plumbline add to a direct AI request?

We adapted a public Nx example into a synthetic project to simulate taking over a bookmarking app with a Vue frontend, an API and separate browser tests. Both copies had identical application code, configuration and seeded gaps.

We asked the same model to improve reliability while preserving app behavior and working configuration. One request also specified Plumbline 1.1.4. Both projects built successfully and let us star an item with the mouse or keyboard.

**What would catch a mistake in the next change?** We tried the same changes on copies of both deliveries.

| Change | Direct AI request | With Plumbline 1.1.4 |
| --- | --- | --- |
| Break the star button and rebuild before testing | Caught | Caught |
| Leave `test.only` in place, selecting just one test | Blocked | Blocked |
| Omit `await` in a browser test | Caught | Caught |
| Use a Node version outside the project’s range | Install and build continued | **Both blocked** |
| Stage code containing `debugger` | No pre-commit check | **Hook blocked it** |
| Use an invalid commit message | No message check | **Hook blocked it** |

With Plumbline, the app also declared Vue and Vue Router directly. The other app still relied on the root package for both.

**Both missed a fault.** When we kept an old build, broke the button and ran end-to-end tests (E2E) alone, both reported success.

The later 1.1.5 candidate requires standalone E2E tests to exercise the current source. All five example entry points passed the engineering checks. We have not rerun the AI comparison with 1.1.5.

| Cost of this task | Direct AI request | With Plumbline 1.1.4 |
| --- | ---: | ---: |
| Elapsed time (min:sec) | 9:32 | 11:35 |
| Uncached input tokens | 43,773 | 95,006 |
| Total tokens including cached input | 2,570,219 | 6,107,283 |
| Files added or modified | 10 | 35 |

The Plumbline run took about two more minutes and left more configuration to review and maintain. For ongoing work, consider which rules your team wants to enforce automatically. For a small change, you can limit the request to the risks it touches.

One run per approach. Times include troubleshooting. Token totals alone cannot tell you the bill. [Existing project results](docs/comparison.md#existing) · [New reading list app](docs/comparison.md#new-project) · [Stale builds and what 1.1.5 verified](docs/comparison.md#limits)

## Why it works this way

A team's rules need to cover every relevant app and test directory. Plumbline asks the assistant to review existing practices, merge changes into working configuration and distinguish static findings, standards, file review and actual execution. You can use that evidence to decide what to keep.

Invoke the engineering Skill explicitly. Project scripts and CI handle recurring automated checks.

## Further reading

- [Choose a task](docs/quickstart.md) · [Read-only review and sample report](docs/quickstart.md#your-project)
- [Installation, upgrades and recovery](docs/distribution.md) · [Scope and limits](docs/scope.md)
- [Full standards](standards/README.md) · [Requirements and applicability](docs/standards-map.md)

## Licenses

- [MIT](LICENSE) covers Plumbline's original tools, two Skills, examples, reusable templates and configuration, and supporting guides. Keep the MIT notice with copied material.
- [CC BY 4.0](standards/LICENSE) covers the independent standards prose and clause map. Preserve attribution and identify changes. Reusable code and configuration examples in the standards use MIT.
- [AGPL-3.0-or-later](skills/basic-memory-setup/assets/vue-baseline/schemas/LICENSE) applies to three derived Basic Memory schemas and to the five official Skills if separately imported. The default ZIP omits those five Skills.

Generated projects carry `LICENSE` and `THIRD_PARTY_NOTICES.md` at the root and the schema license in `docs/knowledge/schemas/`. See [sources and changes](THIRD_PARTY_NOTICES.md). You choose the license for your own business code.
