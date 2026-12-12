# 状态文本换行时，从当前高度接续

## 源码事实与边界

- [Magpie `askSyncPreview` @ 2c08911:624–629](https://github.com/yetone/magpie/blob/2c08911a526c15aa143b95e63954e2a09900c4d8/internal/gui/assets/syncfiles.js#L624-L629) 重新绘制预览内容。[失败获取新计划和焦点落点:673–697](https://github.com/yetone/magpie/blob/2c08911a526c15aa143b95e63954e2a09900c4d8/internal/gui/assets/syncfiles.js#L673-L697) 显示再次审核是一个明确的交互阶段，不能把上游重绘理解成保留输入节点或状态区动画。
- [Magpie 主弹层动效证据 M03](evidence.md) 可参考本证据页的总表：已有弹层取消旧轨道、大小变化更新关键帧的独立处理。这不是同步预览本身采用下列算法的证据。

## 原创实现规则

[状态动效演示](../examples/status-retarget.html)模拟**非阻断**的异步返回：先替换固定 live region 的文案，不等动画结束；焦点、输入草稿、选择区留在原节点，动画区域不包含可操作控件。变高、变矮、反转只保留一条轨道：读已渲染高度，取消旧轨道，更新状态，测自然高度，再播放到新高度。完成只清理当前轨道；启用系统减动效时立即取消，不回放。这里的时长和曲线是独立示例，不是上游参数。

限制：高度动画会触发布局，只用于小区域。长列表、高频更新和实时调整外层尺寸不能假定满足性能预算。阻断性错误不要靠动画才显露；可直接稳定展示相关动作。裁剪仅适用于本示例的非交互文字区。未测读屏语音、速度连续性、刷新率、原生拖动窗口或持续高频变宽。

## 验收

`node scripts/ui-check.cjs --check status-retarget --engine chromium --engine webkit`

- 320/900 CSS px，长状态展开到一半切换短状态；反转首帧和已显示高度相差不超过 1 CSS px。
- 文案立即可读到最新值，最多一条轨道；键盘选区、焦点和草稿不变。
- 动画中开启减动效，轨道停止；随后长状态立即以自然高度展示，不启动新轨道。
- 负例改为从上个状态的自然高度起步，应在反转断言失败。无字体或 Web Animations API 的环境不是此浏览器回归的通过结果。


## 运行中改变宽度

[上游 `app.js:9349–9363` @ 7a22122](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9349-L9363) 对有起点的主弹层观察几何变化，在原动画更新关键帧，完成或取消时断开观察者。不等于状态文本区照这套方案做高度动画。

原创示例只在有动画时观察**内层文字**的自然高度，不观察被动画撑高缩矮的外壳。宽度变化让自然高度变动时，从已绘制高度接上新目标，只用上一段的剩余播放时长；缩放本身不更新 live region，也不移动焦点。无可用观察器时直接展示新高度。剩余时长是动画时间轴的预算，不是设备刷新或墙钟保证；剩余不足时直接结算。

`node scripts/ui-check.cjs --check status-resize --engine chromium --engine webkit`：使用真实浏览器调整 900 → 320 → 480 CSS px，定点暂停在 85ms、再播放 50ms，核对接续预算 230 → 145 → 95ms。首帧和结束时的高度偏差均不得超过 1 CSS px；选区保留，结束后没有额外轨道。负例把 resize 改成每次重启完整时长，应该被预算断言拦截。


## 翻译与字号变化

[上游五种语言、420 px 的高级区回归 @ 37adb8c:54–96](https://github.com/yetone/magpie/blob/37adb8cf4b7a5ff6e0e18cd0d6f5edc670fecdf9/internal/gui/tests/provider-advanced-fold.test.cjs#L54-L96) 核对各语言下高级区的开合状态与窄屏布局。它不是这里的文案过渡逻辑。

示例把「不同状态」与「同状态的译文变化」分开；译文先更新并标记语言，同一状态只沿用剩余播放时间。超过示例六行高度预算时，状态区不再追逐尺寸，直接展开；阈值是本例取舍，不是通用标准或上游参数。真实字体异步下载、操作系统字号、真实读屏及持续高频更新仍未验证。

`node scripts/ui-check.cjs --check status-locale --engine chromium --engine webkit`：420 CSS px，动画中从英文切德文并对照首帧与剩余 145ms，再用 CSS 将状态字号放大至 34px，核对超限时不启动新轨道、文案不裁切、焦点和选区不变。
