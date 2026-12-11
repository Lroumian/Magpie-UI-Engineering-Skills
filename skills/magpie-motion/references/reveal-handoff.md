# 可中断的平滑定位

**源码事实。** Magpie Routing 对显式定位使用 [client.js:3776–3794](https://github.com/yetone/magpie/blob/65148a224ccd055f2e7f4f5aefe41ab0f1096db8/internal/gui/assets/plugins/routing/client.js#L3776-L3794)：新打开视图或 `still()` 时选 `auto`，否则选 `smooth`；焦点调用用 `preventScroll`。这不证明该路径使用下面的时长、缓动或接管算法。

**独立规则。** 默认即时定位。如提供可选平滑滚动，只改归属容器。轨迹期间焦点放到可操作的列表区域，不落到还看不见的目标；只有最新轨迹完成且焦点仍在列表时才放到目标。系统减少动态优先于应用开关：启动时直接落定，途中开启时结束这次仍有效的定位。不能监听偏好变化时回退即时。

**接管。** 在滚轮、滚动按键、指针/触控开始或焦点移出时清除轨迹及其完成动作，不取消原生事件。用户动作发生后，旧帧不能再改坐标，旧完成不能抢焦点。新定位从当前坐标开始，目标已完整可见则不重居中。示例使用 280 ms 的三次 ease-out，仅是独立示例参数。

- 反例：滚轮来了只设样式但不清掉 RAF；Tab 后继续滚到原目标；先把焦点移进屏外目标再播放。
- 验收：浏览器真实滚轮、PageUp 都能把内层向相反方向带走，外层不动；Tab 后剩余帧无效；在播放中切换减少动态后只有当前轨迹可到达终点。受控时钟测试行为，不测 FPS、真实触摸惯性或系统设置 UI。
- 示例：[队列检查器](../../magpie-interaction/examples/intentional-reveal.html)。只有显式 Locate 才能启动动画；背景高亮没有滚动和焦点副作用。

```sh
node scripts/ui-check.cjs --check reveal-handoff --engine chromium --engine webkit
```
