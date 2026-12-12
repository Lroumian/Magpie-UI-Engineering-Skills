# RAF 装饰层：按实际位置验收

## 证据与边界

- **源码事实：** [Magpie 侧栏光效](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/navlamp.js#L24-L55) 在 RAF 中更新 CSS 自定义属性；只有仍有差值才续排。[事件入口](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/navlamp.js#L56-L67) 合并排帧、忽略触屏指向。
- **工程推论：** CSS 属性由脚本逐帧写入时，`getAnimations()` 可以为空但元素正在动。原生轨迹检查适合 CSS 动画、过渡和 WAAPI，不应把无记录判作“静止”或“无动效”。
- **独立示例：** [配送选项标记](../examples/frame-sampled-marker.html)选择原生 radio，独立实现 220 ms 缓出位移，只移动装饰背景，不重用 Magpie 光效或参数。

## 实施规则

1. 先提交控件本身的选中与焦点。装饰层 `aria-hidden`，不要拦截指针。禁用它依旧能看出当前项、正常操作。
2. 记录最近一次已绘位置。重定向先取消旧 RAF，再从该位置起步，获取新终点；完成时落到终点，不再请求下一帧。运行中开启减动效则取消并直接落定，解除不重播；尺寸变化需要重取目标，本例选择直接对位。
3. 具有几何反馈的 RAF 应以输入事件和实际位移验收：取明确的初态、至少两个非终点采样、中断前后和最终状态。同步测 focus 与选中项；把轨迹元数据作为补充，不是屏幕已绘证明。
4. 用断言证明停止：最终没有装饰层待执行 RAF，继续走一段时钟不再增加回调。这个数字只对本例隔离的回调属于同一个装饰层时有效；产品应用要按组件或 owner 过滤，不能把其他组件动画算进来。

**反例：** 因 API 无轨迹而漏测动效；快速反向先跳到初始或目标位置；到终点仍排帧；只在初次加载读取减动效，不响应运行时变化。

## 复跑

```sh
node scripts/ui-check.cjs --check frame-sampled-marker --engine chromium --engine webkit
```

320/960 CSS px：以实际键盘事件触发原生 radio；受控时钟采样 DOMRect，确认 `getAnimations()` 始终没有本例的轨迹仍可观测中间位移、反向轨迹与稳定终点。反向前后立即比较位置误差 ≤1 CSS px；另查无待办 RAF、系统减动效切换与不重播。每引擎分别检出跳到终点、反向跳帧、空转、忽略减动效四个坏例。不是屏幕像素采样、原生设备录帧、真实 FPS 或 GPU 合成证据。
