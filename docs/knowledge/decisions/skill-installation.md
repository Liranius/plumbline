---
title: 按编程助手选择 Plumbline 安装渠道
type: decision
status: accepted
project: plumbline
permalink: plumbline/decisions/skill-installation
sources:
  - README.zh-CN.md
  - docs/distribution.zh-CN.md
  - skills/engineering-standards/scripts/scaffold.mjs
---

# 按编程助手选择 Plumbline 安装渠道

维护者确认首装按助手分流。Codex 优先用内置安装器，用户可以直接在会话中委托安装。其他受支持的助手用 Vercel Skills CLI，按助手标识选择安装位置。已有可用安装无需为此迁移。

新建工程会从同级 basic-memory-setup 读取模板，两个目录要来自同一版本。不同渠道可能产生同名副本，安装中断也可能只留下一个目录。复核时既要检查助手实际加载的路径，也要用生成预览确认配套资源可读。助手搜索路径、安装器的覆盖行为或生成器依赖变化时，重新核对安装指南。
