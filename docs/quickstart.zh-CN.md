# 找出漏检的 Playwright 套件

[English](quickstart.md) · [Plumbline](../README.zh-CN.md)

两套浏览器测试都能通过，键盘套件却漏掉了三项检查。以下命令从 Plumbline 仓库根目录运行。只有复验步骤会安装依赖和运行样例。

## 1. 安装前先诊断

准备 Node.js 24.21.0 和 Git，无需 Agent、Python 环境或其他仓库。

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary zh
```

诊断只扫描你指定的目录，即使它位于另一个 Git 仓库内。工具不会加载项目配置代码，结果写入标准输出。去掉 `--summary zh` 可得到 JSON。重点查看 `e2eSuites`、`unmatchedE2E`、`evidence.records` 和 `problems`。完整报告还含本地路径、Git 元数据及其他治理提示，分享前请检查。

| 套件 | 依据 | 核对重点 |
| --- | --- | --- |
| [鼠标](../examples/dual-suite/playwright.config.ts) | 一个文件、`test:e2e`、根 tsconfig、Playwright 专用规则、`forbidOnly: true` | 保留为对照 |
| [键盘](../examples/dual-suite/apps/web/e2e/playwright.config.ts) | 一个文件、`test:keyboard`、`forbidOnly: false` | 查找 `typescript, eslint, forbidOnly` 三项提示 |
| [文档示例](../examples/dual-suite/docs/example/playwright.config.ts) | 一个文件，没有脚本或工作流调用 | 保留为辅助示例 |

[样例工作流](../examples/dual-suite/.github/workflows/ci.yml)列出了两个正式入口。这是静态调用依据。该工作流嵌在样例内，不会自动作为 Plumbline 的 CI 运行。报告统计的是匹配文件数，实际用例数需另行验证。

## 2. 查看修复方案

键盘目录虽然有[自己的 tsconfig](../examples/dual-suite/apps/web/e2e/tsconfig.json)，[根类型任务](../examples/dual-suite/package.json)却没有选中它。[ESLint 配置](../examples/dual-suite/eslint.config.mjs)能解析两处 TypeScript 文件，但禁止独占测试的专用规则只覆盖根目录的 `e2e/`。

先查看[修复补丁](../verification/cover-keyboard.patch)。它将键盘用例纳入根类型检查和专用规则，在 CI 环境中开启键盘套件的 `forbidOnly`，并将采用决定和来源写入 `docs/engineering-governance.md`。如果只需要诊断，可以到此结束。

## 3. 在一次性副本中验证

使用 pnpm 12.4.2。首次运行需允许下载依赖和浏览器。Linux 主机还需要 Chromium 所需的系统库。

```sh
node verification/dual-suite.mjs --install-browser
```

已有匹配的 Chromium 时可以省略 `--install-browser`。如果本机还缓存了 pnpm 依赖和注册表元数据，可以改用离线命令。

```sh
node verification/dual-suite.mjs --offline
```

复验脚本会新建无远端的临时 Git 仓库，检查重复诊断的一致性，按锁文件冻结安装并设置 `CI=true`。每次只注入一种错误，随后按原始字节恢复文件，再用 Chromium 验证生产构建。脚本接着应用补丁，确认第二遍没有改动，重复整轮实验。仓库中 `examples/` 下的样例会保留原始缺口。

| 键盘故障 | 修复前 | 修复后 | 撤销故障后 |
| --- | --- | --- | --- |
| 给字符串变量赋数值 | 退出 0 | 非零，键盘文件报 `TS2322` | 退出 0 |
| 将测试改成 `test.only`，分别运行单文件 ESLint 和根 lint | 退出 0 | 非零，同一文件报 `playwright/no-focused-test` | 退出 0 |
| 对独占用例运行 Playwright `--list` | 退出 0 | 非零，`forbidOnly` 指向键盘用例 | 退出 0，列出一个用例 |

鼠标套件在修复前后都必须拦住所有故障。每轮结束时，两个 Chromium 用例都应通过，源文件哈希应与注入前一致。最终一行以 `PASS` 开头。无关错误、缺依赖、正常对照未选中用例或恢复失败都会令脚本失败。

## 4. 检查结果与排错

- 添加 `--keep` 可保留临时目录。进入该目录运行 `git diff` 查看三份配置差异，另读新生成的决定文件。临时仓库已暂存原始文件，检查完可自行清理保留的副本。默认情况下，运行失败也会清理临时目录。依赖和浏览器缓存会保留。
- 离线缓存缺包或元数据时，需改用可访问包源的环境。缺少 Chromium 时使用 `--install-browser`。复验需要空闲的本地回环端口，不复用其他服务。
- 下面的测试无需 pnpm 或 Chromium，覆盖诊断、补丁与失败判定，未执行浏览器实验。

```sh
node --test verification/dual-suite.test.mjs
```

诊断其他项目时，只把项目根目录传给 `inspect.mjs`。动态配置、工作区过滤和 Nx 推断目标仍需人工复核。复验脚本不接受外部目标目录。
