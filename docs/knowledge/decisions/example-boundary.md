---
title: 保留样例反例
type: decision
status: accepted
project: plumbline
permalink: plumbline/decisions/example-boundary
sources:
  - docs/acceptance.zh-CN.md
  - verification/cover-keyboard.patch
  - verification/dual-suite.mjs
  - verification/existing.mjs
  - examples/dual-suite/apps/web/e2e/playwright.config.ts
  - examples/existing-single/package.json
  - examples/existing-nx/apps/web/package.json
---

# 保留样例反例

三个样例给开发者提供可重复的整改起点。键盘用例故意缺少三项检查，单包和 Nx 样例故意保留运行依赖归属和独占测试限制的缺口。若在原目录修好它们，验证器就无法证明修复前会漏检。

根级安装、暂存修复和格式化保留这些输入。复验在一次性副本内执行，检查正常对照、指定故障、恢复及重复接入。修改诊断范围或样例时一并复查上述来源。
