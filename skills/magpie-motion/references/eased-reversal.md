# 缓动反转：视觉位置不是播放时间占比

**源码事实。** [Magpie app.js:9344–9363（7a22122）](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9344-L9363) 的 provider 编辑器用 spring 轨迹进入，并在 resize 时改写关键帧。[app.js:9388–9419](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9388-L9419) 关闭先提交当前动画样式并取消旧动画，再取静止矩形，退出回调有身份守卫。该路径不是按时间比例插值，也不是下述独立方案。

**可迁移规则。** 将「剩余毫秒」「画面当前几何」拆成不同变量。若 DOM 未重排，可先捕获实际视觉值再替换轨迹；若 ResizeObserver 中布局已经变化，真实 DOMRect 可能已混入新布局，用旧轨迹与实际缓动进度重建原来的矩形。按 [W3C Web Animations 草案中的 computed timing](https://www.w3.org/TR/web-animations-1/#dom-computedeffecttiming-progress)，单段、效果级缓动可以用 `effect.getComputedTiming().progress` 读取已变换的进度。若 easing 写在各关键帧、存在多段/不同属性曲线或旋转等变换，不能把这个值直接当所有属性的插值系数；应按段求值或采样真正渲染值。

**独立实现。** [动态尺寸浮层](../examples/anchored-overlay.html) 的两关键帧共享 `cubic-bezier(.22,.74,.26,1)`，变换仅由平移和独立 x/y 缩放组成。用效果级进度重建 x/y/宽/高，用原始毫秒计算缩短后的时长，取消后以最新轨迹身份清理。曲线是示例选择，不是上游 spring，也不保证速度连续；下一段有自己的缓动。不要把弹簧输出未经验证地截成 0–1，以免吞掉有意的超调；本示例曲线不产生超调。

**反例与验收。** 运行 `node skills/magpie-motion/tests/matrix.cjs chromium webkit`。把开合暂停在原始 25% / 75% 后，在 DOM 事件中反转，用新轨迹时间 0 验证位置连续。两引擎打印缓动进度约 0.699 / 0.987，四次反转的最大几何差均以三位小数输出为 0 CSS px（阈值 2px）。同一 Chromium 测试的缺陷版本只换曲线、不改线性取样，25% 开转关的最大突跳约 110.7 CSS px。尺寸重定向回归仍保留相同的剩余 280ms 裁剪。实验不衡量帧率、手势、速度连续性或 Magpie 本体。
