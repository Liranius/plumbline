# PROJECT_NAME

安装 fnm，在 shell 配置中加载 fnm env 后运行 fnm install 和 fnm use，使用 packageManager 声明的 pnpm。新建时先在根目录运行 pnpm install 和 pnpm format，复核并提交 pnpm-lock.yaml。已有锁文件的干净检出运行 pnpm install --frozen-lockfile。随后运行 pnpm hooks:install 和 pnpm exec playwright install chromium。开发用 pnpm dev，Ctrl+C 停止。pnpm check 执行格式、Lint、类型、单测和生产构建，pnpm test:e2e 重新构建并在 127.0.0.1:4187 验证 Chromium，可用 SMOKE_PORT 换用空闲端口。构建产物位于应用 dist/。pnpm format 会写文件。提交前只修复并重新暂存已暂存文件。

项目知识见 [接入说明](docs/project-knowledge.md.tpl)。公开配置按 Vite 规则在应用目录加载，客户端变量不能包含秘密。当前无必填变量。首次运行前核对 .codex/basic-memory.json 的本地标识与实际仓库。采用 GitHub Actions 时将默认分支与工作流对齐，另验合并限制和平台安全。

模板与第三方材料见[来源及许可](../NOTICE.md)。项目业务代码的授权由权利人决定。

## 工程规范接入记录 STANDARDS_VERSION

依据 engineering-standards SKILL_VERSION。按本次实际结果更新下表，尚未执行的步骤保持未运行。

| 能力项 / 条款来源 | 规范等级 | 适用条件及项目事实 | 项目采用决定 | 完成条件 | 依据 / 待办 |
| --- | --- | --- | --- | --- | --- |
| 提交治理 / monorepo §hooks | 必选 | Git | 采用 | 暂存修复与非法消息拦截 | 验证部分暂存 |
| Vue / Vue 适配 §tools | 必选 | Vue 3 + Vite | 采用 | 静态检查、单测与生产冒烟 | 另验业务 |
| 样式 / 前端 §optional | 条件必选 | Vue 内嵌样式 | 采用 | 样式错误能拦截 | 复核新增语法 |
| 知识 / monorepo §knowledge | 必选 | 项目维护 | 采用 | 实际加载及检索复核 | 验证隔离 |

| 能力项 | 工具 | 接入状态 | 配置位置 / 版本 | 验证入口 | 执行状态与证据 | 遗留差距 / 负责人 / 复验条件 |
| --- | --- | --- | --- | --- | --- | --- |
| 提交治理 | Lefthook + commitlint | 待补齐 | lefthook.yml | 真实提交 | 未运行 | 安装并验证 |
| Vue | Vue 工具链 | 已配置 | package.json | pnpm check 和 pnpm test:e2e | 未运行 | 复验错误 |
| 样式 | Stylelint | 已配置 | stylelint.config.mjs | pnpm ci:lint | 未运行 | 复验错误 |
| 知识 | Basic Memory | 待补齐 | .codex/ | pnpm knowledge:doctor | 未运行 | 新会话验证 |
