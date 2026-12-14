# 打包、安装与恢复

[English](distribution.md) · [条款映射](standards-map.md) · [材料来源](../THIRD_PARTY_NOTICES.md)

在可信的 Plumbline 检出根目录使用 Python 3.10+。Ubuntu 上将命令开头的 `python` 换成 `python3`。打包只需标准库。脚本和测试使用 Git、Node.js 24.21.0，任务执行测试还需要 pnpm 12.4.2。下文使用的 1.1.2 是这批 Skill 的版本。规范总览为 v1.18，Plumbline 产品发行版另定。

## 校验并生成 ZIP

```sh
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py verify
```

`check` 只读。它核对七份来源、对应章节、指导及模板路径、许可和两套 Skill 的文件摘要。规范内容按 LF 计算 SHA-256，包内文件逐字节校验。维护者审阅条款、实现、许可与反例后才能运行 `python -B -X utf8 scripts/bundle/bundle.py snapshot`，检查两份 JSON 的差异。CI 不刷新快照。

默认输出 `scripts/bundle/.runtime/plumbline-skills-1.1.2.zip`，可以用 `--archive PATH` 改位置。压缩包顶层仅有 manifest.json、engineering-standards/、basic-memory-setup/。校验器对照本地可信的 [sources.json](../scripts/bundle/sources.json) 和 [skills.json](../scripts/bundle/skills.json) 核对清单和每个文件。安装时保留同版工具与快照。哈希只用于核对内容，发布者身份需要独立确认。[候选 ZIP](release-candidate.zh-CN.md) 固定条目顺序、采用无压缩存储，避免压缩库差异影响整包摘要。

## 在独立目录试装

使用新的试用目录。Windows 上建议选较短的实际安装路径。路径过长时，写入临时副本可能报找不到文件，缩短目标目录后再试。以下操作不需启动知识服务。

```sh
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
node .trial/skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary zh
```

第二次应分别输出 `unchanged`，不生成备份。诊断应能识别独立 Nx 浏览器目标和三项漏声明依赖。将 `--dest` 换成实际 Skills 父目录才会安装到相应位置。两套 Skill 需保持同级。安装器不修改其他技能，也不安装 Python 知识运行时。

若同名目录内容有变化，脚本先核对暂存副本，再将原目录完整移入 Skills 父目录旁的 `standards-backup-*`。本地新增文件也随原目录备份。核对输出中的备份路径。替换过程中出现异常，脚本按相反顺序撤回本轮修改。若文件占用等原因阻止恢复，保留备份并报告路径。进程被强制终止或断电需手工核查。

要主动恢复，将 BACKUP_PATH 换成此次试装输出的可信备份目录，目标仍选原目录。

```sh
python -B -X utf8 scripts/bundle/bundle.py restore --backup BACKUP_PATH --dest .trial/skills
```

只恢复备份中存在的技能。当前有差异的版本也会另存，原备份保留。先比对本地自定义内容，再决定如何合并。

## 模板边界与测试

[生成器](../skills/engineering-standards/scripts/scaffold.mjs)仅接受尚不存在、空或仅含 .git 的目录。已有工程先[只读诊断](quickstart.zh-CN.md)。三种布局都可离线生成，安装应用依赖和真实知识服务需独立验证。官方 bm-* 技能按需[从固定版本本地副本导入](../skills/engineering-standards/references/repository.md)。默认包包含三份带 AGPL 许可的派生 schema。

```sh
python -B -X utf8 -m unittest discover -s scripts/bundle -v
node --test verification/dual-suite.test.mjs verification/existing.test.mjs verification/new-projects.test.mjs
```

测试在临时目录运行，包含损坏包、重复安装、修改备份、恢复、第二套技能替换中断和三种生成结果的检查。完整浏览器复验见[快速开始](quickstart.zh-CN.md)。

完整新建工程验收见[三种布局复验](new-projects.zh-CN.md)。
