# 同名技能不能按名字替换

**源码事实。** Magpie [同名行](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L12498-L12535)显示路径、涉及的工具、同源或不同源状态及比较入口；采用库版本的文案说明原副本会备份。[默认询问分支](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L12539-L12558)只针对新选中的同名冲突目标，已有保留或采用策略时走另外分支。[上游回归](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/tests/same-name-skill.test.cjs#L177-L207)断言打开询问不发写入、保持本地副本不发写入、采用只发送指定工具，并保留滚动位置。这不证明上游使用独立来源 ID、事务守卫或版本比较。

**规则。** 展示可辨认的范围、来源路径或仓库、当前与候选版本；可见名称只是标签。操作绑定到不可变目标 ID、候选来源 ID 和版本，确认时再核对当前版本；真实后端应原子检查期望版本和权限，不能只靠客户端拦按钮。取消不写入。冲突明确显示保留和采用的后果，不在打开比较时顺带启用。只有确认原件确实留存且可取回，才说保留或备份。

**独立示例。** [来源选择器](../examples/source-choice.html)把两个同名目标绑定到各自 ID。团队仓库固定，模拟版本刷新使已打开比较失效；原生对话框默认焦点在保持原来源，退出回原按钮。采用动作只改目标的内存绑定，不执行安装、文件移动或网络调用；个人副本路径作为保留信息展示，不请求真实备份。

**反面案例与验收。** 以显示名批量改两条、开比较就写、确认过时版本。320/960 CSS px 使用键盘比较、保持、Escape、重开与确认；核对目标范围、路径、版本、另一目标不变、返回焦点与无横向溢出。检查比较失效时阻止确认。这个例子没有验证真实安装、备份还原、多用户并发或读屏体验。

```sh
node scripts/ui-check.cjs --check source-choice --engine chromium --engine webkit
```

## 批量预览：把可添加项与冲突分开

**源码事实。** Magpie [`ownFirst` 的 `ask/rest` 分流](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L12543-L12558)区分同名冲突目标和其余目标；[全局策略确认](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L11036-L11069)列出受影响技能和来源路径，说明策略会影响之后的更新。[回归](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/tests/skill-own-way.test.cjs#L207-L227)在选择采用库版本之前没有策略写入。本例的逐项目预览与失效机制是独立实现，不是对上游策略的复述。

**规则。** 把当前已相同、可直接添加/更新、会改变活动来源的冲突分开。冲突默认保留，需要逐个明确选择；当前已相同的不发送写入。预览列出对象、来源、版本及将改变的数量；关闭或取消不写入，也不保存全局偏好。提交只用用户勾选的目标及同一份版本快照；版本有变时允许重新审阅，但不能自动沿用对此前冲突的许可。真实多目标写入若不能原子执行，反馈按实际结果区分成功、保持和失败，不用一个总成功遮住失败。

**验收。** 模拟两个同名个人副本和一个空位，确认预览不写、取消不写、仅应用安全子集、显式选择个别冲突、相同版本不重复更新。打开预览后换候选版本，按钮禁用且提交处理器也拒绝；重开后冲突仍默认保留。无真实批处理、网络或安装。

## 批量结果有成功也有失败

**源码事实。** Magpie [批量更新 Skill](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L10870-L10895)区分已更新、新装、消失、保留本地修改和未更新，失败时仍报告同批成功；[处理同名技能的写入入口](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/library.go#L1484-L1488)按目标映射委派处理，与批量更新回执不是同一个接口。下面的逐行重试不是 Magpie 行为断言。

**独立规则。** 总结是逐项结果的汇总，不把失败说成整批失败，也不把重试当重新应用同一批。只对已确认未写入、可重试的目标执行重试，绑到原候选版本和该目标原绑定。未知是否落库则先查询实际状态；不能查时提示不确定，不盲重发。版本或目标绑定变化要求重新预览。列表稳定、不改已成功行，未动的行不记尝试次数；可用测试日志或回调验证请求确实没有发出。

**验收。** 接通模拟故障后，Desktop editor 成功，Review runner 保留，Build helper 报失败且保持原来源。重试只增加 Build helper 的尝试次数，成功行内容、保留行和焦点不变。候选刷新后，旧重试按钮和处理器均拒绝提交。使用纯内存模拟，不验证真实文件写入、授权、归档或网络超时后的恢复。
