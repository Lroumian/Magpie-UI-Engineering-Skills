# 临时停用：截至时间不是恢复回执

**源码事实。** Magpie [offfor.js:10–18](https://github.com/yetone/magpie/blob/65148a224ccd055f2e7f4f5aefe41ab0f1096db8/internal/gui/assets/offfor.js#L10-L18) 把定时选项和手动恢复放在同一入口，[offfor.js:32–39](https://github.com/yetone/magpie/blob/65148a224ccd055f2e7f4f5aefe41ab0f1096db8/internal/gui/assets/offfor.js#L32-L39) 在切换完成后读取服务商的 `offUntil`，有值才播报预计恢复。后端 [provider_off_until.go:21–39](https://github.com/yetone/magpie/blob/65148a224ccd055f2e7f4f5aefe41ab0f1096db8/internal/provider/provider_off_until.go#L21-L39) 把有期限的停用存成 UTC RFC 3339；[60–69 行](https://github.com/yetone/magpie/blob/65148a224ccd055f2e7f4f5aefe41ab0f1096db8/internal/provider/provider_off_until.go#L60-L69) 到期后清除列表副本中的停用状态。以下延迟确认行为是独立建议，不声称 Magpie 会延迟恢复。

**研究推论。** 草稿里的时长、服务端保存的截至时间、当前是否真已恢复是三件事。只凭本地钟到点不能宣布恢复；如果权威读回还未完成，页面可以保留原时间并说明在核实。

**独立实现。** [通知队列](../examples/timed-pause.html) 始终显示最近一次确认的结果。定时模式用 `<time datetime>` 保存绝对时间并显示日期、本地时间与时区；手动模式不猜时间。到点只触发一次读回，可读到仍暂停。用户可重新查询而无需重提暂停。取消或改约时清掉旧计时。后台到点不立即读，按 [HTML 可见性事件](https://html.spec.whatwg.org/multipage/interaction.html#page-visibility) 在返回可见状态时核实；并发读合并，失败保留此前确认的到期值并说清当前未核实。新写入使旧读回失效；只有仍有效的回包可变更状态、清理等待或发提示。读回可在传输层取消，但不以取消成功替代身份校验。生产另外要验证系统时间偏差、长计时、服务端版本和真实后台节流。

- 反例：倒计时归零就把徽章写成 Active；在每秒倒数时反复更新 live region；把手动恢复渲染成空时间；旧查询回来后无条件把最新写入改回旧值。
- 验收：保存等待时不伪造已停用；到点时先核实，仍停用就明确说明；只有确认后才显示已恢复；手动模式无截止值。键盘提交和复查后保留焦点，320 CSS px 无文档横滚。模拟失败后保留此前时间；让旧查询先取到 Active、后于新暂停写入返回，确认仍是手动暂停。
- [WCAG 状态消息](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) 作为语义检查参考。示例用固定的 `role="status"` 节点播报有意义的结果，不代表已用读屏实测。

```sh
node scripts/ui-check.cjs --check timed-pause --engine chromium --engine webkit
```
