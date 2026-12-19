# Install, upgrade and restore Plumbline

[简体中文](distribution.zh-CN.md) · [Quick start](quickstart.md) · [Scope](scope.md)

Invoke `$engineering-standards` for engineering work. Creating projects also requires its sibling `basic-memory-setup`, so install them together. Installation leaves project configuration alone and starts no knowledge service.

<a id="install"></a>

## Check for existing installations

Choose one route. Both install at user scope for use across projects.

- **Codex** users can use the [built-in installer](#codex).
- **Other supported assistants** can use the [Vercel Skills CLI](#vercel).

In your project, check which Skills the assistant loads and where they live. Look for `engineering-standards` and `basic-memory-setup` at project and user scope. For Codex, check `.agents/skills` from the current directory up to the repository root, `~/.agents/skills` and `$CODEX_HOME/skills` (usually `~/.codex/skills`). Check [agent-specific locations](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/agents.md) for other assistants. Resolve symlinks to distinguish links to the same directory from separate copies.

| What you find | What to do |
| --- | --- |
| Neither Skill | Follow the instructions for your assistant below |
| One unmodified pair from the intended trusted revision under one parent | [Confirm discovery](#loaded) and reuse it, even if installed through a different channel |
| A partial pair, separate copies, version mismatch, local edits or unknown origin | Stop and list the paths, sources and differences. Review [upgrades and migration](#upgrade). Keep originals if ownership is unclear |

The GitHub examples follow the main branch. Its engineering Skill may differ from the 1.1.5 candidate described here. Record the actual source, commit and location. Pinning the CLI version only pins the installation tool.

<a id="codex"></a>

## Codex · Use the built-in installer

Check that Codex has access to [`$skill-installer`](https://github.com/openai/skills/blob/main/skills/.system/skill-installer/SKILL.md), Python 3 and GitHub. Send this request and review any prompts for network and directory access.

> Use `$skill-installer` to install `Liranius/plumbline` from GitHub. Check project and user Skill directories first. If either name exists, report paths and versions. Reuse only a single matching, unmodified pair from this source. Stop on any conflict. If neither exists, install `skills/engineering-standards` and `skills/basic-memory-setup` together at user scope from the same commit. Verify they share a parent directory. Leave the project unchanged.

The installer accepts two paths in one request. To pin a commit available on GitHub, ask it to use the same `--ref` for both. It copies one directory at a time and refuses to write to an existing destination. If the second copy fails, the first may remain. [Check both](#loaded) and [recover](#upgrade) if incomplete.

<a id="vercel"></a>

## Other assistants · Use the Vercel Skills CLI

Use Git, Node.js (24.21.0 works) and `npx`. This example targets Claude Code. For another assistant, replace `claude-code` in the install and removal commands with [its supported ID](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/agents.md). For an unlisted assistant, check its Skill format and discovery paths first.

```sh
npx skills@1.11.0 add Liranius/plumbline/skills --skill engineering-standards --skill basic-memory-setup -a claude-code -g --copy
```

Run this in an interactive terminal. Check that the source is the `skills/` directory in `Liranius/plumbline` and select only the two named Skills. Cancel if prompted to overwrite and inspect the previous copies. Choose **No** if offered `find-skills`. The repository's `project-knowledge` Skill is for maintaining Plumbline.

`-g` selects user scope and `--copy` copies files. Claude Code defaults to `~/.claude/skills/`. Some assistants share `~/.agents/skills/`, so changes can affect multiple assistants. [Check the actual installation and discovery](#loaded). See the [CLI 1.11.0 command reference](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/commands.md) for more options.

<a id="loaded"></a>

## Verify installation and discovery

1. Restart Codex or refresh your assistant's Skill list and open a fresh session. In the target project, confirm that each name appears once. If an entry is missing or duplicated, ask the assistant to check actual paths, project trust settings and read access.
2. Ask the assistant to check [Git and Node.js](scope.md#requirements), then send the request below. In other assistants select the engineering Skill by name.

> Use `$engineering-standards` to identify the loaded copy of Plumbline, its version and installation location. Preview a single-package Vue 3 project in a new `reader-preview` directory. Report the destination, layout and expected file count. Do not create directories, install dependencies or write files.

Check that the source and version match your expectations, the assistant completed a real preview and the directory still does not exist. A preview checks access to the companion resources. Builds and tests need separate verification after generation. If the preview fails, ask which resource or permission is missing before considering reinstallation.

[Start using Plumbline](quickstart.md#start) · [Try a trusted copy without installation](quickstart.md#source)

<a id="upgrade"></a>

## Upgrade, uninstall or switch channels

Check the original channel, scope and source. Back up both complete directories, including local additions, outside Skill discovery paths. Save the old version and installation records. Check for shared use by other projects or assistants. Keep custom standards, project configuration and knowledge outside the distributed directories. Apply changes to existing projects separately.

**Codex's built-in installer** has no in-place upgrade command. Once you confirm ownership, move both directories outside discovery paths. Stop here to uninstall. To upgrade, [install both again](#codex) from the same target commit.

**Vercel user installations** may lose local edits on a repeated `add` or an update. Check the installation records and files. Once you have confirmed that both came from this repository and backed up local changes, update by name. This targets user scope and may affect shared copies. Skip any additional Skills offered during discovery.

```sh
npx skills@1.11.0 update -g engineering-standards basic-memory-setup
```

To uninstall the Claude Code user installation above, review the assistant, scope and names in the removal prompt before confirming.

```sh
npx skills@1.11.0 remove engineering-standards basic-memory-setup -g -a claude-code
```

**To switch channels**, uninstall through the original channel. Open a fresh session and check for leftovers or duplicates before installing through the new channel. For installations made with the bundled tool, see [backup and restoration](verification.md#trial).

**After a partial failure**, check both directories and suspend use of incomplete or mismatched pairs. Move aside only copies you can attribute to the failed operation. If you made a backup before upgrading, restore both originals from the same revision and check the channel's records. [Verify discovery](#loaded) after every installation, upgrade or recovery.

<a id="controlled"></a>

## Pinned or offline installations

For teams distributing trusted source or a ZIP, see [pinned installation, backups and restore](verification.md#controlled) to check the version, source and verification result. Then [confirm discovery](#loaded).
