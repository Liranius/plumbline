# 找出漏检的 Playwright 套件

[English](quickstart.md) · [Plumbline](../README.zh-CN.md) · [适用范围](scope.zh-CN.md) · [验收示例](acceptance.zh-CN.md)

两套浏览器测试都能通过，键盘套件却漏掉了三项检查。以下命令从 Plumbline 仓库根目录运行。第 1、2 步无需安装，只读走查到第 2 步即可结束。

使用包含 `examples/`、`skills/` 和 `verification/` 的可信源码。单独的 Skill ZIP 不含样例和复验脚本。可解开同批源码归档，也可在已有仓库中执行 `git clone --no-local . ../plumbline-trial` 后进入新目录。Git 克隆只包含已提交的内容。

## 1. 安装前先诊断

准备 Node.js 24.21.0 和 Git，无需 Agent、Python 环境或其他仓库。

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary zh
```

诊断只扫描你指定的目录，即使它位于另一个 Git 仓库内。工具不会加载项目配置代码，结果写入标准输出。去掉 `--summary zh` 可得到 JSON。重点查看 `e2eSuites`、`unmatchedE2E`、`evidence.records` 和 `problems`。完整报告还含本地路径、Git 元数据及其他治理提示，分享前请检查。

逐套查看 `e2eSuites[].review`。`problems` 为空只表示没有记录读取或解析异常，键盘套件仍有三项缺口。摘要中的 `ESLint —` 表示未确认能拦截独占用例的 Playwright 专用规则，通用 lint 任务仍可能扫描该文件。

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

脚本还会复验闲置类型脚本、警告级规则、后续规则覆盖和不同 CI 调用，详见[预期结果](acceptance.zh-CN.md)。鼠标套件在修复前后都必须拦住所有故障。每轮结束时，两个 Chromium 用例都应通过，源文件哈希应与注入前一致。最终一行以 `PASS` 开头。无关错误、缺依赖、正常对照未选中用例或恢复失败都会令脚本失败。

## 4. 检查结果与排错

- 添加 `--keep` 可保留临时目录。进入该目录运行 `git diff` 查看三份配置差异，另读新生成的决定文件。临时仓库已暂存原始文件，检查完可自行清理保留的副本。默认情况下，运行失败也会清理临时目录。依赖和浏览器缓存会保留。
- 离线缓存缺包或元数据时，需改用可访问包源的环境。缺少 Chromium 时使用 `--install-browser`。复验需要空闲的本地回环端口，不复用其他服务。
- 下面的测试无需 pnpm 或 Chromium，覆盖诊断、补丁与失败判定，未执行浏览器实验。

```sh
node --test verification/dual-suite.test.mjs
```

诊断其他项目时，只把项目根目录传给 `inspect.mjs`。动态配置、工作区过滤和 Nx 推断目标仍需人工复核。复验脚本不接受外部目标目录。

<a id="existing-projects"></a>

## 5. 复验存量工程的接入边界

先在仓库根目录运行两条只读命令。

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-single --summary zh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary zh
```

| 样例 | 应当发现什么 | 接入时保留什么 |
| --- | --- | --- |
| [Vue 单包](../examples/existing-single/) | 应用直接导入 Vue，但只在开发依赖中声明。包管理器配置没有定义工作区成员 | `daybook` 和 `sample-org/notes`，历史规范记录 |
| [pnpm 工作区](../examples/dual-suite/) | 键盘套件漏掉三项检查 | 已生效的鼠标套件和原来的应用边界 |
| [Nx 混合仓](../examples/existing-nx/) | Web 应用直接导入 Pinia、Vue、Vue Router，三者只在根清单声明。独立浏览器项目由 CI 调用 | `reader-web` 和 `sample-org/reader`，后端任务，以及浏览器项目不属于 pnpm 成员的安排 |

从[工作流](../examples/existing-nx/.github/workflows/ci.yml)追踪 `@reader/web-e2e:e2e` 到[目标定义](../examples/existing-nx/apps/web-e2e/project.json)，再按工作目录找到[配置](../examples/existing-nx/apps/web-e2e/playwright.config.mts)。省略摘要参数查看 `e2eSuites[].nxTargets` 和 `nxReview`。插件推断、目标冲突及动态命令需要复核。无调用的文档示例仍属辅助套件。

`runtimeDependencies` 列出应用 `src/` 下常见字面量导入的来源文件和自身清单缺口，包含 Vue 脚本块。类型导入和测试文件不计入运行依赖。自定义别名、非标准目录及计算所得包名需另查。`evidence.knowledge` 只读取已有绑定。在 Git 根目录还会与 HEAD 比较。没有远端时保留既有身份。标识不完整、与 HEAD 冲突或现行规范记录互相冲突时，样例接入停止并保留原件。

使用上文的 Node、pnpm、Git 和 Chromium 环境，运行以下命令。首次需要下载浏览器时添加 `--install-browser`。已缓存依赖及元数据时可以添加 `--offline`。

```sh
node verification/existing.mjs
```

[复验脚本](../verification/existing.mjs)只操作无远端的临时仓库，在副本里创建基线提交、部分暂存文件和未跟踪草稿。可用 `--layout single`、`--layout workspace` 或 `--layout nx` 单独运行，也可用 `--keep` 保留副本。单包和 Nx 按已有版本补齐应用依赖、同步锁文件、开启 CI 独占限制并更新采用记录。普通工作区使用双套件补丁。

每个样例第一遍应显示 `changed 4`，第二遍应显示 `changed 0`。每遍冻结安装并运行根检查及 Chromium。Nx 另查实际项目图、无缓存目标及后端测试。脚本在应用源码注入 `TS2322` 并核实根任务失败，恢复后复跑。最终 `PASS` 表示第二遍的源文件哈希、Git 索引、工作区状态和 HEAD 全部一致。该实验不启动 Basic Memory 服务。

只运行无依赖的诊断及反例测试时执行

```sh
node --test verification/dual-suite.test.mjs verification/existing.test.mjs
```

## 6. 从安装包验收新工程

另需 Python 3.10+，沿用第 3 步的浏览器。脚本在临时目录试装两套 Skill，验收三种新工程，每种布局各输出一次 `PASS`。

```sh
node verification/new-projects.mjs
```

要保留自己的新工程，先按[分发指南](distribution.zh-CN.md)试装，在仓库旁选择一个新目录。核对预览后再执行第二条命令。其他两种布局可将 `single` 替换为 `workspace` 或 `nx`。

```sh
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader --dry-run
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader
```

首次安装前检查生成的 README、仓库标识和许可声明。复核并提交锁文件，后续克隆使用冻结安装。

[新建工程指南](new-projects.zh-CN.md)覆盖三种布局的干净检出、安装反例、真实提交、Chromium 和 Git 历史改写。使用独立知识服务和全新 Codex 会话时，分别启用对应选项。
