# 维护者指南 · 分发与工程复验

[English](verification.md) · [工程验收结果](acceptance.zh-CN.md) · [新建工程验收](new-projects.zh-CN.md) · [候选清单](release-candidate.zh-CN.md) · [仓库治理](engineering-governance.md)

<a id="start"></a>

本页供维护者核验实现和排查分发问题。日常使用直接[委托助手](quickstart.zh-CN.md)。技术复验和真人使用分别记录。

[固定版本安装](#controlled) · [试装与恢复](#trial) · [命令行边界](#your-project) · [生成预览](#new-project) · [双套件复验](#walkthrough) · [存量回归](#existing-projects) · [新建回归](#verify-new)

准备 Git、Node.js 24.21.0 和可信源码。首次获取可运行下列命令。核对待验提交后再进入 `plumbline` 根目录。样例的依赖安装、修复和故障注入都在一次性副本内进行。

```sh
git clone https://github.com/Liranius/plumbline.git
```

<a id="controlled"></a>

## 用可信源码或 ZIP 安装指定版本

在可信的 **Plumbline 源码根目录**运行，使用 Python 3.10+ 标准库。Ubuntu 上可将 `python` 换成 `python3`。根据手头的材料选一条路径。

先把 `SKILLS_PARENT` 替换为助手实际读取的 Skills 父目录绝对路径。例如，若助手列出的个人技能位于 `…/skills/example/SKILL.md`，就填到 `…/skills` 为止。不要指向单个 Skill、Plumbline 的源码目录或要检查的项目根目录。已有同名自定义版本时，先看[试装与恢复](#trial)。

**只有可信源码**时，先校验并构建，再安装默认 ZIP。

```sh
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py verify
```

```sh
python -B -X utf8 scripts/bundle/bundle.py install --dest "SKILLS_PARENT"
```

**已有 Skill ZIP** 时，将 `ZIP_PATH` 换成文件路径，用同版可信源码里的校验器及两份快照，直接校验和安装。校验失败就停下核对版本与来源。

```sh
python -B -X utf8 scripts/bundle/bundle.py verify --archive "ZIP_PATH"
python -B -X utf8 scripts/bundle/bundle.py install --archive "ZIP_PATH" --dest "SKILLS_PARENT"
```

校验输出应包含 `verified 69`（本候选版的文件数）。安装完成后[确认助手能加载两项](distribution.zh-CN.md#loaded)。下文的备份和恢复行为只适用于本仓库的 Python 工具。

<a id="trial"></a>

## 在独立目录试装

仅想试装时，使用新的试用目录和上文从源码构建的默认 ZIP。`.trial/skills` 只验证安装和命令行，不能据此认定助手已加载。以下步骤需要 Git 和 Node.js 24.21.0。Windows 上建议选较短的实际安装路径。路径过长时，写入临时副本可能报找不到文件，缩短目标目录后再试。以下操作不需启动知识服务。

```sh
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
python -B -X utf8 scripts/bundle/bundle.py install --dest .trial/skills
node .trial/skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary zh
```

第二次应分别输出 `unchanged`，不生成备份。诊断应能识别独立 Nx 浏览器目标和三项漏声明依赖。将 `--dest` 换成实际 Skills 父目录才会安装到相应位置。两套 Skill 需保持同级。安装器不修改其他技能，也不安装 Python 知识运行时。

若同名目录内容有变化，脚本先核对暂存副本，再将原目录完整移入 Skills 父目录旁的 `standards-backup-*`。本地新增文件也随原目录备份。核对输出中的备份路径。替换过程中出现异常，脚本按相反顺序撤回本轮修改。若文件占用等原因阻止恢复，保留备份并报告路径。进程被强制终止或断电需手工核查。

要主动恢复，将 BACKUP_PATH 换成此次试装输出的可信备份目录，目标仍选原目录。恢复正式安装时，把下方的 `.trial/skills` 换成当时使用的 Skills 父目录。

```sh
python -B -X utf8 scripts/bundle/bundle.py restore --backup BACKUP_PATH --dest .trial/skills
```

只恢复备份中存在的技能。当前有差异的版本也会另存，原备份保留。先比对本地自定义内容，再决定如何合并。

## 维护者核对分发内容

默认输出 `scripts/bundle/.runtime/plumbline-skills-1.1.6.zip`，可用 `--archive PATH` 改位置。顶层仅有 manifest.json 和两套 Skill 目录。校验器对照可信的 [sources.json](../scripts/bundle/sources.json) 和 [skills.json](../scripts/bundle/skills.json) 核对清单和每个文件。哈希只用于核对内容，发布者身份需要独立确认。[候选 ZIP](release-candidate.zh-CN.md) 固定条目顺序，采用无压缩存储。Skill、规范 v1.18 和产品发行版分别编号。

`check` 只读。它核对七份来源、对应章节、指导及模板路径、许可和两套 Skill 的文件摘要。规范内容按 LF 计算 SHA-256，包内文件逐字节校验。维护者审阅条款、实现、许可与反例后才能运行 `python -B -X utf8 scripts/bundle/bundle.py snapshot`，检查两份 JSON 的差异。CI 不刷新快照。

## 模板边界与测试

任务执行测试另需 pnpm 12.4.2。

### 依赖安全复查

在 Plumbline 根目录先用 `pnpm install --frozen-lockfile` 安装维护工具。使用受信任的包源，审计会将公开依赖名称和版本提交给配置的注册表。

```sh
pnpm test:dependencies
```

[审计入口](../verification/dependencies.mjs)检查根锁文件和三个样例副本，再从核验过的 ZIP 临时生成单包、工作区和 Nx 工程。后三份锁文件使用 `--lockfile-only --ignore-scripts` 全新解析。七份锁文件均用 `pnpm audit --json` 检查，包含开发依赖。记录每项摘要，与完整工程复验的锁文件摘要对照。版本解析变化时重新核对差异。

检查器还会比对安装策略与锁文件中的 `overrides`，逐项核实指定版本的父包及其每个 peer 依赖组合实际使用的子包版本。父包消失或覆盖未生效时，先评估移除覆盖并重新解析。任何公告、查询失败或报告不完整也会使检查失败。离线时只能验证已知版本的回归，在线审计保留为待验证。此入口不接受用户工程，不自动修复依赖。已接入项目需要单独审查自身锁文件。

### 模板验证

[生成器](../skills/engineering-standards/scripts/scaffold.mjs)仅接受尚不存在、空或仅含 .git 的目录。已有工程先[只读诊断](quickstart.zh-CN.md)。三种布局都可离线生成，安装应用依赖和真实知识服务需独立验证。官方 bm-* 技能按需[从固定版本本地副本导入](../skills/engineering-standards/references/repository.md)。默认包包含三份带 AGPL 许可的派生 schema。

```sh
python -B -X utf8 -m unittest discover -s scripts/bundle -v
node --test verification/dual-suite.test.mjs verification/existing.test.mjs verification/new-projects.test.mjs verification/efficiency.test.mjs
```

测试在临时目录运行，包含损坏包、重复安装、修改备份、恢复、第二套技能替换中断和三种生成结果的检查。完整浏览器复验见[双套件复验](#walkthrough)。

完整新建工程验收见[三种布局复验](new-projects.zh-CN.md)。

<a id="your-project"></a>

## 在相邻的临时项目验证命令行边界

**直接用工具。** 假设 `plumbline` 和你的项目在同一父目录，留在**你的项目根目录**运行。脚本路径指向 Plumbline，末尾的 `.` 表示被检查的当前目录。若放在别处，将引号中的路径换成脚本的绝对路径。

```sh
node "../plumbline/skills/engineering-standards/scripts/inspect.mjs" . --summary zh
```

脚本只读指定范围内的文件和 Git 元数据，不加载项目配置代码。退出 `0` 只表示诊断完成。看每一组的「待核对」，查清调用来源后再作判断。例如，构建成功仍可能借用了根目录的依赖，先对照应用源码的直接导入和应用自身的 `package.json`。

去掉 `--summary zh` 可读 JSON。`runtimeDependencies` 对应运行依赖，`e2eSuites[].review` 和 `unmatchedE2E` 提供测试线索，`evidence.records` 指向已有记录。`problems` 为空只说明未记录读取或解析异常。分享前检查本地路径和 Git 信息。

**执行验证前**，先确认临时项目的依赖已安装，且指定的检查脚本可信。下面的命令会实际执行项目中的类型检查和构建。缺少脚本时标记为未运行。

```sh
node "../plumbline/skills/engineering-standards/scripts/verify.mjs" . type-check build
```

### 复核精简输出

静态诊断可把 `--summary zh` 换成 `--compact`，查看 Git 状态、已有配置、独立目标、待核项和本地依赖候选。若 `omitted` 非空或配置动态生成，去掉选项定向核对完整 JSON 和原文件。Git 受阻时不能推断工作区干净。候选不会自动应用。

在验证脚本路径后加 `--compact`，各任务返回退出状态、有限日志摘录和完整日志位置。脚本退出成功不能证明用例齐全。查看警告、跳过、取消与失败原文，核实实际执行对象和数量。只在允许向项目外临时目录写入日志时使用。原始日志可能含本机信息，复核后按需清理。隔离副本放在工程树之外。新建验收另查 Vitest 是否排除了嵌套的 `.validation` 副本。

<a id="new-project"></a>

## 预览并生成新工程

回到 Plumbline 源码根目录，先按[试装步骤](#trial)准备同级的两套 Skill。以下命令只预览，布局还可换成 `workspace` 或 `nx`。

```sh
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader --dry-run
```

确认仓库旁的 `reader` 目录为空或尚不存在，再去掉 `--dry-run` 生成工程。保留预览时选择的布局。

```sh
node .trial/skills/engineering-standards/scripts/scaffold.mjs ../reader --layout single --name reader
```

首次安装前检查生成的 README、仓库标识和许可声明。进入新项目，按生成的 README 安装依赖并运行检查、构建和端到端测试。复核并提交锁文件，后续克隆使用冻结安装。若要复现 Plumbline 对三种布局的检查，跳到[新工程验收](#verify-new)。

<a id="walkthrough"></a>

## 双套件覆盖与故障恢复

有人在新目录加了键盘测试。鼠标点击和键盘操作都能通过。合并前，你要判断原来的检查能不能拦住新目录中的错误。比如调试时遗留 `test.only`，同一套件中的其他用例可能被跳过。这个小样例每套只有一条用例，实验验证能否拒绝这个标记。

**现在切换到 Plumbline 源码根目录。** 打开同时包含 `examples/`、`skills/`、`verification/` 的文件夹，在这里新开终端。可先检查路径。

```sh
node -p "require('node:fs').existsSync('skills/engineering-standards/scripts/inspect.mjs')"
```

看到 `true` 再继续。若输出 `false` 或提示找不到 `inspect.mjs`，核对当前目录和源码是否完整。这一步还没运行任何测试。以下命令均在此处执行。

### 1. 找出需要核对的入口

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/dual-suite --summary zh
```

输出里三个 `playwright.config.ts` 分别对应三组配置。「正式」是分类，实际使用还要看脚本和[工作流调用](../examples/dual-suite/.github/workflows/ci.yml)。这里读到的是配置，文件数不代表实际执行的用例数。

| 看到的入口                                                                         | 如何判断                                                         |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [鼠标](../examples/dual-suite/playwright.config.ts) · `test:e2e`                   | CI 有调用，根类型检查、专用规则和独占限制都能找到。用它作对照    |
| [键盘](../examples/dual-suite/apps/web/e2e/playwright.config.ts) · `test:keyboard` | CI 也调用，但列出 `typescript, eslint, forbidOnly`。优先核对此处 |
| [文档示例](../examples/dual-suite/docs/example/playwright.config.ts)               | 没有脚本或工作流调用，归为辅助示例，本次不改                     |

### 2. 看懂风险，选定改动

`—` 表示没找到对应的覆盖依据。键盘目录有[自己的 tsconfig](../examples/dual-suite/apps/web/e2e/tsconfig.json)，[根类型任务](../examples/dual-suite/package.json)却没检查这里。[ESLint](../examples/dual-suite/eslint.config.mjs) 可以解析文件，禁止独占测试的专用规则只匹配根目录。键盘配置的 `forbidOnly` 也没有开启。

[查看补丁](../verification/cover-keyboard.patch)。它把新目录纳入前两项检查，在 CI 环境下拒绝独占标记，并记录采用依据。浏览器用例数量不变。只想了解诊断可以在此停下。想判断修复是否有效，先想想同一个错误在修复前后分别应该得到什么结果。

<a id="verify-repair"></a>

### 3. 在一次性副本中验证

使用 pnpm 12.4.2，允许首次下载依赖和浏览器。Linux 还需要 Chromium 系统库。脚本自动复制样例并应用补丁，无需手工修改。

```sh
node verification/dual-suite.mjs --install-browser
```

已有匹配的 Chromium 可省略 `--install-browser`。如果还缓存了 pnpm 依赖和注册表元数据，可改用离线命令。

```sh
node verification/dual-suite.mjs --offline
```

**在 `BEFORE` 和 `AFTER` 中各找一次 `apps/web/e2e/keyboard.spec.ts`。** `incomplete` 指工程检查的覆盖有缺口。脚本每次只放入一种错误，检查后先撤销，再构建和运行浏览器用例。

| 第 1 步的提示 | 副本里做的实验                             | `BEFORE` 原配置                                    | `AFTER` 补齐配置                      |
| ------------- | ------------------------------------------ | -------------------------------------------------- | ------------------------------------- |
| `typescript`  | 在键盘测试里把数字赋给字符串变量           | `0  TS2322 missed as expected`，类型检查放过了错误 | `2  TS2322 rejected`，在目标文件报错  |
| `eslint`      | 留下 `test.only`，单独检查并运行根 lint    | 两次都返回 0                                       | 两次都报 `playwright/no-focused-test` |
| `forbidOnly`  | 在 CI 模式下让 Playwright 列出带标记的测试 | 允许列出该用例                                     | `forbidOnly` 拒绝独占标记             |

数字是命令退出码。`missed as expected` 表示复现了预先设计的漏检。`rejected` 表示工具拦住了同一个错误。只有命中目标文件和预期诊断才算成功，启动失败不算。

### 4. 判断能否采用

两轮的鼠标对照都应拦截故障。查找两条 `Chromium` 通过记录、`Restored` 和末行 `PASS`。这说明副本中的修复有效，撤销故障后两套交互正常。**原样例仍保留三项提示。** 重跑第 1 步可以确认。真实项目要把选定的改动合入自己的配置并复验，才能据此作出合并判断。

## 深入验收（可选）

以下各项可单独运行。请在 Plumbline 源码根目录执行，按需选择[存量工程](#existing-projects)或[新工程](#verify-new)。

<a id="troubleshooting"></a>

### 双套件样例排错

- 添加 `--keep` 可保留临时目录。进入该目录运行 `git diff` 查看三份配置差异，另读新生成的决定文件。临时仓库已暂存原始文件，检查完可自行清理保留的副本。默认情况下，运行失败也会清理临时目录。依赖和浏览器缓存会保留。
- 离线缓存缺包或元数据时，需改用可访问包源的环境。缺少 Chromium 时使用 `--install-browser`。复验需要空闲的本地回环端口，不复用其他服务。
- 下面的测试无需 pnpm 或 Chromium，覆盖诊断、补丁与失败判定，未执行浏览器实验。

```sh
node --test verification/dual-suite.test.mjs
```

诊断其他项目时，只把项目根目录传给 `inspect.mjs`。动态配置、工作区过滤和 Nx 推断目标仍需人工复核。复验脚本不接受外部目标目录。

<a id="existing-projects"></a>

### 复验存量工程的接入边界

在 Plumbline 源码根目录运行两条只读命令。

```sh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-single --summary zh
node skills/engineering-standards/scripts/inspect.mjs examples/existing-nx --summary zh
```

| 样例                                     | 应当发现什么                                                                          | 接入时保留什么                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [Vue 单包](../examples/existing-single/) | 应用直接导入 Vue，但只在开发依赖中声明。包管理器配置没有定义工作区成员                | `daybook` 和 `sample-org/notes`，历史规范记录                                       |
| [pnpm 工作区](../examples/dual-suite/)   | 键盘套件漏掉三项检查                                                                  | 已生效的鼠标套件和原来的应用边界                                                    |
| [Nx 混合仓](../examples/existing-nx/)    | Web 应用直接导入 Pinia、Vue、Vue Router，三者只在根清单声明。独立浏览器项目由 CI 调用 | `reader-web` 和 `sample-org/reader`，后端任务，以及浏览器项目不属于 pnpm 成员的安排 |

从[工作流](../examples/existing-nx/.github/workflows/ci.yml)追踪 `@reader/web-e2e:e2e` 到[目标定义](../examples/existing-nx/apps/web-e2e/project.json)，再按工作目录找到[配置](../examples/existing-nx/apps/web-e2e/playwright.config.mts)。省略摘要参数查看 `e2eSuites[].nxTargets` 和 `nxReview`。插件推断、目标冲突及动态命令需要复核。无调用的文档示例仍属辅助套件。

`runtimeDependencies` 列出应用 `src/` 下常见字面量导入的来源文件和自身清单缺口，包含 Vue 脚本块。类型导入和测试文件不计入运行依赖。自定义别名、非标准目录及计算所得包名需另查。`evidence.knowledge` 只读取已有绑定。在 Git 根目录还会与 HEAD 比较。没有远端时保留既有身份。标识不完整、与 HEAD 冲突或现行规范记录互相冲突时，样例接入停止并保留原件。

要验证重复接入，还需 pnpm 12.4.2 和匹配的 Chromium。首次需要下载浏览器时添加 `--install-browser`。已缓存依赖及元数据时可以添加 `--offline`。

```sh
node verification/existing.mjs
```

[复验脚本](../verification/existing.mjs)只操作无远端的临时仓库，在副本里创建基线提交、部分暂存文件和未跟踪草稿。可用 `--layout single`、`--layout workspace` 或 `--layout nx` 单独运行，也可用 `--keep` 保留副本。单包和 Nx 按已有版本补齐应用依赖、同步锁文件、开启 CI 独占限制并更新采用记录。普通工作区使用双套件补丁。

第一遍单包显示 `changed 4`，工作区和 Nx 显示 `changed 5`。工作区同时修正两条浏览器脚本，Nx 在独立目标上声明应用构建依赖。第二遍均应显示 `changed 0`。每遍冻结安装并运行根检查及 Chromium。Nx 另查实际项目图、无缓存目标及后端测试。脚本在应用源码注入 `TS2322` 并核实根任务失败，恢复后复跑。最终 `PASS` 表示第二遍的源文件哈希、Git 索引、工作区状态和 HEAD 全部一致。该实验不启动 Basic Memory 服务。

旧构建探针在改坏按钮后直接运行独立入口。原件副本应报告 `stale build missed as expected`。接入后，五个入口分别从无产物状态运行，再保留可用产物，依次验证按钮故障及构建错误。每次只改一处，恢复后通过才继续。成功时显示 `cold build, stale assets, failed build and recovery passed`。单独运行双套件补丁仅核对键盘覆盖，完整接入由本节命令复验。

只运行无依赖的诊断及反例测试时执行

```sh
node --test verification/dual-suite.test.mjs verification/existing.test.mjs
```

<a id="verify-new"></a>

### 验收三种新工程

在 Plumbline 源码根目录运行，需要 Python 3.10+、pnpm 12.4.2 和匹配的 Chromium。首次下载浏览器时添加 `--install-browser`。脚本在临时目录试装两套 Skill 并验收三种布局，每种应输出一次 `PASS`。无需先创建自己的工程。

```sh
node verification/new-projects.mjs
```

[新建工程指南](new-projects.zh-CN.md)覆盖三种布局的干净检出、安装反例、真实提交、Chromium 和 Git 历史改写。使用独立知识服务和全新 Codex 会话时，分别启用对应选项。

## 参考工程

[Vue 单包](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8) · [Nx 工作区](https://github.com/Liranius/vue-nest-baseline/tree/e5d536e914efb2abe10fd72bb307f8bae3060eaf)。以上固定提交供对照完整实现。参考工程独立维护，复验只依赖仓内样例。

[返回复验导航](#start)
