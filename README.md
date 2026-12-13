<p align="center">
  <img src="docs/assets/cover.svg" alt="Magpie UI Engineering Skills" width="100%">
</p>

# Magpie UI Engineering Skills

**给 Codex、Claude Code 和 OpenCode 的 UI 工程技能包。** 面向管理台、SaaS 和桌面应用：弹窗快速开关时从当前画面接着走，异步操作失败不清空草稿，按 Esc 关闭后焦点回到触发按钮。

[![License: MIT](https://img.shields.io/badge/License-MIT-2d7468)](LICENSE)
[中文](README.md) · [English](README.en.md) · [看动效](#动效演示) · [快速安装](#快速安装) · [验证状态](docs/STATUS.md)

从 Magpie 的界面实现提炼可迁移的方法。每个专项技能都区分**源码事实、工程推论、独立改进**，附固定提交引用、原创示例和可复跑的浏览器检查。

## 动效演示

<p align="center">
  <img src="docs/assets/motion-demo.gif" alt="面板在动画途中反向时，从当前位置继续而不是跳回初态" width="704">
</p>

[打开可反转面板](skills/magpie-motion/examples/reversible-panel.html) · [看键盘可操作的分配预览](skills/magpie-layout/examples/policy-preview.html) · [更多示例](docs/DEMO.md)

下载仓库后直接打开本地 HTML；看演示不需要安装工具、API 或模型。

## 快速安装

已拿到 ZIP？看[离线安装手册](docs/OFFLINE.md)，解压后直接安装到项目。

| 你在用什么 | 选一条安装路径 |
|---|---|
| Codex / OpenCode / 多个 Agent | 在目标项目里运行下方命令，可指定宿主与技能。也可用[离线安装器](docs/INSTALL.md#本地先预览再写入)。 |
| Claude Code | 用[仓库市场入口](docs/INSTALL.md#claude-code仓库市场入口)，或用上面的跨工具安装方式，选其一。 |
| Magpie 管理多个 Agent | [导入 Library 后按项目分发](docs/INSTALL.md#magpie一次导入分发给多个工具)。 |

在**要做 UI 的项目根目录**执行（Node.js 22.20+）。第一条只列出七个技能；第二条执行安装；在安装提示中选择项目级范围，不必改全局配置。

```sh
npx skills add Lroumian/Magpie-UI-Engineering-Skills --list
npx skills add Lroumian/Magpie-UI-Engineering-Skills
```

无法访问仓库时，先用已有 GitHub 权限克隆，再把命令里的仓库名换成本地目录；也可以直接走[离线安装](docs/INSTALL.md#本地先预览再写入)。使用统一入口时，把需要的子技能一并安装。只需要 **Motion** 的话，可选 `--skill magpie-motion -a codex`，使用时直接叫这个技能。

## 第一次使用

先拿项目里一个现有弹窗试手。把这句发给编码助手：

> 用 magpie-motion 评审当前设置弹窗，先不改代码。检查快速关开时会不会闪回、系统开启减动效后能不能正常用、按 Esc 后焦点有没有回到打开按钮。给出复现步骤、对应文件和最小改动建议。没找到 Skill 就直接说。

## 技能地图

| Skill | 什么时候打开 |
|---|---|
| [Engineering](skills/magpie-ui-engineering/SKILL.md) | 需求涉及多块 UI，不确定先用哪个技能 |
| [Motion](skills/magpie-motion/SKILL.md) | 做弹窗开合、切换、动效打断和减动效 |
| [Interaction](skills/magpie-interaction/SKILL.md) | 做菜单、焦点、快捷键、拖拽和反馈 |
| [Design System](skills/magpie-design-system/SKILL.md) | 做语义色、视觉层级、主题和图标降级 |
| [Components](skills/magpie-components/SKILL.md) | 做异步表单、编辑器、表格和菜单 |
| [Layout](skills/magpie-layout/SKILL.md) | 做桌面分栏、窄屏适配和工具栏收纳 |
| [UI Review](skills/magpie-ui-review/SKILL.md) | 把 UI 评审变成可复跑的验收 |

## 证据与验证

- **浏览器：** Chromium 和 WebKit 各通过 50 项回归。范围和复跑命令见[浏览器测试](docs/BROWSER-TESTS.md)。
- **真实应用：** [Nexus Docs 的策略切换](benchmarks/NEXUS-FLOW-AB.md)和 [TodoMVC 的键盘编辑](benchmarks/TODOMVC-TRANSFER.md)已有独立验证，不能拿它当模型提升证据。
- **宿主：** Linux 隔离环境验证了 Codex、Claude Code、OpenCode 能识别七项技能；自动选用、强模型产出、Windows 原生和真实读屏仍待验证。详见[完成度](docs/STATUS.md)。

[源码覆盖](docs/COVERAGE.md) · [上下文预算](docs/CONTEXT-BUDGET.md) · [对照协议](benchmarks/PROTOCOL.md) · [版本记录](CHANGELOG.md)

## 许可证与致谢

本仓库原创内容按 [MIT License](LICENSE) 发布。灵感与源码证据来自 [yetone/magpie](https://github.com/yetone/magpie)。本项目独立维护，不是 Magpie 官方项目；上游材料的权利和许可保持不变，详见[来源与致谢](NOTICE.md)。
