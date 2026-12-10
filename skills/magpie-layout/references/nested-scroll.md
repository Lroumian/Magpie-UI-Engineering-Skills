# 嵌套滚动：命中谁，到边后交给谁

**源码事实。** [Magpie `reader.cjs:101–124`（fe12465）](https://github.com/yetone/magpie/blob/fe12465846f2bf255637d15dfbf562ca77ee3ca1/internal/gui/tests/reader.cjs#L101-L124) 是测试辅助代码。它用命中点向上找第一个可纵滚的节点，以免 Routing 里的可滚内容截去原本发给外层的真实滚轮；接下来等待明确的外层滚动变化。该证据不能证明 Magpie 所有面板使用相同生产滚动策略。

**可迁移规则。** 优先一个纵向滚动区。如果长日志、文件预览必须和工作区各自滚动，明确两个问题：指针下第一个真正可纵滚的节点是谁；该节点到边界后，同一方向应继续外层还是留在当前面板。普通内联内容默认允许接力；独立预览可在自身设置 `overscroll-behavior-y: contain`。只限制有意图的轴和容器；这不会代替关闭面板、焦点管控或模态背景阻断。[W3C 滚动边界草案](https://www.w3.org/TR/css-overscroll-1/#overscroll-behavior-properties) 区分了 `auto` 的默认接力、`contain` 保留本地边界行为，以及 `none` 额外禁止本地边界行为。

**独立示例。** [事件工作区](../examples/nested-scroll.html) 保留真正可滚的外壳和预览。一个原生复选框只切预览的边界策略；二者有名字、键盘可进可退，没有 wheel 监听、阻止默认、手写滚动或 JS。窄屏只为这个对照保持纵向双层；不要把它当小屏默认布局。

- 反例：外层中心正好被内层覆盖，但测试只把鼠标移到外层中心；观测内层动了，就误报外层滚不动。用 `elementFromPoint` 查命中点的最近纵滚祖先，再发真实 wheel，并分别量两处位置。
- 反例：在根节点拦 `wheel` 并用 delta 模拟滚动，或在所有层上统一 `contain`；触控板、滚动边界和不同设备会更难验证。
- 每个边界测试起点明确；不要在上一段惯性未结束时，拿该轮结果归因给下一段。滚到边界后的事件目标可能因引擎与策略而重定向，核心断言是两处滚动位置。

```sh
node skills/magpie-layout/tests/nested-scroll.cjs chromium webkit
```

360/960 CSS px 验收：无文档横滚；内层未到底只移动内层；到底时 `contain` 不链、`auto` 链到工作区；直接命中外层时内层不动；Tab 与 Shift+Tab 可进出。负例删除 scoped `contain` 时外层误动、断言报错。这里只覆盖桌面滚轮和键盘焦点，不覆盖实机触屏惯性、系统边缘手势或读屏播报。
