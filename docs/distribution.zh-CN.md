# 安装、升级与恢复 Plumbline

[English](distribution.md) · [快速开始](quickstart.zh-CN.md) · [适用范围](scope.zh-CN.md)

日常使用主动调用 `$engineering-standards`。创建新工程还需要同级的 `basic-memory-setup`，两者一起安装。安装不会改写项目配置或启动知识服务。

<a id="install"></a>

## 先检查已有安装

只选一条路径。以下两种方式都安装到用户目录，可在多个项目中使用。

- **Codex** 用[内置安装器](#codex)。
- **其他受支持的助手**用 [Vercel Skills CLI](#vercel)。

先在目标项目中查看助手已加载的 Skill 和实际路径。检查项目级和用户级目录里的 `engineering-standards` 和 `basic-memory-setup`。Codex 要看当前目录至仓库根目录各级的 `.agents/skills`、用户的 `~/.agents/skills` 和 `$CODEX_HOME/skills`（通常为 `~/.codex/skills`）。其他助手还要核对[各自的目录](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/agents.md)。解析符号链接，区分指向同一目录的链接和独立副本。

| 找到什么 | 接下来怎么做 |
| --- | --- |
| 两项都没有 | 按助手选择下方的首装入口 |
| 只有一组，同级、同一可信来源、符合目标版本且未修改 | [确认加载](#loaded)后复用，已有其他渠道的正常安装也可以保留 |
| 缺一项、有独立副本、版本不符、有本地修改或来源不明 | 先停下，列出路径、来源和差异，按[升级或迁移](#upgrade)处理。无法核实归属时保留原件 |

下面的 GitHub 示例从主分支安装。分支会变化，拿到的工程 Skill 可能与本文的候选版 1.1.5 不同。请记录实际来源、提交和安装位置。CLI 的版本号只固定安装工具。

<a id="codex"></a>

## Codex · 用内置安装器

确认 Codex 能使用 [`$skill-installer`](https://github.com/openai/skills/blob/main/skills/.system/skill-installer/SKILL.md)、Python 3 和 GitHub。把这段话发给 Codex，按提示确认所需的网络和目录访问。

> 请用 `$skill-installer` 安装 GitHub 上的 `Liranius/plumbline`。先检查项目和用户级 Skill 目录。若已有同名项，列出路径和版本，仅复用来源一致、未经修改且配套的唯一一组，其余情况停下说明。两项都没有时，从同一提交一次安装 `skills/engineering-standards` 和 `skills/basic-memory-setup` 到用户级 Skill 目录，核对两者同级。不要改项目。

内置安装器支持一次指定两个路径。要固定到已推送的提交，可要求它用同一个 `--ref`。它逐项复制，遇到已存在的目标目录会拒绝写入。第二项失败时，第一项可能已安装。先[核对两项](#loaded)，缺项时按[恢复步骤](#upgrade)处理。

<a id="vercel"></a>

## 其他助手 · 用 Vercel Skills CLI

准备 Git、Node.js（可用 24.21.0）和 `npx`。以下以 Claude Code 为例。使用其他助手时，把安装和卸载命令中的 `claude-code` 换成[支持列表中的标识](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/agents.md)。若助手不在列表中，先确认其 Skill 格式和搜索路径。

```sh
npx skills@1.11.0 add Liranius/plumbline/skills --skill engineering-standards --skill basic-memory-setup -a claude-code -g --copy
```

在交互式终端运行。核对来源为 `Liranius/plumbline` 的 `skills/` 目录，只选上面列出的两项。若提示覆盖，请取消并检查旧副本。若询问是否安装 `find-skills`，选 **No**。仓库内的 `project-knowledge` 用于维护 Plumbline，无需一并安装。

`-g` 指定用户级，`--copy` 复制文件。Claude Code 默认放在 `~/.claude/skills/`。有些助手共用 `~/.agents/skills/`，改动可能影响其他助手。请按[下一节](#loaded)确认实际落盘和加载结果。更多参数见 [CLI 1.11.0 命令说明](https://github.com/vercel-labs/skills/blob/v1.11.0/docs/commands.md)。

<a id="loaded"></a>

## 确认安装和加载

1. 重启 Codex，或刷新助手的 Skill 列表并新开会话。在目标项目中确认两个名称各出现一次。若缺项或重名，先让助手核对实际路径、项目的信任设置和读取权限。
2. 请助手核对 [Git 和 Node.js 环境](scope.zh-CN.md#requirements)，再把下面这段话发给它。其他助手按名称选择工程 Skill。

> 请用 `$engineering-standards` 确认加载的是哪份 Plumbline，报告版本和安装位置。只预览在尚不存在的 `reader-preview` 目录创建 Vue 3 单包项目，告诉我目标路径、布局和预计文件数。不要创建目录、安装依赖或写文件。

确认来源和版本符合预期、助手实际完成了预览、目录仍未创建。预览能检查配套资源是否可读，构建和测试还要在生成后验证。若预览失败，请助手先说明缺少的资源或权限，避免直接覆盖安装。

[开始使用](quickstart.zh-CN.md#start) · [已有可信源码时免安装试用](quickstart.zh-CN.md#source)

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

**中途失败**时，检查两项实际状态，暂停使用不完整或混搭的版本。只移出确认来自本次操作的新增副本。升级前有备份时，恢复同一版本的两份原件，核对渠道记录。每次安装、升级或恢复后都要[重新确认加载](#loaded)。

<a id="controlled"></a>

## 固定版本或离线安装

若团队通过可信源码或 ZIP 管理分发，请按[固定版本安装与备份恢复](verification.zh-CN.md#controlled)核对版本、来源和校验结果。再回到[确认加载](#loaded)。
