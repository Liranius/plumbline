# 首版候选

[English](release-candidate.md) · [适用范围](scope.zh-CN.md) · [验收示例](acceptance.zh-CN.md) · [分发与恢复](distribution.zh-CN.md)

2026-12-15 · 首版候选。产品版本和发布渠道尚未确定。源码应保留校验器、两份审定快照、样例、指南及[许可清单](../THIRD_PARTY_NOTICES.md)。单独的 Skill 安装包包含 69 个文件和一份清单。Skill 版本 1.1.2 与规范修订 v1.18 分别标识对应组件。

**plumbline-skills-1.1.2.zip** · SHA-256 `d2cf33db32c563835ae262ce96462bb7d27104636dd1f0ae9448a5056ad90fed`

1.1.2 修正了两套 Skill 及生成工程的[来源链接](../THIRD_PARTY_NOTICES.md)，保留原始提交记录。诊断与知识脚本统一解析 Windows 长短路径，使同一工作树共用知识绑定。知识命令也能通过符号链接启动。显式传入的子目录仍然限制诊断范围。七份规范和许可范围未变。ZIP 固定顺序和元数据，使用无压缩存储。请与可信来源的摘要比对，校验器还会检查清单与文件内容。

## 复跑验收

在两套系统上分别准备候选源码的全新克隆，目录内不应有已安装的项目依赖。按[环境要求](scope.zh-CN.md)准备工具，在根目录执行。Ubuntu 上将 `python` 换成 `python3`。开始和结束的 Git 状态都应为空。任何非预期失败都要停下排查，尤其不能在快照不符时直接刷新快照。

```sh
git status --porcelain
python -B -X utf8 scripts/bundle/bundle.py check
python -B -X utf8 scripts/bundle/bundle.py build
python -B -X utf8 scripts/bundle/bundle.py verify
python -B -X utf8 -m unittest discover -s scripts/bundle -v
node --test verification/dual-suite.test.mjs verification/existing.test.mjs verification/new-projects.test.mjs
node verification/dual-suite.mjs --install-browser
node verification/existing.mjs
node verification/new-projects.mjs
git status --porcelain
```

已有 pnpm 元数据、依赖包和 Chromium 时，可按[验收示例](acceptance.zh-CN.md)切换为离线命令。[工作流](../.github/workflows/engineering-standards.yml)在两个平台上检查快照、打包并运行测试，手动触发时再跑三条浏览器复验命令。

## 验收依据与维护入口

