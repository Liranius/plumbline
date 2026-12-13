# 验收示例

[English](acceptance.md) · [快速开始](quickstart.zh-CN.md) · [适用范围](scope.zh-CN.md) · [候选清单](release-candidate.zh-CN.md)

准备 Node.js 24.21.0 和 Git，在仓库根目录运行命令。下文按实际输出顺序摘录关键行。[文档测试](../scripts/bundle/test_guides.py)会在同一份样例上核对中英文输出。只读诊断不启动浏览器。

## 1. 键盘用例通过，检查仍有缺口

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary zh
```

```text
[正式] apps/web/e2e/playwright.config.ts
  文件 (1)  apps/web/e2e/keyboard.spec.ts
  forbidOnly  false
  待核对  typescript, eslint, forbidOnly
```

保留鼠标套件作对照。[补丁](../verification/cover-keyboard.patch)调整三项检查并记录采用决定。准备 pnpm 12.4.2、可访问的包源和 Chromium 系统库，在同一检出中运行下面的命令。

```sh
node verification/dual-suite.mjs --install-browser
```

| 键盘用例中的故障 | 修复前 | 修复后 | 撤销故障后 |
| --- | --- | --- | --- |
| 给字符串变量赋数值 | 退出 0 | 非零，`keyboard.spec.ts` 报 `TS2322` | 退出 0 |
| 将 `test` 改成 `test.only` | 两条 lint 命令都退出 0 | 两条命令都在目标文件报 `playwright/no-focused-test` 并失败 | 两条命令都退出 0 |
| 在 CI 中列出独占用例 | 列出一个用例 | `forbidOnly` 拒绝该用例 | 列出一个普通用例 |

鼠标套件从头到尾都要拦住全部故障。修复前后都要在生产构建上完成两项 Chromium 交互。工具启动失败、诊断指错文件、正常对照没选中用例或恢复后哈希不一致都会使验收失败。

## 2. 依赖能安装，应用仍漏声明

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-single --summary zh
```

```text
package.json 待核对的运行依赖 vue
知识标识 preserve daybook sample-org/notes
[正式] playwright.config.ts
```

将 Vue 导入与 [package.json](../examples/existing-single/package.json) 对照。Vue 原先只列在开发依赖中。移到运行依赖时要保留已有项目和仓库标识。

## 3. pnpm 成员之外的 Nx 浏览器目标

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary zh
```

```text
apps/web/package.json 待核对的运行依赖 pinia, vue, vue-router
知识标识 preserve reader-web sample-org/reader
[正式] apps/web-e2e/playwright.config.mts
  Nx  @reader/web-e2e:e2e apps/web-e2e/project.json cwd=apps/web-e2e .github/workflows/ci.yml
```

从工作流追到[目标定义](../examples/existing-nx/apps/web-e2e/project.json)。用上一步装好的浏览器复验所有存量布局。

```sh
node verification/existing.mjs
```

每种布局都应报告 `pass 1 · changed 4` 和 `pass 2 · changed 0`。应用类型错误必须传到根任务，撤销后检查通过，两遍的 Git 索引、状态和 HEAD 一致。Nx 还要通过无缓存目标和后端测试。草稿与工作区成员关系保持原状。

## 4. 用已安装的 Skill 新建工程

另需 Python 3.10+，浏览器沿用上面的安装。脚本在临时目录自行构建并安装 ZIP。

```sh
node verification/new-projects.mjs
```

应看到 `PASS single`、`PASS workspace`、`PASS nx`。每个干净克隆都要拒绝过期锁文件，拦住并恢复源码与测试故障，在 Chromium 中将 **Count 0** 点到 **Count 1**。Git 修改提交后，即使文件树一致，也要拒绝不在当前历史中的旧复核基点。`live MCP not run` 表示[真实服务与新会话](new-projects.zh-CN.md)需要单独验收。

若已有匹配的浏览器、pnpm 缓存及元数据，将 `--install-browser` 换成 `--offline`，另两条复验命令也加 `--offline`。报告失败时请记录布局、工具版本、命令、退出码、目标文件、诊断及恢复结果。缺前置条件时标为阻塞，分享前移除个人路径和 Git 元数据。
