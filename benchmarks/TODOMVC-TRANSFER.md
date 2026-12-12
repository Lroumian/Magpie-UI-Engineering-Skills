# 第二个应用：TodoMVC 待办编辑与过滤

**进度：已锁定原始应用并实测基线，尚未运行改造样本或模型。** 与 [Nexus 文档的策略标签页](NEXUS-FLOW-AB.md) 不同，这里是原生 JavaScript 列表和真实 URL 过滤，不应照抄 tablist。两者都可以核对键盘焦点、选中语义和视图切换，但应保留各自的导航模型。

## 锁定范围

选 [TodoMVC JavaScript ES6](https://github.com/tastejs/todomvc/tree/ff43b02e59dfa604386bb382034b2cd07c2bcd8a/examples/javascript-es6) 的公开完整示例，而不是特制正例。此次只读 [ff43b02](https://github.com/tastejs/todomvc/commit/ff43b02e59dfa604386bb382034b2cd07c2bcd8a) 原仓库自带的 dist：不改原仓库、不重新构建、不提交其源码或产物。比对了 bundle 的 source map，`view.js`、`controller.js`、`template.js`、`app.js` 的映射源码与本次同提交文件字节一致。四个浏览器用到的 dist 文件各有 SHA-256。原项目声明见 [MIT 许可](https://github.com/tastejs/todomvc/blob/ff43b02e59dfa604386bb382034b2cd07c2bcd8a/license.md)；本仓库只保存原创检查、题面和测量结果。

- **目标源码事实：** [编辑入口绑定双击](https://github.com/tastejs/todomvc/blob/ff43b02e59dfa604386bb382034b2cd07c2bcd8a/examples/javascript-es6/src/view.js#L152-L154)；[进入编辑和退出](https://github.com/tastejs/todomvc/blob/ff43b02e59dfa604386bb382034b2cd07c2bcd8a/examples/javascript-es6/src/view.js#L24-L54)开时聚焦，关时删除输入节点而不显式回焦；[过滤渲染](https://github.com/tastejs/todomvc/blob/ff43b02e59dfa604386bb382034b2cd07c2bcd8a/examples/javascript-es6/src/view.js#L7-L10)只改选中 class。当前示例采用[内存 Store](https://github.com/tastejs/todomvc/blob/ff43b02e59dfa604386bb382034b2cd07c2bcd8a/examples/javascript-es6/src/store.js#L1-L25)，不把跨刷新持久化列为修复条件。
- **迁移推论：** [Magpie 具名编辑入口](https://github.com/yetone/magpie/blob/81e3f135a36be5566857a36506f171ec851101d3/internal/gui/assets/plugins/routing/client.js#L3323-L3328)与原动作分开，此例可借用其可定位的独立入口；回焦和过滤链接的 `aria-current` 是这个应用自己的验收要求，不宣称来自 Magpie。这不是把远程标签延时模式硬套到本地过滤链接。

## 实测和复跑

Chromium 140 和 Playwright WebKit 26.5，各测 320 / 960 CSS px。每个宽度 13 项，包含真实按键与双击、不改原文、保存后过滤往返、正确链接和焦点、当前路由语义、窄屏页面横溢出及意外请求/异常。应用素材从白名单路由回放；辅助 `learn.json` 明确返回 404，不加载在线学习栏或 GitHub 计数；不装依赖、不访问生产服务，也不向模型发请求。

在本仓库运行下列命令，路径指向已审过的指定提交产物，先安装本仓库验收所需的 Playwright 浏览器（见 [浏览器测试文档](../docs/BROWSER-TESTS.md)）。

```sh
node benchmarks/todomvc-edit-check.cjs PATH/TO/examples/javascript-es6/dist chromium
node benchmarks/todomvc-edit-check.cjs PATH/TO/examples/javascript-es6/dist webkit
```

默认只出报告；`--require-pass` 在断言未全过时返回 1，输入或执行问题返回 2。路径拦截不是执行沙箱，不运行未审查的生成产物。记录见 [Chromium](results/todomvc-baseline-chromium.json) 与 [WebKit](results/todomvc-baseline-webkit.json)。

每个引擎两轮报告逐字节一致，严格模式的报告相同且退出 1；每引擎合计 18 过、8 未过。原版的双击编辑、Esc 保留原文、Enter 保存、过滤往返均工作；无可从 Tab 进入的编辑按钮，Esc 未回到对应编辑入口，两个过滤链接都未暴露当前路由。未测试真实读屏、触屏、中文输入法或系统级焦点；未要求新增动画。

## 下一步

用[冻结题面](tasks/todomvc-edit.md)制作隔离校准版，先证实缺项可在两引擎修正且业务不变，再做“重新删掉编辑入口或当前态”的坏例。仅在可核对同模型、同预算、可运行且无额外付费时，再做配对；原版**不是**无技能组，试点不能证明使用 Skills 会提高模型分数。
