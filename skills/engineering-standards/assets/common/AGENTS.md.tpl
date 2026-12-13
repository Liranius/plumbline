# 开发约定

在 Git 根目录使用 .node-version 指定的 Node 和 packageManager 指定的 pnpm。先查看现有差异。运行 pnpm check 做只读源码检查、测试与构建，前端行为或配置变更另跑 pnpm test:e2e。提交遵循 Conventional Commits。未运行的检查说明原因。

知识检索、规则变更、复核与清理见 .agents/skills/project-knowledge/SKILL.md。只读任务不写笔记，开发前记录 HEAD，收尾核查来源变化。
