# Quick start

[简体中文](quickstart.zh-CN.md) · [Plumbline](../README.md) · [Installation](distribution.md#install) · [Scope](scope.md)

<a id="start"></a>

## Start in your assistant

[Check for existing copies](distribution.md#install). Use the [built-in installer](distribution.md#codex) in Codex or the [Vercel Skills CLI](distribution.md#vercel) for other supported assistants. [Confirm discovery](distribution.md#loaded), then invoke `$engineering-standards` explicitly in Codex or select it by name in your assistant. Installation does not turn on automatic reviews.

Ask your assistant to check the [project environment](scope.md#requirements). Start in the repository root for an existing project or in the intended parent directory for a new one.

[Apply standards](#adopt) · [Create a project](#new-project) · [Review without edits](#your-project) · [Carry decisions forward](#knowledge)

<a id="adopt"></a>

## Apply standards to an existing project

Describe your goal, what to preserve and how far the assistant can go. For example, a release adds a second browser test suite.

> Use `$engineering-standards` to apply engineering standards to this project. Check whether the new browser tests have the same safeguards as the original suite. Review conventions, configuration and exceptions first. Propose the smallest change and a verification plan. Wait for my confirmation before editing.

If the new directory lacks coverage, follow up with a narrower request.

> Extend type checking, test lint rules and CI restrictions on exclusive tests to the new directory only. Keep existing tools, business logic and unrelated changes intact. Run the relevant checks and report which files they covered and what remains unverified.

Review the diff for coverage of both suites. A configuration change or a passing run alone cannot show that a specific fault will be caught. For a critical case, ask the assistant to verify it in an authorized disposable copy and report whether the original state was restored.

When choosing the scope, [compare two deliveries of the same Nx project](comparison.md#existing). Which checks do you already have, and which would you want to maintain?

<a id="new-project"></a>

## Create a Vue 3 project

> Use `$engineering-standards` to create a single-package Vue 3 project in a new `reader` directory. Preview the path, layout and file count without writing files. Wait for my confirmation before generating files, then check dependencies, the build and browser tests.

You can also request a pnpm workspace or Nx. Choose a new directory, an empty one or one containing only `.git`. For a directory with application files, [apply standards in place](#adopt). Share the repository identifier if you already know the remote so the assistant can preserve project identity.

Ask how to start the project, whether the first lockfile was reviewed and whether browser tests exercised the built app. If network access or a browser is missing, ask for blockers and unverified business flows separately.

The [reading list comparison](comparison.md#new-project) shows how a successful check skipped keyboard and narrow-screen tests, plus the time and tokens each approach took.

<a id="your-project"></a>

## Read-only review and report

To decide what to do next, limit the request to a read-only review.

> Use `$engineering-standards` for a read-only review of this project. What should we address before the next iteration? Rank findings by impact, cite sources and flag remaining checks. Do not install dependencies, run project scripts or edit files.

`[Script]` identifies static clues, `[Standard]` gives the applicable requirement and `[AI review]` points to project files the assistant checked. Reserve `[Tested]` for checks actually run and assessed. Distinguish missing required tools from gaps in existing coverage. Check both even if the project already uses other safeguards.

<a id="handover"></a>

### Example · Can we ship this app independently?

> **You**　The web app builds from the workspace root. Can I use the app's manifest as it stands to set up a standalone build? Use `$engineering-standards` for a read-only dependency review. Leave installs, builds and edits for later.

> **Example reply**　Update the app's manifest first. The manifest alone cannot guarantee installation of all direct dependencies.
>
> - `[Script]` The dependency check lists missing declarations for `pinia`, `vue` and `vue-router` in `apps/web`.
> - `[AI review]` The [entry point](../examples/existing-nx/apps/web/src/main.ts) imports all three. The [root manifest](../examples/existing-nx/package.json) declares them. The [app manifest](../examples/existing-nx/apps/web/package.json) omits them.
> - `[Standard]` The [workspace requirements](../standards/monorepo/工程规范.md#workspace) assign direct runtime dependencies to the app.
> - **Not run**　I haven't attempted a standalone install or build. Their outcomes remain unknown.

You can now decide to fix the declarations first. Before shipping separately, verify installation, the build and critical user flows in the intended standalone environment.

If you decide to fix the dependencies first, follow up with this request.

> Only add missing runtime dependencies that the web app imports directly. Reuse verified versions and update the lockfile. Preserve workspace boundaries, knowledge identity and unrelated changes. Recheck imports against the manifest, then run a frozen install and build the app in a clean copy. Report the diff, checks you could not run and whether repeating the change makes further edits. Keep the app in the workspace for now.

<a id="knowledge"></a>

## Carry decisions into the next session

> Record what we adopted, why, which configuration files support it and when to review it. Preserve the project identity. Next time, check those sources first and identify any changes to the assumptions.

For a project without a knowledge workflow, ask the assistant to use the bundled `basic-memory-setup` to explain initial setup and trust requirements. Keep the project's own maintenance process once configured. Verify live service settings and retrieval in a fresh session separately if needed.

<a id="source"></a>

## Try a trusted copy without installation

Ask your assistant to read `skills/engineering-standards/SKILL.md` in a trusted copy of Plumbline and follow its instructions for the task you chose above. Identify both the Plumbline copy and the target project. Limit work to the target project.
