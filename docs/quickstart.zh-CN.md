# 快速开始 · 接手一个已有项目

[English](quickstart.md) · [Plumbline](../README.zh-CN.md) · [适用范围](scope.zh-CN.md) · [验收示例](acceptance.zh-CN.md)

选择一条路径即可。准备 Git 和 Node.js 24.21.0。只读检查无需安装项目依赖。

- **已有项目要审查** → [让 AI 检查或自己运行诊断](#your-project)，决定哪些地方值得改。
- **想先看一次完整示范** → [用内置样例做一次合并判断](#walkthrough)，只需可信的 Plumbline 源码。单独的 Skill ZIP 不含样例。
- **其他任务** → [按范围接入](#adopt)、[保留项目决定](#knowledge)、[核对存量工程](#existing-projects)或[创建新工程](#new-project)。

**获取源码。** 已有可信源码或只用已安装的 Skill 时跳过。否则在目标项目的**上一级目录**运行以下命令，随后按所选路径打开相应目录。

```sh
git clone https://github.com/Liranius/plumbline.git
```

<a id="your-project"></a>

## 在自己的项目里发起检查

**使用 AI。** 打开目标仓库，确认编程助手能找到 `engineering-standards`。如果还没有，按[分发指南](distribution.zh-CN.md)校验并把两套 Skill 装到助手实际读取的 Skills 父目录。`.trial/skills` 仅供试装。也可以跳过安装，直接用下方命令。

> 请用 engineering-standards 只读检查当前项目。核对应用是否声明了自己使用的依赖、交付检查是否覆盖正式测试、已有工程约定是否有冲突。按影响列出文件依据、最小建议和未验证项。不要安装依赖、运行项目脚本或改文件。

**直接用工具。** 假设 `plumbline` 和你的项目在同一父目录，留在**你的项目根目录**运行。脚本路径指向 Plumbline，末尾的 `.` 表示被检查的当前目录。若放在别处，将引号中的路径换成脚本的绝对路径。

```sh
node "../plumbline/skills/engineering-standards/scripts/inspect.mjs" . --summary zh
```

脚本只读指定范围内的文件和 Git 元数据，不加载项目配置代码。退出 `0` 只表示诊断完成。看每一组的「待核对」，查清调用来源后再作判断。例如，构建成功仍可能借用了根目录的依赖，先对照应用源码的直接导入和应用自身的 `package.json`。

去掉 `--summary zh` 可读 JSON。`runtimeDependencies` 对应运行依赖，`e2eSuites[].review` 和 `unmatchedE2E` 提供测试线索，`evidence.records` 指向已有记录。`problems` 为空只说明未记录读取或解析异常。分享前检查本地路径和 Git 信息。

<a id="adopt"></a>

### 选一项整改，再要求证据

从[规范与条款映射](standards-map.md)确认适用要求，明确告诉助手本次允许改什么。例如发现应用漏声明依赖时，可以继续委托。

> 只补 Web 应用直接使用却未声明的运行依赖，沿用已核实的版本并同步锁文件。保留现有工作区边界、知识标识和其他改动。用干净安装和应用构建复验，报告差异、未运行项和再次接入会不会重复修改。

由你或助手合并配置并核实项目命令。[verify.mjs](../skills/engineering-standards/scripts/verify.mjs) 会实际执行指定的 pnpm 脚本。若已确认本项目有可信的 `type-check` 和 `build` 脚本，且已安装依赖，可在同一项目根目录运行下面的命令。缺少脚本会标为「未运行」。

```sh
node "../plumbline/skills/engineering-standards/scripts/verify.mjs" . type-check build
```

另行检查关键业务结果。已有 CI 会按项目配置执行，安装 Skill 不会自动安排定期审查。改动目录或检查入口后，再次请求核查。下方故障实验只支持内置样例，不接受你的仓库路径。

<a id="knowledge"></a>

### 给下一次会话留依据

把采用决定、原因、配置路径和复查条件写入项目已有的治理文档。需要首次接入项目知识时，请求助手使用 [basic-memory-setup](../skills/basic-memory-setup/SKILL.md)。

> 核对现有知识绑定和权威文档，保留项目身份，说明如何接入 Basic Memory。列出需要我配置的运行时或信任设置，先不要迁移历史资料。

已接入的项目按自己的维护指引检索。新会话可先问「请从仓库记录查这条约定，引用配置来源，指出哪些变化需要复验」。[生成工程](../skills/engineering-standards/assets/common/docs/project-knowledge.md.tpl)可用 `pnpm knowledge:check --all` 盘点复核候选。由维护者确认决定是否仍适用。[实际服务和新会话读回](new-projects.zh-CN.md)另验。

<a id="walkthrough"></a>

## 用样例做一次合并判断

有人在新目录加了键盘测试。鼠标点击和键盘操作都能通过。合并前，你要判断原来的检查能不能拦住新目录中的错误。比如调试时遗留 `test.only`，同一套件中的其他用例可能被跳过。这个小样例每套只有一条用例，实验验证能否拒绝这个标记。

**现在切换到 Plumbline 源码根目录。** 打开同时包含 `examples/`、`skills/`、`verification/` 的文件夹，在这里新开终端。可先检查路径。

```sh
node -p "require('node:fs').existsSync('skills/engineering-standards/scripts/inspect.mjs')"
```

看到 `true` 再继续。若输出 `false` 或提示找不到 `inspect.mjs`，核对当前目录和源码是否完整。这一步还没运行任何测试。以下命令均在此处执行。

## 1. 找出需要核对的入口

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary zh
```

输出里三个 `playwright.config.ts` 分别对应三组配置。「正式」是分类，实际使用还要看脚本和[工作流调用](../examples/dual-suite/.github/workflows/ci.yml)。这里读到的是配置，文件数不代表实际执行的用例数。

| 看到的入口 | 如何判断 |
| --- | --- |
| [鼠标](../examples/dual-suite/playwright.config.ts) · `test:e2e` | CI 有调用，根类型检查、专用规则和独占限制都能找到。用它作对照 |
| [键盘](../examples/dual-suite/apps/web/e2e/playwright.config.ts) · `test:keyboard` | CI 也调用，但列出 `typescript, eslint, forbidOnly`。优先核对此处 |
| [文档示例](../examples/dual-suite/docs/example/playwright.config.ts) | 没有脚本或工作流调用，归为辅助示例，本次不改 |

## 2. 看懂风险，选定改动

`—` 表示没找到对应的覆盖依据。键盘目录有[自己的 tsconfig](../examples/dual-suite/apps/web/e2e/tsconfig.json)，[根类型任务](../examples/dual-suite/package.json)却没检查这里。[ESLint](../examples/dual-suite/eslint.config.mjs) 可以解析文件，禁止独占测试的专用规则只匹配根目录。键盘配置的 `forbidOnly` 也没有开启。

[查看补丁](../verification/cover-keyboard.patch)。它把新目录纳入前两项检查，在 CI 环境下拒绝独占标记，并记录采用依据。浏览器用例数量不变。只想了解诊断可以在此停下。想判断修复是否有效，先想想同一个错误在修复前后分别应该得到什么结果。

## 3. 在一次性副本中验证

使用 pnpm 12.4.2，允许首次下载依赖和浏览器。Linux 还需要 Chromium 系统库。脚本自动复制样例并应用补丁，无需手工修改。

```sh
node verification/dual-suite.mjs --install-browser
```

已有匹配的 Chromium 可省略 `--install-browser`。如果还缓存了 pnpm 依赖和注册表元数据，可改用离线命令。

```sh
node verification/dual-suite.mjs --offline
```

**在 `BEFORE` 和 `AFTER` 中各找一次 `apps/web/e2e/keyboard.spec.ts`。** `incomplete` 指工程检查的覆盖有缺口。脚本每次只放入一种错误，检查后先撤销，再构建和运行浏览器用例。

| 第 1 步的提示 | 副本里做的实验 | `BEFORE` 原配置 | `AFTER` 补齐配置 |
| --- | --- | --- | --- |
| `typescript` | 在键盘测试里把数字赋给字符串变量 | `0  TS2322 missed as expected`，类型检查放过了错误 | `2  TS2322 rejected`，在目标文件报错 |
| `eslint` | 留下 `test.only`，单独检查并运行根 lint | 两次都返回 0 | 两次都报 `playwright/no-focused-test` |
| `forbidOnly` | 在 CI 模式下让 Playwright 列出带标记的测试 | 允许列出该用例 | `forbidOnly` 拒绝独占标记 |

数字是命令退出码。`missed as expected` 表示复现了预先设计的漏检。`rejected` 表示工具拦住了同一个错误。只有命中目标文件和预期诊断才算成功，启动失败不算。

## 4. 判断能否采用

两轮的鼠标对照都应拦截故障。查找两条 `Chromium` 通过记录、`Restored` 和末行 `PASS`。这说明副本中的修复有效，撤销故障后两套交互正常。**原样例仍保留三项提示。** 重跑第 1 步可以确认。真实项目要把选定的改动合入自己的配置并复验，才能据此作出合并判断。

更多对照见[验收示例](acceptance.zh-CN.md)。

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

使用第 3 步的 Node、pnpm、Git 和 Chromium 环境，运行以下命令。首次需要下载浏览器时添加 `--install-browser`。已缓存依赖及元数据时可以添加 `--offline`。

```sh
node verification/existing.mjs
```

[复验脚本](../verification/existing.mjs)只操作无远端的临时仓库，在副本里创建基线提交、部分暂存文件和未跟踪草稿。可用 `--layout single`、`--layout workspace` 或 `--layout nx` 单独运行，也可用 `--keep` 保留副本。单包和 Nx 按已有版本补齐应用依赖、同步锁文件、开启 CI 独占限制并更新采用记录。普通工作区使用双套件补丁。

每个样例第一遍应显示 `changed 4`，第二遍应显示 `changed 0`。每遍冻结安装并运行根检查及 Chromium。Nx 另查实际项目图、无缓存目标及后端测试。脚本在应用源码注入 `TS2322` 并核实根任务失败，恢复后复跑。最终 `PASS` 表示第二遍的源文件哈希、Git 索引、工作区状态和 HEAD 全部一致。该实验不启动 Basic Memory 服务。

只运行无依赖的诊断及反例测试时执行

```sh
node --test verification/dual-suite.test.mjs verification/existing.test.mjs
```

<a id="new-project"></a>

## 6. 预览新工程或验收三种布局

先切换到 Plumbline 源码根目录。另需 Python 3.10+，完整验收沿用第 3 步的浏览器和 pnpm。脚本在临时目录试装两套 Skill，验收三种新工程，每种布局各输出一次 `PASS`。

```sh
node verification/new-projects.mjs
```

要保留自己的新工程，先按[分发指南](distribution.zh-CN.md)试装，在仓库旁选择一个不存在或空的目录，已有项目请用前面的接入步骤。核对预览后再执行第二条命令。其他两种布局可将 `single` 替换为 `workspace` 或 `nx`。

```sh
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader --dry-run
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader
```

首次安装前检查生成的 README、仓库标识和许可声明。复核并提交锁文件，后续克隆使用冻结安装。

[新建工程指南](new-projects.zh-CN.md)覆盖三种布局的干净检出、安装反例、真实提交、Chromium 和 Git 历史改写。使用独立知识服务和全新 Codex 会话时，分别启用对应选项。
