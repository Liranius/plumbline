# Plumbline 源码仓库治理

本仓库采用工程规范 v1.18，对照仓内 engineering-standards 1.1.2。适用范围为仓库治理、Node 工具、Python 分发脚本和验证材料。根目录是私有开发工具包，`pnpm-workspace.yaml` 仅保存安装策略。三个 Vue 样例独立安装，保留各自的清单、锁文件、治理记录和故意缺口。根包不承担 Vue、Stylelint、Vitest、Vite 构建或 Nx 编排。相关前端检查在隔离的示例工程内执行。

## 开始维护

准备 Git、Python 3.10+、fnm。可在 Windows 用 `winget install Schniz.fnm` 安装 fnm，在 macOS 用 `brew install fnm`。PowerShell 配置使用 `fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression`，Bash 使用 `eval "$(fnm env --use-on-cd --shell bash)"`。

在仓库根目录执行以下命令。只使用诊断工具时，仍按[快速开始](quickstart.zh-CN.md)准备 Git 和 Node。

```sh
fnm install 24.21.0
fnm use 24.21.0
npm install --global pnpm@12.4.2
pnpm install --frozen-lockfile
pnpm check
git config --get core.hooksPath
```

已有对应版本时跳过安装。最后一条未设置时退出 1。检查当前 hooks 目录，如有自定义入口先合并职责。首次全量检查通过后，在 Git 根目录运行 `pnpm hooks:install`。依赖升级时用 `pnpm install` 同步审查锁文件，再从干净检出冻结安装。不要在样例目录执行这些操作。

## 采用决定与验收入口

| 能力       | 等级与选择                                                                        | 配置、执行与成功判据                                                                                                                                                                                                                                   |
| ---------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 环境和依赖 | 必选，fnm、Node、pnpm                                                             | [.node-version](../.node-version) 与 [package.json](../package.json) 共同约束运行时。锁失配时安装失败，Node 越界时安装、脚本和 exec 均失败                                                                                                             |
| 编辑和提交 | 必选，EditorConfig、Git、Lefthook 和 commitlint                                   | [提交钩子](../lefthook.yml) 依次对暂存文件运行 Oxlint、ESLint、Oxfmt，自动修复并重新暂存。无法修复时阻止提交。提交信息遵循 Conventional Commits，如 `fix: restore the distribution check`                                                              |
| 格式和规则 | 必选，JS 使用 Oxlint 和 ESLint，格式由 Oxfmt 统一                                 | `pnpm ci:format`、`pnpm ci:lint` 只读，`pnpm format` 改写文件。发行材料、样例和知识 schema 维持原始字节，双语出版文档及规划记录保留表格和命令排版。分发 JS 仍做全量静态检查，文档和审定材料由 Python 测试及快照核对                                    |
| 交付与合并 | 协作必选，GitHub Actions、PR、rebase                                              | [工作流](../.github/workflows/engineering-standards.yml) 在 Windows 和 Ubuntu 校验快照、安装、分发、检查及测试。PR 获取完整历史，[逐条检查](../scripts/ci.mjs) 两个事件 SHA 之间新增的非合并提交，忽略规则关闭。失败、取消、跳过或缺少必需步骤均不通过 |
| 托管保护   | 条件必选，公开 GitHub 仓库                                                        | 维护人核查依赖图对根包与样例的识别、Dependabot 告警、秘密扫描和推送保护，跟进并记录处置。自动升级 PR、额外扫描、线上观测按需评估                                                                                                                       |
| 项目知识   | 必选，Basic Memory 和[项目维护技能](../.agents/skills/project-knowledge/SKILL.md) | [项目绑定](../.codex/basic-memory.json) 指向 `Liranius/plumbline`。本地安装、索引、检索和跨进程读回分别验证。全库入口只列候选                                                                                                                          |

### 常规验收

用 `pnpm inspect` 或 `node scripts/inspect-repository.mjs` 只读复查。它用仓内版本读取根治理证据，再按 `examples/` 的直接子目录分别统计套件和应用依赖。根扫描可能同时发现模板和 `.trial/` 副本，不能把它们当作根包的前端交付物。原始配置线索可对指定样例直接运行[诊断入口](../skills/engineering-standards/scripts/inspect.mjs)。

在根目录运行。Linux 如无 `python` 命令改用 `python3`。单次检查以退出码 0 为成功，异常需定位到目标步骤后复验。

```sh
pnpm check
pnpm test:governance
pnpm knowledge:check --all
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py verify
python -B -X utf8 -m unittest discover -s scripts/bundle -v
git diff --check
```

`pnpm check` 包括格式、Lint 和 Node 测试。`test:governance` 在临时仓库首次冻结安装时优先复用缓存，缺包时从包源下载。后续离线验证冻结安装、运行时拒绝、真实提交、部分暂存、改名、删除、未匹配文件、故障恢复、SHA-1 和 SHA-256 提交范围、非末尾非法提交与样例隔离。ZIP 写入 `scripts/bundle/.runtime/`。快照不一致先审查来源、条款和验证材料，禁止在 CI 自动刷新。

