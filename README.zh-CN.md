# Plumbline

[English](README.md) · [快速开始](docs/quickstart.zh-CN.md) · [安装指南](docs/distribution.zh-CN.md#install) · [适用范围](docs/scope.zh-CN.md)

**Plumbline 是一套可以直接交给 AI 编程助手执行的工程规范。** 用 `$engineering-standards` 为已有项目补齐工程保障，或从零创建 Vue 3 项目。让助手说明改了什么、怎么验证、还有哪些风险。

适用于 Vue 3、Vite、TypeScript 和 pnpm，支持单包、工作区和 Nx。混合仓库只覆盖仓库治理和 Vue 部分。

## 安装 Plumbline

按助手选一段发给它。先[检查已有副本](docs/distribution.zh-CN.md#install)，只用一种渠道。以下方式从 GitHub 默认分支安装，版本随分支更新。

**Codex 用户**

> 请用 `$skill-installer` 安装 GitHub 上的 `Liranius/plumbline`。先只读检查项目级和用户级 Skill 目录及链接。已有任一项时报告路径、来源和版本，仅复用唯一、同级、同源、版本匹配且未修改的一组。冲突或无法核实时停止，不覆盖。仅当两项都不存在时，从同一提交一次安装 `skills/engineering-standards` 和 `skills/basic-memory-setup` 到用户级目录，核对两者同级。不要改项目。

**其他受支持的助手** · [手动安装指南](docs/distribution.zh-CN.md#vercel)

**先检查，再安装。** Vercel Skills CLI 1.11.0 检测到 AI 代理时可能自动确认。即使没加 `-y`，重复 `add` 也可能直接覆盖本地修改。

> 请为当前助手安装 `engineering-standards` 和 `basic-memory-setup`。先确认助手标识，只读检查项目级、用户级和共享 Skill 目录及链接。已有任一项或无法核实时停止，报告路径、来源和版本，不覆盖、不更新。仅当两项都不存在时，用 Vercel Skills CLI（`npx skills@1.11.0`）的 `add` 从 `Liranius/plumbline/skills` 安装。用两个 `--skill` 分别指定这两项，`-a` 仅指定当前助手，使用 `-g --copy`。不要向 `skills add` 传入 `-y` 或 `--yes`。如出现覆盖提示，立即取消。核对两项同级、来自同一提交，不改项目。

两种方式都会安装工程 Skill 和新建项目所需的配套组件 `basic-memory-setup`。日常只需调用工程 Skill。

## 立即使用

重启 Codex 或刷新助手的 Skill 列表，[确认加载](docs/distribution.zh-CN.md#loaded)后选择一段发给助手。Codex 使用 `$engineering-standards`，其他助手按名称选择该 Skill。

**为已有项目接入规范**

> 请用 `$engineering-standards` 为当前项目接入工程规范。保留已有业务和有效配置，先说明最值得改的一项和验证办法。等我确认范围后再修改，并报告实际验证结果。

**创建 Vue 3 项目**

> 请用 `$engineering-standards` 在新的 `reader` 目录创建 Vue 3 单包项目。先预览，等我确认路径和布局后再生成。完成后告诉我构建和测试的结果。

<a id="comparison"></a>

## 相比直接委托 AI，Plumbline 多做了什么？

我们把公开的 Nx 示例改造成一个合成项目，模拟接手一款已有 Vue 前端、API 和独立浏览器测试的书签应用。两份副本的业务代码、配置和预设缺口相同。

我们请同一个模型完善工程基础，保留业务和有效配置，其中一次指定使用 Plumbline 1.1.4。两份交付都能构建，鼠标和键盘都能操作收藏按钮。

**如果下一次改动引入错误，项目会拦住吗？** 我们在两份交付的副本上分别试了相同的改动。

| 后续开发中的情况 | 直接委托 AI | 使用 Plumbline 1.1.4 |
| --- | --- | --- |
| 改坏收藏按钮，重新构建后跑测试 | 发现故障 | 发现故障 |
| 调试后留下只运行一项测试的 `test.only` | 拦截 | 拦截 |
| 浏览器测试漏写 `await` | 拦截 | 拦截 |
| Node 版本不符合项目要求 | 仍能安装和构建 | **拒绝安装和构建** |
| 待提交代码里留有 `debugger` | 未配置提交检查 | **提交钩子拦截** |
| 提交信息不符合约定 | 未配置消息检查 | **消息钩子拦截** |

使用 Plumbline 后，前端应用还在自己的依赖清单里声明了 Vue 和 Vue Router。直接委托的版本仍依赖根目录提供这两个包。

**两份交付都有遗漏。** 保留旧构建、改坏按钮后单独运行端到端测试（E2E），两边都误报通过。

后续候选版 1.1.5 补充了独立 E2E 入口必须验证当前源码的要求。五个示例入口均通过工程复验。尚未用 1.1.5 重跑 AI 交付对照。

| 本次投入 | 直接委托 AI | 使用 Plumbline 1.1.4 |
| --- | ---: | ---: |
| 耗时（分:秒） | 9:32 | 11:35 |
| 未缓存输入 Token | 43,773 | 95,006 |
| 总 Token（含缓存输入） | 2,570,219 | 6,107,283 |
| 新增或修改的文件数 | 10 | 35 |

这次多用约 2 分钟，也多了需要审阅和维护的配置。长期维护时，可以先看团队是否需要这些自动检查。只做一次小改动时，可以把委托范围限定在相关风险上。

每种方式各一次，耗时含环境排障。总 Token 不能直接换算费用。[查看存量接入实测](docs/comparison.zh-CN.md#existing) · [新建书单应用](docs/comparison.zh-CN.md#new-project) · [旧构建问题与 1.1.5 的复验范围](docs/comparison.zh-CN.md#limits)

## 为什么这样做

团队约定要能落实到每个应用和测试目录。Plumbline 让助手先核对项目已有的做法，再按约定合并配置，并把静态发现、规范要求、文件复核和实际运行的结果分开说明。开发者可以据此决定哪些改动值得保留。

工程 Skill 需要主动调用。日常自动检查由项目脚本和 CI 执行。

## 深入阅读

- [按任务使用 Plumbline](docs/quickstart.zh-CN.md) · [只读检查与报告示例](docs/quickstart.zh-CN.md#your-project)
- [安装、升级与恢复](docs/distribution.zh-CN.md) · [支持范围和限制](docs/scope.zh-CN.md)
- [工程规范全文](standards/README.md) · [条款与适用条件](docs/standards-map.md)

## 许可

- [MIT](LICENSE) 适用于 Plumbline 自有工具、两套 Skill、样例、可复用模板、配置和配套指南。复制材料时保留 MIT 声明。
- [CC BY 4.0](standards/LICENSE) 适用于独立规范正文和条款映射。保留署名并说明改动。规范中供复用的自有代码和配置示例采用 MIT。
- [AGPL-3.0-or-later](skills/basic-memory-setup/assets/vue-baseline/schemas/LICENSE) 适用于三份 Basic Memory 派生 schema，也适用于单独导入的五个官方技能。默认 ZIP 不含这五个技能。

生成工程根目录保留 `LICENSE` 和 `THIRD_PARTY_NOTICES.md`，schema 许可位于 `docs/knowledge/schemas/`。详见[来源与修改](THIRD_PARTY_NOTICES.md)。自行编写的业务代码由其权利人决定授权。
