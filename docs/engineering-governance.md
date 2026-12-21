# Plumbline 源码仓库治理

本仓库采用工程规范 v1.18，对照仓内 engineering-standards 1.1.6。适用范围为仓库治理、Node 工具、Python 分发脚本和验证材料。根目录是私有开发工具包，`pnpm-workspace.yaml` 仅保存安装策略。三个 Vue 样例独立安装，保留各自的清单、锁文件、治理记录和故意缺口。根包不承担 Vue、Stylelint、Vitest、Vite 构建或 Nx 编排。相关前端检查在隔离的示例工程内执行。

维护用户入口、首版规划或验收规则前，先读[产品定位与核心交付物](knowledge/decisions/product-scope.md)。用户通过 AI 主动调用工程 Skill。指南验证开发者能否安装、委托和判断结果，工程验收独立验证脚本和样例。

## 开始维护

准备 Git、Python 3.10+、fnm。可在 Windows 用 `winget install Schniz.fnm` 安装 fnm，在 macOS 用 `brew install fnm`。PowerShell 配置使用 `fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression`，Bash 使用 `eval "$(fnm env --use-on-cd --shell bash)"`。

在仓库根目录执行以下命令。核验安装包、命令行或样例时，按[维护者复验指南](verification.zh-CN.md)准备环境。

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

### 依赖安全

每月、发布前和变更依赖时执行 [`pnpm test:dependencies`](verification.zh-CN.md)。手动 CI 也执行这项在线检查。检查根包、样例和从审定安装包生成的三种工程。日常 PR 在 Node 与 Python 测试中核对已审查版本、覆盖范围和失败判定。不得把离线检查或主仓库的 Dependabot 结果当作生成工程审计。

