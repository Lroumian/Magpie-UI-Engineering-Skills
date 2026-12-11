# 只在用户要求时定位

**源码事实。** Magpie Routing [client.js:3809–3840](https://github.com/yetone/magpie/blob/65148a224ccd055f2e7f4f5aefe41ab0f1096db8/internal/gui/assets/plugins/routing/client.js#L3809-L3840) 的 `openNamed` 用 `scrollOnPurpose` 决定是否将 model chip 滚入视图；定位分支之外仍高亮匹配项。[官方回归用例开头](https://github.com/yetone/magpie/blob/65148a224ccd055f2e7f4f5aefe41ab0f1096db8/internal/gui/tests/routing-open-names.test.cjs#L2-L10) 明确区分读者点击与页面触发。这不证明上游只滚动一个嵌套容器或采用下面的焦点策略。

**研究推论。** “标出当前项”和“带我去当前项”是两种权限不同的意图。批量更新、恢复快照或后台选择可以改标记，但不能沿用定位命令的滚动和聚焦副作用。不要从「数据变了」自动推导导航意图。

**独立实现。** [队列检查器](../examples/intentional-reveal.html) 以稳定 ID 保存标记。后台更新仅替换 `aria-current`；显式按钮由键盘或指针激活后先只补目标列表的最小滚动差，再使用 [focus 的 preventScroll](https://html.spec.whatwg.org/multipage/interaction.html#dom-focus) 放焦点。只有在宿主列表已经可见时才使用这套局部定位；导航到完全不在屏内的面板需要另定义外层滚动契约。默认即时定位，让键盘用户立刻看到目的地。可选平滑方式见 [接管规则](../../magpie-motion/references/reveal-handoff.md)；长列表若虚拟化，应在目标行挂载后再测量与聚焦，并撤销过期定位。

- 反例：后台更新每次调用 `scrollIntoView`；用普通 focus 触发浏览器默认外层滚动；已在眼前仍强行居中。
- 验收：外层与列表都有非零滚动偏移时，背景更新能高亮屏外目标，但两处坐标、草稿及焦点不变。显式定位只改列表坐标，焦点落到完整可见的行；重复定位不移动。
- 适用：队列、设置清单、查询结果与详情面板。独立示例不是 Magpie 桌面、自动播报或生产数据验证。

```sh
node scripts/ui-check.cjs --check intentional-reveal --engine chromium --engine webkit
```
