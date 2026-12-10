# 长表单折叠的布局成本

把 12、60、180 个附加输入框放入同一个[原创归档设置浮层](../skills/magpie-motion/examples/disclosure-shell.html)，只改变折叠动效策略，不改变内容、视口或浏览器。对比的是 **独立示例**，不是 Magpie 本体。

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
PERF_CPU_RATE=4 node benchmarks/disclosure-perf.cjs > disclosure-4x.json
PERF_CPU_RATE=1 node benchmarks/disclosure-perf.cjs > disclosure-1x.json
node --test benchmarks/test-disclosure-perf.cjs
```

Windows PowerShell 可改用 `$env:PERF_CPU_RATE='4'`，另起一行执行 Node 命令。可由 `CHROMIUM_EXECUTABLE` 选择本机 Chromium，可由 `PERF_RUNS` 调整每组次数。不要并行跑两条采样命令。输出包含示例 SHA-256、版本、视口、原始计数与帧回调间隔。每种模式各预热一次再交错执行，默认每种 5 次。打开后记录至少 320ms，不将关闭和准备表单的耗时计入。

## v0.2.7：原始基线

旧数据来自 [v0.2.7 的示例与跑法](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/blob/ed070de524cc65ffefe4b17ce577e4def3fffe33/benchmarks/disclosure-perf.cjs)。当前脚本多跑一组 Light，不把两个版本的毫秒数直接拿来相减。

**本次环境：** Linux x64，无头 Chromium 140.0.7339.0，Playwright 1.62.1，760×640。通过 [CDP Performance 指标](https://chromedevtools.github.io/devtools-protocol/tot/Performance/#method-getMetrics)取布局计数与累计布局时间差，再用 [CPU 节流](https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setCPUThrottlingRate)模拟 4× 放慢。4× 不是一台具体的低端设备。

| 首次 4× 下附加输入框 | 布局次数中位数：高度 / 即时 | 累计布局耗时中位数（ms）：高度 / 即时 | 帧回调间隔 P95（ms）：高度 / 即时 |
|---:|---:|---:|---:|
| 12 | 17 / 1 | 8.60 / 5.50 | 16.8 / 16.7 |
| 60 | 17 / 1 | 11.47 / 8.13 | 16.7 / 16.7 |
| 180 | 16 / 1 | 33.58 / 20.15 | 33.3 / 16.8 |

复跑 4× 时，180 个输入框仍是高度动画引发 17 次布局、即时显露 1 次；累计布局为 24.11 / 21.24ms，帧回调 P95 为 16.8 / 16.7ms。首次的 33.3ms 没在复跑重现，不能说这个长表单必然掉帧。原速（1×）时，180 个输入框累计布局为 4.17 / 3.30ms，帧回调 P95 为 16.8 / 16.7ms。[三组逐次数据](results/disclosure-linux-chromium140.json)保留原始间隔；表中时间是全采样窗口内的累计布局时间，不是单帧耗时。P95 合并该组所有 `requestAnimationFrame` 间隔，不等于显示器真实出帧或可见 FPS。

**怎么用：** 短折叠的两层联动可保留；在你实际的长表单上先测。如果高度轨迹明显增加布局和长帧，优先让外框即时落到有界高度，并只保留短的非布局反馈，或先拆成小区块。如果外框在展开前后已卡在同一高度，不要给它创建空轨迹。这些是独立方案建议，不声称已在真实宿主验证，也不把 60/180 当成通用阈值。没有测量 WebKit 的性能指标、GPU 合成、真实触屏、连续反转时的负载或 WebView。

## v0.2.8：长表单的轻量模式

示例增加 **Light: arrow only**：内容、焦点与弹窗高度立即落定，只让箭头转动 120ms；系统减少动态效果时不转。高度模式如果外框在开合两侧都已被视口上限限制，就只给内层动画，跳过没有高度差的外框轨道。可以打开示例用同一个弹窗比较，不用改设计令牌，也没有用字段数量自动切换。

三组是在同一场运行里轮换的：高度联动（2 条几何轨迹）、轻量（只有 1 条箭头 transform）、即时展开（0 条）。在每次测量前检查实际轨迹数与最后是否展开，避免把没动画或没展开的样本错当作性能提升。Chrome 的布局测量仍只适用于本组合；WebKit 本轮验证交互，不做性能归因。

两次 4× 复测中，12 / 60 / 180 个输入框的每次展开，**中位布局次数均为 17 / 1 / 1**（联动 / 轻量 / 即时）。180 个输入框时，首次累计布局时间为 16.17 / 9.82 / 10.61ms，复跑为 18.84 / 27.40 / 25.58ms；减少反复布局不等于总布局时间必然更短或帧率一定更高。在这两次里，三组的帧回调 P95 均约 17ms，没有观察到确定的帧率收益。[轻量模式原始采样](results/disclosure-light-linux-chromium140.json)
