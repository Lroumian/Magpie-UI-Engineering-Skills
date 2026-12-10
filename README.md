<p align="center">
  <img src="docs/assets/cover.svg" alt="Magpie UI Engineering Skills: motion, interactions, and design systems backed by source evidence" width="100%">
</p>

# Magpie UI Engineering Skills

**把 Magpie 好用的地方做成可以复用的工程技能。** 连续开合时从当前帧接着走、异步保存失败不丢输入、键盘关窗后回到原位。适用于管理台、SaaS、桌面应用和 Web，不是 Magpie 的主题复刻。

[快速安装](#快速安装) · [技能地图](#技能地图) · [动效演示](#动效演示) · [研究覆盖](docs/COVERAGE.md) · [版本记录](CHANGELOG.md)

## 快速安装

有 Node.js 22.20+：**在你要做 UI 的项目根目录**运行下面的命令，交互选择要装的工具和技能。把仓库路径交给安装器前，请先看来源；如果仓库需要权限，先登录 GitHub，或用本地克隆作为来源。

```sh
npx skills add Lroumian/Magpie-UI-Engineering-Skills
```

Claude Code 2.1.275+ 也可在工具内使用 `/plugin install magpie-ui-engineering --marketplace Lroumian/Magpie-UI-Engineering-Skills`。

**用 Magpie 管理多个工具？** 也能把整个包一次导入 Library，再按项目分发，不用手动导入 7 次。

已经下载本仓库、想明确控制写入位置？[安装说明](docs/INSTALL.md)包含 Windows 本地安装、仅预览、Claude Code 市场清单、Magpie 分发与宿主实测状态。

装好后，新开一轮对话试一句：

> 用 magpie-ui-engineering 评审这个设置弹窗，只加载必要的子技能。先处理快速关闭后重开、减动效和焦点恢复，再跑对应测试。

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

还可以试 [滚动接管](skills/magpie-motion/examples/scroll-handoff.html)：向下滚动后点开筛选，再用滚轮接管回顶动画。

需要处理设置表单？[高级设置折叠](skills/magpie-components/examples/advanced-disclosure.html)演示隐藏字段报错后自动展开、聚焦与保留草稿。

[归档设置浮层](skills/magpie-motion/examples/disclosure-shell.html)展示内外两层高度一起变化，快速点两次仍从当前大小反转。可切换 **Light: arrow only** 对比长表单用的轻量效果。动效 API 不齐时仍可静态编辑；缺原生弹窗则回退到就地编辑。

[提示气泡](skills/magpie-components/examples/tooltip.html)演示鼠标延时、Tab 即时提示、Escape 不移焦，以及窄窗口靠边翻转。

[触屏就地帮助](skills/magpie-components/examples/touch-help.html)不依赖悬停或 JavaScript；点开帮助不覆盖表单，也不丢草稿。

[列表刷新不跳行](skills/magpie-components/examples/refresh-anchor.html)演示有新事件插到前面时，留住你现在读的那一行；刷新后滚轮仍由浏览器接管。

[嵌套滚动工作区](skills/magpie-layout/examples/nested-scroll.html)可对照预览到底后是否由外层继续滚；两种做法都保留原生滚动。

[缓动浮层与减动效](skills/magpie-motion/examples/anchored-overlay.html)支持缓动中反向，从当前画面接着走；勾选「减少动效」则直接落定，不失焦、不重播。

[客户端身份表](skills/magpie-design-system/examples/client-identity.html)演示同名不同来源，图标坏了仍能辨认；改名也不会改筛选和统计。

[保存与验证](skills/magpie-components/examples/save-verify.html)演示「设置已保存，连接还未验证」，重试不重复保存，也不覆盖正在编辑的草稿。

下载仓库后用浏览器打开 [可反转面板](skills/magpie-motion/examples/reversible-panel.html) 或 [工单收件箱](examples/triage.html)。GIF 展示的是本仓库原创实现，不是 Magpie 应用截图。

## 证据与验证

- [跨浏览器动效验证](docs/BROWSER-TESTS.md)：同一组测试在 Chromium 与 WebKit 检查浮层反转、尺寸变化不中断画面、滚轮接管。
- [长表单动效实测](benchmarks/DISCLOSURE-PERF.md)：同一浮层对照高度动画与即时展开，附命令和原始数据。
- [有 / 无 Skills 对照协议](benchmarks/PROTOCOL.md)含固定题面与盲测复跑命令；`python benchmarks/smoke.py` 可在已安装 Node.js Playwright 的环境验证评测能否抓住已知缺陷。

- 每个专项技能将 **源码事实 / 可迁移推论 / 独立改进** 分开，引用固定 Git 提交与行号。
- `python tests/check_pack.py` 检查技能；`python tests/install_test.py` 检查安装边界。[更多复现方式](docs/INSTALL.md#开发者复验)。
- 参考 [yetone/magpie](https://github.com/yetone/magpie)（[MIT](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/LICENSE)）。独立项目，不打包上游应用代码、字体或品牌素材。
