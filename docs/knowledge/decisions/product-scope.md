---
title: Plumbline 的产品定位与核心交付物
type: decision
status: accepted
project: plumbline
permalink: plumbline/decisions/product-scope
sources:
  - README.zh-CN.md
  - docs/quickstart.zh-CN.md
  - docs/planning/first-release.md
  - docs/human-evaluation.zh-CN.md
  - skills/engineering-standards/SKILL.md
  - skills/engineering-standards/scripts/scaffold.mjs
  - verification/dependencies.mjs
  - scripts/bundle/test_guides.py
---

# Plumbline 的产品定位与核心交付物

2026-12-18，维护者确认。Plumbline 面向使用 AI 编程助手的开发者。维护者同时维护工程规范和工具，交付给开发者的是可以直接委托 AI 执行的工程规范及配套 Skill。此前把“资源可发现”扩展为逐项展示脚本、参考工程和实验，用户还要自己选择命令、复现实验才能判断价值。今后以开发者能否让助手完成工程任务、看懂结果和局限为准。

## 面向开发者

- 从首页发现用途、安装渠道和真实调用名。开发者主动调用 `$engineering-standards` 为已有项目接入规范或新建 Vue 3 工程。只读诊断供接入前和按需使用。保留诊断来源标识、工具要求等级和现有技术范围。
- `basic-memory-setup` 作为同级配套组件随工程 Skill 提供。安装时说明依赖，日常使用只需一个工程入口。项目知识初始化与日常维护分开。
- 首页直接展示有依据的效果和适用边界。规范全文、设计理由和效果依据供选择性阅读。配置修复前后的工程实测不能推导出相对普通 AI 的收益或成本。
- 首页保持简介、安装、立即使用、效果对比的顺序。新版真人验收前，先完成面向开发者、可直接阅读的普通 AI 委托与使用 Plumbline 的效果对比。现有配置修复案例只说明工程检查的作用。

## 实现和维护

脚本和模板由 Skill 使用。允许在报告中引用脚本作为证据。参考工程、样例复跑、故障注入和发布核对放在工程验收资料中。用户无需手动调用脚本或复现实验。文档测试检查安装与委托路径，工程测试继续验证真实行为。真人验收以实际任务为准，独立记录辅助、阻塞和未验证项。

2026-12-19，维护者确认真人验收以开发者借助日常助手作决定、实际使用和理解结果的行为为据。为避免引导，先观察自然选择和实际工作，结束后再补问代价，区分首页对比的自然发现与提示后评价。分别判断可用性、工程有效性和产品价值，保留负面结论，不能靠替换参与者满足预期。探索性覆盖目标和一致好评不作为发布硬门槛。详见[首版判据](../../planning/first-release.md#criteria)与[存量主持流程](../../human-evaluation.zh-CN.md)。

2026-12-20，维护者明确[验收证据边界](../../human-evaluation.zh-CN.md#evidence)。仅浏览指引可以证明发现，需有当前任务的调用或依指引执行的操作才能确认实际使用，落实情况另核对成果与验证。记录既有会话影响和版本切换，不能将不同版本的安装和使用拼成一次独立完成。日常开发未再次主动调用不算失败。

2026-12-22，维护者确认在首版依赖安全维护中保留新建能力和现有生成器。生成器负责三种布局的工程基线，开发者仍通过 AI 委托。仓库告警只覆盖平台识别的文件，模板实际解析的依赖可能不同。维护者另从审定安装包生成工程并[审计锁文件](../../verification.zh-CN.md)。调整生成方式时需复核预览、目录保护、知识绑定和行为验收。

调整使用入口、交付范围、指南测试或验收目标时复核本决定。
