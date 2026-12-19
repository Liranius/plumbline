# Nx 编排

依据 monorepo 的任务编排与失败验收。Nx 按需采用。新建选择 nx 才加入 assets/nx，模板仅缓存 Web bundle。检查实际 project.json、package.json 的 nx、插件推导和 nx.json。Nx 项目可无包清单，不能用 workspace 成员数代替。

先沿 CI 与脚本检查 nx run、目标 options.command、cwd 和配置路径。单独核对不属于 pnpm 成员的测试项目，不为修正诊断而改变成员列表。

允许执行时用 pnpm exec nx show projects 与 nx show project <名称> --json 核实目标和依赖，先以 --skip-nx-cache 运行适用的全量任务。检查 cwd、inputs、outputs、dependsOn、根配置、锁文件、环境变量和共享包传递输入。新引入 Vite 模式、环境变量及自定义配置时立即更新缓存输入。不得缓存持续服务、修复、发布及需要当前状态的检查。

独立 E2E 目标优先在自身的 dependsOn 中追加实际应用的构建目标，保留已有依赖和调用参数。核实目标存在且无循环，尤其是测试项目不属于 pnpm 工作区时。仅修改根包装脚本无法保护直接调用的 Nx 目标。禁用测试缓存也不会更新旧产物。分别验证根入口和可独立调用的目标。

在隔离副本先构建再重复命中缓存，修改根配置和共享包，核对消费方重新构建及产物变化。恢复后复验。对子项目注入失败，检查过滤和根退出状态。混合仓保留 API、E2E、原有包装命令和生命周期。
