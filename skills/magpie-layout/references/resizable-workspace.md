# 可调侧栏：宽度偏好与可用空间分开

## 源码事实

- [Magpie 的 `sideFit`、`sideWidth` 与 `sideKeep`](https://github.com/yetone/magpie/blob/d768d72d76b5c1cbb70b704677ec17f87c84f6a3/internal/gui/assets/app.js#L23330-L23351) 区分用户拖后的宽度和 CSS 默认。以窗口宽度比例及最小/最大值限制显示宽度，同步可访问数值，并尝试写入本地存储。
- [`sideDrag`](https://github.com/yetone/magpie/blob/d768d72d76b5c1cbb70b704677ec17f87c84f6a3/internal/gui/assets/app.js#L23352-L23389) 捕获指针、清理监听；拖到下限之外可折叠，方向键可替代拖动。该版本 pointerup 和 pointercancel 共用结束函数，可能保留最后有效宽度，**不是下面的取消回滚方案**。

## 推论与独立方案

[Harbor 工作台](../examples/resizable-workspace.html) 用同一导航 DOM、同一个当前项和两种空间模式。桌面显示宽度由 `min(偏好, 侧栏上限, 容器内宽 − 分隔条 − 主区下限)` 得出，再限制到侧栏下限；如果空间放不下两边下限，直接堆叠，不缩叠窄后的主区。观察工作区**容器**而不是设备名；把观察后的写入合并到下一帧，以宽度是否变化阻断无效循环。

- 示例侧栏 180–400px，主区 360px，下限合计含 24px 拖动命中区。数字是原型规范，不是 Magpie 参数；不同页面依据自己的长内容和操作找下限。
- 暂时挤窄不覆盖偏好，重新变宽可恢复。在本示例只保存于当前页面，不写持久化。鼠标拖动是预览；释放提交，取消或丢失捕获回滚。调整不改变路由。
- 采用 [WAI-ARIA Window Splitter 指南](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/) 的具名、可聚焦 separator，绑定主侧栏 ID 和当前最小/最大/实际宽度。支持方向键、加大步幅和 Home/End；窄屏隐藏不可用手柄，仅当手柄原有焦点时把焦点交给当前导航。这个示例不是可折叠 splitter 的全量 APG 实现。

**反例：** 直接把拖动的 clientX 当 CSS 宽度；容器变窄时把受限宽度覆盖到用户偏好；窄屏仍让失效手柄进入 Tab 顺序；在 ResizeObserver 内同步写回高度相关布局。

## 验收

```sh
node skills/magpie-layout/tests/resizable-workspace.cjs chromium webkit
```

验证真实鼠标拖动、合成取消事件、键盘步长和边界、千像素视口里的 620px 容器限幅、320px 堆叠、当前项/焦点与临时宽度还原。不宣称真机触屏、读屏、RTL 或客户端持久化实测。
