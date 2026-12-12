# 安装与验证

先选一个安装路径，不需要给同一宿主重复装两次。项目级落盘优先；在你希望生效的那个项目内确认技能列表，别改全局设置来掩盖路径错误。

没有 GitHub 网络或凭据时，直接用[离线 ZIP 手册](OFFLINE.md)从解压目录安装，不必重新克隆。

## 跨工具：使用 skills CLI

在目标项目目录运行：

```sh
npx skills add Lroumian/Magpie-UI-Engineering-Skills --list
npx skills add Lroumian/Magpie-UI-Engineering-Skills
```

第一条只列出包内容；第二条执行安装，CLI 可能根据运行环境默认选择宿主。只想装 Motion 给 Codex，可用 `--skill magpie-motion -a codex`。需要仓库权限时，用已有 Git 凭据，或把来源换成可访问的本地克隆目录。不要用可能公开的 URL 参数传任何令牌。使用该工具的团队可检查生成的项目锁文件并评估是否提交它，便于复现；独立 Python 路径不生成第三方锁文件。

## 本地：先预览，再写入

以下命令在 **Skills 仓库根目录**运行，目标是另外一个你想安装的项目。Windows 上示例：

```powershell
python scripts/install.py codex --project "D:\Work\MyApp"
python scripts/install.py codex --project "D:\Work\MyApp" --apply
```

| 参数 | 项目内目录 | 何时用 |
|---|---|---|
| `codex` | `.agents/skills/` | Codex |
| `claude` | `.claude/skills/` | Claude Code |
| `opencode` | `.opencode/skills/` | OpenCode |
| `shared` | `.agents/skills/` | 多个明确支持共享目录的宿主 |

