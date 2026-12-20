---
title: 按编程助手选择 Plumbline 安装渠道
type: decision
status: accepted
project: plumbline
permalink: plumbline/decisions/skill-installation
sources:
  - README.zh-CN.md
  - docs/distribution.zh-CN.md
  - docs/release-candidate.zh-CN.md
  - skills/engineering-standards/scripts/scaffold.mjs
---

# 按编程助手选择 Plumbline 安装渠道

维护者确认首装按助手分流。Codex 优先用内置安装器，用户可以直接在会话中委托安装。其他受支持的助手用 Vercel Skills CLI，按助手标识选择安装位置。已有可用安装无需为此迁移。

新建工程会从同级 basic-memory-setup 读取模板，两个目录要来自同一版本。不同渠道可能产生同名副本，安装中断也可能只留下一个目录。复核时既要检查助手实际加载的路径，也要用生成预览确认配套资源可读。助手搜索路径、安装器的覆盖行为或生成器依赖变化时，重新核对安装指南。

2026-12-20，维护者确认将只读检查放在首装命令之前。[隔离复验](../../release-candidate.zh-CN.md#installation-115)中，Vercel Skills CLI 1.11.0 在代理环境下未加 `-y` 也会自动确认覆盖，原生安装器遇到第二项冲突时可能留下第一项。两种委托都应先核对项目级和用户级副本及链接，仅在两项均不存在时首装。遇到冲突或无法核实来源时停止，按[恢复指引](../../distribution.zh-CN.md#recovery)保护原有文件。

[首轮双语委托复验](../../release-candidate.zh-CN.md#installation-requests-115)中，助手在两次 Vercel 首装时都自行添加了自动确认参数。维护者确认在中英文委托中明确禁止向 `skills add` 传入 `-y` 或 `--yes`，遇到覆盖提示立即取消。此限制针对安装命令，与 `npx` 自身的包执行确认分开。[修改后的两次首装](../../release-candidate.zh-CN.md#installation-flags-115)均未附加这些参数，CLI 仍以非交互方式运行，因此保留安装前的只读检查。
