# 状态先更新，装饰动效只提示哪里变了

## 源码事实

- Magpie 的[局部复制反馈](https://github.com/yetone/magpie/blob/d9da968b789ca9e314fca4aacb943602f96f7143/internal/gui/assets/app.js#L6945-L6964) 先在按钮替换为确认图标，并在重复触发时重置提示状态与计时。固定版本的 [CSS](https://github.com/yetone/magpie/blob/d9da968b789ca9e314fca4aacb943602f96f7143/internal/gui/assets/app.css#L3238-L3242) 给普通确认用 260 ms 缩放，强调状态 `.held` 不播放。这个例子提供局部反馈的灵感，不证明该复制动效有全局减动处理。
- Magpie 的[策略图更新入口](https://github.com/yetone/magpie/blob/ededd3bb2040dfd532cff23e88749d39b293a8c1/internal/gui/assets/app.js#L12710-L12717) 跟着当前策略更新解释和图，没有在此处为图定义缩放动效。下面的时长、时序与算法是独立实现。

## 工程规则

1. 同步提交选中状态、说明与标签。只对跟上次相比实际发生变化的装饰节点播放反馈；首次渲染、切回适用模式、相同状态和系统减动都不补播。
2. 反馈仅由 `transform` 和 `opacity` 组成，不动画化文字、尺寸或布局，不让屏幕阅读器先读旧值再读新值。装饰节点标为 `aria-hidden`，不作为唯一提示。
3. 每次策略切换先取消旧轨迹；只留最新操作的视觉提示。隐藏图或系统偏好切为减动，立即取消；恢复偏好不回放；没有 `animate` 仍更新业务状态。对于更大的空间转场，要接续真实几何，不应拿这个微反馈代替。
4. [原创图解](../../magpie-layout/examples/policy-preview.html) 的标记用 150 ms，这是示例值。它不把 Magpie 的 260 ms 套在所有控件上，也不声称 150 ms 对所有设备最优。

反例：等 `finish` 才换文字；每次给所有行加动画；只在页面启动时读取一次系统减动设置；快速改选还叠加旧轨迹。

## 验收

```sh
node skills/magpie-motion/tests/policy-cues.cjs chromium webkit
```

320/960 CSS px 下只出现两个发生变化的轨迹，对比它们播放中和首帧的标签/行几何；用键盘快速回切、活动中修改系统偏好、进入不适用模式，并遮蔽 `animate` 验证静态降级。比较的是**轨迹自身不动行盒**，不是保证任意长度文案切换没有自然重排。未测真实低端机帧率和读屏。
