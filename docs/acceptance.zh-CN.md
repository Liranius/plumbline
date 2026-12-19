# 验收示例

[English](acceptance.md) · [维护者复验指南](verification.zh-CN.md) · [适用范围](scope.zh-CN.md) · [候选清单](release-candidate.zh-CN.md)

本页记录工程样例的验证结果。真实任务另见[存量项目真人验收流程](human-evaluation.zh-CN.md)，参与者无需复跑样例。日常使用见[快速开始](quickstart.zh-CN.md)。

下表来自 2026-12-18 在 Windows 上对同一份样例的离线复验。CI 限制在本地模拟的 CI 环境下核验。复验命令和静态摘要供维护者核对。

<a id="coverage"></a>

## 1. 键盘用例通过，检查仍有缺口

| 键盘用例中的故障 | 修复前 | 修复后 | 撤销故障后 |
| --- | --- | --- | --- |
| 给字符串变量赋数值 | 退出 0 | 非零，`keyboard.spec.ts` 报 `TS2322` | 退出 0 |
| 将 `test` 改成 `test.only` | 两条 lint 命令都退出 0 | 两条命令都在目标文件报 `playwright/no-focused-test` 并失败 | 两条命令都退出 0 |
| 在 CI 中列出独占用例 | 列出一个用例 | `forbidOnly` 拒绝该用例 | 列出一个普通用例 |

鼠标套件从头到尾都要拦住全部故障。修复前后都要在生产构建上完成两项 Chromium 交互。工具启动失败、诊断指错文件、正常对照没选中用例或恢复后哈希不一致都会使验收失败。

### 维护者复验

准备 Node.js 24.21.0 和 Git，在仓库根目录运行命令。下文按实际输出顺序摘录关键行。[文档测试](../scripts/bundle/test_guides.py)会在同一份样例上核对中英文输出。只读诊断不启动浏览器。

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary zh
```

```text
静态诊断 · 未执行项目命令
来源 inspect.mjs · 声明和配置仅供核对，不能证明行为通过或失败
[正式] apps/web/e2e/playwright.config.ts
  文件 (1)  apps/web/e2e/keyboard.spec.ts
  forbidOnly  false
  独占限制 .github/workflows/ci.yml:30 test:keyboard missing
  待核对  typescript, eslint, forbidOnly
```

保留鼠标套件作对照。[补丁](../verification/cover-keyboard.patch)调整三项检查并记录采用决定。准备 pnpm 12.4.2、可访问的包源和 Chromium 系统库，在同一检出中运行下面的命令。

```sh
node verification/dual-suite.mjs --install-browser
```

### 在修复后的副本上再做四次对照

| 变体 | 静态证据 | 实际命令 |
| --- | --- | --- |
| 去掉根 tsconfig 的键盘路径，新增能独立工作的子包脚本但不调用 | `review` 保留 `typescript` | 注入类型错误后，根检查仍退出 0。直接运行子包脚本、将它接入根任务后再运行，均报 `TS2322` 并失败 |
| 将 `playwright/no-focused-test` 降为 `warn` | `eslint.issues` 记录 `warn` | 两条 lint 命令均报警告，退出 0 |
| 添加后续匹配块，将规则改为 `off` | `eslint.issues` 记录 `off` | 两条 lint 命令都退出 0，无该规则诊断 |
| 关闭配置保护，两条 CI 调用中只有一条带 `--forbid-only` | `ciRuns` 分别显示 `missing` 和 `cli`，仍提示复核 `forbidOnly` | 原调用列出独占用例，带参数的调用拒绝该用例并指出名称 |

请逐项核对 CI 文件和行号。来自配置的保护标记为 `config`。计算得出的独占保护或规则级别可能显示 `unknown`，需另行确认。每项对照结束后恢复源码原始字节。在自己的项目中还应核实 ESLint 最终配置和警告阈值。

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

单包应报告 `pass 1 · changed 4`，工作区和 Nx 应报告 `pass 1 · changed 5`。三种布局第二遍都应报告 `pass 2 · changed 0`。应用类型错误必须传到根任务，撤销后检查通过。两遍的 Git 索引、状态和 HEAD 一致，草稿与工作区成员关系保持原状。Nx 还要通过无缓存目标和后端测试。

留意五个独立入口的复验结果。原样例保留正常构建再改坏按钮，浏览器仍会测到旧页面。接入后分别直接调用单包脚本、工作区鼠标与键盘脚本、Nx 根脚本和独立目标。没有产物时应自动构建，保留旧产物时应识别当前源码的行为故障，构建错误应阻止测试启动。每次恢复都应通过。

## 4. 用已安装的 Skill 新建工程

另需 Python 3.10+，浏览器沿用上面的安装。脚本在临时目录自行构建并安装 ZIP。

```sh
node verification/new-projects.mjs
```

应看到 `PASS single`、`PASS workspace`、`PASS nx`。每个干净克隆都要拒绝过期锁文件，拦住并恢复源码与测试故障，在 Chromium 中将 **Count 0** 点到 **Count 1**。Git 修改提交后，即使文件树一致，也要拒绝不在当前历史中的旧复核基点。`live MCP not run` 表示[真实服务与新会话](new-projects.zh-CN.md)需要单独验收。

若已有匹配的浏览器、pnpm 缓存及元数据，将 `--install-browser` 换成 `--offline`，另两条复验命令也加 `--offline`。报告失败时请记录布局、工具版本、命令、退出码、目标文件、诊断及恢复结果。缺前置条件时标为阻塞，分享前移除个人路径和 Git 元数据。
