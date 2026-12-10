# 触摸可见的就地帮助

**源码事实。** [Magpie `advFold`（fe12465，app.js:8161–8177）](https://github.com/yetone/magpie/blob/fe12465846f2bf255637d15dfbf562ca77ee3ca1/internal/gui/assets/app.js#L8161-L8177) 用原生 `details/summary` 把标题和内容作为纵向块放入页面或编辑器。[模型侧栏短提示（7a22122，app.js:5421–5447）](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L5421-L5447) 是另一种独立提示机制。两者不是同一控件的移动端/桌面端变体；没有据此认定 Magpie 原生移动端支持。

**研究推论。** 按信息重要性和持久性选语义，不按屏幕宽度猜输入设备。关键结果、错误或影响直接写在控件旁。可跳过但需要展开阅读、有链接或需要和表单同时保留的说明，用有名字的独立入口。仅补充短文本才考虑 tooltip；不要通过长按、第一次点击拦截主按钮或在触屏上模拟悬停来揭示必要信息。

**独立实现。** [通知策略示例](../examples/touch-help.html) 中主说明总可见，额外帮助用真实的 `summary`，把扩展内容放在后续 DOM 中。原生元素无需重复写 `role`/`aria-expanded`。需要自定义时改用原生按钮，`aria-expanded` 与实际显隐同步，必要时用 `aria-controls` 指向内容；可参考 [W3C APG Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)。44 CSS px 是本示例的触控目标预算，不等同于 [WCAG 2.2 AA 下的最小目标与例外](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)。

- 就地展开，不移焦、不覆盖字段，点击别处不收起；重复按入口关闭。不要拦截 Escape：这是普通页面内容，不是弹窗；若改做浮层则重新定义 Escape、外部点击与返焦。
- 文本容器允许断开长标识，并保留默认可见展开标记和明确焦点环。关闭后内部链接不得留在 Tab 路径中。JS 禁用时键盘操作仍可用。
- 反例：仅有问号悬停或 title；把链接塞进 `role="tooltip"`；点击帮助导致浏览器重建表单、丢失草稿。

```sh
node skills/magpie-components/tests/touch-help.cjs chromium webkit
```

验收：320 CSS px 上用浏览器可信触摸事件开关、点击相邻控件不收起、不横滚和不丢草稿；无 JS 下用 Tab、Space 和 Enter 检查焦点与展开。WebKit 测试环境可发可信触摸事件，但 `navigator.maxTouchPoints` 仍报 0；组件不依赖该值。未覆盖真机读屏、原生 Safari、系统放大和各平台的完整链接 Tab 偏好。
