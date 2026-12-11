# 证据与边界

基线：yetone/magpie `7a221222aba91424976620debf5dfd2fc5acce59`，限 Web GUI 与窗口壳层。

| 类型 | 依据 | 可迁移结论 |
|---|---|---|
| 源码事实 | [app.js L23254–23295](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L23254-L23295) | Phone Web 有宽度＋指针＋高度条件；`fitTop()` 检测控件几何碰撞并按序收紧标题栏，不只靠设备名。 |
| 源码事实 | [app.js L23330–23375](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L23330-L23375) | `layoutNav()` 遵守有效的桌面布局偏好，移动同一个 `#nav`、品牌、偏好按钮，并重新标记当前视图。未由此证明所有重挂载操作都恢复焦点。 |
| 源码事实 | [app.css L490–525](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L490-L525)、[L702–731](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L702-L731) | 导航中部与可能溢出的底部各自管理空间；窄桌面工具条压紧标签；面包屑保留在 header 中。 |
| 源码事实 | [app.js L23394–23438](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L23394-L23438) | 侧栏宽度持久化；pointer capture 清理处理取消；方向键可调，Shift 使步幅变大。 |
| 源码事实 | [app.css L1910–1939](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L1910-L1939) | Ledger 宽时榜单内滚、窄时单列；指标网格另外使用容器查询，考虑侧栏占宽。 |
| 研究推论 | 综合以上 | 不同布局应保留同一份用户任务状态；行内控件优先按空间和优先级渐进降级。 |
| 独立改进 | 可访问性验收建议 | 小屏示例使用普通文档纵向滚动，保留浏览器标准滚动条，并明确验证键盘可达与焦点遮挡。 |

未覆盖：原生标题栏 OS 差异、Phone Tab 插件全程行为、Electron/Wails 高 DPI、屏幕阅读器实测、窗口状态持久化完整链路。

## 并列与堆叠列表的高度

见 [Routing 尺寸预算与原有测试范围](parallel-panes.md)。