1.1.6 对三个上游包采用限版本的临时覆盖。Nx 24.1.1 固定的 minimatch 11.0.8 仍有[缓存问题](https://github.com/advisories/GHSA-3924-r96c-gp9w)。生成工程的 js-beautify 2.0.3 与 editorconfig 3.0.2 分别限制 glob 和 minimatch 的主版本，范围内没有对应修复。Liranius 每月及发布前复核，升级父包时先尝试移除覆盖，重新解析并验证七份锁文件、组件交互、格式化和 Nx 行为。无法兼容时重新选型或暂缓受影响的交付，不扩大为全局覆盖。

### 合并和复查

`main` 只接受最新基线上的 PR，管理员同样遵守。禁止强推和删除，仅允许 rebase。必需检查为 `Check standards snapshot`、`Test engineering standards (ubuntu-24.04)` 和 `Test engineering standards (windows-latest)`。新增步骤在上述任务内运行。手动运行追加在线依赖审计和三组浏览器实验。保持检查名称稳定，重命名时同步调整平台保护。

当前仅有一位可写成员，审批数为 0。维护人逐项核对差异、检查结果及例外。增加可审查成员后复查独立审批要求。工作流、快照、许可和发布改动重点复核。平台复验使用专用 PR 验证非末尾违规提交、检查失败、取消、跳过和过期结果被阻止，修复后重跑并确认可合并。

责任人为仓库维护者 Liranius。每月和发布前复查依赖支持期、平台设置、技术债和例外。遇安全公告、兼容性变化、重要功能需求或支持期将结束时提前评估。主版本升级单独审查。临时例外就近登记原因、影响、责任人、期限、替代措施和解除条件，提交套件不可豁免。

## 项目知识

本地准备 uv 和可用的包源，运行 `pnpm knowledge:setup`，再运行 `pnpm knowledge:doctor`、`pnpm test:memory`。启动器在用户目录 `.cache/plumbline-memory` 内安装独立 Python 3.12 和 Basic Memory 0.24.1。可用 `PLUMBLINE_MEMORY_CACHE` 统一调整目录。首次索引可能下载模型并规范化笔记，复核差异。日常启动不安装依赖。普通开发及 CI 不需要运行知识服务。

[MCP](../.codex/config.toml)、[SessionStart](../.codex/hooks.json) 和 `pnpm knowledge:cli` 共用当前 worktree 的 `docs/knowledge`，数据库按真实路径隔离。默认关闭事件采集和自动 checkpoint。新会话还应核对项目受信任状态、工具加载和来源读回。官方扩展技能按需安装。

有变更时运行 `pnpm knowledge:check --since <起始提交>`。基点失效时改用 `--all`，按 `nextOffset` 翻页，逐项检查来源、待决提议和替代关系。MCP 未命中时用 `pnpm knowledge:find 反例 --scope current`，提议、历史分别用 `pending`、`history`。完整性告警会返回非零。清理前检查入链并保留历史。只读查询和扫描均不推进复核基点。

## 复核记录

2026-12-22，复核 `5d683798` 至 [1.1.6 依赖维护](release-candidate.zh-CN.md#dependencies-116)的本地变更。在[产品定位](knowledge/decisions/product-scope.md)记录保留新建能力和生成器的决定。复查[样例边界](knowledge/decisions/example-boundary.md)，三个样例只更新依赖、安装策略及锁文件，预设缺口和恢复要求保留。复查[安装渠道](knowledge/decisions/skill-installation.md)，两个目录继续配套，离线预览可用。公开渠道记录仍对应当时版本。未推进合入基点。

2026-12-20，复核 `6104eae2` 至本轮未提交的双语安装指引、候选记录和指南测试。按[隔离复验](release-candidate.zh-CN.md#installation-115)、[首轮双语委托](release-candidate.zh-CN.md#installation-requests-115)和[限制参数后的两次首装](release-candidate.zh-CN.md#installation-flags-115)补充[安装渠道](knowledge/decisions/skill-installation.md)的只读检查、冲突恢复和自动确认参数限制。两次首装均未附加自动确认参数，未触发覆盖提示。按[产品定位](knowledge/decisions/product-scope.md)保留主动委托和同级配套。未变更分发内容，未推进合入基点。安装器行为或搜索路径变化时再复核。

2026-12-20，复核 `bcc07bef` 至本地 [1.1.5 候选](release-candidate.zh-CN.md)的待提交变更。对照[产品定位](knowledge/decisions/product-scope.md)、[安装渠道](knowledge/decisions/skill-installation.md)和[样例边界](knowledge/decisions/example-boundary.md)及其来源，保留原决定。核对七份规范、两套 Skill 的快照与许可、双语指南和历史对照包。候选清单首段须匹配本次构建的文件名及摘要，链接检查排除本地验收目录。安装渠道与实际加载、真人验收和拟发布提交的双平台复验仍待开展。未推进合入基点，候选内容变更或准备合入时再核对。

2026-12-20，复核 `bcc07bef` 至本轮未提交的[首轮存量安排](planning/first-release.md#human)。依据维护者决定和[主持指南](human-evaluation.zh-CN.md#prepare)，记录等待项目所有者正式恢复开发、核实原有保障并跟进首项实际功能的安排。项目细节仅保存在本地，沿用[原判据](planning/first-release.md#criteria)。未启动真人验收，未推进合入基点。恢复开发或任务范围变化时再核实。

2026-12-20，复核 `bcc07bef` 至本轮未提交的[首版判据](planning/first-release.md#criteria)、双语主持指南、记录模板、候选清单及指南测试。依据[产品定位](knowledge/decisions/product-scope.md)和[安装渠道](knowledge/decisions/skill-installation.md)核对[使用证据与版本分段](human-evaluation.zh-CN.md#evidence)。区分发现、实际使用与要求落实，记录会话背景和跨版本协助，首轮优先评估 1.1.5。未开展真人验收，未推进合入基点。目标版本、证据规则或判定方式调整时再复核。

2026-12-19，复核 `bcc07bef` 至本轮未提交的真人验收方案、双语验收文档、空白记录与指南测试。按维护者确认的五项调整补充[产品定位](knowledge/decisions/product-scope.md)，核对[首版判据](planning/first-release.md#criteria)、[首轮流程](human-evaluation.zh-CN.md)及[安装渠道](knowledge/decisions/skill-installation.md)的版本边界。分别记录自然发现、实际调用、后续工作和价值判断，样例复验继续独立。检查双语入口、开场提问与模板结构，未开展真人验收，未推进合入基点。后续变更验收口径或取得真实任务证据时再复核。

2026-12-19，复核 `bcc07bef` 至本轮未提交的双语首页、[效果对比](comparison.zh-CN.md#existing)和指南测试。依据[产品定位](knowledge/decisions/product-scope.md)与[样例边界](knowledge/decisions/example-boundary.md)，对照存量任务起点、四组委托记录和五个入口的工程复验记录。两种语言都在展示结果前说明合成项目及预设缺口，紧接旧构建漏检说明 1.1.5 的工程证据及尚未重跑的 AI 对照。两项新增测试在修改前失败、修改后通过。未推进合入基点。更换任务样本或取得新版本模型证据时再复核。

2026-12-19，复核 `bcc07bef` 至本轮未提交的双语首页、[效果对比](comparison.zh-CN.md)、快速开始、首版规划、候选验收目标和指南测试。依据[产品定位](knowledge/decisions/product-scope.md)核对首页顺序、委托任务和证据范围。1.1.3 新建与存量四组分开，1.1.5 仅列工程复验。[安装渠道](knowledge/decisions/skill-installation.md)与[样例边界](knowledge/decisions/example-boundary.md)不变。核对两种语言的用量、文件数、案例入口与链接。未开展新版真人验收，未推进合入基点。更新实验版本、比较条件或验收目标时再复核。

2026-12-19，复核 `bcc07bef` 至 1.1.5 的存量浏览器入口和 Skill 执行指引。依据[前端命令契约](../standards/frontend/通用规范.md#commands)及[样例边界](knowledge/decisions/example-boundary.md)，保留样例原件，在临时副本验证五个独立入口、构建失败传播、恢复及二次接入。与[产品定位](knowledge/decisions/product-scope.md)和[安装渠道](knowledge/decisions/skill-installation.md)一致。未改变验证器、知识绑定和工具要求，未推进合入基点。独立入口、任务依赖或缓存策略变化时再复核。

2026-12-19，复核 `bcc07bef` 至当前未提交的 1.1.4 分发与验证改动。对照[产品定位](knowledge/decisions/product-scope.md)、[安装渠道](knowledge/decisions/skill-installation.md)和[样例边界](knowledge/decisions/example-boundary.md)的来源。精简输出供主动调用的 AI 使用，保留完整诊断、默认日志、双语摘要与同级配套目录。样例仅在临时副本验证。保留 1.1.3 作为对照基线。模型用量未复验，不据输出字节数声明节省。未推进合入基点。执行入口、验收范围或知识绑定方式变化时再复核。

2026-12-18，复核 `bcc07bef` 至当前未提交的新建工程版本修正。核对[安装渠道](knowledge/decisions/skill-installation.md)的同级资源要求，保持两套 Skill 配套。三种布局从源码和候选包生成后均读回工程 Skill 1.1.3 和规范 v1.18。独立安装副本另验版本变化和声明缺失。修订[产品定位](knowledge/decisions/product-scope.md)，记录维护者确认的首页顺序和真人验收前置条件。原[样例边界](knowledge/decisions/example-boundary.md)不变。未推进合入基点，版本声明格式、生成流程或验收次序变化时再复核。

2026-12-18，复核 `bcc07bef` 至当前未提交的产品定位与指南变更。核对[产品定位](knowledge/decisions/product-scope.md)的五项来源、[安装渠道](knowledge/decisions/skill-installation.md)和[样例边界](knowledge/decisions/example-boundary.md)。维护者确认开发者通过 AI 委托工程任务，原手动操作验收移至维护者指南。安装配套关系和样例反例保持不变。全文检索读回新决定，双语指南测试和双套件离线复验通过。新版真人使用仍未验证，未推进合入基点。交付范围、用户入口或验收目标变化时再复核。

2026-12-18，复核 `bcc07bef` 至当前未提交的安装指南变更。根据维护者决定新增[按编程助手选择安装渠道](knowledge/decisions/skill-installation.md)，核对首页、安装指南和生成器的同级依赖。本地候选包在临时目录通过单包预览，未写入目标。其他助手的实际加载仍待验证。复查[样例反例](knowledge/decisions/example-boundary.md)的七项来源，维持原决定。未推进合入基点，安装器行为或生成器依赖变化时再复核。

2026-12-17，检查 `bcc07bef` 至当前未提交的入口与诊断改动。全库及增量复核命中[保留样例反例](knowledge/decisions/example-boundary.md)。核对七项来源，验收指南新增的是静态摘要出处，反例及修复条件不变。双套件验证了漏检、修复拦截与恢复，三种存量布局第二遍均零改动。维持原决定。未推进合入基点，诊断范围或样例变化时再复核。

2026-12-15，基于 `3dc92bc` 工作区建立根级治理。核对[保留样例反例](knowledge/decisions/example-boundary.md)的七项来源及验收目的。待本次变更合入后按实际提交记录远端门禁结果。此次未设置已合入的语义复核基点。

- **本地工程检查**。Node 24.21.0、pnpm 12.4.2。Windows 与 WSL Ubuntu 22.04 均通过冻结安装、格式、Lint、32 项 Node 测试、31 项 Python 测试和根提交验收。Linux 在临时 Git 副本完成，结束时工作区干净。快照覆盖 7 份规范与 69 个 Skill 文件，Windows 生成的 ZIP 摘要与[候选清单](release-candidate.zh-CN.md)中的 1.1.2 记录一致。
- **失败与恢复**。在独立副本验证过期锁、越界 Node、无效源码、未用变量、未定义名称及非末尾非法提交被拒绝，恢复后通过。单独检查部分暂存、改名、删除、无匹配和样例隔离。双套件在 Chromium 复现预设漏检、拦截和恢复，三个存量布局第二次接入均无改动。
- **生成工程**。Windows 复用 pnpm 和 Chromium 离线缓存，单包、工作区和 Nx 均通过生产交互、故障注入、恢复、真实提交和知识历史检查。Nx 另验缓存命中与失效。三种布局未启用可选的真实知识服务，以下服务验收针对 Plumbline 本身。
- **知识**。Windows 上 Basic Memory 0.24.1 暴露 27 个工具，启动诊断、真实检索、空结果回退及新进程读回通过。两个临时 Git 副本分别读写探针，彼此不可见，错配缓存被拒绝。Codex CLI 识别到服务。新对话自动使用和长期召回尚未验收。
- **平台**。已读回 main 的三项 GitHub Actions 检查、严格更新要求、管理员约束、线性历史和合并方式。Dependabot 告警、秘密扫描和推送保护已启用。依赖图当时识别 11 份文件，包含三个样例锁文件。本次新增根锁文件待合入后复查。
- **远端复验**。[PR #1](https://github.com/Liranius/plumbline/pull/1) 记录门禁实验和运行链接。首轮暴露了 SHA-256 提交号校验和 Windows 跨盘缓存问题，修复后[三个必需检查均通过](https://github.com/Liranius/plumbline/actions/runs/49544147990)。相同文件树的新提交仍须重跑。取消实验发现任务级 `always()` 会使任务继续运行，改用 [GitHub 建议的取消条件](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#always)，只在步骤结果核验处保留 `always()`。
