# Install, upgrade and restore Plumbline

[简体中文](distribution.zh-CN.md) · [Quick start](quickstart.md) · [Scope](scope.md)

Invoke `$engineering-standards` for engineering work. Creating projects also requires its sibling `basic-memory-setup`, so install them together. Installation leaves project configuration alone and starts no knowledge service.

<a id="install"></a>

## Check for existing installations

Choose one route. Both install at user scope for use across projects.

- **Codex** users can use the [built-in installer](#codex).
- **Other supported assistants** can use the [Vercel Skills CLI](#vercel).

In the target project, ask the assistant to list the Skills it loads and their paths without changing anything. Also look on disk for `engineering-standards` and `basic-memory-setup`, including copies the assistant has not loaded.

- For Codex, check `.agents/skills` from the current directory up to the repository root, `~/.agents/skills` and `$CODEX_HOME/skills` (usually `~/.codex/skills`).
- For Claude Code, check the project's `.claude/skills/` and the user's `~/.claude/skills/`. For other assistants, check [agent IDs and locations](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/agents.md). Include custom and shared paths.

Resolve links and count links to the same directory once. Record paths, sources, versions and local edits before installing. The companion has no separate version declaration. Compare both directories against the same trusted commit. Stop if you cannot inspect a directory.

| What you find | What to do |
| --- | --- |
| Both confirmed absent from all relevant locations | Follow the instructions for your assistant below |
| One unmodified pair from the intended trusted revision under one parent | [Confirm discovery](#loaded) and reuse it without switching channels. The Vercel request instructs the assistant to report existing copies and stop installation |
| A partial pair, separate copies, version mismatch, local edits or unknown origin | Stop and list the paths, sources and differences. Follow [conflict and recovery steps](#recovery) |

The GitHub examples follow the main branch. Its engineering Skill may differ from the 1.1.6 candidate described here. Record the actual source, commit and location. Pinning the CLI version only pins the installation tool.

<a id="codex"></a>

## Codex · Use the built-in installer

Check that Codex has access to [`$skill-installer`](https://github.com/openai/skills/blob/main/skills/.system/skill-installer/SKILL.md), Python 3 and GitHub. Send this request and review any prompts for network and directory access.

> Use `$skill-installer` to install `Liranius/plumbline` from GitHub. First inspect project and user Skill directories and links without writing. If either exists, report paths, sources and versions. Reuse only one unmodified pair from this source at the intended revision under one parent. Stop on conflicts or uncertainty. Do not overwrite. Only if both are absent, install `skills/engineering-standards` and `skills/basic-memory-setup` together at user scope from the same commit. Verify they share a parent directory. Leave the project unchanged.

The installer accepts two paths in one request. To pin a commit available on GitHub, ask it to use the same `--ref` for both. It copies one directory at a time and refuses to write to an existing destination. If the second copy fails, the first may remain. [Recover the pair](#recovery) before retrying.

<a id="vercel"></a>

## Other assistants · Use the Vercel Skills CLI

Use Git, Node.js (24.21.0 works) and `npx`. Check [agent IDs and discovery paths](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/agents.md). Stop if you cannot verify the assistant's ID or destination.

**If you need a pinned commit, skip the default branch request below.** Plumbline uses 64-character SHA-256 commit IDs. When parsing a GitHub `tree/<commit>/skills` URL, Vercel Skills CLI 1.11.0 recognizes only 40-character hexadecimal commit IDs. In our [installation check](release-candidate.md#installation-116), it treated the full ID as a branch name and installation failed. Do not truncate the ID. In Codex, use the [built-in installer](#codex) with the same full `--ref` for both Skills. For other assistants, use [trusted source or a ZIP](#controlled).

**Check before installing.** Vercel Skills CLI 1.11.0 can automatically confirm installation when it detects an AI agent. Even without `-y`, repeating `add` can overwrite local edits without prompting. Installation may already be underway when you see `overwrites`. Send the assistant the full request below.

> Install `engineering-standards` and `basic-memory-setup` for this assistant. First confirm the agent ID and inspect project, user and shared Skill directories and links without writing. If either exists or you cannot verify this, stop and report paths, sources and versions. Do not overwrite or update. Only if both are absent, use the `add` command of the Vercel Skills CLI (`npx skills@1.11.0`) to install from `Liranius/plumbline/skills`. Use one `--skill` per name, `-a` for this assistant only and `-g --copy`. Do not pass `-y` or `--yes` to `skills add`. Cancel immediately if prompted to overwrite. Verify both share a parent directory and come from the same commit. Leave the project unchanged.

### Install manually in a terminal

Run this in an interactive terminal only if the [initial checks](#install) confirm both are absent. This example targets Claude Code. For another assistant, replace `claude-code` in the install and removal commands with its agent ID.

```sh
npx skills@1.11.0 add Liranius/plumbline/skills --skill engineering-standards --skill basic-memory-setup -a claude-code -g --copy
```

Check that the source is the `skills/` directory in `Liranius/plumbline` and select only the two named Skills. If an overwrite prompt does appear, cancel and [inspect the copies](#recovery). Choose **No** if offered `find-skills`. The repository's `project-knowledge` Skill is for maintaining Plumbline.

`-g` selects user scope and `--copy` copies files. Claude Code defaults to `~/.claude/skills/`. Some assistants share `~/.agents/skills/`, so changes can affect multiple assistants. [Check the actual installation and discovery](#loaded). See the [CLI 1.11.0 command reference](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/commands.md) for more options.

<a id="loaded"></a>

## Verify installation and discovery

1. Restart Codex or refresh your assistant's Skill list and open a fresh session. In the target project, confirm that each name appears once. If files are present but missing from the list, check discovery paths, project trust and read access before trying another channel. [Resolve missing files or duplicate entries](#recovery) first.
2. Ask the assistant to check [Git and Node.js](scope.md#requirements), then send the request below. In other assistants select the engineering Skill by name.

> Use `$engineering-standards` to identify the loaded copy of Plumbline, its version and installation location. Preview a single-package Vue 3 project in a new `reader-preview` directory. Report the destination, layout and expected file count. Do not create directories, install dependencies or write files.

Check that the source and version match your expectations, the assistant completed a real preview and the directory still does not exist. A preview checks access to the companion resources. Builds and tests need separate verification after generation. If the preview fails, ask which resource or permission is missing before considering reinstallation.

[Start using Plumbline](quickstart.md#start) · [Try a trusted copy without installation](quickstart.md#source)

<a id="recovery"></a>

## Recover from a failed install, duplicate names or a version mismatch

Pause use and compare both directories with your pre-installation records. Inspect the actual files even if the installer reported failure.

| What happened | How to recover |
| --- | --- |
| The second destination already existed and the first was written | Preserve the original directory and local files. Move only the newly created first copy outside discovery paths after confirming this attempt created it. [Check again](#install) and identify why the pair is incomplete |
| Only one Skill was present before installation, possibly from another channel | Keep the existing copy. Avoid adding its companion through a different channel. Check the source and who shares it. Stop if ownership is unclear. Once confirmed and authorized, back it up, move it aside or uninstall it through the [original channel](#upgrade), then reinstall both from one commit |
| Separate project and user copies, or two channels visible at once | Choose the pair to keep, back up the other and check who shares it. With approval, move aside or uninstall redundant copies through the original channel. Keep both Skills under the same parent |
| Wrong version, interrupted upgrade or overwritten files | Preserve the current files. With a complete backup, restore both originals from the same revision and check installation records. For a routine upgrade, [use the original channel](#upgrade). With no reliable backup or unclear ownership, preserve what remains and assess recovery options |

After recovery, [check the loaded paths and run the preview](#loaded) in a fresh session. Continue once each name appears once, the source is trusted and the companion is readable.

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

If an upgrade stops partway through, follow the [recovery steps](#recovery). [Verify discovery](#loaded) after upgrading or switching channels.

<a id="controlled"></a>

## Pinned or offline installations

For teams distributing trusted source or a ZIP, see [pinned installation, backups and restore](verification.md#controlled) to check the version, source and verification result. Then [confirm discovery](#loaded).
