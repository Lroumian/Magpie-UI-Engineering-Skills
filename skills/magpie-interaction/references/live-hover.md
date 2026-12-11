# 更新真实数据，别把悬停与焦点一起刷新掉

## 源码事实

- Magpie [托盘路由的节点缓存和 `prKids`](https://github.com/yetone/magpie/blob/618218c8315227dfc41dc2878baa42bff74e8a65/internal/gui/assets/plugins/routing/client.js#L14581-L14594) 按请求 ID 保存行，只移动不在目标位置的节点，不用整表 `replaceChildren`。[`renderPanel` 的行更新](https://github.com/yetone/magpie/blob/618218c8315227dfc41dc2878baa42bff74e8a65/internal/gui/assets/plugins/routing/client.js#L14624-L14644) 在已有节点调用 `morphRow`，同步清旧 ID，保持容器滚动位置。
- [上游回归](https://github.com/yetone/magpie/blob/618218c8315227dfc41dc2878baa42bff74e8a65/internal/gui/tests/panel-routing-hover.test.cjs#L98-L129) 让指针原地经过多次模拟更新，逐帧比对悬停、节点身份与请求完成前后的状态；结果就绪后还能点同一行。最新上游提交更新了该测试，以上结论锁定已经核对的版本。

## 推论与独立做法

- 局部实时数据变了，就更新对应字段，不用数据是否完全相同决定整个列表能不能稳。用业务 ID 绑定可交互节点；数字固定宽度或列布局，避免内容增长盖住指针目标。
- 悬停、键盘焦点和用户固定选择是三种状态。在[原创检查台](../examples/live-hover.html)中，短暂检查不会写入固定选择，也不会抢焦。指针从行移到预览区域可继续读，离开整个比较区才恢复键盘焦点对应内容或已固定行。只有显式点击或键盘激活才固定。
- 自动更新时不对每个变化播报；保留可访问状态描述，固定选择的确认才是这里的 Live Region 内容。悬停不能是获取关键信息或选择行的唯一方式。不能保留节点时，按稳定业务 ID 和视口偏移恢复阅读位置，不要把该方案等同于留住 hover。
- 不要求缓存已移除内容。真实删除、重排、异步竞态与虚拟列表需要另外定义焦点后继、位置和过期响应规则；这里的数据不排序，也不删除。

反例：每次定时器更新销毁并重建所有按钮；把鼠标进入当成确认；只看最后一张截图就说没有闪跳。

## 验收

```sh
node skills/magpie-interaction/tests/live-hover.cjs chromium webkit
```

320/960 CSS px 真鼠标指向第二行，键盘焦点留在第一行。固定页面时钟跑六次模拟更新，逐帧检查相同节点、悬停命中、背景色与焦点，验证移到预览区后不抢焦、离开后回到原检查对象。最后用 Space 固定。不是实机帧率、读屏、真触屏或生产网络测试。
