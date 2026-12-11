# 跨组件验收：图表、事件列表、阅读位置和草稿

**源码证据。** Magpie 的 [余额绘制与读数数据](https://github.com/yetone/magpie/blob/47df17e62630dec4159a4e5c4f6c569ed21411ec/internal/gui/assets/app.js#L17278-L17294) 与 [reader 测试工具的容器滚动](https://github.com/yetone/magpie/blob/fe12465846f2bf255637d15dfbf562ca77ee3ca1/internal/gui/tests/reader.cjs#L88-L124) 是不同模块的观察来源；后者不是生产刷新算法。下面的页面、数据和组合验收是独立实现。

| 状态 | 所有者 | 刷新能做什么 |
|---|---|---|
| 最新采样与事件集 | 数据快照 | 增补真实观测，按事件 ID 去重 |
| 日期查询与草稿 | 当前用户 | 刷新不改日期与草稿；用户点击事件才主动换日期 |
| 焦点和位置 | 当前用户与列表容器 | 原节点仍在就复用；上方插入时只对该容器校正读取偏移 |

**验收顺序。** 在 [投递运维页](../examples/ops-composition.html) 选中历史的真零、写草稿，再聚焦列表深处的旧事件。模拟一批数据同时新增顶部事件和真实的最新读数，检查：新点出现但旧缺口仍在；日期和草稿不变；原按钮仍持有焦点；原行相对列表位置差 ≤2 CSS px，外层不动；同一事件重放不重复。最后用 Enter 激活原事件，验证在保留焦点时，明确的用户操作仍能改日期。

**反例。** “刷新时为方便把新事件选中”、全表 innerHTML 重画丢失当前按钮、 prepend 后只保留原 scrollTop、将最新未知写成零。分别检测数据、焦点和几何；仅比较最终截图不能辨认问题。这里的刷新是本地事务，不覆盖网络慢回包、虚拟化、原生桌面或实际读屏。

```sh
node scripts/ui-check.cjs --check ops-composition --engine chromium --engine webkit
```
