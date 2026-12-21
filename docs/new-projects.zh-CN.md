# 验收新工程与项目知识

[English](new-projects.md) · [试装与恢复](verification.zh-CN.md#trial) · [快速开始](quickstart.zh-CN.md)

在 Plumbline 根目录运行。需要 Python 3.10+、Git、Node.js 24.21.0、pnpm 12.4.2 和 Chromium。首次安装应用依赖和浏览器需访问包源。Linux 主机还需 Playwright 的系统依赖。

## 1. 三种布局

```sh
node verification/new-projects.mjs --install-browser
```

已有匹配的 Chromium 时可以省略 `--install-browser`。缓存了依赖和注册表元数据时可改用 `--offline`。选择单个布局时加 `--layout single`、`--layout workspace` 或 `--layout nx`。

[验收脚本](../verification/new-projects.mjs)只操作临时样例，不接受目标路径。它重建 ZIP，按审核过的摘要校验，在临时目录安装两套 Skill，再调用安装后的生成器。先验证预览不写入、生成成功且再次生成会拒绝覆盖。生成目录首次解析依赖，运行格式化，并提交锁文件。接下来从该提交执行独立克隆，移除远端，在没有 node_modules 的副本中运行 `pnpm install --frozen-lockfile`。锁文件约束的是这次生成的工程。跨日期重新解析依赖时，传递依赖仍可能变化。

对照[依赖安全复查](verification.zh-CN.md)的摘要。独立副本临时挂载 Vue 组件，点击后检查 HTML。Vue Test Utils 可以使用内置格式化代码，因此另行调用它依赖的 js-beautify 命令行工具。检查根级与含空格的嵌套路径、两种缩进，以及不匹配文件和 node_modules 保持原样。探针执行后移除。Nx 另验项目名通配符的选中与排除、任务执行与缓存。

| 环节 | 通过判据 |
| --- | --- |
| 常规检查 | 缺少知识运行时时给出 setup 提示。格式、Lint、Vitest、类型和构建均通过。Chromium 在独占端口打开生产产物，点击后 Count 0 变为 Count 1 |
| 安装约束 | 修改 Vue 声明令锁文件失配。另将 Node 约束改到当前版本之外，确认安装、脚本和 exec 均拒绝 |
| 代码与测试 | TS 和 Vue 的未处理 Promise、模板缺 key、未知模板属性、非法样式、E2E 类型错误、独占用例和单测及浏览器错误断言均要命中预期文件和诊断 |
| 恢复 | 每次注入后按字节恢复。整轮结束时再次通过根检查与 Chromium，源码哈希和 Git 状态一致 |
| 提交 | 在生成目录安装真实 Lefthook。验证部分暂存修复不夹带草稿、改名、删除、无匹配文件、非法消息、语法错误和恢复 |
| Nx | 按实际项目图核对 Web 目标，先跳过缓存，再验证重复命中及根配置变化触发重建 |

[知识复核](../verification/continuity.mjs)随后创建三份合成决定，分别为现行、已被替代和未批准。三个来源是 Playwright、TypeScript 和 ESLint 配置。检查未提交来源改动，提交后追加无关变更，从原基点找回被遗漏的候选。仅改写最后一次提交的说明，先确认旧 SHA 仍存在且树相同，再验证 `--since` 拒绝非祖先，HEAD、有效祖先和 `--all` 可用。复核不写笔记、不移动基点。

## 2. 真实知识服务

```sh
node verification/new-projects.mjs --layout single --live
```

需另备 uv。省略布局会逐个运行三种工程。[真实服务复验](../verification/live-memory.mjs)调用生成工程的 `pnpm knowledge:setup`。首次安装 Python 3.12、Basic Memory 0.24.1 和嵌入模型可能需要网络和较大缓存空间。默认在临时目录内安装。可将 `PLUMBLINE_TEST_CACHE` 设为专用测试缓存的绝对路径以复用运行时。该目录保留数据库和探针，请与业务知识分开。应用的 `--offline` 只约束 pnpm 安装，不控制 uv、模型或 Codex 的网络访问。

脚本核对实际项目、知识路径、工具清单和 SessionStart 输出，从应用子目录启动生成配置指定的 MCP 服务。两个同历史的独立检出使用不同数据库，各写入随机探针，只能读回自己的内容。新 MCP 进程检索现行规则、核对标识和来源。另以不存在的词触发真实空结果，再用本地字面检索核实现行决定。关联 Git worktree 的路径隔离由生成工程的 Vitest 测试另验。

## 3. 独立 Codex 会话

```sh
node verification/new-projects.mjs --layout single --live --session
```

仅显式使用 `--session` 才会调用已登录的 Codex CLI 和模型服务，会产生模型用量。每种选中的布局各启动一次临时只读会话。命令用本次进程的参数显式传入项目 MCP 启动配置和专用缓存，不修改用户的信任设置。SessionStart 由运行时诊断单独验证，宿主自动信任、自动加载和长期记忆效果仍需另验。

[读回检查](../verification/readback.mjs)不向会话提供答案。必须先成功搜索，再从 MCP 读取带当次随机标识的决定。答复中的原文、标识、来源和三种状态均须匹配。文件、Git 索引、工作区状态和 HEAD 必须保持一致。仅有本地文件命中或看似正确的答案均不足以通过。

默认清理临时目录。添加 `--keep` 可保留 ZIP、安装目录和测试仓库，路径见输出。保留的仓库包含测试提交、构建产物和合成知识。默认 CI 只运行轻量断言，手动触发的工作流还会执行三种布局的工程验收，CI 不启动知识服务或调用模型。

## 2026-12-13 本地验收

以下记录使用先前的压缩包。[当前候选](release-candidate.zh-CN.md)改用无压缩存储并更新了诊断。下表的真实服务与新会话结果属于前一版本。

在 Windows 上使用 Git 2.51.0、Node.js 24.21.0、pnpm 12.4.2 与 Python 3.14.5。三个工程的安装来源均为 Skill 1.1.0，ZIP 的 SHA-256 为 `90a1e03df1d896f5a4495bdd101b320760ee2bd53020a36272a7f49ccca59c4a`。pnpm 使用本地缓存。以下摘要用于识别本次锁文件。

| 布局 | 锁文件 SHA-256 前 12 位 | 干净安装、故障与恢复 | 历史改写与只读新会话 |
| --- | --- | --- | --- |
| 单包 | `9eb12917bfa3` | 通过 | 通过 |
| pnpm 工作区 | `f144f4e52a24` | 通过 | 通过 |
| Nx 工作区 | `f760311094d7` | 通过 | 通过 |

每种工程均运行实际提交检查和 Chromium 计数器交互。单独用 uv 0.13.6、Python 3.12.16 和本机缓存安装 Basic Memory 0.24.1。诊断返回 27 个工具及项目启动上下文。对已改写历史的副本，另用 Codex CLI 0.177.4 逐个开启只读会话，核对实际 MCP 调用与随机标识。未测试远端门禁、无缓存下载、其他操作系统或长期自动收录。
