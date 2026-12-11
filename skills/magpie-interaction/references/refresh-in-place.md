# 等待刷新时，操作和编辑不掉线

## 源码事实

- Routing 的手动刷新 [在现有按钮上设置忙状态、拒绝重复触发并在完成后清状态](https://github.com/yetone/magpie/blob/0ce3479e4800a537e9514cb8e8eb0b099493c09c/internal/gui/assets/plugins/routing/client.js#L250-L272)，然后刷新账户列表和舞台。这里说的是这个按钮，不是所有读取均由人工触发。
- [列表 patch](https://github.com/yetone/magpie/blob/0ce3479e4800a537e9514cb8e8eb0b099493c09c/internal/gui/assets/plugins/routing/client.js#L6882-L6893) 可按相同位置复用相等的旧行，但**排除含按钮的行**，不能据此声称上游跨刷新保留所有控件焦点。现有[高窗体回归](https://github.com/yetone/magpie/blob/0ce3479e4800a537e9514cb8e8eb0b099493c09c/internal/gui/tests/routing-panels-tall.test.cjs#L63-L91) 检查尺寸和滚动，不检查刷新中的键盘焦点。

## 推论与独立做法

- 将「不可重复提交」和「从键盘顺序移走」分开。短时操作可在原生按钮上表示 `aria-disabled`，但它不会自行拦截事件：统一在 handler 检查 pending。不要把等待期间不可重复提交误做成整区 `inert`。
- `aria-busy` 只标记正在更新的读数区；把预先挂载的 `role=status` 放在外面。先给文本，再加可撤的旋转提示。发送时锁定请求，结束后不调用 `focus()`，允许用户已经在其他字段继续写。需要接管焦点的错误只在确实涉及当前操作的阻断式流程另行处理。
- 失败要区分最后确认值与当前读取结果；结束忙状态，保留原数据和草稿，让同一按钮可以重试。[原创用量台](../examples/refresh-in-place.html)的时长、两组读数和失败分支只是离线示例，不是 Magpie 参数或生产网络策略。支持并发来源时还须按请求指纹或代次拒绝过期结果，本示例只验单一来源。
- 反例：完成时把焦点硬推回刷新按钮，或连同输入一起重建；为了拦重复操作把标题、说明、草稿都禁用；遇到超时把上次读数清零并宣称成功。

## 验收

```sh
node scripts/ui-check.cjs --check refresh-in-place --engine chromium --engine webkit
```

320 / 960 CSS px，Enter 启动并重复按一次，Tab 转到草稿、输入并选中文字，确认请求结束后同一批控件、键盘焦点和选区仍在；失败保留上次值，原按钮可重试。窄屏用减少动态并检查旋转停用。状态验证采用 DOM 观测，不替代真读屏；未调用实际接口。
