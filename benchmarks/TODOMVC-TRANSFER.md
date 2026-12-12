# 第二个应用：TodoMVC 待办编辑与过滤

**进度：原版和人工校准版均已双引擎验收，尚无模型样本。** 与 [Nexus 文档的策略标签页](NEXUS-FLOW-AB.md) 不同，这里是原生 JavaScript 列表和真实 URL 过滤，不应照抄 tablist。两者都可以核对键盘焦点、选中语义和视图切换，但应保留各自的导航模型。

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

用[冻结题面](tasks/todomvc-edit.md)继续独立评测。人工校准用于查评分器，不是模型样本。仅在可核对同模型、同预算、可运行且无额外付费时，再做配对；原版**不是**无技能组，试点不能证明使用 Skills 会提高模型分数。

## 双引擎隔离校准（v0.2.95）

在固定 TodoMVC 的本地副本，用项目 `package-lock.json`、`npm ci --ignore-scripts` 和原 `npm run build` 构建四份产物，未改依赖、路由或存储。移植方案如下，便于独立重做：

1. 在每行保留既有双击，同时加原生编辑按钮，名称带当前待办标题；按键或指针共用一个进入编辑入口。标签文字给可见按钮和原有删除位预留空间，不用透明覆盖层。
2. 显式 Enter 提交或 Escape 取消完成后才回该行编辑按钮；普通 blur 沿用原保存语义，不把焦点拉回。空标题沿用删除，使用仍可达的添加框作为显式操作后的兜底。
3. 按已生效的 URL 片段更新过滤链接的当前状态，保留原链接和历史，不增加 tablist。编辑入口不是过滤触发器。

按上节原检查入口复跑，结果见[完整校准回执](results/todomvc-calibration.json)。下表为**每引擎**在 320/960 两宽度各 13 项的合计，两引擎一致：

| 本地变体 | 通过 / 未通过 | 检出的失败 |
|---|---:|---|
| 原版 | 18 / 8 | 编辑键盘入口、Esc 回焦、Active 和 Completed 的当前语义 |
| 校准版 | 26 / 0 | 无 |
| 拿掉编辑按钮激活绑定 | 24 / 2 | Tab 能到按钮，但不能进入编辑 |
| 拿掉回焦调用 | 24 / 2 | 只打坏 Esc 回焦检查 |
| 拿掉当前语义更新 | 22 / 4 | 只打坏两条过滤链接的当前语义 |

额外人工复核 320 px 的 Chromium：实际用 Tab 到达行按钮，Space 进入，Enter 提交并回到改名后的按钮；截图只用于本轮审查。未改上游、未公开其改造代码，窄屏无页面级横溢出不等于文字排版全部过关；真实读屏、触屏、IME 与模型 A/B 仍未验证。
