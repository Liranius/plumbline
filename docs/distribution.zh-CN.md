# 安装、升级与恢复 Plumbline

[English](distribution.md) · [快速开始](quickstart.zh-CN.md) · [适用范围](scope.zh-CN.md)

日常使用主动调用 `$engineering-standards`。创建新工程还需要同级的 `basic-memory-setup`，两者一起安装。安装不会改写项目配置或启动知识服务。

<a id="install"></a>

## 先检查已有安装

只选一条路径。以下两种方式都安装到用户目录，可在多个项目中使用。

- **Codex** 用[内置安装器](#codex)。
- **其他受支持的助手**用 [Vercel Skills CLI](#vercel)。

在目标项目中，先让助手只读列出实际加载的 Skill 和路径。再查磁盘上的 `engineering-standards` 与 `basic-memory-setup`，包括未加载的副本。

- Codex 检查从当前目录到仓库根目录各级的 `.agents/skills`、用户的 `~/.agents/skills` 和 `$CODEX_HOME/skills`（通常为 `~/.codex/skills`）。
- Claude Code 检查项目的 `.claude/skills/` 和用户的 `~/.claude/skills/`。其他助手核对[助手标识和目录](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/agents.md)。一并核对自定义路径和共享目录。

解析链接，指向同一目录的多个链接只算一份。记录安装前的路径、来源、版本及本地改动。配套组件没有单独的版本声明，可将两份目录与同一可信提交的内容比对。无法读取目录时先停止。

| 找到什么 | 接下来怎么做 |
| --- | --- |
| 确认所有相关目录都没有这两项 | 按助手选择下方的首装入口 |
| 只有一组，同级、同一可信来源、符合目标版本且未修改 | [确认加载](#loaded)后复用，无需切换渠道。Vercel 首装委托发现已有副本时会要求助手报告并停止安装 |
| 缺一项、有独立副本、版本不符、有本地修改或来源不明 | 停止安装，列出路径、来源和差异，按[冲突与恢复](#recovery)处理 |

下面的 GitHub 示例从主分支安装。分支会变化，拿到的工程 Skill 可能与本文的候选版 1.1.6 不同。请记录实际来源、提交和安装位置。CLI 的版本号只固定安装工具。

<a id="codex"></a>

## Codex · 用内置安装器

确认 Codex 能使用 [`$skill-installer`](https://github.com/openai/skills/blob/main/skills/.system/skill-installer/SKILL.md)、Python 3 和 GitHub。把这段话发给 Codex，按提示确认所需的网络和目录访问。

> 请用 `$skill-installer` 安装 GitHub 上的 `Liranius/plumbline`。先只读检查项目级和用户级 Skill 目录及链接。已有任一项时报告路径、来源和版本，仅复用唯一、同级、同源、版本匹配且未修改的一组。冲突或无法核实时停止，不覆盖。仅当两项都不存在时，从同一提交一次安装 `skills/engineering-standards` 和 `skills/basic-memory-setup` 到用户级目录，核对两者同级。不要改项目。

内置安装器支持一次指定两个路径。要固定到已推送的提交，可要求它用同一个 `--ref`。它逐项复制，遇到已存在的目标目录会拒绝写入。第二项失败时，第一项可能已安装。先[恢复完整配套](#recovery)，不要直接重跑安装。

<a id="vercel"></a>

## 其他助手 · 用 Vercel Skills CLI

准备 Git、Node.js（可用 24.21.0）和 `npx`，核对[助手标识及搜索目录](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/agents.md)。无法确认当前助手标识或安装位置时先停止。

**需要固定提交时，跳过下方的默认分支委托。** Plumbline 使用 64 位十六进制的 SHA-256 提交号。Vercel Skills CLI 1.11.0 在解析 GitHub `tree/<提交号>/skills` 时只识别 40 位十六进制提交号。[本次复验](release-candidate.zh-CN.md#installation-116)中，CLI 把完整提交号当作分支名，安装失败。不要截短提交号。Codex 可用[内置安装器](#codex)为两项指定同一个完整 `--ref`，其他助手可用[可信源码或 ZIP](#controlled)。

**先检查，再安装。** Vercel Skills CLI 1.11.0 检测到 AI 代理时可能自动确认。即使没加 `-y`，重复 `add` 也可能直接覆盖本地修改。看到 `overwrites` 时安装可能已经在进行。请把完整委托发给助手，避免只复制命令。

> 请为当前助手安装 `engineering-standards` 和 `basic-memory-setup`。先确认助手标识，只读检查项目级、用户级和共享 Skill 目录及链接。已有任一项或无法核实时停止，报告路径、来源和版本，不覆盖、不更新。仅当两项都不存在时，用 Vercel Skills CLI（`npx skills@1.11.0`）的 `add` 从 `Liranius/plumbline/skills` 安装。用两个 `--skill` 分别指定这两项，`-a` 仅指定当前助手，使用 `-g --copy`。不要向 `skills add` 传入 `-y` 或 `--yes`。如出现覆盖提示，立即取消。核对两项同级、来自同一提交，不改项目。

### 在终端手动首装

仅当[安装前检查](#install)确认两项都不存在时，在交互式终端运行。以下以 Claude Code 为例。其他助手需先将安装和卸载命令中的 `claude-code` 换成对应标识。

```sh
npx skills@1.11.0 add Liranius/plumbline/skills --skill engineering-standards --skill basic-memory-setup -a claude-code -g --copy
```

核对来源为 `Liranius/plumbline` 的 `skills/` 目录，只选上面列出的两项。若仍提示覆盖，请取消并[复查副本](#recovery)。若询问是否安装 `find-skills`，选 **No**。仓库内的 `project-knowledge` 用于维护 Plumbline，无需一并安装。

`-g` 指定用户级，`--copy` 复制文件。Claude Code 默认放在 `~/.claude/skills/`。有些助手共用 `~/.agents/skills/`，改动可能影响其他助手。请按[下一节](#loaded)确认实际落盘和加载结果。更多参数见 [CLI 1.11.0 命令说明](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/commands.md)。

<a id="loaded"></a>

## 确认安装和加载

1. 重启 Codex，或刷新助手的 Skill 列表并新开会话。在目标项目中确认两个名称各出现一次。若文件已就位却未显示，核对实际搜索路径、信任设置和读取权限，先不要换渠道重装。若缺项或重名，先[排除冲突](#recovery)。
2. 请助手核对 [Git 和 Node.js 环境](scope.zh-CN.md#requirements)，再把下面这段话发给它。其他助手按名称选择工程 Skill。

> 请用 `$engineering-standards` 确认加载的是哪份 Plumbline，报告版本和安装位置。只预览在尚不存在的 `reader-preview` 目录创建 Vue 3 单包项目，告诉我目标路径、布局和预计文件数。不要创建目录、安装依赖或写文件。

确认来源和版本符合预期、助手实际完成了预览、目录仍未创建。预览能检查配套资源是否可读，构建和测试还要在生成后验证。若预览失败，请助手先说明缺少的资源或权限，避免直接覆盖安装。

[开始使用](quickstart.zh-CN.md#start) · [已有可信源码时免安装试用](quickstart.zh-CN.md#source)

<a id="recovery"></a>

## 安装失败、重名或版本不符

先暂停使用，逐项对照安装前的记录。即使安装命令返回失败，也要看两个目录的实际内容。

| 情况 | 恢复步骤 |
| --- | --- |
| 第二项冲突，第一项已写入 | 保留原有目录和本地文件。仅将确认由本次新增的第一项移到搜索路径外。重新[检查已有安装](#install)，确认缺项原因后再处理 |
| 安装前只找到一项，可能来自另一渠道 | 保留现有副本，不跨渠道补装。先查清来源和共享使用者。来源不明时停止。确认归属并获准后，备份现有项，按[原渠道](#upgrade)移出或卸载，再从同一提交重装两项 |
| 项目级和用户级出现独立副本，或两个渠道同时可见 | 先确认要保留的一组，备份另一组并核对共享使用者。经确认后按原渠道移出或卸载多余副本，避免拼用不同目录中的两项 |
| 版本不符、升级中断或本地文件被覆盖 | 有完整备份时，保留现场并从同一版本恢复两份原件，核对安装记录。仅需升级时走[原渠道升级](#upgrade)。没有可靠备份或来源不明时保留现状，先查清可恢复的内容 |

恢复后在新会话中[核对实际加载路径并运行预览](#loaded)。两个名称各出现一次、来源可信且配套可读后再继续。

<a id="upgrade"></a>

## 升级、卸载和切换渠道

先确认安装渠道、作用范围和来源，把两份完整目录连同本地新增文件备份到助手搜索路径之外，保存原版本和安装记录。检查是否有其他项目或助手共用目录。将定制规范、项目配置和知识保存在分发目录之外。升级 Skill 后，已有项目按需另行接入。

**Codex 原生安装**没有就地升级命令。确认归属后，将两份目录移出搜索路径。卸载到此为止。要升级，再按[原生安装](#codex)从同一目标提交重装两项。

**Vercel 用户级安装**可能在重复 `add` 或更新时覆盖本地修改。核对安装记录和实际文件，确认两项都来自本仓库，本地修改已备份，再按名称更新。该命令限定用户级和名称，可能涉及共享副本。若提示发现其他 Skill，跳过额外安装。

```sh
npx skills@1.11.0 update -g engineering-standards basic-memory-setup
```

要卸载上面的 Claude Code 用户级安装，核对卸载预览中的助手、范围和名称后再确认。

```sh
npx skills@1.11.0 remove engineering-standards basic-memory-setup -g -a claude-code
```

**切换渠道**时，先按原渠道卸载，再开新会话确认没有残留或重名，最后按新渠道首装。通过本仓库打包工具安装的副本，按[备份与恢复](verification.zh-CN.md#trial)核对原件。

升级中断时按[恢复步骤](#recovery)处理。每次升级或切换后都要[重新确认加载](#loaded)。

<a id="controlled"></a>

## 固定版本或离线安装

若团队通过可信源码或 ZIP 管理分发，请按[固定版本安装与备份恢复](verification.zh-CN.md#controlled)核对版本、来源和校验结果。再回到[确认加载](#loaded)。
