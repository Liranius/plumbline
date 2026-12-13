# 参考实现与项目适配

## 来源与用途

随附 `assets/vue-baseline/` 以 `Liranius/vue-baseline` 提交 `2f7f126fff06416afec23e4d064a3d6269055ffd` 为基础。本仓库扩展了检查器、对应测试及项目维护技能，具体修改、schema 来源与许可范围见[素材说明](../assets/vue-baseline/NOTICE.md)。使用这些素材不需要访问原仓库或读取历史会话。运行前先放到目标仓库对应位置，原实例的验收结果仅覆盖当时版本。

实例在 2026-10-29 使用 Windows、Node 24.21.0、pnpm 12.4.2、uv 0.13.6、Python 3.12、Basic Memory 0.24.1 完成验收。实例固定 Basic Memory 包版本，传递依赖在安装时解析；这不等于完全锁定 Python 依赖。版本是复现依据，不是所有项目的强制版本。

官方五个技能和 schema 来源为 [Basic Memory 固定提交](https://github.com/basicmachines-co/basic-memory/tree/1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356)。需要引入它们时检查该版本的 `plugins/codex/skills/` 和许可证原文；官方技能未在本接入 skill 中重复打包。来源可访问前不得将下载或接入标为完成。

附带的三个 schema 已在 vue-baseline 中加入 permalink 并格式化，属于项目适配实例。它们的 [许可证原文](../assets/vue-baseline/schemas/LICENSE)随素材保留；该上游提交的 [LICENSE](https://github.com/basicmachines-co/basic-memory/blob/1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356/LICENSE)配合上游包声明适用 `AGPL-3.0-or-later`。复制到目标仓库时，一并保留许可证和文件内来源及修改记录，并在目标第三方说明中明确范围；不能用项目根许可证覆盖这些材料。

## 文件选择与落点

| 素材                                                                                                                                                                       | 目标仓库参考位置                            | 用途                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------- |
| [knowledge.mjs](../assets/vue-baseline/knowledge.mjs)                                                                                                                      | `scripts/knowledge.mjs`                     | setup、doctor、MCP、hooks 和 CLI 共用的 worktree 启动器 |
| [knowledge-review.mjs](../assets/vue-baseline/knowledge-review.mjs)                                                                                                        | `scripts/knowledge-review.mjs`              | 来源变更候选与有限字面检索                              |
| [basic-memory.json](../assets/vue-baseline/basic-memory.json)                                                                                                              | `.codex/basic-memory.json`                  | 项目标识、coding profile 和放置约定                     |
| [codex-config.toml](../assets/vue-baseline/codex-config.toml)                                                                                                              | 合并至 `.codex/config.toml`                 | 项目 MCP 入口                                           |
| [codex-hooks.json](../assets/vue-baseline/codex-hooks.json)                                                                                                                | 合并至 `.codex/hooks.json`                  | SessionStart 与 PreCompact 入口                         |
| [project-knowledge.skill.md](../assets/vue-baseline/project-knowledge.skill.md)                                                                                            | `.agents/skills/project-knowledge/SKILL.md` | 日常开发中的检索、来源关联和维护判断                    |
| [decision](../assets/vue-baseline/schemas/decision.md)、[task](../assets/vue-baseline/schemas/task.md)、[coding-session](../assets/vue-baseline/schemas/coding-session.md) | `docs/knowledge/schemas/`                   | 当前决策、任务及历史快照的结构参考                      |
| [knowledge.test.ts](../assets/vue-baseline/knowledge.test.ts)、[knowledge-review.test.ts](../assets/vue-baseline/knowledge-review.test.ts)                                 | `tests/`                                    | 绑定与候选检查的行为测试                                |

配套依赖与入口：

- 启动器只使用 Node 内建库；显式 setup 使用 uv 安装独立 Python 与 Basic Memory。运行环境兼容性按目标 Node 版本验证。
- 检查器使用 `js-yaml`，参考版本 4.3.2；应声明为直接开发依赖并由目标项目包管理器维护锁文件。
- 参考测试使用 Vitest。已有其他测试体系时保留行为验证，按需移植，不为接入替换项目测试框架。
- 示例命令映射：`knowledge:setup` → `node scripts/knowledge.mjs setup`，`knowledge:doctor` → `... doctor`，`knowledge:cli` → `... cli`；`knowledge:check` / `knowledge:find` 分别指向 `node scripts/knowledge-review.mjs check` / `find`。补入目标 scripts，不复制源项目的整个 package.json。
- 需要官方流程时另行安装五个 `bm-*` 技能。新建项目可[从本地副本导入](../../engineering-standards/references/repository.md)。缺少它们时使用项目维护说明和本地检索，标明未验证的官方流程。

## 实际需要适配的点

| 项目差异           | 需要同步的位置                                                                                                              |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| 项目名称与仓库身份 | `primaryProject`、`repository`、文档和验收期望；不假设远端一定是 GitHub                                                     |
| 缓存命名           | 启动器的 `VUE_BASELINE_MEMORY_CACHE`、默认 `.cache/vue-baseline-memory`、诊断 client 名称、相关测试与说明                   |
| 知识目录           | 两个脚本中的 `docs/knowledge`、schema 放置位置、技能和验收；新建 schema 的旧项目 permalink 也需调整，已有知识标识不批量重写 |
| 脚本目录或命令入口 | MCP、hooks、package scripts、测试定位、错误提示与技能引用同步调整                                                           |
| 开发工具           | 官方入口与技能发现机制以实际 harness 为准；实例中的 hook 参数和 stdout 契约属于 Codex 验证范围                              |
| 现有工程检查       | 使用目标项目的格式、Lint、类型和测试配置；自有脚本继续检查，不复制旧项目的全部忽略规则                                      |

启动器把“脚本所属仓库”与“当前 Git worktree”进行比较，适配时保留此绑定校验。将它移入全局目录或 npm 包会改变这个前提，不能仅替换名称后沿用。项目内复制是本实例的使用方式。

参考配置通过 Git 根目录定位脚本，已验证从项目子目录启动。接入时避免同时保留另一个指向默认目录的全局 Basic Memory 入口；只处理与目标项目冲突的配置，不无关修改用户全局设置。

## 维护入口与边界

`sources` 是精确的仓库相对文件路径数组。外部资料在正文保留链接、版本和观察时间。已有项目升级时同时核对检查器、调用方、维护技能与测试，尤其检查依赖旧版混合检索的调用方。按项目约定确定专项复核时机和记录位置，优先复用知识目录外的项目文档，不把复核日志再作为现行知识索引。

| 入口 | 只读行为与边界 |
| --- | --- |
| `knowledge:check --since <SHA>` | 只接受 HEAD 或其祖先。无法解析提交或不能确认祖先关系时检查失败，改用已复核的有效祖先或显式执行 `--all`。比较基点与 HEAD 的净差异，另合并暂存、未暂存和未跟踪路径。列出笔记本身或来源变动、来源缺失的候选。省略基点只看工作区差异。中间提交已回退的变化需另查历史。 |
| `knowledge:check --all` | 与 `--since` 互斥。盘点当前 worktree 知识目录中 Git 跟踪或未忽略的 Markdown，排除 schema。非历史笔记分在 `candidates` 与 `unlinked`，历史及快照计入 `historicalSkipped`，历史决策仍参与关系核查。不请求外部链接。 |
| `knowledge:find <词> --scope current` | 省略 scope 同样默认现行候选。决策仅取无已知冲突的 `accepted`，普通参考笔记仍须核实来源。只查提议和待核对项用 `pending`，历史和快照用 `history`。用 `all` 时先按上述分组，再按组内字面得分排序。MCP 结果由维护技能另行核对。 |

两类入口均可用 `--limit` 和 `--offset` 分页。各结果集单独返回总数和下一偏移。核对被截短的来源与后继时按路径读原文。`complete` 只反映有无解析及一致性告警，成功退出不会写回知识或复核记录。

决策遵循随附 schema。参考实现识别正文列表项 `- supersedes [[唯一标题或 permalink]]`，按一个直接前驱解析，忽略围栏代码示例。检查重复 permalink、目标缺失或歧义、状态矛盾、无后继、分叉和循环。项目若采用其他关系格式或允许多前驱，适配解析与测试。普通笔记归档可按项目约定使用 `archived`，旧决策写成该值时保留历史并报警，先复核再修订。

## 已验证经验与限制

- 实例中官方 SessionStart 返回 Markdown。诊断器按实际输出核验，不能未经确认改成 JSON 契约；真实加载还要核查新会话的工具与启动上下文。
- 首次索引可能补 permalink 和规范 frontmatter。验收要检查具体 diff；不能把这种变化误称为历史正文被 agent 重写，也不能宣称文件逐字节不变。
- 本机模型首次下载需要网络与缓存空间，Windows 应控制缓存路径长度。MCP、hooks 与手工命令必须使用同一缓存配置。
- 中文语义检索遗漏时，实例提供少量字面词的回退；不保证近义词召回。来源关联依赖维护质量，长期效果与成本未由一次验收证明。
- 当前素材未完成 Linux、macOS、其他 harness 或大型 monorepo 验收。需要这些环境时据实际差异适配，并记录验证范围。

这份说明记录已知事实与适配入口；后续版本变化由执行任务的 agent 根据目标实现和官方资料判断，无需预先编排升级方案。
