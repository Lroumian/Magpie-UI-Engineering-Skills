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

## 回调稀疏时的时间与所有权

[固定版本 Magpie 光效](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/navlamp.js#L24-L31)按每次回调缩小与指针的差值，不能据此推断其固定时长或不同刷新率下等速。**独立改进：** 如果效果承诺固定时长，用 RAF 时间戳计算经过时间；更换视觉目标前立即撤销旧回调，以仍可见的位置重建起点。跨度超过本段截止时间时，首个可执行回调直接提交最新终点，不补演错过的帧。几何变化和焦点语义仍分开判断。

新增测试用 [Playwright 的 `clock.fastForward`](https://playwright.dev/docs/api/class-clock#clock-fast-forward) 人为跳过时钟区间。先前进 32 ms，再跨 130 ms 且验证只执行一次 RAF；一次回调就应追到本例首段距离的 75% 之后，而不是只前进一步。随后前往下一项、跨 48 ms、无中间绘制地连续切回两项；只允许一个待执行 RAF。再跨 330 ms，首帧距最新终点 ≤1 CSS px，焦点和选中跟随最新项，无旧帧重播。

双引擎各新增两种坏例：以回调次数替代经过时间（只推进一点），以及不取消旧回调（多份轨迹同时排队）。同一命令即可复跑。130/330 ms 是虚拟时钟间隔，不是硬件丢帧率、CPU 性能、页面冻结或系统休眠的实测。

## 离开页面后回到当前位置

- **Magpie 源码事实：** [窗口隐藏样式](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L153-L163)在原生窗口隐藏时暂停多类 CSS 动画，但为视图进入保留例外，以免恢复时内容仍透明。它不证明 Web 的后退缓存、也不描述示例的 RAF 恢复。
- **独立工程规则：** `pagehide` 取消待执行回调并标记离开，不再接受新的装饰排帧；`pageshow` 重读当前真实选中和元素位置，从当前状态直接落位，不播放离开前的轨迹，不主动移焦。不要仅在 `event.persisted` 时对位：浏览器普通历史返回也可能恢复表单值。用 `persisted` 标注实际路径（见 [Chrome 团队的生命周期说明](https://web.dev/articles/bfcache#observe_when_a_page_is_restored_from_bfcache)），不要把模拟事件记成缓存命中。
- **双引擎模拟：** 在旧动效半途派发 `pagehide`，离开阶段合成一次程序状态变更，派发 `pageshow` 后验证标记和当下选中一致且无重播，原有焦点不动。刻意保留旧帧、允许离开后排帧、缺少归位三个坏例分别被检出。这不是物理休眠或浏览器冻结测试。

另有不装虚拟时钟、只绑定回环网卡的真实历史导航检查：

```sh
node skills/magpie-motion/tests/frame-history.cjs chromium
node skills/magpie-motion/tests/frame-history.cjs webkit
```

320 CSS px：选中第二项、打开另一页再后退，在 `pageshow` 采样。Chromium 140 原版历史返回有一笔选中与标记相差 54 CSS px；WebKit 26.5 原版同条件未见偏差。改后两引擎都在历史返回时报告 0 CSS px；本环境实测 `persisted: false`，确认的是普通历史返回，不是实际 BFCache 命中。无原生 Windows、系统休眠或真实读屏测试。
