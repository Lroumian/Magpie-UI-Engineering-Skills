---
name: magpie-motion
description: "Use when designing, implementing, or auditing UI animation, panel transitions, enter/exit motion, interruption, reduced motion, or animation performance."
---

# 界面动效工程

先读目标项目的现有动效规范；只有在需要追查出处时才读 [源码证据](references/evidence.md)。下面是独立工程规则，不是 Magpie 的原样复刻。

1. **先写状态契约。** 列出触发源、初态、终态、反向输入、删除节点、减少动态效果。改变状态不应依赖 `transitionend`；没有动画也必须能完成。
2. **按意义选技术。** 悬停/按压用具名属性的 CSS transition；进退可被打断的浮层，用 CSS 当前值反转或可取消的 Web Animations API；跨布局连续性再评估 View Transition。先写没有该 API 的分支。默认优先 transform/opacity；只有需要真实空间变化时才试动画化布局并检查性能。
3. **先中断再重定向。** 从当前画面接续，不跳回初态；退出如果未完成又收到打开指令，旧回调不得隐藏新内容。用版本号或动画身份校验完成回调。清理 RAF、监听、观察者和超时；异步内容变尺寸时复测。
4. **偏好优先。** 遵循系统减少动态效果和应用偏好；移除几何移动、弹簧、跟随、循环装饰；状态保持可见。需要淡入时用短、非位移反馈；不将报错或完成只表达为动画。
5. **给速度设上限，不定成审美法则。** 项目无 token 时，可先试微反馈 100–160ms、局部切换 160–240ms、较大位移 240–360ms；从用户任务速度与实际渲染回测后再定。这些是建议，不是上游常量。在 DevTools Performance 录制连续开关和低速设备；检查重复布局、频繁大面积 Paint、空闲 RAF，报告测量环境而非声称固定 FPS。

**反例：** 用 `transition: all` 给整页开关，且只靠动画结束才写入状态。打开后立刻关闭再打开，晚到的回调把当前页隐藏。修复方法是隔离视觉层、保护每次运行的所有权并经无动画分支验证终态。

**验收：** [独立示例](examples/reversible-panel.html) 可离线运行。300ms 内连续开关≥5 次，画面应在最后意图落定且无异常；切换系统/应用减动效，透明度反馈不影响状态；收起后按 Tab 不可触及区内控件；在浏览器性能面板确认没有空闲逐帧工作。报告已实测和未测，不把手册当结果。