修改诊断、模板、依赖或浏览器流程时，按[验收示例](acceptance.zh-CN.md)追加双套件、存量和新建工程复验。预期键盘用例在修复前漏掉三项检查，修复后能逐条拦截并恢复，存量第二遍改动为零。对照 Chromium 的实际交互、故障位置及原件哈希。源码验收和使用者业务验收分别记录。

### 合并和复查

`main` 只接受最新基线上的 PR，管理员同样遵守。禁止强推和删除，仅允许 rebase。必需检查为 `Check standards snapshot`、`Test engineering standards (ubuntu-24.04)` 和 `Test engineering standards (windows-latest)`。新增步骤在上述任务内运行。手动运行追加三组浏览器实验。保持检查名称稳定，重命名时同步调整平台保护。

当前仅有一位可写成员，审批数为 0。维护人逐项核对差异、检查结果及例外。增加可审查成员后复查独立审批要求。工作流、快照、许可和发布改动重点复核。平台复验使用专用 PR 验证非末尾违规提交、检查失败、取消、跳过和过期结果被阻止，修复后重跑并确认可合并。

责任人为仓库维护者 Liranius。每月和发布前复查依赖支持期、平台设置、技术债和例外。遇安全公告、兼容性变化、重要功能需求或支持期将结束时提前评估。主版本升级单独审查。临时例外就近登记原因、影响、责任人、期限、替代措施和解除条件，提交套件不可豁免。

## 项目知识

本地准备 uv 和可用的包源，运行 `pnpm knowledge:setup`，再运行 `pnpm knowledge:doctor`、`pnpm test:memory`。启动器在用户目录 `.cache/plumbline-memory` 内安装独立 Python 3.12 和 Basic Memory 0.24.1。可用 `PLUMBLINE_MEMORY_CACHE` 统一调整目录。首次索引可能下载模型并规范化笔记，复核差异。日常启动不安装依赖。普通开发及 CI 不需要运行知识服务。

[MCP](../.codex/config.toml)、[SessionStart](../.codex/hooks.json) 和 `pnpm knowledge:cli` 共用当前 worktree 的 `docs/knowledge`，数据库按真实路径隔离。默认关闭事件采集和自动 checkpoint。新会话还应核对项目受信任状态、工具加载和来源读回。官方扩展技能按需安装。

有变更时运行 `pnpm knowledge:check --since <起始提交>`。基点失效时改用 `--all`，按 `nextOffset` 翻页，逐项检查来源、待决提议和替代关系。MCP 未命中时用 `pnpm knowledge:find 反例 --scope current`，提议、历史分别用 `pending`、`history`。完整性告警会返回非零。清理前检查入链并保留历史。只读查询和扫描均不推进复核基点。

## 复核记录

2026-12-15，基于 `3dc92bc` 工作区建立根级治理。核对[保留样例反例](knowledge/decisions/example-boundary.md)的七项来源及验收目的。待本次变更合入后按实际提交记录远端门禁结果。此次未设置已合入的语义复核基点。

- **本地工程检查**。Node 24.21.0、pnpm 12.4.2。Windows 与 WSL Ubuntu 22.04 均通过冻结安装、格式、Lint、32 项 Node 测试、31 项 Python 测试和根提交验收。Linux 在临时 Git 副本完成，结束时工作区干净。快照覆盖 7 份规范与 69 个 Skill 文件，Windows 生成的 ZIP 摘要与[候选清单](release-candidate.zh-CN.md)一致。
- **失败与恢复**。在独立副本验证过期锁、越界 Node、无效源码、未用变量、未定义名称及非末尾非法提交被拒绝，恢复后通过。单独检查部分暂存、改名、删除、无匹配和样例隔离。双套件在 Chromium 复现预设漏检、拦截和恢复，三个存量布局第二次接入均无改动。
- **生成工程**。Windows 复用 pnpm 和 Chromium 离线缓存，单包、工作区和 Nx 均通过生产交互、故障注入、恢复、真实提交和知识历史检查。Nx 另验缓存命中与失效。三种布局未启用可选的真实知识服务，以下服务验收针对 Plumbline 本身。
- **知识**。Windows 上 Basic Memory 0.24.1 暴露 27 个工具，启动诊断、真实检索、空结果回退及新进程读回通过。两个临时 Git 副本分别读写探针，彼此不可见，错配缓存被拒绝。Codex CLI 识别到服务。新对话自动使用和长期召回尚未验收。
- **平台**。已读回 main 的三项 GitHub Actions 检查、严格更新要求、管理员约束、线性历史和合并方式。Dependabot 告警、秘密扫描和推送保护已启用。依赖图当时识别 11 份文件，包含三个样例锁文件。本次新增根锁文件待合入后复查。
- **远端复验**。[PR #1](https://github.com/Liranius/plumbline/pull/1) 记录门禁实验和运行链接。首轮暴露了 SHA-256 提交号校验和 Windows 跨盘缓存问题，修复后[三个必需检查均通过](https://github.com/Liranius/plumbline/actions/runs/49544147990)。相同文件树的新提交仍须重跑。取消实验发现任务级 `always()` 会使任务继续运行，改用 [GitHub 建议的取消条件](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#always)，只在步骤结果核验处保留 `always()`。
