# 标签页：焦点、选中项和可见面板分别验收

## 源码事实

- Magpie [导入来源切换](https://github.com/yetone/magpie/blob/47b14ccb35d2bc91afae4532be212b2216d706ae/internal/gui/assets/app.js#L11105-L11121) 用同一个来源 ID 更新选中样式、`aria-selected` 和面板 `hidden`。这里不把选择操作等同于更新键盘焦点。
- [Magpie 纵向子导航](https://github.com/yetone/magpie/blob/47b14ccb35d2bc91afae4532be212b2216d706ae/internal/gui/assets/app.js#L23311-L23324) 从当前 DOM 焦点计算上、下、Home、End，调用目标 `focus()`。同一段的[按钮初始化与激活](https://github.com/yetone/magpie/blob/47b14ccb35d2bc91afae4532be212b2216d706ae/internal/gui/assets/app.js#L23328-L23357) 另外设置选中语义、Tab 停靠点和点击动作，并在重绘后按稳定 ID 恢复既有焦点。不能用这两段声称 Magpie 的所有标签都实现自动激活、关联完整或已通过读屏测试。

## 迁移规则

先选 [W3C APG 手动或自动激活](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)。本地预加载且无明显延迟时，可以让方向键同时激活；存在网络等待或昂贵渲染时，先移动焦点，Enter/Space 再激活。**手动模式下焦点与选中项暂时不一致不是缺陷**：面板仍必须与实际选中项匹配，不能多显示一块。

自动激活模式用同一个目标 ID，核对三个结果，而不是只测样式或 `click()` 返回：

1. **焦点**：来自标签条的键盘操作把 DOM 焦点移到目标，且仅一个标签可用 Tab 进入。Tab 继续到当前面板或其中首个有意义的控件；Shift+Tab 能回来。
2. **选中**：仅有一个 `aria-selected=true`，并用边形或字重与颜色共同表达。若动画存在，不等待动效完成再修改可访问状态。
3. **面板**：只有目标 `tabpanel` 可见且可被辅助技术访问，`aria-controls` 与 `aria-labelledby` 双向引用；旧面板的可交互内容不进入 Tab 顺序。

横向列表不吞掉用于页面滚动的上下方向键；若需要纵向列表或 RTL，请根据产品语言和方向约定另测。键盘监听留在标签条而不是面板父容器，避免抢走编辑区光标或滚动键。

**反例。** [同题 7B 生成诊断](../../../benchmarks/NEXUS-LOCAL-CONTEXT.md) 里，方向键触发脚本 `click()` 后选中已换，键盘焦点还在原标签。另两种反例是只移动焦点却不提交选中（对自动激活而言），以及已选中但仍显示旧面板。

## 独立实现与验收

[原创示例：发布工作台](../examples/tab-states.html) 用本地三面板演示横向自动激活，无依赖、后端或动画。保留稳定节点，静态默认面板不靠 JS 才出现；JavaScript 才开启切换能力。

```sh
node scripts/ui-check.cjs --check tab-states --engine chromium --engine webkit
```

320/960 CSS px、浅/暗主题下检查方向键绕回、Home/End、点击切换、Tab 顺序和返焦。每个浏览器分别注入三个坏例：漏掉焦点、漏掉选中、漏掉面板更新，各自只能触发对应一项失败。属于双引擎自动回归，不是手动激活、RTL、原生宿主或真实读屏验收。
