# 折叠和详情是两个动作

## 源码事实

固定在上游 `81e3f13`：[Routing 折叠行](https://github.com/yetone/magpie/blob/81e3f135a36be5566857a36506f171ec851101d3/internal/gui/assets/plugins/routing/client.js#L3323-L3328)在点击、Enter 和 Space 的折叠处理器中排除 `.rt-open`。具名动作另行处理，打开供应商或路由组的编辑界面；模型标签进入视野还取决于 [`scrollOnPurpose` 的返回值](https://github.com/yetone/magpie/blob/81e3f135a36be5566857a36506f171ec851101d3/internal/gui/assets/plugins/routing/client.js#L3876-L3896)。[上游回归](https://github.com/yetone/magpie/blob/81e3f135a36be5566857a36506f171ec851101d3/internal/gui/tests/routing-stage-open.test.cjs#L108-L128)针对点按和 Enter 断言打开具名编辑器时折叠属性不变。[样式](https://github.com/yetone/magpie/blob/81e3f135a36be5566857a36506f171ec851101d3/internal/gui/assets/plugins/routing/routing.css#L705-L707)让可打开的名字有下划线和键盘焦点轮廓。上述测试不证明关闭后恢复焦点或双滚动容器不移动。

## 推论与独立实现

- 一个操作只改变它拥有的状态：展开改披露状态；编辑只开指定详情。名称不能同时表示展开与跳转。编辑动作使用带对象名的按钮；如果是独立可导航页面，用链接。
- 新实现优先两个同级原生控件。折叠按钮的 `aria-expanded` 跟可见状态同步；详情打开后焦点进入对话框，退出时回原按钮且不滚动。保留折叠状态、草稿和列表节点；如果原按钮已移除，按稳定 ID 找合理的替代入口。
- 如果还需要定位详情里的字段，只移动拥有该字段的滚动区域，并让无显式定位的更新原位发生。参见[定位意图](intentional-reveal.md)。不要用全局滚动去补焦点跳动。
- **反例：** 给整行绑定展开，再在行中加编辑按钮。点击冒泡会展开/收起整行；只在鼠标事件加特判仍可能漏掉键盘。不要嵌套两个可交互元素，也不要在关闭时无条件滚到行首。

## 验收

[原创路由台账](../examples/split-detail.html)在两层区域都有滚动偏移时，用 Tab 到编辑按钮，分别用 Enter、Space 和指针验证。记录打开/关闭前后的页面与列表滚动值、折叠状态、展开后的草稿以及实际焦点；两层滚动偏移均应不变。验证折叠按钮可独立操作。这里不验证真实供应商编辑、原生 WebView 或读屏播报。

```sh
node scripts/ui-check.cjs --check split-detail --engine chromium --engine webkit
```

## 目标晚到与阅读接管

**源码事实。** [Routing 打开编辑器并等待模型标签](https://github.com/yetone/magpie/blob/81e3f135a36be5566857a36506f171ec851101d3/internal/gui/assets/plugins/routing/client.js#L3858-L3886)在 await 前保存用户意图，等当前编辑器中目标稳定后高亮，有初始意图时滚动。[全局闸门](https://github.com/yetone/magpie/blob/a045904388c32d0ade72c279632f6fc1d4b688ae/internal/gui/assets/app.js#L22377-L22391)检查输入是否可信和是否过旧，并显式结束本次意图窗口。不能据此断言上游在异步等待期间会因手动滚动撤销该路径已保存的意图。

**独立规则。** 请求属于本次打开的编辑器，定位权属于本次明确动作，两者分开。当前滚动容器里的原生滚轮、滚动键和指针交互让晚到结果仅被插入，不移动焦点或位置，不阻止默认输入。提供「已就绪，再次定位」的恢复路径；再次明确请求时才能定位。只改归属滚动口；若被关闭或重开，丢弃旧回报。不要把普通的 `scroll` 回调等同于用户意图，布局调整和程序也可能触发它。

**反例。** 记住曾经点过定位就永久允许跳转，用户已滚到别处仍被拉走；只按详情 ID 判断，关闭再打开同一详情会误认旧结果。

**验收。** 双引擎两种宽度：无干预时只滚字段区；滚轮与方向键真实移动后等到稳定，再交付模拟回报；不跳转，重复显式定位可找到目标。关闭重开同一详情，旧回报先到也不能改变新一轮等待。例子中的 600 ms 是模拟回报时钟，不是推荐延时；触摸惯性、读屏和生产网络未验。
