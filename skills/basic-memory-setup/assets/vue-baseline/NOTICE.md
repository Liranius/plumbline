# 参考素材来源与许可范围

本目录以 `Liranius/vue-baseline` 提交 `2f7f126fff06416afec23e4d064a3d6269055ffd` 的自有脚本、测试、配置和维护技能为基础，按随附的 [MIT 许可证](LICENSE)提供。2026-12-07，本仓库修改 `knowledge-review.mjs`、`knowledge-review.test.ts` 和 `project-knowledge.skill.md`，增加只读全库检查、状态检索、替代关系核查、复核与清理流程及相应测试。当时保留了启动器、绑定测试和配置原文。

2026-12-09，本仓库为检查器增加增量复核基点的祖先校验，补充同树改写回归测试和维护技能中的恢复指引。

2026-12-14，`knowledge.mjs`、`knowledge-review.mjs` 及其测试改用系统解析的真实路径，保证 Windows 短路径与长路径指向同一工作树和知识绑定。两个脚本用 Node.js 的 `import.meta.main` 识别命令行入口，支持通过符号链接启动。

同日核对了上游公开历史。[公开知识示例](https://github.com/Liranius/vue-baseline/tree/e9cf42ee33fd77a6b4ba88274fab0f5cbfaed42f)与原提交 `2f7f126` 的文件树相同。[公开来源声明](https://github.com/Liranius/vue-baseline/blob/3494a9d928bf3bd7128de6f424f605f9e916838f/THIRD_PARTY_NOTICES.md)与原记录 `f4b66f2` 措辞不同。两版的 `docs/knowledge/schemas/` 目录包含相同的三份 schema 和许可文件。

`schemas/coding-session.md`、`schemas/decision.md`、`schemas/task.md` 来自该项目并同步提交 `f4b66f2675a5863bdc0e7c39a44fc1cb648188f1` 的来源及修改声明。它们派生自 Basic Machines / Basic Memory 固定提交 `1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356` 的 [plugins/codex/schemas/](https://github.com/basicmachines-co/basic-memory/tree/1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356/plugins/codex/schemas)，适用 `AGPL-3.0-or-later`，许可证见 [schemas/LICENSE](schemas/LICENSE)。MIT 不重新授权这三份派生模板。

模板的项目修改为：2026-10-29 增加项目 permalink 并格式化；2026-10-30 增加文件内来源与修改声明，字段含义和原正文未改变。2026-12-13 调整项目维护技能的可选组件说明，生成器按项目改写 permalink 并在文件头记录生成日期。复制到目标仓库时保留文件内声明、许可证，并更新实际发生的项目修改。

模板内 `../../../THIRD_PARTY_NOTICES.md` 是落到目标仓库 `docs/knowledge/schemas/` 后的说明路径。在本资源目录中，许可范围由本文件说明；目标仓库应提供自己的第三方说明。

本目录没有打包 Basic Memory 运行时或五个官方 `bm-*` 技能。需要接入这些组件时，保留实际选用版本的来源与许可证。
