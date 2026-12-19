# Vue 3 + Vite + TypeScript

依据前端通用规范 types、lint、testing、accessibility，Vite 与 Vue 适配 §1–4。模板在 assets/vue-vite 和 assets/common。

1. 检查 Vite root、Vue 插件、base、静态资源、构建产物和预览目录。构建时区分模式与环境变量，按实际 envDir 验证加载优先级。VITE_ 等公开前缀只放客户端可见值，使用变量时补 .env.example、类型和必要的运行时校验。核对 Git 忽略和已跟踪内容。
2. 严格 TS，vue-tsc 覆盖脚本与模板，检查工具配置、测试、浏览器用例及普通 TS 的项目引用。Vite 转译单独不能证明类型正确。
3. Oxlint 先检查已启用的规则，ESLint 用 Vue 与类型感知预设补齐。核对 eslint-plugin-oxlint 的有效配置及文件范围，桥接只关闭已承担规则。保留剩余 no-floating-promises 和 Vue 模板规则。eslint-config-prettier 只关闭冲突，格式由 Oxfmt 执行。检查组合入口失败传播。
4. CSS、预处理器、Vue style、CSS-in-JS 等有可检查样式时必须接入 Stylelint。核实解析器、语法、源文件、生成物、暂存修复与 CI。探测器没有示例时还需核对嵌入语法。
5. Vitest 提供单次测试入口，按对象选 DOM 或 Node。Playwright 用 Chromium 验证生产构建，严格端口、就绪、服务退出与错误日志。按实际浏览器范围扩展。替换示例断言为目标路由、交互、失败反馈和业务预期。涉及界面时按影响验证键盘、焦点、可访问名称、窄屏和桌面。

## 独立浏览器入口

按前端通用规范的命令契约，独立 E2E 入口应构建当前源码、预览相应产物、验证并正常退出。存量项目保留有效参数和工作目录。单包可用 `pnpm run build && playwright test`，工作区先构建实际消费的应用，确认筛选命中。多套入口分别接入，构建失败立即返回非零。仅在能证明输入匹配且会正确失效时复用产物。标明纯预览或内部运行器的前置条件，不能仅靠已有 dist 或 CI 顺序保证独立入口有效。

## 多套 Playwright

逐个配置核对 `testDir`、`testMatch`、`testIgnore`、项目筛选、运行目录和服务。脚本中的 `testFileCount` 统计静态匹配的文件，不能替代实际用例数。若多个项目共用一份配置，按各自覆盖和 CI 入口再拆分。

- 按套件查看 `review`。`problems` 只记录读取或解析等异常。`typescript` 追踪显式 CI 命令及根 `check`、`type-check`、`typecheck`、`check:types`、`ci:types` 通过别名、pnpm 过滤调用到的 tsc 和 vue-tsc。检查构建模式能否沿 references 到达子项目，其他自定义入口另核对。闲置脚本和局部 tsconfig 不能单独证明覆盖。
- `eslint` 按文件和配置顺序核对 Playwright 专用规则。摘要中的 `ESLint —` 表示未确认能拦截独占用例的规则。查看 `eslint.issues` 的文件、配置与级别，区分 `warn`、`off` 和 `unknown`。检查实际命令的警告阈值和最终生效配置。
- `forbidOnly` 标记显式配置。逐项核对 `ciRuns` 的文件、行号与 `protection`。保护可来自配置（`config`）或参数 `--forbid-only`（`cli`）。任一调用缺失（`missing`）或不明确（`unknown`）都要复核。`scripts` 和 `ci` 只追踪常见命令、脚本别名和 pnpm 过滤调用。动态 JS、复杂 glob、继承、规则覆盖、工作目录切换、矩阵和自定义编排需人工确认。不能仅凭一条工作流调用推断实际执行或门禁成功。
- 接入验收时逐套列出实际测试，核对 CI 过滤条件。在隔离副本对每套 TS 用例注入类型错误，对每套 Playwright 用例验证独占测试会被专用规则和 CI 拒绝，恢复后复跑各自入口。只读诊断不执行这些命令。
