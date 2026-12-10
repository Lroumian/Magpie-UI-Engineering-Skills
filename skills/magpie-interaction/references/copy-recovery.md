# 复制反馈：写入成功才能报成功

## 源码事实

- Magpie [手动复制路径](https://github.com/yetone/magpie/blob/d9da968b789ca9e314fca4aacb943602f96f7143/internal/gui/assets/app.js#L6908-L6943) 先尝试宿主、再尝试页面 Clipboard API，然后在手动请求时尝试旧式复制命令。失败时状态区给出可手动选取的内容；用于旧式命令的临时控件会移除并尝试还焦。[回归](https://github.com/yetone/magpie/blob/d9da968b789ca9e314fca4aacb943602f96f7143/internal/gui/tests/copy-fallback.test.cjs#L100-L114) 区分确认复制和真实失败。
- [设备码的首次尝试](https://github.com/yetone/magpie/blob/d9da968b789ca9e314fca4aacb943602f96f7143/internal/gui/assets/app.js#L12935-L12957) 对一次登录只自动尝试一次，失败不显示成功，仍可手动操作。返回结果先校验当前登录和当前码才更新按钮；[上游测试](https://github.com/yetone/magpie/blob/d9da968b789ca9e314fca4aacb943602f96f7143/internal/gui/tests/signin-code-autocopy.test.cjs#L93-L121) 覆盖轮询、换码与重新点开时不再自动复制。

## 可迁移的规则与原创方案

无明确产品约定时不要在打开、轮询或重绘时写剪贴板。按钮带稳定可访问名称；只在 API 确认后显示成功。显式点击失败时，在按钮附近显示可选文本和可执行说明。使用原生只读输入可以保留 Tab 和键盘选字；不要强行移焦，也不要依赖颜色或短暂图标。移到失败提示时仍保留源值。敏感数据不应追加进通用 toast、日志或遥测。

[离线导出回执](../examples/copy-recovery.html) 是独立 Web 方案：显式复制公共引用编号。无宿主接口、无旧式命令、无启动时自动复制。API 不存在或拒绝时展示具名只读字段。等待期间同一任务不重复写；金额、编号等来源一旦换版，旧回执不能标记新值成功。**界面只丢弃过时反馈，不能撤回已经发生的系统剪贴板写入**。不要在结果未知时自动重试。

反例：在 `await` 前把按钮改成成功；失败只变红；复制失败时使用 `prompt()` 强制抢焦；忽略值变化，旧回调在新编号下显示复制成功。

## 验收

```sh
node skills/magpie-interaction/tests/copy-recovery.cjs chromium webkit
```

真浏览器键盘路径覆盖 320/960 CSS px；注入剪贴板 Promise 控制成功、拒绝、缺失和晚到结果，验证手动选择、无预先成功、未决点击去重。测试**不触碰真实系统剪贴板**，不代表旧 WebView、系统权限提示、触屏长按或读屏实测。
