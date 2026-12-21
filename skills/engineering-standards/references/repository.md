# 仓库治理

依据 monorepo 工程规范的 environment、hooks、ci、hosted-security、knowledge 和 failures 及工具链清单 §1–3、§7。模板在 assets/common，依赖选择见 dev.json 及脚手架。参考版本不替代兼容性判断。

- JS/TS 使用 fnm + Node、pnpm。核对 .node-version、engines、packageManager、devEngines.runtime 的 onFail、engineStrict 和 CI 的实际环境。版本范围一致，仓库固定工具和锁文件。依赖改动同步锁文件。检查 EditorConfig、换行、Git 忽略、示例和环境加载边界，私密值不入库。已有其他包管理器先标明迁移影响。
- 新建或变更依赖时，核对实际锁文件中的直接与传递依赖，包含开发工具。用获准的公告源或平台复查，允许向配置的注册表提交依赖信息时可用 pnpm audit。记录受影响路径、修复或遗留风险。无法复查时标明未验证。已有项目保留兼容且安全的选型，不照搬模板版本或 overrides，不为对齐版本降级。优先升级上游，确需覆盖时限定父包和版本，验证受影响行为，上游可用修复后移除覆盖。
- 检查命令只读，修复另设入口，Oxfmt 统一格式。根级 Lefthook 与 commitlint + Conventional Commits 必选。核查 lefthook.yml 的 commit-msg 真实调用及配置。pre-commit 仅针对暂存文件按 Oxlint、ESLint、适用的 Stylelint、Oxfmt 顺序修复并重新暂存。首次全量检查，CI 保留跨文件验证。对已有 hooks 合并职责，先核实 core.hooksPath，不覆盖用户入口。
- 协作项目必须有 CI 和合并控制，明确提交范围、目标分支、审查、合并和绕过策略。Actions 参考 .github/workflows/ci.yml.tpl，已有平台保留适配。检查 PR 全部新增提交、必需步骤成功且结果对应最新提交。平台支持且适用时启用依赖识别、漏洞告警、秘密扫描和推送保护，记录不支持、权限或策略限制。分开记录本地、远端、分支保护和平台安全。无外部授权不操作平台。
- Basic Memory 本地存储、项目维护技能必选。先核对 MCP、hooks、worktree、.codex 绑定和项目原有隐私检查。复用同级专项技能。已有项目即使没有 Git 远端，也应保留已确认的 primaryProject、repository 和历史知识标识。仅在明确派生新项目或迁移身份时调整。新建时检查 schema 的 permalink 前缀与 primaryProject 一致，保留来源与许可。新建模板生成维护技能、schema、脚本及许可。官方技能可独立导入。核实目标标识与缓存，按该技能显式 setup、doctor 并验证真实加载。已有项目分别合并启动器、复核、检索和维护约定，保留项目扩展。全库检查不能推进语义复核基点。
- 项目说明写明维护责任、复查周期、依赖升级触发、例外和 agent 入口。UI 辅助、Sentry、包发布、额外扫描和输出处理等按需求判定，新增能力要核对实际运行证据。

## 按需导入官方技能

默认离线生成，无需官方 bm-* 技能或知识服务。需要官方流程时，在新建命令上加 `--official-skills DIR`，DIR 指向 [固定插件版本](https://github.com/basicmachines-co/basic-memory/tree/1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356/plugins/codex/skills) 的本地技能目录或 [已核对副本](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8/.agents/skills)。脚本按清单核对 bm-orient、bm-decide、bm-writing、bm-remember、bm-checkpoint 的正文、元数据、图标和许可，统一 LF 后校验，全部匹配才生成。缺件或版本变化时保留原目标不动。已有项目手动比对并合并，保留原许可和来源，检查实际发现与加载。
