# 程序滚动要能交还用户

**源码事实（2026-12-10 审计）**：[Magpie routing/client.js#L7792–L7815](https://github.com/yetone/magpie/blob/8c65b4ca608745ceb9e1e5a0f042f6f8b9707af0/internal/gui/assets/plugins/routing/client.js#L7792-L7815) 在显式操作揭开列表顶部筛选时，临时禁用视口的默认滚动锚定；到顶或有 wheel、pointerdown、keydown、touchstart 时恢复之前的内联值并移除监听。新请求先结清旧覆盖。源码注释把修复与 WebKit 中展开筛选且平滑回顶时的冲突关联；这是上游记录，不是本项目复现了 WebKit 问题。

**可迁移规则：** 滚动和动画都要定义拥有者。只允许用户明确触发的“跳到顶部”暂时接管；鼠标滚轮、触摸、滚动键等输入优先于动画。不要为整个应用全局禁用 CSS 锚定。

**独立增强：** 用明确的生命周期控制恢复原样式。在结束、替换、人工接管、减少动态效果变化或超时时移除监听。示例只把能够滚动的键作为接管信号，用户主动滚动时取消程序的剩余轨迹；这些是本仓库的设计，不是声称 Magpie 使用了相同实现。

反例：每次刷新都 `scrollTo({top:0,behavior:"smooth"})`，并给所有滚动区域设置 `overflow-anchor:none`；读者会失去正在看的位置，还可能持续被拉回顶部。

验收：打开 [独立示例](../examples/scroll-handoff.html) 并运行 `node tests/scroll-handoff.cjs`（从本技能目录执行、安装 Playwright 和 Chromium）。已经覆盖滚轮立即结束接管、真实滚轮可继续往下、重复请求、缩减动效与恢复原内联值。屏幕触摸、WebKit/Firefox 的兼容性仍要另测。
