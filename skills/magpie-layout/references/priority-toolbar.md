# 工具栏空间不足：保住主操作和当前焦点

## 源码事实

Magpie 固定快照 [app.js:23260–23302](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L23260-L23302) 的 `fitTop` 用品牌、导航和操作组的实际边界判断是否放得下。先去掉仍有键盘快捷键和设置入口的查找，再逐档收紧；在手机网页和侧栏模式走不同布局。它观察顶部及子区尺寸，并在字体就绪或加载完后重新测量。

另看同一快照的 [app.css:702–711](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L702-L711)：侧栏工具在紧凑模式对部分按钮隐藏文字子节点，并限制面包屑宽度。这里的逻辑定位、RTL 和长译文行为不是这段 Magpie 源码的归因。

## 研究推论

压缩顺序应按任务重要性和替代入口来定，不按按钮顺序随手隐藏。工具栏在详情面板、弹窗或侧栏旁也会变窄，所以只监听 viewport 会漏掉真正的压力。带具体内容和字体的几何测量适用于动态操作组；内容简单且可预测时，可用实测内容推导几个明确的容器预算。

## 独立实现

[示例](../examples/priority-toolbar.html) 用一组 DOM 节点：宽时全部展示，收紧后去掉装饰说明，再窄才将次要按钮移到 **More actions**。主操作始终保留可见文字和第一个 Tab 位。这里的两个预算是示例配置，不是 Magpie 参数；Magpie 的 `fitTop` 不是这个披露控件。

- 只有焦点正在移动的按钮上，才自动打开披露，让焦点跟随同一节点。返宽时移回并保焦；若当前焦点在即将隐藏的入口上，回落到主操作。否则不抢焦，不开披露。
- 原生 `details/summary` 加常规按钮，不假装是 ARIA 菜单。Escape 关闭本披露并返焦。尺寸变化不加动画；用下一帧合并观察器写入，重复模式不搬节点。
- 披露层按操作组的宽度设上限，对齐逻辑末端，而不是固定在触发器的起点。例：窄栏中「保存」的德语变长，「更多」会靠边，再从它的起点向外开会把导出推出屏幕；RTL 会在另一边发生。
- 若长文案放不下，允许工具栏换行或将次要动作收进披露，不用裸图标替代主操作。无 JS 时保留按钮并自然换行；示例按钮只更新本地演示反馈，不保存、导出或写剪贴板。
- 反例：容器窄了就隐藏保存；为每个断点复制一组按钮；把含焦点的节点塞进关闭的披露或丢焦后靠等待动画修复。

## 验收

在宽视口中把容器改窄，并用键盘把焦点放在次要按钮上再跨阈值。验证主操作可见且不截断、焦点留在同一节点、Escape 可关闭、返宽时仍可继续 Tab。另测焦点在表单中时，收纳不抢焦；320 CSS px 不出现文档横向溢出。用最长实际译文、双向排列、原生浏览器缩放和读屏补测。这里的 200% 根字号检查只证实该示例的控件文字与换行。正式验收另参考 W3C 的 [文字放大](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)和[回流](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)，不能把示例通过当作认证。

```sh
node skills/magpie-layout/tests/priority-toolbar.cjs chromium webkit
node skills/magpie-layout/tests/toolbar-localization.cjs chromium webkit
```
