# 搜索按范围报告：未查完、查失败、确实无结果不是同一件事

## 源码事实

- Sessions [当前 Agent 的读取](https://github.com/yetone/magpie/blob/c4d2dc8adb7324b6ab4e92f30dea5a7fc137a5ef/internal/gui/assets/plugins/sessions/client.js#L305-L332)与[其他 Agent 的读取](https://github.com/yetone/magpie/blob/c4d2dc8adb7324b6ab4e92f30dea5a7fc137a5ef/internal/gui/assets/plugins/sessions/client.js#L335-L382)是独立路径。跨 Agent 请求排除当前 Agent；网关模式不启用本地跨 Agent 路径。请求切换使用取消和对象身份检查；索引没结束时支持后续重查。
- [当前 Agent 的说明](https://github.com/yetone/magpie/blob/c4d2dc8adb7324b6ab4e92f30dea5a7fc137a5ef/internal/gui/assets/plugins/sessions/client.js#L407-L420)会区分正在查、出错、无法访问本机资料及只查到部分会话。其他 Agent 的框在没有命中且未显示索引进度时会折叠；不能说上游对每个范围都渲染了独立错误与重试。
- [上游测试](https://github.com/yetone/magpie/blob/c4d2dc8adb7324b6ab4e92f30dea5a7fc137a5ef/internal/gui/tests/sessions-said-others.test.cjs#L97-L118)验证当前 Agent 确实被排除，切换 Agent 后范围变化；并不等于验证所有空态或真实索引。

## 自主实现规则

| 状态 | 用户能看到的意思 |
|---|---|
| 未查询 | 提示该输什么，不写「无结果」 |
| 请求中／索引中 | 显示正在查哪个范围；已有部分命中时明确它们不完整 |
| 已完成且 0 条 | 只有在该范围成功且覆盖完整时显示无结果，并带已提交词 |
| 失败或范围不可用 | 说清哪个范围没查到；有权限或能力限制时不把它当网络重试 |
| 某个范围成功、另一个失败 | 保住成功范围结果，让重试只动失败范围，不重新夺走焦点 |
| 范围或查询改变 | 提交时记录条件和代次；写内容、计数或状态前核对，旧响应不能补写进隐藏范围 |

输入草稿不是已应用条件；结果附近显示已提交条件。每个逻辑范围维护独立状态，不把局部失败降级为「0 条」后再求和。用固定的状态区标出真实变化；后台重复索引时不要逐帧播报。

**反面案例：** 第一个返回的范围没结果，就让整个页面显示「无结果」；切到当前范围后，旧的跨范围回包又把结果插回来；重试全页面造成已读结果和当前焦点被替换。

## 独立验收

[原创归档查找](../examples/scoped-search.html)使用定时器和静态档案，不读取真实会话。输入 `relay` 可看到当前范围先返回，另一个先显示未索引完再给结果；`missing` 最终才显示无结果。勾选模拟失败可验证局部重试。

```sh
node scripts/ui-check.cjs --check scoped-search --engine chromium --engine webkit
```

320/960 CSS px 验证索引尚未结束、确定无结果、局部失败、仅重试失败部分、切换范围后的晚到响应，以及键盘焦点。覆盖数和延时是模拟样本；没有实测后端索引、网关模式、读屏或真实设备。
