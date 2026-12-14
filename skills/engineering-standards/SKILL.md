---
name: engineering-standards
description: 为 Vue 3 + Vite + TypeScript 项目新建工程、检查工程规范差距、补齐或复查仓库治理。支持单包、pnpm workspace、Nx 和混合仓的 Vue 部分。仅在要求接入或核查工程规范时使用，普通功能开发、单个构建报错及后端或运维专项不触发。
---

# 工程规范接入

版本 1.1.1，依据 Plumbline 工程规范 v1.18。资源相对本技能目录定位。使用 Node 24.21.x 和 Git，从目标仓库执行命令。下文用 S 表示本技能的绝对目录，T 表示目标路径，命令中的路径按 shell 引用。技能目录与目标分开。

## 先确认任务

- **诊断**只读。读取目标指令、现有记录与配置，运行 `node S/scripts/inspect.mjs T`。不安装、不执行项目脚本、不修复、不写报告文件。按 [接入判断](references/adoption.md) 核对 `evidence.records` 的来源和冲突，核实应用自己的 `runtimeDependencies`、`evidence.knowledge` 和独立 Nx 目标，逐套检查 `e2eSuites` 及 `unmatchedE2E`。报告事实、差距、建议和未验证项后结束。
- **新建**先确定技术组合，默认单包，多包默认 workspace，要求 Nx 时选 nx。仅在空目录或仅含 .git 的目录运行 `node S/scripts/scaffold.mjs T --layout single --name my-app`，替换布局与名称。已知远端时传 --repository owner/repo，未托管时使用 local/项目名 作为本地知识标识。可先加 --dry-run。需要同级 [basic-memory-setup](../basic-memory-setup/SKILL.md)。官方 bm-* 技能可另行导入，见[仓库治理](references/repository.md)。进入目标根依次运行 pnpm install、pnpm format、pnpm hooks:install，核查新增文件和锁文件，再做验收。模板使用 GitHub Actions、main 分支和本地示例，按目标平台和业务调整。
- **接入或升级**先做上述诊断，读取现行规范记录和已批准例外。按请求直接补齐明确范围。已有项目逐项合并，不对已有仓库运行新建命令。涉及替换技术栈、重大结构迁移、破坏性操作或外部写入时，确认授权范围再执行。跨版本逐项比对，保留未迁移的必选差距。
- 其他框架、SSR、后端和部署不套用 Vue 实现。混合项目只改仓库治理及 Vue 范围，保护后端任务。按需能力不自动引入。

## 只加载适用资源

1. [接入判断与记录](references/adoption.md) 确定采用决定和范围。[仓库治理](references/repository.md) 核对依赖、Git、CI 与知识。只看相关模板文件，模板后缀 .tpl 在生成时去掉。
2. Vue 应用读 [Vue 与 Vite](references/vue-vite.md)。多包再读 [工作区](references/workspace.md)，存在或明确选择 Nx 时读 [Nx](references/nx.md)。避免以锁文件名、固定路径或脚本名判断完成。
3. 新建和项目知识存在缺口时按同级 `basic-memory-setup/SKILL.md` 复核及接入。单独检查提交门禁等局部请求不扩大范围。
4. 执行 [行为验收](references/acceptance.md)，按接入记录交付。工程检查、基准冒烟、业务验收分列。第二次运行检查净差异，已满足项保持原状。
