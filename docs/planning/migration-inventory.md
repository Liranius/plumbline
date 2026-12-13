# 首版素材迁移清单

2026-12-13 · [实施顺序](first-release.md) · [复验依据](verification-baseline.md)

第一阶段已迁入[只读诊断](../../skills/engineering-standards/scripts/inspect.mjs)、[合成样例](../../examples/dual-suite/)、[复验脚本](../../verification/dual-suite.mjs)与[双语入口](../../README.md)。参见 [MIT 许可](../../LICENSE)与[素材来源](../../THIRD_PARTY_NOTICES.md)。下表保留首版完整清单。每项在干净检出中独立通过验收后，再切换维护入口。历史实验仍引用当时的固定版本。

第三阶段已完成[七份规范与条款映射](../standards-map.md)和[分发适配](../distribution.zh-CN.md)。下文的目录、风险与取舍描述保留迁移前状态。五个官方技能已改为本地选装，三份派生 schema 随包保留许可。

## 取舍与依赖

| 处置 | 来源素材 | 拟放置位置和迁移条件 |
| --- | --- | --- |
| 优先复用 | `engineering-standards/scripts/{inspect,e2e,governance}.mjs` | 原相对结构放入 `skills/engineering-standards/scripts/`。探测入口同时导入另外两个模块。先保留 JSON 字段、只读边界及动态配置反例 |
| 复用并补测试 | `verify.mjs`、`test_bundle.py` 的独立用例 | 执行器与诊断分开。保留逐任务 JSON、错误日志、原始退出状态和缺脚本的处理。新增目标文件、指定规则、恢复与空选择断言 |
| 重写为合成样例 | 双套件复验的前后对照、存量接入的独立裁判 | `examples/dual-suite/` 存最小工程与锁文件，`verification/` 存可审查的修复差异、隔离运行和断言。去掉业务文本、机器路径、项目特定提交与运行环境 |
| 需要裁剪 | 规范总览、仓库治理与前端文件共七份 | `standards/` 保留条款层次、锚点、等级与适用条件。修正跨范围引用，单列工具选型和实测边界。总览、台账中的历史结论只用于核对 |
| 需要适配 | `engineering-standards/SKILL.md`、六份 `references/`、`scaffold.mjs`、`assets/{common,vue-vite,workspace,nx}/` | `skills/engineering-standards/` 保留布局叠加关系。按目标平台合并，生成器只用于新目录、空目录或仅含 `.git` 的目录。第三方部分先按下表处理 |
| 需要适配 | `basic-memory-setup/SKILL.md`、两份指导和 `assets/vue-baseline/` | `skills/basic-memory-setup/` 与工程 Skill 同级。迁移启动器、检查器、测试、配置、维护 Skill 模板时区分安装与日常维护，按项目生成身份和缓存绑定。运行时单独安装 |
| 需要联动修改 | `bundle.py`、`sources.json`、`test_bundle.py`、`engineering-standards.yml` | 建议放在 `scripts/bundle/` 和 `.github/workflows/`。保留两级目录深度，校准规范及 Skill 根路径、快照、测试和 CI，详见下节 |
| 仅引用 | 三个基线和一个跨栈知识示例 | 仅记录固定提交、验收入口与边界，见下方参考表。独立发布、维护和验证 |
| 新写 | 双语入口、使用与验收说明 | 根目录拟设 `README.md`、`README.zh-CN.md`，在 `docs/` 配对维护快速开始、适用范围和验收示例。提炼合成样例的实际输出，避免从研究报告直接复制 |
| 复核后再选 | 知识检索与复核、金额迁移等实验 | 有独立合成输入、锁文件、断言、复现方式和材料许可后再建 `experiments/`。标明归档核对、实际重跑和历史模型观察。首版不依赖这些实验 |
| 保留私有 | 调研原稿、未定规范、真实项目与运维档案、原始报告、会话与知识导出、日志、截图、主机和账户信息 | 不随仓库、样例或 ZIP 迁移。只提炼获准的最小断言或重新生成素材。缓存、安装目录和中间产物按需再生 |

## 规范与打包必须一起核对

现有工具按七个相对文件名计算换行归一后的 SHA-256，并将它们对应到工程 Skill 的指导文件。总览版本为 v1.18，各分册保留自身修订。

| 源文件 | 修订 | 需要同步复查的指导 |
| --- | --- | --- |
| `README.md` | v1.18 | adoption、acceptance |
| `monorepo/工程规范.md` | v1.18 | repository、workspace、nx、acceptance |
| `monorepo/工具链清单.md` | v1.18 | adoption、repository、workspace |
| `frontend/通用规范.md` | v1.17 | vue-vite、acceptance |
| `frontend/工具链清单.md` | v1.17 | vue-vite、repository |
| `frontend/Vite适配.md` | v1.12 | vue-vite |
| `frontend/Vue适配.md` | v1.17 | vue-vite、acceptance |