默认只预览；`--apply` 也不会覆盖有变化的同名目录。重复安装相同内容会跳过。已有旧包时，用 [离线升级预览](OFFLINE.md#已经装过旧版先检查差异) 区分版本变化与本地修改；没有旧包或遇到冲突，保留原目录，另装副本再比较。只升级一项且预览为 `package-only` 时，可按[备份升级步骤](OFFLINE.md#只升级一项未修改的技能)执行，不与普通 `--apply` 混用。需要恢复旧版时先[检查当前改动和备份](OFFLINE.md#恢复前先检查备份)。脚本不执行技能示例，不改全局配置，不联网。

OpenCode 另有[实际调用 Motion 的复跑记录](../benchmarks/OPENCODE-TOOL-CALL.md)。这与目录发现是两项测试；不代表没有点名时也会选择相同技能。

## Claude Code：仓库市场入口

Claude Code 2.1.275+ 可用一条命令：

```text
/plugin install magpie-ui-engineering --marketplace Lroumian/Magpie-UI-Engineering-Skills
```

需要分步时，使用随仓库提供的市场清单：

```text
/plugin marketplace add Lroumian/Magpie-UI-Engineering-Skills
/plugin install magpie-ui-engineering@lroumian-ui-skills
```

这是自维护市场，不是 Anthropic 官方上架。已用 Claude Code 2.1.337 在隔离配置验证本地市场安装及 7 个技能的组件清单。远程私有仓库权限取决于你现有的 GitHub 凭据；遇到限制可切回本地来源。

## Magpie：一次导入，分发给多个工具

只选一种安装路径。若已经用本地安装器写入目标项目，先不要再让 Magpie 接管同名技能。

先克隆技能仓库，替换两个示例路径。用 Magpie CLI 一次导入整套包，然后只对一个项目启用；不会因导入就自动给全局 Agent 安装：

```powershell
magpie library plugin import "D:\Tools\Magpie-UI-Engineering-Skills" magpie-ui-engineering agents=none
magpie library project add "D:\Work\MyApp"
magpie library project plugin on "D:\Work\MyApp" magpie-ui-engineering agents=codex
```

需要管理或停用时，参照 `magpie library project help`。治理方式不同的项目（例如已自行安装同名技能）请先用 list 检查。只要单个技能，可以在 **Library → Skills** 从 `skills/` 下选择那个子目录导入。用统一入口时一并安装需要的子技能。

v0.2.2 在 Linux 隔离配置实测 Magpie 0.1.6110 导入并分发全部 7 个目录，检查了配套示例，Codex App Server 在该项目再次发现同一组 7 个技能。未测试 Windows 站点的实际分发及模型自动选用。复验：`python tests/magpie_bridge.py --magpie /path/to/magpie --codex /path/to/codex`。

**当前实测（v0.2.52）。** Linux 上用 [Magpie CLI 0.1.6216](https://github.com/yetone/magpie/releases/tag/v0.1.6216) 和 Codex CLI 0.172.0-alpha.2 在两个临时项目验证：导入时不全局分发；只启用目标项目，七个技能连同示例与参考文件逐字节一致；同一 Codex App Server 在目标发现 7 项、相邻项目 0 项。运行 `magpie library project plugin off <项目路径> magpie-ui-engineering` 后，两边都是 0 项，目标项目原有的其他技能仍在。向同一个共享目录读取的其他 Agent 可能也能发现这些文件，指定 Codex 不等于独占该目录；不要把项目隔离当成宿主访问控制。

**新 GUI 的安装位置。** [上游 GUI 回归](https://github.com/yetone/magpie/blob/77d425a03249e20c85d7b432c28c201b4d1071f0/internal/gui/tests/project-skills-install.test.cjs#L116-L135) 验证可在 Library → Skills 安装原生技能时改选已登记的项目，再选择该项目支持的 Agent；[后端用例](https://github.com/yetone/magpie/blob/77d425a03249e20c85d7b432c28c201b4d1071f0/internal/library/project_install_test.go#L13-L38) 验证不给用户级安装，并保留项目原有 Agent 选项。这是源码复核，不是实测 GUI 或 Windows；整套安装优先用上面的已复验命令。

### Magpie Skill Router：先区分全局与项目

[Magpie 上游实现 @ 3e5d6c0](https://github.com/yetone/magpie/blob/3e5d6c017baca9132da41f349a7cca3a47e0c835/docs/subsystems/skill-router.md) 默认关闭 Skill Router。它面向 Library 给 Agent 的技能；不是本仓库 `magpie-ui-engineering` 统一入口，也不等于让模型自动选对技能。

在 Linux 临时配置中，使用 [Magpie CLI 0.1.6343](https://github.com/yetone/magpie/releases/tag/v0.1.6343) 与 Codex CLI 0.172.0-alpha.2 实测：

- **全局分发给 Codex**：不开 Router 时是七个直接入口。打开后 Codex 的目录仍列七个同名手动入口，另有一个 `magpie-skills`。七个手动入口都指向原正文，Magpie 生成的配置将它们标成不允许隐式调用；这不是七个技能被删掉。可以单独把 Motion 设为直连，其余六个继续走 Router。关闭 Router 后七个恢复成原入口，原有无关技能不变。
- **只分发给一个项目**：即使打开 Router，目标项目仍被 Codex 发现七个直接入口，相邻项目发现零个。要控范围，仍优先用上面的项目安装；不要刻意做全局安装只为打开 Router。
- **上下文成本**：七项直接入口的描述总长度是 1097 UTF-16 单位，路由器主描述 825。未捕获模型实际请求，没有据此估算 token、费用、自动选用或手动选择后是否成功加载；其他宿主和 Windows GUI 也未在本轮验证。

验证脚本 [`tests/magpie_router_probe.py`](../tests/magpie_router_probe.py) 使用新建的两个临时配置，不读现有登录态，只向 Codex App Server 请求目录，不发送模型任务。需要已验证会阻断 IPv4/IPv6 socket 的 Python 执行包装器：

```sh
python tests/magpie_router_probe.py --magpie /path/to/magpie --codex /path/to/codex --offline-wrapper /path/to/no-net.py
```

#### OpenCode 与 Codex 不一样

同一 Magpie 版本配 [OpenCode 1.19.6](https://github.com/anomalyco/opencode/releases/tag/v1.19.6) 断网复验，以实际 `opencode debug skill` 为准：

| 配置 | OpenCode 发现的本包入口 |
|---|---|
| 全局直连，Router 关 | 七项 |
| 全局 Router 开 | 只有 `magpie-skills`；七份正文仍在其索引指向的目录 |
| Router 开，只把 Motion 设为直连 | `magpie-skills` + `magpie-motion`；其余六份仍走 Router |
| 关闭 Router | 恢复七项，无关 Skill 不变 |

OpenCode 的[技能工具按目录中的名字解析](https://github.com/anomalyco/opencode/blob/f4e363c8295fa90a03dddc451882fffe8fbce357/packages/opencode/src/tool/skill.ts#L19-L31)。如果想让 OpenCode 直接按名加载 Motion，可在已做全局分发的前提下，用 `magpie library skill router magpie-motion direct`；它不改变其他六项。仅有 Router 总入口时，模型仍可先读索引再读正文，但不是按原名直接走原生 Skill 入口。本轮没调用模型。

**只给 OpenCode 一个项目用**，直接用本仓的 `python scripts/install.py opencode --project <项目路径> --apply`：目标目录发现七项，相邻目录零项。Magpie 0.1.6343 的 `library project plugin on … agents=opencode` 在实测中拒绝该 Agent；别因这个报错改成全局。

**Codex 和 OpenCode 共用一个项目**，可以沿用本节开头的 Magpie `agents=codex` 装进共享的 `.agents/skills`。OpenCode 1.19.6 也发现了同一份七项；用 Magpie 停用后归零。这是共享路径，不是 OpenCode 专属目录，不要再用 OpenCode 安装器写第二份。复跑上方脚本时加 `--opencode /path/to/opencode`。

## Magpie：给另一个项目套用同一配置

仓库提供 [仅包含本套技能的项目模板](../examples/magpie-project-codex.json)。在 **Skills 仓库根目录**运行，替换目标路径。如果同一 Magpie Library 已导入这个包，跳过第一条。引号不可省，路径可以有空格。

```powershell
magpie library plugin import "." magpie-ui-engineering agents=none
magpie library project apply "examples/magpie-project-codex.json" "D:\Work\AnotherApp"
```

模板不包含技能文件；在新电脑的 Magpie 库未导入时，应用会报 `plugin magpie-ui-engineering: not in this library` 并返回 1。先导入，再应用即可。v0.2.53 在隔离 Linux 配置实测了缺包、重新应用两次、保留原有技能，以及 Codex 只在目标项目发现七项。

已有配置可以用 `magpie library project export <原项目> <文件>` 备份；原样导出包含源项目绝对路径，还可能包含项目内的说明或其他配置定义。对外分享优先用上面的窄范围模板，别直接发原始导出。应用是追加式操作，不是覆盖安装或失败后整批回滚。相关行为可对照 [Magpie 导出结构与执行路径](https://github.com/yetone/magpie/blob/2815c81dd6c7d1da2d1a1292aa05bc656ea2351c/internal/library/project_export.go#L231-L274)。

## 第一次验证

先确认选的是项目级目录，再让宿主重新发现技能。可以用 [README 的首轮提示词](../README.md#第一次使用)让 Agent 说清它实际加载了哪个技能，之后再改 UI。只想看效果，直接打开[离线原型](DEMO.md)，它和安装/模型调用无关。

## 开发者复验

```sh
python tests/check_pack.py
python tests/install_test.py
python tests/offline_pack_test.py
python tests/check_quickstart.py
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

可用 `MAGPIE_SOURCE` 指向上游 Git 工作区附带验证源码行号，可用 `CHROMIUM_PATH` 指向已有 Chromium。更深的独立回归见技能中的 tests/examples。

### 当前引导复验

v0.2.23 用 Skills CLI 1.10.1 和本地源在空项目中验证 `--list` 发现七项且没有落盘。独立安装器在隔离目录先预览、再写入，随后 Codex CLI 0.172.0-alpha.2 的 `skills/list` 重新发现全部七项。没有调用模型，也没有用当前验证替代下面的历史宿主结果。

### 实测升级备份不重复加载

```sh
python tests/codex_upgrade_discovery.py --codex codex
```

v0.2.73 在 Linux 隔离用户配置中用 Codex CLI 0.172.0-alpha.2 的 `skills/list` 检查升级前后：目标项目精确列出 7 个活动路径，隔壁项目 0 个。临时移开已升级技能会少 1 个，把旧版副本放回正常位置又会被发现。对照能区分「备份没有被扫描」和「同名条目可能被合并」。默认围绕临时测试包运行；也可用 `--baseline` 指向更旧解压包并通过 `--skill` 选一个有内容差异的技能。它不占用用户项目、不会执行旧包脚本、不调用模型，仅验证 Codex 发现。

```sh
python tests/opencode_upgrade_discovery.py --opencode opencode
```

v0.2.74 用 OpenCode 1.19.6 的 `debug skill` 复跑相同场景。正常升级后，七个活动路径仍在 `.opencode/skills`；保存在同级备份目录的旧版不会加入列表，即使当前版被移开也不会自动接替。对照组把备份副本放回活动路径才恢复七项，相邻项目始终没有本套技能。参数同样支持 `--baseline` 和 `--skill`。文档中的[项目技能路径](https://opencode.ai/docs/skills/)是入口；实测范围仅为这个版本的 Linux 本地发现，不代表 Agent 已调用、Windows 实测或其他宿主的升级行为。

```sh
python tests/claude_upgrade_discovery.py --claude claude
```

v0.2.75 用 Claude Code 2.1.337 的本地初始化输出检查 [`.claude/skills` 项目技能](https://code.claude.com/docs/en/skills)。升级后仍显示七个项目条目；临时移走活动版后只剩六个，复制备份到活动路径才恢复七个。相邻项目始终没有本套技能。该诊断检查命令名称和项目来源，不检查绝对路径，不发送提示词或登录，测试的是项目目录安装，不是插件市场升级。

### v0.2 验证边界

- Codex CLI 0.172.0-alpha.2：用干净项目和临时配置，通过 App Server 的 `skills/list` 确认 7 个技能均被发现，未调用模型。
- Vercel Skills CLI：本地源 `--list` 识别 7 个技能；指定 OpenCode 只安装 Motion，核对落盘与配套资源。另外用 OpenCode 1.19.6 的 `debug skill` 在隔离项目确认本体发现全部 7 个技能。
- Claude Code 2.1.337：通过本地市场安装，`plugin details` 列出 7 个技能，无额外 hooks、MCP 或 subagents。
- 独立安装器：验证预览不写入、重复安装、冲突保护；未改用户原有工作区。
- 分开记录文件落盘、宿主发现、AI 选对技能、AI 生成质量。前两项通过不代表后两项通过。要验收实际加载的专项技能，用 [加载记录验收](SKILL-TRACE.md)，不要提交原始会话日志。

参考：[Vercel Skills CLI](https://github.com/vercel-labs/skills) 的选择安装、预览与锁文件，[Superpowers](https://github.com/obra/superpowers#installation) 的分宿主安装说明，[Anthropic Skills](https://github.com/anthropics/skills) 的原生市场组织，以及 [Codex](https://learn.chatgpt.com/docs/build-skills)、[Claude Code](https://code.claude.com/docs/en/skills)、[OpenCode](https://opencode.ai/docs/skills/)、[Magpie](https://usemagpie.ai/docs/library) 的安装文档。借鉴分发和文档结构，不复制任何规范或素材。
