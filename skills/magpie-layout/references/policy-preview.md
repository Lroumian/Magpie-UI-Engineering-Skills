# 用紧凑示例解释设置的行为

## 源码事实

- Magpie 的 [`drawRotFig` 加载边界](https://github.com/yetone/magpie/blob/ededd3bb2040dfd532cff23e88749d39b293a8c1/internal/gui/assets/app.js#L12619) 只在需要展示时加载图；[路由编辑器](https://github.com/yetone/magpie/blob/ededd3bb2040dfd532cff23e88749d39b293a8c1/internal/gui/assets/app.js#L12710-L12717) 把跟随选择变化的提示和图放在设置旁，仅轮转模式显示轮转图。
- [`rotateFigure`](https://github.com/yetone/magpie/blob/ededd3bb2040dfd532cff23e88749d39b293a8c1/internal/gui/assets/rotfig.js#L17-L47) 固定画两段会话，每段三条消息，随粒度变化重算标记。图为 `aria-hidden` 的 SVG，有实际文字提示配套，并不是 HTML 的有序列表。
- [上游几何验收](https://github.com/yetone/magpie/blob/ededd3bb2040dfd532cff23e88749d39b293a8c1/internal/gui/tests/rotate-figure.test.cjs#L65-L89) 测图例边界与重叠；[行为验收](https://github.com/yetone/magpie/blob/ededd3bb2040dfd532cff23e88749d39b293a8c1/internal/gui/tests/rotate-figure.test.cjs#L110-L140) 同时核对分配序列及不适用时隐藏。

## 推论与独立做法

设置选项只改名称难以解释时，固定同一小组示例输入，允许用户比较**同一输入在不同策略下的结果**。用一个短句说明切换粒度；图放在相关设置下面，而不是 tooltip；图只补充文字，不代替文字。无有效预览时隐藏整个区域，并写明原因。标注是预测示例，不能误作保存结果或真实运行状态。

[原创调度示例](../examples/policy-preview.html) 无后端：每批三个有序任务，比较整批和逐项分给不同团队，手动模式不预测。原生 radio 的焦点留在当前选择；只播报简短规则，不在 live region 重复整个图。原生有序列表是阅读顺序，标签的文字表达实际归属，背景色是冗余。按容器宽度换列，长标题与步骤可以换行；不靠裁剪、全页隐藏横向溢出或缩小文字消除问题。

**反例：** 只用绿/蓝标记、固定宽度画布、与选择无关的常驻图、每次更新抢焦、为模式换掉整张表单。桌面宽度够时也一定测被相邻面板压窄后的组件宽度。

## 验收

```sh
node skills/magpie-layout/tests/policy-preview.cjs chromium webkit
```

两引擎在 320/960 CSS px 测英德文、方向键、分配顺序、可见文字、几何边界和隐藏。另把 960px 页面内容区压到 320px，并用 Chromium 强制颜色模拟确认标签依然存在；不等于真实设备高对比度、屏幕阅读器、RTL 或真实分配系统验收。