1. **先处理引用。** 七份材料中有 55 处普通 Markdown 相对链接指向集合外的 29 个路径，涉及其他技术栈、运维、历史台账、实验及 Skill。逐处改为新仓内入口、固定公开引用或明确的适用范围说明。复查文件名大小写和锚点。不能只拷贝七个文件。
2. **再迁移构建。** `bundle.py` 当前用 `HERE.parents[1]` 定位仓库根。修改 `sources()` 的规范根和 `build()` 的技能根，同步 `COVERAGE`、`sources.json`、清单版本、默认 ZIP 名称与测试夹具。保留两套 Skill 的同级关系，`scaffold.mjs` 会读取 `../../basic-memory-setup/assets/vue-baseline`。生成项目仍按自身约定放入 `.agents/skills/`。
3. **明确包与安装边界。** 现有安装器只接受两个技能名作为顶层内容目录，另有 `manifest.json`。仅增加仓库根许可不会把声明带进包。建议在每个 Skill 内带入所需许可和声明，校验安装后可见。若改变顶层结构，同改 `build/verify/install` 与异常恢复测试。
4. **最后切换快照和 CI。** 对每处变化核对条款、指导、模板和反例后再生成快照，保留未经复核与删除覆盖项会失败的测试。CI 调整默认工作目录及 `node-version-file`，先运行只读 `check`，再在 Windows 和 Ubuntu 运行测试。CI 不自动刷新快照。另查规范、素材和生成物链接，现有包校验跳过了素材内的 Markdown。

## 许可与第三方材料

以下按已选授权方案列出迁移动作。两份现有 `NOTICE.md` 分别描述工程模板和知识参考素材，范围不同。

| 材料与来源 | 计划处理 | 随包复核 |
| --- | --- | --- |
| 自有脚本、可执行 Skill、脚手架、配置、可复用示例和使用说明 | MIT。保留根许可和版权声明 | 源码、ZIP、安装后均可查阅。样例和生成物保留相应声明，双语入口说明用户自写业务代码的边界 |
| 独立规范文档 | CC BY 4.0。新增 `standards/LICENSE` 并在入口给出署名、来源、许可链接、修订说明 | 可复制的自有代码与配置块另标 MIT。规范摘录及翻译保留出处 |
| Vue 工程配置、知识启动器与复核脚本 | 沿用 MIT。工程模板据 `b8564eb` 派生，Nx 编排参考 `e5d536e`。知识素材源于 `2f7f126`，声明参照 `f4b66f2` | 保留版权、原许可及实际修改日期，逐项记录复核基点、项目标识及路径调整 |
| Basic Memory 五个官方 Skills | `bm-orient`、`bm-decide`、`bm-writing`、`bm-remember`、`bm-checkpoint`。现放在 `common/official/`，每份含正文、元数据、图标与 AGPL-3.0-or-later 许可 | 优先验证按固定版本从上游安装，测试断网新建和缺组件提示。若随包提供，先核对组合、修改和分发方式，完整保留来源与许可 |
| 三份派生 schema | `coding-session.md`、`decision.md`、`task.md` 及 `schemas/LICENSE`。按 AGPL-3.0-or-later 保留原许可、来源和修改记录 | 单独核对模板及生成时的 permalink 改写、实际日期和声明路径。即使改为上游安装五个 Skills，此项仍需处理 |

第三方固定来源为 [Basic Memory 的 Codex 插件](https://github.com/basicmachines-co/basic-memory/tree/1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356/plugins/codex)。工程模板包含五个官方 Skills，知识接入素材只带三份派生 schema 及配套自有材料。两者均未内置运行时。补齐 `THIRD_PARTY_NOTICES.md` 的路径、上游版本、许可及修改记录，按实际分发内容核对生成项目中的相对引用。根 MIT 不覆盖例外材料。

## 固定参考入口

| 参考 | 核对入口 | 边界 |
| --- | --- | --- |
| [Vue 单应用](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) | `pnpm type-check`、`pnpm build`、`pnpm test:e2e` | 单包的参考实现 |
| [Vue 与 Nest 工作区](https://github.com/Liranius/vue-nest-baseline/tree/e5d536e914efb2abe10fd72bb307f8bae3060eaf) | `pnpm exec nx run @baseline/web-e2e:e2e --skip-nx-cache` | 独立 Nx 目标与混合仓边界 |
| [Nest 预约验收](https://github.com/Liranius/nest-baseline/blob/aa147a58f98f9693e249ad55e79a19d2f1b005ae/docs/booking-acceptance.md) | 业务场景、前置环境和验收记录 | 参考写法，不扩大首版工具范围 |
| [跨技术栈项目知识示例](https://github.com/Liranius/portfolio/blob/d59ce7745a756a1e22043bf11b83cae5c435f49534333b0dff99f01018c426cd/docs/project-knowledge.md) | 知识绑定、检索与复核 | 仓库治理示例，不代表 React 专项支持 |

以上版本已按本地 Git 对象定位。发布前另核实外部读者的可访问性。
