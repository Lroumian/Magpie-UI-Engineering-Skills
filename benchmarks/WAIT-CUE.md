# 加载提示不能只跟着过渡占位

[打开独立示例](wait-cue/index.html) · [浏览器回归](wait-cue/check.cjs)

异步操作已经结束，框架或页面仍可能暂时保留过渡占位。**只有当前操作仍在等待，而且超过提示阈值，才显示「仍在加载」。** 不用增加阈值掩盖误提示；取消、失败、切换页面后也不让旧任务重新显示提示或覆盖新内容。

这是原创的时序夹具，不是任何上游项目的源码或参数，也不尝试复刻具体框架。它用两个定时事件独立模拟任务完成和页面提交：快任务 55 ms 完成，但占位保留至 340 ms；提示阈值固定 160 ms。慢任务保持可见反馈，系统减动效使用同位置的静态条。实际项目使用负责该视图的真实等待信号，例如已经进入本地的脚本仍可能要等模块执行完成，不能拿网络下载结束替代模块就绪。若该视图还在等数据，也不能用模块就绪替代数据就绪。

## 验收

| 场景 | 应当观察到 |
|---|---|
| 任务比 160 ms 更快，占位尚未收起 | 提示不出现，状态文字为空 |
| 真慢 | 159 ms 不提示，达到 160 ms 时提示，完成后收起 |
| 初始减动效、播放中开启减动效 | 提示仍可见，位移动画停掉 |
| 失败 | 停止加载提示，显示可重试错误 |
| 返回后立刻打开另一个页面 | 旧提示立即收起，迟到任务不覆盖新内容 |

使用 Playwright 1.62.1，浏览器内使用虚拟 JS 时钟和实际 CSS/DOM 断言：

```sh
node --test benchmarks/wait-cue/check.cjs
WAIT_CUE_ENGINE=webkit node --test benchmarks/wait-cue/check.cjs
```

两种坏例故意返回非零。分别只检验目标行为，避免把无关失败算进去：

```sh
WAIT_CUE_DEFECT=shell WAIT_CUE_CASE=quick node --test benchmarks/wait-cue/check.cjs
WAIT_CUE_DEFECT=stale WAIT_CUE_CASE=supersede node --test benchmarks/wait-cue/check.cjs
```

`shell` 只凭占位是否存在判断；`stale` 让先前任务越过操作隔离。将 `WAIT_CUE_ENGINE` 设为 `webkit` 可复跑坏例。`WAIT_CUE_CHROMIUM` 可指定本机 Chromium 路径。状态区验的是 DOM 与文字，不是读屏实际播报；虚拟时钟也不测真实帧率、浏览器后台节流、框架的调度细节或模型收益。

Linux 实测：Chromium 158 与 Playwright WebKit 26.5，在 320 / 900 CSS px 分别通过 12 个子用例（不计父测试）；每引擎的两个坏例均在两种宽度被检出。

## Chromium 无障碍树检查

```sh
node --test benchmarks/wait-cue/ax-check.cjs
WAIT_CUE_AX_DEFECT=urgency node --test benchmarks/wait-cue/ax-check.cjs
WAIT_CUE_AX_DEFECT=duplicate node --test benchmarks/wait-cue/ax-check.cjs
```

这是 Chromium 专项检查，不归到双引擎的 DOM 回归。通过 DevTools 读取浏览器实际无障碍树，核对加载区保持为同一个 `status`（polite）、错误区为 `alert`（assertive），且正确清掉上一种反馈。快速完成无加载文本；真慢时只有一个加载文本，即使启用减少动态效果也不消失；失败只留下错误文本，重试后清除。用 Enter 激活，测 320 / 900 CSS px × 常态 / 减动效共四组，Chromium 158 全过。把普通提示改成抢占式，或把同一条文本从装饰层再次暴露，两种坏例都在四组被检出。

此检查验证浏览器向辅助技术暴露的内容和优先级，**不等于 NVDA、VoiceOver 或 Orca 的实际播报**。Firefox 153 在本轮 Linux 环境未能启动，未取得该引擎的 UI 结果，不能根据启动失败判断示例不兼容。
