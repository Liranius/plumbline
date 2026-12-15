# 维护 Plumbline

先读[仓库治理](docs/engineering-governance.md)，记录起始 HEAD，检查工作区和暂存区，保留已有改动。存在 `.codegraph/` 时先用 CodeGraph 定位代码。

- 根目录维护 Node 工具、Python 打包器、规范和双语指南。修改指南时核对另一语言的命令、链接和实际输出。
- `examples/` 是独立的反例。禁止在原目录安装、格式化或修复。使用 `verification/` 的临时副本验证故障和恢复。不要把样例添加到根 workspace。
- 更改规范或分发内容时先审查条款、来源、许可和验证用例。不得自动刷新快照来消除检查失败。不要改个人 Skill 目录。
- 实质变更前按[项目知识维护技能](.agents/skills/project-knowledge/SKILL.md)检索。结束时运行 `pnpm knowledge:check --since <起始提交>` 并核对来源。只读任务不写笔记。
- 交付前运行治理文档中的常规检查，按改动复验提交检查、浏览器或知识流程。核对最终差异、例外及 TODO，列出失败和未验证项。不得靠隐藏异常或放宽检查通过验收。
