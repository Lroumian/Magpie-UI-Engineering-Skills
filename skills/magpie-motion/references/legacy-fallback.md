# 缺动效或弹窗能力时，保留同一个任务

**源码事实。** 锁定 Magpie [`old-webkit.test.cjs:111–132`](https://github.com/yetone/magpie/blob/5d16ddaf45bdbf8fbac33e868a5678ae9b0b87a9/internal/gui/tests/old-webkit.test.cjs#L111-L132) 检查较新的语法与内建 API，[同文件 :219–244](https://github.com/yetone/magpie/blob/5d16ddaf45bdbf8fbac33e868a5678ae9b0b87a9/internal/gui/tests/old-webkit.test.cjs#L219-L244) 检查 CSS 兼容性，[同文件 :294–331](https://github.com/yetone/magpie/blob/5d16ddaf45bdbf8fbac33e868a5678ae9b0b87a9/internal/gui/tests/old-webkit.test.cjs#L294-L331) 在 Playwright WebKit 引擎移除选定内建能力后运行面板和窗口。这不是在 macOS 12 真机实测的证据，也没有证明上游采用本示例的原地表单方案。

**可迁移规则。** 将「有原生阻断层」「有可取消、可结算的动效」「基本编辑状态」分开检测。不要只判断浏览器名字、只看 `animate` 是否存在，或让 `finished` 承担提交状态的职责。缺少依赖时不创建几何轨迹，使用 `hidden` 直接到终态；不要靠给元素设置无效的 expando 属性模拟 **inert**。测试移除能力的运行分支之外，真的承诺支持旧 WebView 时，还要检查打包后 JS/CSS 能否解析、必要 API 是否可用，并跑真实宿主。

**独立实现。** [归档设置](../examples/disclosure-shell.html) 的增强路径是原生 `showModal()` 加可选高度动效。缺 `animate`、`Animation.finished` 或 inert 接口时，保留原生弹窗、静态开合和浏览器默认 Escape/返焦。缺原生 `showModal` 时，把同一份控件放到页面内有名称的编辑区域，使用 Done 关闭并返焦。页面其他控件仍可操作，不伪造 `aria-modal` 或用手写 Tab 圈掩盖背景可达性。若任务必须阻断背景（认证、不可逆操作确认），不能用非模态区降级成可绕过的确认，应另提供满足任务的整页流程。这不是无 JavaScript 版本。

**反例与验收。** 只判 `animate`，运行时缺 `finished` 后仍留下高度动画；或直接把不支持 `showModal` 的层改为 `display:block`、还标成模态。双引擎分别遮蔽 `animate`、`finished`、inert、`showModal` 和一组组合缺失；验证静态开合、真实键盘 Tab、即时显露与收起、焦点返回和单份编辑状态。测试只是现代引擎注入能力遮蔽，不能证明兼容旧 Safari 的 JS 解析、原生渲染或真实读屏。

```sh
node skills/magpie-motion/tests/matrix.cjs chromium webkit
```
