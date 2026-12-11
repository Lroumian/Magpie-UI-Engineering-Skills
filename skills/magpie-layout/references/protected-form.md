# 固定操作区不能盖住当前焦点或报错

**源码事实。** 在 Magpie `7a22122`，[菜单样式 app.css:3892–3899](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L3892-L3899) 把提交项吸在菜单底部，为带该项的菜单设置底部滚动留白；[设置页 app.css:4863–4869](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L4863-L4869) 在侧栏模式之外使用吸顶标题，并从 `--head-h` 推导顶部滚动留白。[app.js:20011–20027](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L20011-L20027) 的 `headRoom` 观察标题，再把实际高度写入 `--head-h`。这不证明上游采用下面的固定栏切换策略。

**研究推论。** 固定控件是否挡焦点，是「实际可见滚动口」的问题。能控制布局时，把固定栏放在独立网格轨道上，只有内容轨道滚动；必须做覆盖浮层时，再给实际滚动容器配置顶部/底部留白，并为每种高度重测。单加一个高层级或仅看节点的 `visible` 状态不够。

**独立实现。** [表单示例](../examples/protected-form.html) 把上下栏留在滚动区外；在高度不够时回到文档滚动，避免两条固定栏夹出一条狭小的编辑区。键盘进入后下一帧核对实际内容视口；只在同一目标仍聚焦且被裁切时补最小滚动差，不劫持 Tab。提交失败时先打开折叠、标注字段错误，再把焦点移到该字段并露出整个字段组。示例的 440 CSS px 是自己的切换点，不是 Magpie 参数。当动态文案改变栏高时，用窗口可用高度减真实上下栏高度；示例剩余高度低于 180 CSS px 时解除固定，恢复到 212 CSS px 才重新固定。两个阈值留出缓冲，不是 Magpie 参数。只监听上下栏和窗口，不观察即将被自己改写的内容高度；观察器通知合并到下一帧。旧环境缺少 ResizeObserver 时直接保留文档滚动。用实机软键盘或宿主内容区时，需要另测可用高度来源。

- 反例：`position:fixed` 直接盖在表单上，仍用未减去覆盖区的视口做 `scrollIntoView`。
- 反例：折叠没打开就聚焦隐藏输入，或者先滚动再展开。
- 验收：Tab 和 Shift+Tab 可达、字段与短错误都完整可见、命中点不被栏截走；短视口只有一个垂直滚动归属；修完能重试，别清空无关草稿。超长错误应优先保住输入和错误起点，不承诺整个超长块一屏显示。
- 这里的完整可见是示例要求，不等同于 [WCAG 2.4.11 的最低标准](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)，也不是合规认证。

```sh
node skills/magpie-layout/tests/protected-form.cjs chromium webkit
node skills/magpie-layout/tests/action-bar-budget.cjs chromium webkit
```
