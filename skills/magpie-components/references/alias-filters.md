# 改显示名，不改实际筛选与统计

**源码事实。** 固定 Magpie [Usage `page.js:1703–1714`](https://github.com/yetone/magpie/blob/b69d71ccb25ac68a0125a74f45d7f7c8588fb91f/internal/gui/assets/plugins/usage/page.js#L1703-L1714) 把原始 `r.agent` 作为外观更新的 client 键，写回 `agentName` 与图标。[筛选器 :4478–4481](https://github.com/yetone/magpie/blob/b69d71ccb25ac68a0125a74f45d7f7c8588fb91f/internal/gui/assets/plugins/usage/page.js#L4478-L4481) 分别绑定 `a.id` 与 `a.name`，[请求参数 :2585–2592](https://github.com/yetone/magpie/blob/b69d71ccb25ac68a0125a74f45d7f7c8588fb91f/internal/gui/assets/plugins/usage/page.js#L2585-L2592) 用选择的 `ledAgent` 发查询。[同一提交的后端测试 :128–139](https://github.com/yetone/magpie/blob/b69d71ccb25ac68a0125a74f45d7f7c8588fb91f/internal/gui/client_looks_test.go#L128-L139) 给 `other` 起显示名后仍可按原键找到。这是特定客户端筛选/显示链路；不是任意分组都能安全改名的证明。

**可迁移规则。**
1. 用稳定业务键作存储、筛选选项值和点选身份；标签仅展示。更新标签允许与别的标签相同，但必须保留可见限定词。按显示名搜索可以找多个实体；按实体筛选只能取同一个 ID。明确区分这两个操作。
2. 选项文字按 ID 就地更新，不销毁表单或把当前选择重置到「全部」。统计用选定 ID 对应的数值累计；只改别名时无须重新计算或写入历史数据。真正变更分组口径、合并身份或重分历史是另一次明确操作。
3. 对未归类来源保留独立桶，不从别名或首字母推断具体实体。空白别名应显示可读错误或提供单独重置动作，不能把所有空名合并。服务端实现另需验证租户/账号授权和迟到响应，不能把客户端表单限制当权限保障。

**独立例子。** [客户端用量表](../../magpie-design-system/examples/client-identity.html) 允许给两项样例编辑显示名。原名相同仍分别是 1,408 / 642 个请求；改成新同名后仍独立，全部保留 2,159；未知桶仍 18。别名只留在当前页，不跑网络，也不持久化。选择器不会重建，保存后键盘焦点留在原控件；来源标签始终保留。

**反例。** 将筛选判断写成 `row.name === selected.name` 或把别名回写到请求记录。两项刚好同名时，两者即串行进入选择；切换主题或加头像都不能修复这个数据模型错误。

```sh
node skills/magpie-design-system/tests/client-alias.cjs chromium webkit
```

验收原有同名、改名后出现新的同名、空格校验、未知客户端、切回全部、行节点与焦点稳定。Chromium / WebKit 各在 320 / 960 CSS px 实测；没有对生产数据仓库、缓存或读屏作结论。
