# Plumbline

[English](README.md) · [快速开始](docs/quickstart.zh-CN.md) · [适用范围](docs/scope.zh-CN.md) · [验收示例](docs/acceptance.zh-CN.md) · [首版候选](docs/release-candidate.zh-CN.md)

**Plumbline 帮助开发者和 AI 编程助手约定项目怎样才算交付，并用实际检查验证这些约定。** 面向独立开发者、负责代码审查的工程师和小团队负责人。可以从接手一个已有项目开始，也可以用同一套规范新建工程。

比如接手一个能构建的 Vue 工作区时，应用用到的依赖可能只声明在仓库根目录。AI 也可能新增了一组测试，原有检查却没有覆盖新目录。先查清哪些要求已经落实，再选择要补的部分，验证改动并把理由留给下一位维护者。

首版支持 Vue 3、Vite、TypeScript 和 pnpm 的单包、工作区及 Nx 工程。混合仓库关注仓库治理和 Vue 部分。[查看适用范围与限制](docs/scope.zh-CN.md)。

## 从自己的项目开始

如果编程助手已经加载 [engineering-standards](skills/engineering-standards/SKILL.md)，在**目标项目**里发送这段话。

> 请用 engineering-standards 对当前项目做只读工程检查。先列出最影响交付的风险、文件依据和还没验证的部分，建议最小改动。不要安装依赖、运行项目脚本或修改文件。

还没有安装 Skill 时，可以[直接检查自己的仓库](docs/quickstart.zh-CN.md#your-project)，也可以先[安装两套 Skill](docs/distribution.zh-CN.md)。工程诊断需要明确发起。接入后，项目按自己的脚本和 CI 配置执行检查。助手不会仅因安装了 Skill 就在每次合并前自动复查。

## 按任务选择入口

| 我想做什么 | 从哪里开始 | 能得到什么 |
| --- | --- | --- |
| 确定团队的交付要求 | [工程规范](standards/README.md) · [条款映射](docs/standards-map.md) | 查看仓库、应用和工具链要求，区分必选项、适用条件与验收方法 |
| 让 AI 整改已有项目 | [接入与验收](docs/quickstart.zh-CN.md#adopt) · [存量样例](docs/quickstart.zh-CN.md#existing-projects) | 按选定范围合并配置，保留现有约定，复验同一错误能否被拦截 |
| 为下次接手留下依据 | [basic-memory-setup](skills/basic-memory-setup/SKILL.md) · [项目知识](docs/quickstart.zh-CN.md#knowledge) | 绑定仓库、记录决定与来源，来源变化时列出待复核项 |
| 从空目录开始 | [模板](skills/engineering-standards/assets/) · [生成与预览](docs/quickstart.zh-CN.md#new-project) | 选择单包、pnpm 工作区或 Nx，生成工程并验收 |
| 对照完整实现 | [Vue 单包](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) · [Nx 工作区](https://github.com/Liranius/vue-nest-baseline/tree/e5d536e914efb2abe10fd72bb307f8bae3060eaf) | 查看独立维护的固定版本，比较脚本、配置和工程边界 |
| 核实工具的结论 | [验收示例](docs/acceptance.zh-CN.md) · [新建工程验收](docs/new-projects.zh-CN.md) | 对照通过、预期失败和恢复后的证据 |

## 用样例试一次

准备 Git 和 Node.js 24.21.0，在 **Plumbline 源码根目录**运行。这里应同时看到 `skills/`、`examples/` 和 `verification/`。只读检查无需安装依赖。

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary zh
```

试着判断能否放心合并新加的键盘测试。找到 `test:keyboard` 的 `typescript, eslint, forbidOnly` 三项提示，按[快速开始](docs/quickstart.zh-CN.md#walkthrough)核对风险。在准备好 pnpm 12.4.2、网络和 Chromium 系统库后，可以进一步验证修复。

```sh
node verification/dual-suite.mjs --install-browser
```

实验只改临时副本。末行 `PASS` 表示按预期复现了漏检、拦截和恢复。原样例仍保留缺口。

## 维护与分发

修改 Plumbline 源码前，先读[仓库治理与验收](docs/engineering-governance.md)和 [Agent 操作约定](AGENTS.md)。根目录执行 `pnpm install --frozen-lockfile`、`pnpm hooks:install` 和 `pnpm check`。根级工具只服务于维护工作，使用只读诊断仍然无需安装依赖。

本仓库维护公开规范、配套 Skill、工具、模板和验收材料。参考工程各自维护。源码含样例和验证脚本，Skill ZIP 只含两套 Skill 及清单。见[打包、备份与恢复](docs/distribution.zh-CN.md)及[首版候选清单](docs/release-candidate.zh-CN.md)。Skill 1.1.2、规范 v1.18 和产品发行版分别编号。

## 许可

- [MIT](LICENSE) 适用于 Plumbline 自有工具、两套 Skill、样例、可复用模板、配置和配套指南。复制材料时保留 MIT 声明。
- [CC BY 4.0](standards/LICENSE) 适用于独立规范正文和条款映射。保留署名并说明改动。规范中供复用的自有代码和配置示例采用 MIT。
- [AGPL-3.0-or-later](skills/basic-memory-setup/assets/vue-baseline/schemas/LICENSE) 适用于三份 Basic Memory 派生 schema，也适用于单独导入的五个官方技能。默认 ZIP 不含这五个技能。

生成工程根目录保留 `LICENSE` 和 `THIRD_PARTY_NOTICES.md`，schema 许可位于 `docs/knowledge/schemas/`。详见[来源与修改](THIRD_PARTY_NOTICES.md)。自行编写的业务代码由其权利人决定授权。
