# 本地就绪与外部批准

**源码事实。** Magpie [`app.js:1525–1535`](https://github.com/yetone/magpie/blob/a045904388c32d0ade72c279632f6fc1d4b688ae/internal/gui/assets/app.js#L1525-L1535) 在 `chosenIn` 分支给出目标应用与选择、批准动作，复制按钮随文换行并拦截冒泡。[上游测试](https://github.com/yetone/magpie/blob/a045904388c32d0ade72c279632f6fc1d4b688ae/internal/gui/tests/infinitary-row.test.cjs#L63-L94)检查未连接时无复制入口、翻译与窄屏换行、复制不切换行，不声称拿到外部批准或菜单项数量。

**推论。** 跨应用接入最容易误解的是“这里配置好了”被读成“那里已经能用”。应说明动作发生在哪边、批准之后如何确认。只有具备可信回执且操作确实依赖批准时，才按回执开放依赖动作；没有确认能力时写“未验证”，不要承诺能检测或假装成功。

**独立规则。** [Field Notes 模拟接入](../examples/external-approval.html) 用常驻本地准备单和独立批准状态。待批准与查询不到分开，重查不重写本地包；把回执绑定到当前配置版本，替换包会作废旧回执；检查按钮稳定可聚焦，重复请求不提交。对已经确认的配置是否允许后台复查期间继续使用，由实际权限和产品语义决定；这个模拟采用“仅当前确认才启用”。不显示真实密钥、不生成实际文件、不调用网络。

**反面案例与验收。** 把本地准备写成“可以使用”，或者凭旧文件的成功回执解锁新版。以 Enter/Space 操作两区，核对等待、未知和已确认，重试保留同一版本与焦点；模拟旧版成功比新版回执先到，新版仍锁定。移动尺寸确保两块状态和动作可读。没有真实外部授权、可用性探测或读屏测试。

```sh
node scripts/ui-check.cjs --check external-approval --engine chromium --engine webkit
```