已公开的 `1c253db` 通过[常规 CI](https://github.com/Liranius/plumbline/actions/runs/49254593502)和[手动浏览器验收](https://github.com/Liranius/plumbline/actions/runs/49254624116)。两个平台各通过 30 项 Python 和 28 项 Node 测试。手动验收在 [Windows](https://github.com/Liranius/plumbline/actions/runs/49254624116/job/151533097623) 和 [Ubuntu 24.04](https://github.com/Liranius/plumbline/actions/runs/49254624116/job/151533097569) 上都完成双套件、三种存量工程和三种新工程的复验，存量第二遍均为零改动，检出保持干净，ZIP 摘要与上方一致。此记录仅对应该提交。新版指南新增了从相邻仓库运行检查的测试，发布时需核对拟发布提交的两次运行。

本仓库是已迁入的[规范](../standards/README.md)、[条款映射](standards-map.md)、[两套 Skill 与模板](../skills/)、[打包工具](../scripts/bundle/)和[验收脚本](../verification/)的维护入口。只在这里维护这些公开实现，历史实验保留各自的版本引用。参考工程独立维护。首次使用指南、验证器和内置样例随源码分发。

## 发布前复核

2026-12-14 匿名核对了 18 个固定来源地址、4 个工作流 Action 版本及[规范署名地址](https://github.com/Liranius/plumbline/tree/main/standards)。两处 Vue 历史链接原来返回 404。替换后均可公开读取。知识示例的完整文件树相同，来源声明的措辞有变，三份 schema 和许可文件相同。

`333f03d` 的[常规 CI](https://github.com/Liranius/plumbline/actions/runs/49249885516)和[手动验收](https://github.com/Liranius/plumbline/actions/runs/49249931168)在 Windows 上暴露了测试路径问题。安装器展开临时目录的短路径，测试仍按原路径匹配，导致三次故障注入都未触发。用 Windows 短路径复现后，已统一测试路径并确认中途替换失败和安装后校验失败都会还原原件。验收当前提交时，应在[工作流记录](https://github.com/Liranius/plumbline/actions/workflows/engineering-standards.yml)中核对提交号、触发方式和两个平台的实际步骤。

同一提交的 Ubuntu 24.04 作业通过常规检查及三项浏览器验收。1.1.2 增加路径别名和来源声明回归。另从 1.1.1 升级两套带本地改动的 Skill，验证重装无改动、恢复后文件内容一致，并核对三种新工程的声明。

## 1.1.1 本地验收记录

取相同源码树，分别建立无远端的 Git 克隆，无需个人 Skill 目录或研究仓库。两端都用 Node.js 24.21.0 和 pnpm 12.4.2。干净检出允许复用依赖缓存。

| 环境 | 本地结果 |
| --- | --- |
| Windows 11、Git 2.51.0、Python 3.14.5 | 通过。使用 pnpm 缓存和已有 Chromium |
| WSL2 Ubuntu 22.04、Git 2.34.1、Python 3.10.12 | 通过。使用 Linux 文件系统、原生工具和 Chromium，允许访问包源并复用缓存 |

两端均先核对七份规范和 69 个 Skill 文件，整包摘要一致，**各通过 28 项 Python 测试和 28 项 Node 测试**。两份检出最终均干净，源文件哈希不变。本地克隆的文件树与 `333f03d` 一致。[四项新增对照](acceptance.zh-CN.md)分别验证类型任务调用关系、规则降级为警告、后续关闭规则，以及逐条 CI 调用的独占限制。

| 场景 | 两端实测结果 |
| --- | --- |
| 双套件 | 四项新增对照通过。键盘用例修复前漏掉三项检查，修复后类型检查、单文件与根 lint、Playwright 均拦截目标故障。生产交互通过，恢复后的 25 个文件哈希一致 |
| 存量单包、工作区、Nx | 每种布局首遍改 4 处、第二遍改 0 处。索引、状态、HEAD 和源码哈希一致。两遍都执行了独立 Nx 目标及后端任务 |
| 新建单包、工作区、Nx | 冻结安装、根检查、反例恢复、真实提交钩子、Chromium 和历史改写复核均通过。Nx 缓存失效验证通过，三份锁文件的摘要前缀与[前次记录](new-projects.zh-CN.md)一致 |
| 无 `.git` 的源码归档 | 重装显示两套 Skill 均未改变，六份双语摘要一致。用安装后的生成器预览并创建三种布局，独立校验器配合可信快照也能安装 ZIP |

在 Windows 上另行选装固定上游副本，逐一核对三种布局各 20 个文件，含五份许可。这些可选文件不进入默认 ZIP。

[许可测试](../scripts/bundle/test_bundle.py)核对 MIT 副本、CC BY 4.0 署名以及 AGPL 派生 schema 从源码、ZIP、安装目录到各生成布局的来源和声明。[指南测试](../scripts/bundle/test_guides.py)核对双语命令、诊断摘录与本地链接。真实 Basic Memory 服务与 Codex 会话另见[此前的 Windows 证据](new-projects.zh-CN.md)。

## 发布前待确认

- **新版指南的真人独立操作待验。** 旧版曾在协助下完成，分步阅读案例也不能代替独立操作。给未参与开发、没看过答案的开发者同批源码和[快速开始](quickstart.zh-CN.md#walkthrough)。只按指南操作，记录能否选出入口、解释风险、复现修复和判断原样例状态。保留首次卡点和提示次数。
- 决定产品版本、标签、正式地址和发布渠道。从选定提交重新生成源码归档与校验清单。核对固定引用和署名地址是否对外可读，复核新增材料的许可，确定源码、ZIP 与摘要的可信分发方式。
- 针对拟发布提交，在托管 Windows 和 Ubuntu 24.04 上运行工作流及手动浏览器验收。另验无缓存下载和拟采用的合并限制。本地 WSL 结果只覆盖 Ubuntu 22.04。
- 确认可选集成的对外承诺。Linux 真实服务读回、宿主信任与自动发现、自动收录和长期召回尚未验证。知识来源变动只触发复核候选，实际决定由维护者确认。
