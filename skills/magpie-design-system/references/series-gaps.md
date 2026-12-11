# 趋势图：零不等于未知，也不等于没采到

**源码事实。** Magpie 在 [key_balance_own_trend.go:73–87](https://github.com/yetone/magpie/blob/47df17e62630dec4159a4e5c4f6c569ed21411ec/internal/provider/key_balance_own_trend.go#L73-L87) 缺少有效折算率且有开销时不返回趋势，而不是折算成零；[balance-curve.test.cjs:236–254](https://github.com/yetone/magpie/blob/47df17e62630dec4159a4e5c4f6c569ed21411ec/internal/gui/tests/balance-curve.test.cjs#L236-L254) 对余额为零或更低校验“已用完”以及不继续画到未来。下面的逐时段断线与文字表是独立实现，并非 Magpie 曲线行为。

**数据契约。** 时间位先按明确的窗口和时区生成。再将每个时段分成 `measured`（有限数值，包括 0）、`unknown`（已知有记录但数值不可用）、`missing`（该时段没有记录）。未知与缺失都不可算作零；如果数据源并不区分原因，不在 UI 猜测。若使用业务允许的插值，另标清来源及视觉样式，别把插值混入观测。

**独立实现。** [积分趋势](../examples/series-gaps.html) 保留 UTC 每日时间位，只连相邻有值的点；孤点也可见。最新时段未知则直接标未知，不用前一天数值冒充现在。无须悬停即可从图旁的表获取日期、数值和状态。高度/日期分箱固定于演示，迁移前按业务时区、步长、量纲与数据范围重算坐标。

- 反例：`value || 0`；删掉空时段再连线；仅用颜色区分缺失的原因。
- 验收：真零落在 0 轴，未知和缺失没有点、没有跨空白的线段；空时段不压缩时间轴；表格保留状态名称；窄屏浅暗主题都不引起文档横滚。这个测试不是读屏、真机或生产数据验收。

```sh
node scripts/ui-check.cjs --check series-gaps --engine chromium --engine webkit
```
