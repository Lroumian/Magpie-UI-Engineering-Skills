# 让用户确认这一次同步的差异

## 源码事实

- [`syncfiles.js:356–379` @ 99be47a](https://github.com/yetone/magpie/blob/99be47a5f5ceab7666922cd687da0088b7e61d1e/internal/gui/assets/syncfiles.js#L356-L379) 从表单生成预览。预览不直接写入；编辑中的预览确认会调表单保存，保存失败走另一路反馈。
- [`askSyncPreview:620–665`](https://github.com/yetone/magpie/blob/99be47a5f5ceab7666922cd687da0088b7e61d1e/internal/gui/assets/syncfiles.js#L620-L665) 区分写到本机、写到服务器、保持原样，说明替换与删除；无差异时给予明确反馈。
- [`askSyncPreview:668–697`](https://github.com/yetone/magpie/blob/99be47a5f5ceab7666922cd687da0088b7e61d1e/internal/gui/assets/syncfiles.js#L668-L697) 对**已配置同步**确认时发送预览 token；失败时请求新预览并重绘，不自动执行新方案。不能由此推断**新配置保存**使用相同的 token 约束。

## 可迁移规则

将现有目的地、预览和已确认写入分开；显示方向、影响对象与不变项，不能只报总数。写入必须绑定所见版本，不能拿当前最新版本替换掉用户刚确认的旧版本。无差异时禁用写入。默认焦点放安全动作；过期后让用户重看再确认；只有明确未写入的错误允许原计划重试。结果不明时查询状态，不擅自重发。

## 原创示例与验收

[预览示例](../examples/sync-preview.html)只针对既有目的地的同步，故意通过模拟状态修改远端版本，要求用户显式刷新；这一点不同于上游自动取新预览。无网络、文件或真实云端写入。

- 键盘打开后焦点在关闭；显示三个方向组，预览不修改现状。
- 尝试提交过期版本时应用数仍为 0，聚焦刷新；刷新后方向差异改变，应用数仍为 0。
- 模拟明确写入前拒绝，原计划和焦点保留，可以重试。连续 Enter 不能造成两次写入。
- 本次成功后返回原入口；重开显示无差异，写入不可用。320 CSS px 没有横向溢出。

运行 `node scripts/ui-check.cjs --check sync-preview --engine chromium --engine webkit`。反例：忽略预览版本直接用最新状态写入。此例不做并发事务、网络超时或真实读屏验证。
