<p align="center">
  <img src="docs/assets/cover.svg" alt="Magpie UI Engineering Skills: motion, interactions, and design systems backed by source evidence" width="100%">
</p>

# Magpie UI Engineering Skills

**把 Magpie 好用的地方做成可以复用的工程技能。** 连续开合时从当前帧接着走、异步保存失败不丢输入、键盘关窗后回到原位。适用于管理台、SaaS、桌面应用和 Web，不是 Magpie 的主题复刻。

[试一下](#动效演示) · [快速安装](#快速安装) · [第一次使用](#第一次使用) · [技能地图](#技能地图) · [版本记录](CHANGELOG.md) · [当前完成度](docs/STATUS.md)

## 快速安装

已拿到 ZIP？看[离线安装手册](docs/OFFLINE.md)，解压后直接安装到项目。

| 你在用什么 | 选一条安装路径 |
|---|---|
| Codex / OpenCode / 多个 Agent | 在目标项目里运行下方命令，可指定宿主与技能。也可用[离线安装器](docs/INSTALL.md#本地先预览再写入)。 |
| Claude Code | 用[仓库市场入口](docs/INSTALL.md#claude-code仓库市场入口)，或用上面的跨工具安装方式，选其一。 |
| Magpie 管理多个 Agent | [导入 Library 后按项目分发](docs/INSTALL.md#magpie一次导入分发给多个工具)。 |

在**要做 UI 的项目根目录**执行（Node.js 22.20+）。第一条只列出七个技能；第二条执行安装；终端会按环境选择或提示选择。不需要先改全局配置。

```sh
npx skills add Lroumian/Magpie-UI-Engineering-Skills --list
npx skills add Lroumian/Magpie-UI-Engineering-Skills
```

无法访问仓库时，先用已有 GitHub 权限克隆，再把命令里的仓库名换成本地目录；也可以直接走[离线安装](docs/INSTALL.md#本地先预览再写入)。使用统一入口时，把需要的子技能一并安装。只需要 **Motion** 的话，可选 `--skill magpie-motion -a codex`，使用时直接叫这个技能。

## 第一次使用

在安装过的项目里新开一轮对话，粘贴这句。先评审，不碰你的代码：

> 用 magpie-ui-engineering 评审当前项目的设置弹窗，先不改代码。先告诉我你实际加载了哪个主技能和为什么，再检查快速关闭重开、减动效、关闭后的焦点。给我能复现的问题、源码文件和最小改动建议。没找到技能就明说，不要假装已经加载。

理想的首轮结果不是一堆样式建议，而是 **指出复现路径、代码位置和怎么验收**。如果宿主没发现入口，先检查当前项目目录及安装位置。已经安装但没有运行模型实测的宿主，不宣称会自动选对技能。

## 技能地图

| 你的任务 | 先开这个 |
|---|---|
| 不知道该加载哪些技能 | [统一入口](skills/magpie-ui-engineering/SKILL.md) |
| 做开合、切换、打断与反转 | [Motion](skills/magpie-motion/SKILL.md) |
| 处理焦点、快捷键、拖拽与反馈 | [Interaction](skills/magpie-interaction/SKILL.md) |
| 做主题、语义色、视觉层级 | [Design System](skills/magpie-design-system/SKILL.md) |
| 做编辑器、异步表单、菜单和表格 | [Components](skills/magpie-components/SKILL.md) |
| 做桌面分栏、窄屏和容器布局 | [Layout](skills/magpie-layout/SKILL.md) |
| 把视觉与交互变成可重跑的验收 | [UI Review](skills/magpie-ui-review/SKILL.md) |

## 动效演示

![原创面板演示：中途反向切换后动画从当前画面继续](docs/assets/motion-demo.gif)

![原创任务分配预览：每项用可见文字标明团队，不靠颜色区分](docs/assets/policy-preview.webp)

下载仓库后，用浏览器打开[可反转面板](skills/magpie-motion/examples/reversible-panel.html)或[分配策略预览](skills/magpie-layout/examples/policy-preview.html)的本地文件。策略预览可用键盘切换，只给实际变化的小标记加动效。无需安装、API 或模型。[看完整示例展厅和 Windows 打开方式](docs/DEMO.md)。

## 证据与验证

- [按需加载预算](docs/CONTEXT-BUDGET.md)：首轮只打开入口与一个主技能；统计文件体积，不估算账单。
- [研究覆盖](docs/COVERAGE.md) · [浏览器回归](docs/BROWSER-TESTS.md)：准备好 Playwright 后，`node scripts/ui-check.cjs` 快测动效、菜单和工具栏；用 `--list` 选范围，或加 `--json` 将结果交给 AI 或 CI；失败报告附对应 Skill 规则和单项复跑命令。
- [长表单动效实测](benchmarks/DISCLOSURE-PERF.md)：同一浮层对照高度动画与即时展开，附命令和原始数据。
- [有 / 无 Skills 对照协议](benchmarks/PROTOCOL.md)含固定题面、[关键状态截图](benchmarks/SCREENSHOTS.md)与盲测复跑命令；`python benchmarks/smoke.py` 可在已安装 Node.js Playwright 的环境验证评测能否抓住已知缺陷。
- [加载提示时序夹具](benchmarks/WAIT-CUE.md)：快任务已完成但占位仍在时，不误报「仍在加载」。
- 应用验证：[Nexus 文档策略页](benchmarks/NEXUS-FLOW-AB.md) 与 [TodoMVC 待办列表](benchmarks/TODOMVC-TRANSFER.md)。已做浏览器基线，不等于模型对照。

- 每个专项技能将 **源码事实 / 可迁移推论 / 独立改进** 分开，引用固定 Git 提交与行号。
- `python tests/check_pack.py` 检查技能；`python tests/install_test.py` 检查安装边界。[更多复现方式](docs/INSTALL.md#开发者复验)。
- 参考 [yetone/magpie](https://github.com/yetone/magpie)（[MIT](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/LICENSE)）。独立项目，不打包上游应用代码、字体或品牌素材。
