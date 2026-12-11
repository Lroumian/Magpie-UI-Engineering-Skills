# 嵌套命令菜单：先关当前层，再还焦

**源码事实。** Magpie `e233918` 的 [app.js:15582–15598](https://github.com/yetone/magpie/blob/e233918c99e2e640a663ef00921b280b8f6b7fac/internal/gui/assets/app.js#L15582-L15598) 在窗口捕获阶段按已开启类型选择一项菜单，先消费 Escape，再关闭它并聚焦其锚点。[库菜单回归](https://github.com/yetone/magpie/blob/e233918c99e2e640a663ef00921b280b8f6b7fac/internal/gui/tests/library-menu-escape.test.cjs#L110-L125) 检查菜单先关、底层对话框保留、触发器返焦，第二次 Escape 才关对话框。源码不是下文同一个 ARIA 子菜单结构。

**可迁移规则。** 让最上层有权消费 Escape，一次只关闭一层。给每层绑定自己的触发器；关闭子菜单回到父菜单项，关闭根菜单回到打开它的按钮。关闭整个宿主时清理其所有子层；点击宿主外的另一个控件时，不把焦点硬拉回旧入口。若触发器已卸载，选择仍挂载的父层触发器或下一项合适控件，不把焦点留到 body。

**独立示例。** [快照命令菜单](../examples/layered-menu.html) 用真正的命令菜单语义；方向键移动，Enter 激活，左右键打开/返回子菜单，Escape 逐层退出，Tab / Shift+Tab 允许回到正常文档顺序。参考 [WAI-ARIA APG 菜单键盘模式](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/#keyboardinteraction)。不要对普通网站导航或只需展开一块内容的披露控件强行套菜单角色和方向键。这里没有做完整读屏、触屏惯例或 RTL 键映射验收。

- 反例：每一层都注册全局 Escape 监听；一按就连续关两层。另一个反例是只隐藏元素却不归还焦点。
- 验收顺序：开根菜单 → 进入子菜单 → 第一按 Esc 留根菜单并返子触发项 → 第二按 Esc 返入口 → Tab 正常走。另测左右键路径、选中后关闭和点外不抢焦。对子菜单嵌在对话框中的产品，加「直接关闭宿主」的防残留用例。

```sh
node skills/magpie-interaction/tests/layered-menu.cjs chromium webkit
```
