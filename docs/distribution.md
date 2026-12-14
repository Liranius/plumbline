# Build, install and restore

[简体中文](distribution.zh-CN.md) · [Clause map](standards-map.md) · [Material sources](../THIRD_PARTY_NOTICES.md)

Work from a trusted Plumbline checkout with Python 3.10 or later. On Ubuntu use `python3` wherever a command starts with `python`. Packaging uses the standard library. The examples and tests use Git, Node.js 24.21.0 and pnpm 12.4.2. Version 1.1.2 identifies the Skills. The standards overview is v1.18. Plumbline releases have a separate lifecycle.

## Check and build

```sh
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py verify
```

The read-only check compares seven sources, section mappings, guide and asset paths, notices and the two Skill trees. Standards use SHA-256 after LF normalization. Payload hashes cover exact bytes. After reviewing the clauses, implementation, licenses and failure cases, maintainers can run `python -B -X utf8 scripts/bundle/bundle.py snapshot` and inspect both JSON diffs. CI never refreshes them.

The default output is `scripts/bundle/.runtime/plumbline-skills-1.1.2.zip`. Use `--archive PATH` to select another location. Its only top-level entries are manifest.json and the engineering-standards and basic-memory-setup directories. Keep the matching verifier and trusted [sources.json](../scripts/bundle/sources.json) and [skills.json](../scripts/bundle/skills.json) when installing. Verification compares the manifest, inventory and each file. Authenticate the publisher independently. The [candidate ZIP](release-candidate.md) stores files uncompressed in a fixed order so the digest is independent of the compression library.

## Try an isolated installation

Choose a fresh trial directory. On Windows, keep the full destination path short. If writing a staged file fails with a file-not-found error on a deeply nested path, retry closer to the drive root. No knowledge service is required.

```sh
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
node .trial/skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary en
```

The second install should print `unchanged` twice and create no backup. Inspection should report the independent Nx browser target and three missing dependencies. For a live installation set `--dest` to the parent directory of your Skills. Keep the two directories together. Installation leaves unrelated Skills alone and does not install a knowledge runtime.

For changes, the installer verifies staged copies and moves the complete original directories, including local additions, to a sibling `standards-backup-*` directory. Record the printed path. On error it undoes replacements in reverse order. If recovery is blocked, it reports the remaining backup. Check manually after power loss or forced termination.

To restore, replace BACKUP_PATH with the trusted backup path and keep the original destination.

```sh
python -B -X utf8 scripts/bundle/bundle.py restore --backup BACKUP_PATH --dest .trial/skills
```

Only Skills present in the backup are restored. Any differing current version is saved separately, leaving the source backup available. Review local customizations before merging them.

## Templates and tests

The [generator](../skills/engineering-standards/scripts/scaffold.mjs) accepts a new directory, an empty directory or one containing only .git. Use [read-only inspection](quickstart.md) for existing projects. All three layouts can be generated offline. Application installs and live knowledge services require separate checks. The five official bm-* Skills are an [optional local import](../skills/engineering-standards/references/repository.md) from a pinned copy. Three derived schemas ship with their AGPL license.

```sh
python -B -X utf8 -m unittest discover -s scripts/bundle -v
node --test verification/dual-suite.test.mjs verification/existing.test.mjs verification/new-projects.test.mjs
```

These tests use disposable directories for archive corruption, repeat installation, backups, restoration, interruption during the second replacement and generated project checks. See the [quick start](quickstart.md) for browser verification.

See [generated project verification](new-projects.md) for the full three-layout run.
