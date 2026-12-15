# Material sources

The Plumbline scripts, original example code, Skills, templates and guides are supplied under the [MIT license](LICENSE). Copies travel with the [counter](examples/dual-suite/LICENSE), [single package](examples/existing-single/LICENSE), [Nx workspace](examples/existing-nx/LICENSE) and both Skills. The standards, clause map and third-party schemas have separate terms below.

| Path | Origin and changes |
| --- | --- |
| `skills/engineering-standards/scripts/` | Liranius, MIT. Static inspection for the v1.18 engineering baseline. On 2026-12-13 the entry point gained an explicit directory boundary and English and Chinese suite summaries. On 2026-12-14 it began comparing canonical paths for Windows short names. |
| `examples/dual-suite/` | Liranius, MIT. Adapted from the [Vue reference baseline](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) and the author's workspace templates. On 2026-12-13 the sample was reduced to a counter, two browser suites and a documentation example with separate check scopes. |
| `examples/existing-single/`, `examples/existing-nx/` | Liranius, MIT. Synthetic reading list samples built on 2026-12-13 using the counter setup and the boundaries of the [single package](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) and [Nx workspace](https://github.com/Liranius/vue-nest-baseline/tree/e5d536e914efb2abe10fd72bb307f8bae3060eaf). Each includes the MIT license and its own dependency lockfile. |
| `verification/` | Liranius, MIT. Local reproduction, repair, repeat adoption, project generation, Git history and optional live knowledge checks for synthetic examples. |

The [lockfile](examples/dual-suite/pnpm-lock.yaml) identifies packages installed separately by pnpm. Playwright obtains Chromium separately. These dependencies and the actions referenced by the sample workflow retain their upstream terms. No dependency installations, browser binaries or official Basic Memory Skills are bundled.

## Standards and distribution

- The independent [standards](standards/README.md) and the [clause map](docs/standards-map.md) are © 2026 Liranius, [CC BY 4.0](standards/LICENSE). On 2026-12-13 the author scoped the seven documents to repository governance and Vue, retaining their revision numbers, adapting links and adding a review map. Original reusable code and configuration examples use MIT.
- The original [engineering Skill](skills/engineering-standards/LICENSE), [knowledge setup Skill](skills/basic-memory-setup/LICENSE), scripts/bundle and templates use MIT. On 2026-12-13 the author adapted the guidance, checks, knowledge bindings, optional imports and installer. Keep the applicable notices in copies. Plumbline does not assign a license to separately written business code.
- [Engineering templates](skills/engineering-standards/assets/NOTICE.md) derive from [Vue](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) and reference [Nx](https://github.com/Liranius/vue-nest-baseline/tree/e5d536e914efb2abe10fd72bb307f8bae3060eaf). On 2026-12-07 the dependencies, layout, checks, CI and example app changed. The generator carries the [original MIT license](skills/engineering-standards/assets/common/LICENSE.tpl) and notices into each layout.
- [Knowledge assets](skills/basic-memory-setup/assets/vue-baseline/NOTICE.md) derive from Vue baseline revision `2f7f126`. The [public revision](https://github.com/Liranius/vue-baseline/tree/e9cf42ee33fd77a6b4ba88274fab0f5cbfaed42f) has the same Git tree. The [public October notice](https://github.com/Liranius/vue-baseline/blob/3494a9d928bf3bd7128de6f424f605f9e916838f/THIRD_PARTY_NOTICES.md) differs in wording from `f4b66f2`. Both revisions contain identical schema files and license text. Changes on 2026-12-07 and 09 added review, status and ancestry checks. The 2026-12-13 generator sets the project identity, cache conventions and optional Skill guidance. On 2026-12-14 the launcher, reviewer and tests began resolving Windows short paths to keep one binding per worktree. Both commands now recognize entry points reached through symbolic links.

## What travels with a copy

| Copy | Where to find the notices |
| --- | --- |
| Source | Keep this inventory, the root MIT file, [standards attribution](standards/LICENSE), individual example and Skill licenses and the upstream schema notices |
| Skills ZIP and installation | Each Skill has its own MIT file. Preserve both asset notices and the full schema license with the three source files. The ZIP manifest describes the reviewed payload. Installation copies the two Skill trees. The independent standards and clause map stay in the source checkout |
| Generated single package, pnpm workspace or Nx workspace | Keep `LICENSE` and `THIRD_PARTY_NOTICES.md` at the root, plus `docs/knowledge/schemas/LICENSE` and the notices in all three Markdown sources. The generated README links to the inventory |

The [candidate checks](docs/release-candidate.md) cover the default payload. Review any extra imports, dependency distributions and local changes separately.

## Basic Machines / Basic Memory

The repository itself uses the [knowledge assets](skills/basic-memory-setup/assets/vue-baseline/NOTICE.md). On 2026-12-15 the launcher and maintenance instructions were adapted for Plumbline. The local settings disable event capture and automatic checkpoints. The [repository schema copies](docs/knowledge/schemas/) carry Plumbline permalinks, the original notices and their [AGPL-3.0-or-later license](docs/knowledge/schemas/LICENSE). These files remain outside the Skills ZIP.

The MIT license excludes the following materials from [the pinned Codex plugin](https://github.com/basicmachines-co/basic-memory/tree/1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356/plugins/codex).

- [coding-session.md](skills/basic-memory-setup/assets/vue-baseline/schemas/coding-session.md), [decision.md](skills/basic-memory-setup/assets/vue-baseline/schemas/decision.md) and [task.md](skills/basic-memory-setup/assets/vue-baseline/schemas/task.md) retain [AGPL-3.0-or-later](skills/basic-memory-setup/assets/vue-baseline/schemas/LICENSE). Changes on 2026-10-29 added permalinks and normalized formatting. The October 30 change added provenance. Each generated project retains the source text and license under `docs/knowledge/schemas/`, with a dated project permalink adjustment and root notices.
- The default archive includes [digests](skills/engineering-standards/assets/official.json) for bm-orient, bm-decide, bm-writing, bm-remember and bm-checkpoint. When explicitly imported from a local pinned copy, the generator places the five Skills in `.agents/skills/` with their text, metadata, icons and individual AGPL-3.0-or-later licenses. It normalizes line endings to LF. The Basic Memory runtime is installed separately.
