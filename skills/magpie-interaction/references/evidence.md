# 交互证据：yetone/magpie @ 7a221222aba91424976620debf5dfd2fc5acce59

|编号|源码事实|可迁移推论 / 自主改进|
|---|---|---|
|I01|[app.js：Agent 排序手柄 L3101–3125](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L3101-L3125) 用带标签的菜单手柄，Alt+↑/↓ 走移动逻辑并按稳定 ID 恢复焦点。[账号排序 L13600–13619](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L13600-L13619) 拖动避开内嵌控件或需文本选择处。|推论：排序命令和输入设备解耦。改进：额外给可见的点击排序控制，不只依赖快捷键。|
|I02|[app.js：取消路径 L3146–3170](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L3146-L3170) 区分释放和 Esc、失焦、resize、pointercancel；补偿触控捕获冒泡以及拖动后 click。[L3183–3246](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L3183-L3246) 预览用 transform、RAF 与垂直边缘滚动，清理后仅在有效位移的释放时提交。|推论：提交是事务终点而非拖动过程。改进：模拟不同 pointerId，测试捕获失败与节点被卸载。|
|I03|[app.js：菜单 L3966–3975、L4028–4063](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L3966-L3975) [键盘和焦点](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L4028-L4063) 按实际可用选项聚焦，Escape 回锚点、Tab 退出、箭头步进；关闭移除全局监听；滚菜单本身不触发外部关闭。|推论：关闭原因决定焦点去向。改进：依组件契约补齐 Home/End、文本查找与读屏实测，不声称上游全部具备。|
|I04|[app.js：对话框 L9092–9122](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9092-L9122) 背景 inert，排除特定浮层和状态区，自定义 Tab 环；[L9388–9419](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9388-L9419) 关时先解除背景，再在结束且原入口仍可见时还焦。|自主改进：新工程优先使用原生 `dialog.showModal()`；如果实现自定义，退出动画期间仍需定义语义状态与键盘落点。|
|I05|[app.js：状态条 L429–449](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L429-L449) 错误给 alert，其他给 status；溢出或模态开启时上抬；重置超时，悬停暂缓消失。|自主改进：稳定 live region 在更新文案前即存在；阻断性错误保留在相关控件附近，不以短暂状态条作为唯一反馈。|

未覆盖：所有全局快捷键、读屏实际播报、移动端 WebView、IME、插件交互；不据源码宣称无障碍合规。

<a id="nested-escape"></a>
## I06：一个 Escape 只能让一层做决定

- **源码事实：** [app.js L7803–7849](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L7803-L7849) 原生 `dialog` 拒绝重复确认，取消时返回 false，记录打开前焦点，阻止键盘事件传播并在确认框内处理 Tab；把 `showModal` 延后到下一帧，避免在引发确认的 Escape 尚未结束时打开。
- **源码事实：** [L9410–9429](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9410-L9429) provider 浮层关闭后，锚点不存在时回到当前视图；若来自新增面板，优先回该选项，否则回搜索框。
- **自主改进：** 若项目使用全局捕获监听，仅靠顶层浮层的后置阻泡不够；在捕获端按当前浮层栈检查顶层所有权。让触发确认的 Escape 与取消确认的下一次 Escape 是不同的事件；关闭后优先恢复逻辑锚点，再回任务视图。测试原触发控件被刷新删除后，`document.activeElement` 仍在正确任务区。

## 手动刷新与局部替换

见 [Routing 刷新源码、边界与独立验收](refresh-in-place.md)。

## 更新与重启

见 [更新分支及重启目标证据](update-stages.md)。

## 备份同步验证

见 [浏览器交接、读回与取消的固定版本证据](sync-handoff.md)。

见 [已配置同步的方向、预览令牌及过期重审](sync-preview.md)。

见 [本机撤回范围与冲突二次确认](sync-undo.md)。

见 [单页组合的依据和验收](sync-workspace.md)。
