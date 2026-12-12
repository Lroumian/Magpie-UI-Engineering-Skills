# 手动激活标签：慢面板不抢焦点

## 证据边界

- **源码事实：** [Magpie 纵向子导航](https://github.com/yetone/magpie/blob/47b14ccb35d2bc91afae4532be212b2216d706ae/internal/gui/assets/app.js#L23311-L23324) 用方向键和 Home/End 计算后移动真实焦点；[按钮初始化和激活](https://github.com/yetone/magpie/blob/47b14ccb35d2bc91afae4532be212b2216d706ae/internal/gui/assets/app.js#L23328-L23357) 分开设置选中项的 Tab 停靠点和默认点击动作。这不是 Magpie 异步加载标签的证据。
- **规范依据：** [W3C APG 标签页](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/#keyboardinteraction) 提倡没有明显延迟时才自动激活，手动激活由 Enter 或 Space 触发。左右与上下键依选定导航方向实现。
- **独立改进：** 当新面板必须等待内容，且旧面板仍然可用，把请求意图与已选状态分离。若产品在本地已能即时显示完整面板，使用[自动激活示例](tab-states.md)，不要照搬加载流程。

## 实施

1. 区分 **DOM 焦点 / 挂起目标 / 已提交标签**。方向键与 Home/End 只调用目标 `focus()`；原生按钮让 Enter、Space 和指针共享一个激活入口，别同时绑键盘与点击造成重复提交。Tab 重入只停靠已选标签。
2. 加载中保留旧面板和其选中语义，在面板外的 `role=status` 给出具名等待状态。只有最近一次意图成功才一次切换 `aria-selected`、唯一 Tab 停靠点和可访问面板。
3. 每次新激活更换请求版本号；成功、失败都先校验版本。再次激活已选标签时撤销挂起意图；需要中断真实网络时可同时取消请求，但不能用取消替代版本检查。当前失败保留旧面板，提供原位重试；同一挂起目标不重复提交。
4. 请求完成不把焦点移到新标签或状态区。仅当焦点仍在即将隐藏的旧面板内，才移到新面板起点，避免落回页面根。保证同一时间仅有一个面板能被访问，不用动画延迟这次提交。

**反例：** 方向键自动触发远程加载，在重的面板间扫一圈就会发送一串请求；又或者 Archive 已显示后，让晚到的 Review 成功换回旧意图，让旧失败盖掉状态提示。

## 独立验收

[本地原创示例](../examples/manual-tab-load.html) 使用确定性计时来模拟等待和首次失败，不访问后端。用真实浏览器键盘/指针事件与受控时钟复跑：

```sh
node scripts/ui-check.cjs --check manual-tab-load --engine chromium --engine webkit
```

320/960 CSS px、浅暗两色，检查只移焦、Enter/Space 激活、点击激活、快速切换时晚到成功/失败、原位重试、取消、返焦和旧面板隐藏时的焦点修复。分别注入方向键误加载、旧失败覆盖提示和旧成功覆盖面板三种坏例。没有验证真实服务取消、系统级焦点、RTL 或真实读屏播报。
