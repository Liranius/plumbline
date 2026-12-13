# Vue 前端适配

- 更新日期：2026-12-07。
- 文档修订：v1.17，固定 Oxlint + ESLint 分工及测试、样式和提交要求。
- [Plumbline 工程规范](../README.md) · Liranius · [CC BY 4.0](../LICENSE) · 2026-12-13 整理适用范围及引用，供复制的自有代码与配置示例另按 [MIT](../../LICENSE) 提供。

当前范围为 Vue + Vite + TypeScript Web 应用。先采用[前端通用规范](通用规范.md)与[Vite 适配](Vite适配.md)，再应用以下规则。多包迁移按目标仓库验收，参考 [Vue + Nx](https://github.com/Liranius/vue-nest-baseline/tree/e5d536e914efb2abe10fd72bb307f8bae3060eaf)。Nuxt / SSR 和组件库发布需单独验收。

<a id="tools"></a>

## 1. 工具分工

| 能力 | 已确定组合与责任 |
| --- | --- |
| Lint | Oxlint + ESLint；Oxlint 承担已启用且验证适用的规则，ESLint 补齐其余 Vue / TypeScript 检查，桥接关闭重复规则 |
| 格式 | Oxfmt，继承仓库格式策略 |
| 类型 | vue-tsc 覆盖组件脚本与模板；同一引用链的普通 TS 可一并检查 |
| 构建 | Vite 的 Vue 插件及应用配置 |
| 测试 | 必须使用 Vitest 与 Playwright，包含 Chromium 生产构建冒烟；组件环境按测试对象选择 |
| 样式 | 源码含 Stylelint 可覆盖的样式时必须启用，覆盖 CSS 与 Vue 样式等实际语法 |

不强制把同一构建引用链中的普通 TS 再拆成单独 tsc 命令。可以逐个检查子配置，也可使用完整根项目引用执行 `vue-tsc --build`；允许增量缓存，但必须验证实际覆盖范围。

选型状态与引入条件统一见[前端清单](工具链清单.md#frameworks)，本节定义配置与验收行为。

<a id="lint"></a>

## 2. Vue 静态检查配置

单项目参考采用 [vue-baseline](https://github.com/Liranius/vue-baseline/tree/b8564ebb949a4412e67cba5e643eb52c16c452e8)。其 ESLint flat config 使用 `withVueTs`、`vueTsConfigs.recommendedTypeChecked` 和 `eslint-plugin-vue` 推荐规则检查 TypeScript 与 Vue 单文件组件，组件脚本使用 `lang="ts"`。[ESLint 配置](https://github.com/Liranius/vue-baseline/blob/b8564ebb949a4412e67cba5e643eb52c16c452e8/eslint.config.ts)

沿用 Vue 官方辅助包 allowComponentTypeUnsafety 的默认行为：只对需要的组件操作文件放宽部分 no-unsafe-_，避免组件导入与 createApp 的类型误报。此项兼容处理已记录，不能声称每个文件都执行所有 no-unsafe-_。旧 v1.0 样板曾分别验证普通 TS 和 .vue 脚本的 no-floating-promises。当前项目对这两类文件及 vue-tsc 模板类型检查的验收见下文第 4 节。

eslint-config-prettier 仅作为关闭格式冲突规则的配置包，未安装或运行 Prettier；唯一格式化执行器仍是 Oxfmt。工具配置、测试及脚本均纳入 ESLint 的相应文件范围。

Vue 项目必须先用 Oxlint 执行配置中已启用且验证适用的规则，再由 ESLint 覆盖 Oxlint 当前不能胜任或未覆盖的检查。通过 eslint-plugin-oxlint 等桥接配置关闭 ESLint 中已由 Oxlint 实际承担的规则；允许同一文件经过两个工具，但应避免重复规则和冲突。桥接配置应与实际 Oxlint 配置及文件范围对应，不能把“工具支持”当作“项目已启用”。分别验证 Vue 框架与模板规则，以及普通 TS、.vue 中的 no-floating-promises 等类型感知规则没有遗漏。`vue-baseline` 已采用这一组合。

依据：[Vue ESLint 指南](https://eslint.vuejs.org/user-guide/)、[Vue TS 配置辅助包](https://github.com/vuejs/eslint-config-typescript)、[类型感知 Lint](https://typescript-eslint.io/getting-started/typed-linting/)。

<a id="integration"></a>

## 3. 已有接入与迁移边界

`vue-baseline` 的 pre-commit 按暂存文件筛选，执行顺序为 Oxlint → ESLint → Stylelint → Oxfmt，修复后重新暂存。Stylelint 覆盖 CSS 和 Vue 样式并排除生成物，纳入 lint 与 pre-commit；commitlint 覆盖本地及 PR 提交范围，由仓库级治理承接。目标项目按现行基线接入 Lefthook 与 commitlint，含可覆盖样式时必须接入 Stylelint；不能因历史样板未启用而省略。

UI 设计知识与项目知识分别核对作用域和维护方式。

迁入多包仓库时，由 Git 根目录统一管理 hook，复验 .vue 解析、类型、样式范围、工作目录和部分暂存行为。常规 pre-commit 仅检查暂存文件；首次接入的全量核查与独立 CI / 跨文件验证见[仓库规范](../monorepo/工程规范.md#hooks)。

<a id="acceptance"></a>

## 4. Vue 特定验收

除前端共同验收外，分别注入普通 TS 和 .vue 脚本中的未处理 Promise、Vue 框架或模板规则违规、模板未知属性，核对诊断工具、规则与文件位置；错误级别按项目策略返回失败。

验证 Oxlint 与 ESLint 桥接后重复规则被关闭、剩余规则与类型感知能力仍覆盖；任一必需检查失败须使 lint 组合入口失败。更新 Vue / TypeScript / Oxlint / ESLint 或桥接配置时，重新核对兼容范围、实际规则及文件覆盖和已有例外，不能机械复制历史版本或对所有文件全局放宽规则。
