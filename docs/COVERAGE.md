# 覆盖状态 / v0.2.91

来源快照：`yetone/magpie` 与 `Lroumian/magpie` 的 main 都是 [7a221222](https://github.com/yetone/magpie/commit/7a221222aba91424976620debf5dfd2fc5acce59)。这是初轮核对时的分支状态。新增滚动证据锁定在上游 [8c65b4c](https://github.com/yetone/magpie/commit/8c65b4ca608745ceb9e1e5a0f042f6f8b9707af0)，此前证据不回标到新版本。本轮比对上游 main [a6dc8ab](https://github.com/yetone/magpie/commit/a6dc8abdec6ba1300a45b465e5a8ff5dc7823e26)，fork main 仍在 `7a22122`。

| 范围 | 首轮证据 | 未覆盖/下一轮 |
|---|---|---|
| 设计系统 | 主应用样式、语义变量、主题对比度与客户端图标降级 | 逐类字号与密度、插件各主题 |
| 动效 | 局部变化提示、主 GUI 与插件过渡、运行中减动效、浮层重排、关闭宿主时清理子层和入场轨迹、非线性反转、折叠同步高度、轻量折叠与滚动接管；[Chromium/WebKit 回归矩阵](BROWSER-TESTS.md) | 真实宿主的帧率、原生窗口与长列表；[长表单 Chromium 压测基线](../benchmarks/DISCLOSURE-PERF.md)已建立 |
| 交互 | 键盘、IME、焦点、点击与反馈、持续更新时悬停不闪、菜单逐层退出与返焦、剪贴板拒绝后的键盘恢复、并行验证逐项结果、局部重试和取消后旧结果隔离 | 触摸、跨屏与拖拽替代方案深测 |
| 组件 | 能力与配置值分离、异步保存与验证、模型选择、排序列表/表格、稳态刷新、显示名与筛选口径、响应竞态与重建列表滚动锚定、高级设置折叠、错误显露、提示气泡与 320 CSS px 仿真触摸就地帮助 | 实机触摸与读屏、输入错误、虚拟列表完整矩阵 |
| 布局 | 桌面/窄屏的样式及滚动边界、编辑区能力降级、可调侧栏的主区空间预算、工具栏按优先级收纳与保焦、固定操作区避开焦点和错误、随设置变化的紧凑图解 | 宿主插件壳和原生平台差异 |
| 工程评审 | 复用状态、加载失败与负例、视觉与键盘测试规程、三题共用盲评表与关键状态截图、工单归档失败和移除时的焦点恢复；[有无技能盲测计划与产物复跑](../benchmarks/PROTOCOL.md) | 真实项目 A/B 任务表现、Firefox、原生 WebView |
| 宿主 | 标准 SKILL.md、首读预算与加载记录验收；Codex、Claude Code、OpenCode 均确认 7 个；Magpie 项目分发后实际在 Codex 发现全部 | Windows 原生、四工具自动调用及生成基准 |

证据入口：各 `skills/<id>/references/evidence.md`。课题状态是抽样，不是宣称覆盖整个源码。每轮记录两个分支 SHA，按 GUI 路径过滤 diff；旧结论保留原链接，新结论明确适用版本。

## 下一批源码样本

已对比上游 `a6dc8ab…fe12465` 的文件变更（37 个提交），用户 fork main 仍在 `7a22122`。以下区分上游定位和独立示例：

- [Advanced 折叠的窄屏与状态保留测试](https://github.com/yetone/magpie/blob/fe12465846f2bf255637d15dfbf562ca77ee3ca1/internal/gui/tests/provider-advanced-fold.test.cjs#L54-L97)：上游测试固定窄屏及五种语言，验证重绘后保留手动开合状态。错误显露已有[独立示例与回归](../skills/magpie-components/references/advanced-disclosure.md)；外层随高度变化的连续反转已有[独立双引擎示例](../skills/magpie-motion/references/disclosure-shell.md)，保留原证的算法差异。
- [重绘后寻找滚动容器](https://github.com/yetone/magpie/blob/fe12465846f2bf255637d15dfbf562ca77ee3ca1/internal/gui/tests/reader-wheelto.test.cjs#L29-L58)：上游的测试辅助代码覆盖“元素短暂不在容器内”和“始终不在容器内”。这是测试工具层证据，不是 Magpie 的业务交互约定。

本轮上游 main 读到 [ee17f8e](https://github.com/yetone/magpie/commit/ee17f8e7b752b76c180d3e7e832e3a7a0f2caa35)，fork main 仍为 `7a22122`；新提交的 GUI 变更集中于同步和国际化，以上规则证据继续锁定已审计的 `fe12465`，不自动迁移行号。

v0.2.6 调查时上游 main 为 [0c7e192](https://github.com/yetone/magpie/commit/0c7e192902aa08359824a0f5f08e397ac72e2c62)，较 `ee17f8e` 的 GUI 差异在路由工具相关；fork 仍为 `7a22122`。折叠证据仍钉在核对过的 `fe12465`。

v0.2.7 调查时上游 main 为 [8eba3cc](https://github.com/yetone/magpie/commit/8eba3ccf41cfff8ed533a370e6c0721dc641b2c6)，较 `0c7e192` 的 GUI 变更在同步设置及翻译；fork 仍为 `7a22122`。动效证据继续固定在已审计版本。

v0.2.8 调查时上游 main 为 [7bdf642](https://github.com/yetone/magpie/commit/7bdf642cb1fe7c98b4dc1f9536cf16e5641fb453)，比 `8eba3cc` 多一提交，无 GUI 路径变化；fork 仍为 `7a22122`。轻量箭头为独立实现，不归因于上游。

v0.2.9 调查时上游 main 为 [1cc1b40](https://github.com/yetone/magpie/commit/1cc1b40abb8f5bb5d7f3c3d6e7b7f0fd9a9f3240)，较 `7bdf642` 多一提交，无 GUI 变化；fork 仍为 `7a22122`。气泡证据锁定已审计的 `7a22122`。

v0.2.10 复核上游 `1cc1b40` 与 fork `7a22122`，分支未变化；参照既有 `advFold` 与 tooltip 证据，新增组件自己的触屏帮助。下一批回到已发现的滚动容器重建，验证恢复与用户接管是否能同时成立。

v0.2.11 复核上游 [d818f69](https://github.com/yetone/magpie/commit/d818f697a491a323f8403b2253299b0291b1844c)（两个新提交，没有 `internal/gui/` 改动，含插件宿主路径）；fork 仍为 `7a22122`。固定 `fe12465` 的测试辅助证据并补独立列表恢复；下一批检查嵌套容器对滚轮测试和业务滚动的影响。

v0.2.12 复核上游 [9b5082f](https://github.com/yetone/magpie/commit/9b5082f62f46d07c32bae0bcbed7e539ad9dfad8)（新增一个网关提交，无 GUI 路径变化）；fork 仍为 `7a22122`。从固定 `fe12465` 的测试工具提取滚轮命中原则并加独立 CSS 对照；下一批查弹窗动效播放中改变系统减动效偏好时的收尾。

v0.2.13 复核上游 [c3f8133](https://github.com/yetone/magpie/commit/c3f8133926c4d9b4f730ad52380913e6a01ade46)（比前轮多两提交，无 GUI 路径变化），fork 仍为 `7a22122`。扩展几何浮层的运行中偏好测试；下一批验证非线性动效反转时不能用原始时间比重建画面。

v0.2.14 复核上游 [5d16dda](https://github.com/yetone/magpie/commit/5d16ddaf45bdbf8fbac33e868a5678ae9b0b87a9)（新增两提交，含 GUI 的余额预设与旧 WebKit 测试路径），fork 仍为 `7a22122`。缓动证据保留固定旧版；下一批看缺少关键动效 API 时如何保留状态与交互，结合旧 WebKit 的实际兼容点。

v0.2.15 复核上游 [b69d71c](https://github.com/yetone/magpie/commit/b69d71ccb25ac68a0125a74f45d7f7c8588fb91f)（新增三提交，GUI 涉及 Usage 客户端显示），fork 仍为 `7a22122`。依据固定 `5d16dda` 的旧 WebKit 检查做独立能力缺失回归；下一批审计 Usage 表格身份标签与缺图标时的降级。

v0.2.16 复核上游 [3d47e7a](https://github.com/yetone/magpie/commit/3d47e7a12e20494de2cac22fc2d8eafd6119204e)（新增两提交，无 GUI 路径改动），fork 仍为 `7a22122`。固定 `b69d71c` 的 Usage 身份证据；下一批验证显示名变化时，筛选与统计仍按真实键而不串到同名客户端。

v0.2.17 复核上游 [cf2ca6c](https://github.com/yetone/magpie/commit/cf2ca6c79305f4847d99540b738618873de55e59)（新增四提交，GUI 含远程配置探测结果），fork 仍为 `7a22122`。沿用固定 `b69d71c` 的 Usage 筛选证据；下一批审计已保存但连通性未通过时的表单提示，分开存储回执和探测结果。

v0.2.18 复核上游 [b25360f](https://github.com/yetone/magpie/commit/b25360fef8a760c24e7ce640bd8254fbb470a097)（新增九提交，GUI 含按供应商能力显示的高级选项），fork 仍为 `7a22122`。保存警告锁定 `cf2ca6c`；下一批检查高级配置只在支持时出现，以及显式关闭、未配置和不支持三者如何提交。

v0.2.19 复核上游 [d9da968](https://github.com/yetone/magpie/commit/d9da968b789ca9e314fca4aacb943602f96f7143)（两个提交，GUI 涉及复制降级和登录说明）；fork 仍为 `7a22122`。能力门控固定审计 `b25360f`，继承和清除是独立示例；下一批审计自动复制失败时的手动路径。

v0.2.20 复核上游 [ededd3b](https://github.com/yetone/magpie/commit/ededd3bb2040dfd532cff23e88749d39b293a8c1)（新增四提交，GUI 涉及路由策略说明图和提供者状态等），fork 仍为 `7a22122`。本轮复制证据固定 `d9da968`；下一批审计策略切换时跟随更新的小图解，重点看窄屏、长文案和不靠颜色读懂。

v0.2.21 复核上游 [f74b319](https://github.com/yetone/magpie/commit/f74b3199dbde322e8a665780c654d1a107e0cca7)（三个提交，GUI 涉及同步与插件/提供者状态），fork 仍为 `7a22122`。轮转图证据固定 `ededd3b`，原创图使用 HTML 列表；下一批在已有图解上研究轻量动效，验收连续切换与减动效。

v0.2.22 复核上游 [19fb531](https://github.com/yetone/magpie/commit/19fb531b8d14e9bec43c6d3af35b6ffd8447e136)（六提交，GUI 涉及同步和用量说明），fork 仍为 `7a22122`。图解与局部反馈证据分开固定；下一批整理可直接预览的 README 示例与安装后首次使用路径。

v0.2.23 复核上游 [1ec3d3c](https://github.com/yetone/magpie/commit/1ec3d3c888dbf798073263bbfcf746032d5786aa)（三个新提交无 GUI 路径变化），fork 仍为 `7a22122`。本轮整理示例与首次使用路径，保留已有源码固定点；下一批把跨项目演示做成可复跑的 UI 验收任务。

v0.2.24 复核上游 [ee15c49](https://github.com/yetone/magpie/commit/ee15c496ba264b808a3bf39538496decf52a8b8a)（一提交，无 GUI 路径变化），fork 仍为 `7a22122`。补工单归档基准，确认与焦点参考固定 `7a22122`；下一批给三题补同一套可盲评的视觉与交互验收表。

v0.2.25 复核上游 [eefb620](https://github.com/yetone/magpie/commit/eefb62009b334c2dd2ceac1964580f9345bdd9a9)（两个提交，无 GUI 路径变化），fork 仍为 `7a22122`。本轮辅助盲评和已发布验收分开，不新增 Magpie 实现归因；下一批给盲评的关键状态准备固定条件的截图证据。

v0.2.26 复核上游 [59835ab](https://github.com/yetone/magpie/commit/59835aba642f30239705ea85511e9fb77992c89e)（三个提交，无 GUI 路径变化），fork 仍为 `7a22122`。截图是独立基准材料，不新增上游行为归因；下一批量化检查统一入口按需加载的体积与路由。

v0.2.27 复核上游 [7f48f0e](https://github.com/yetone/magpie/commit/7f48f0ea8da615e18650952f1b26315f767cc2a9)（一提交，无 GUI 路径变化），fork 仍为 `7a22122`。量化独立路由的文件体积，不假设宿主实际读取；下一批补一份能校验真实加载记录的验收工具。

v0.2.28 复核上游 [d768d72](https://github.com/yetone/magpie/commit/d768d72d76b5c1cbb70b704677ec17f87c84f6a3)（一提交，无 GUI 路径变化），fork 仍为 `7a22122`。记录校验参考官方宿主发现/加载区分，不新增上游实现归因；下一批回到界面原型，验证可调侧栏不会挤碎主工作区。

v0.2.29 复核上游 [618218c](https://github.com/yetone/magpie/commit/618218c8315227dfc41dc2878baa42bff74e8a65)（一提交，涉及路由面板的悬停）与 fork `7a22122`。侧栏证据固定 `d768d72`，主区下限及取消回滚是独立方案；下一批看指针跨区时的悬停反馈与不抢焦。

v0.2.30 复核上游 [4a4bb17](https://github.com/yetone/magpie/commit/4a4bb17310001167eabdcc46303108d9b4942e3a)（四提交，GUI 涉及路由悬停测试等），fork 仍为 `7a22122`。节点和逐帧证据固定 `618218c`；预览与固定选择是独立方案。下一批看工具栏空间不足时如何按优先级收纳且保焦。

v0.2.31 复核上游 [1738747](https://github.com/yetone/magpie/commit/173874749d142cc33075a946d404b82df878ac19)（三个提交，GUI 路径改动为 agent 详情测试与说明），fork 仍为 `7a22122`。本轮空间检测证据固定 `7a22122`，按钮披露/保焦为独立方案。下一批针对长译文和缩放下的动作标签、焦点可见性补强验收。

v0.2.32 复核上游 [a32ace5](https://github.com/yetone/magpie/commit/a32ace50409c2391b2c72c5724a987404d3152aa)（四个新提交，GUI 路径为备份与分组的 Go 实现及测试），fork 仍为 `7a22122`。用同一固定快照补核侧栏工具样式。长译文、RTL 与控件文字放大是独立示例验证；下一批做固定操作栏不遮住键盘焦点与表单错误。

v0.2.33 复核上游 [460ce8f](https://github.com/yetone/magpie/commit/460ce8fe4bf2b9f2b39feabbeb90ac8bfed83873)（三个提交，无 GUI 路径变化），fork 仍为 `7a22122`。本轮从固定快照核对底部菜单与顶部标题的滚动留白。下一批验证操作栏高度随文案变化时，是否按剩余编辑空间解除固定。

v0.2.34 复核上游 [531153f](https://github.com/yetone/magpie/commit/531153f25045e445745a3f56ea69efa67ebc7f6c)（三个新提交，GUI 涉及模型和凭据测试等），fork 仍为 `7a22122`。本轮继续固定该旧快照补测布局预算；下一批审查并行验证时如何逐项更新结果、减少播报噪音。

v0.2.35 复核上游 [4049a53](https://github.com/yetone/magpie/commit/4049a5359e10cc444264a149dc84ad7acab7a810)（一提交，无 GUI 路径变化），fork 仍为 `7a22122`。凭据维度汇总证据固定 `531153f`；逐项异步和低噪声状态区是独立示例。下一批验证只重试失败项，不重置已有成功结果。

v0.2.36 复核上游 [2efadb8](https://github.com/yetone/magpie/commit/2efadb8f08fe21c199cb57153a94b16d4f314da2)（一提交，无 GUI 路径变化），fork 仍为 `7a22122`。本轮从固定快照核对单模型重测不覆盖其余结果；下一批验证取消或重开后，旧请求不能写回当前结果。

v0.2.37 复核上游 [e233918](https://github.com/yetone/magpie/commit/e233918c99e2e640a663ef00921b280b8f6b7fac)（四提交，GUI 涉及库菜单 Escape 等），fork 仍为 `7a22122`。取消与新旧请求证据分别绑定此快照；下一批检查嵌套菜单关闭顺序和焦点归还。

v0.2.38 复核上游与上轮同为 [e233918](https://github.com/yetone/magpie/commit/e233918c99e2e640a663ef00921b280b8f6b7fac)，fork 仍为 `7a22122`。本轮核对库对话框菜单 Escape 并独立验证子菜单；下一批加直接关闭宿主时的浮层清理与动效中断。

v0.2.39 复核上游 [8edad44](https://github.com/yetone/magpie/commit/8edad44a876272e2f424144e4119b0df69549e23)（两提交，无 GUI 路径变化），fork 仍为 `7a22122`。关闭和返回焦点证据锁定 `e233918`。下一批把动效、键盘和布局验证整合成一条能选范围的验收命令。

v0.2.40 复核上游 [e8b70f9](https://github.com/yetone/magpie/commit/e8b70f935b49cccf205520afedbb8349ad2f0582)（五个新提交，GUI 涉及插件选项拉取等），fork 仍为 `7a22122`。本版本集中已有验证工具，不新增 Magpie 实现结论。下一批为验收命令补机器可读汇总，让下游 AI 和 CI 能区分缺浏览器与断言失败。

v0.2.41 复核上游 [36452ae](https://github.com/yetone/magpie/commit/36452ae8ccefd9befb3b46e3a11c044bd8447e7e)（三个新提交，GUI 涉及 Claude 独立运行及测试），fork 仍为 `7a22122`。本轮新增机器可读验收结果，不给上游新增实现归因。下一批让失败结果能直接定位到一条复跑命令和对应 Skill 规则。

v0.2.42 为 23 个回归入口关联仓库内规则与单项复跑命令，不添加 Magpie 动效或 UI 实现归因。上游前进四个提交至 [65148a2](https://github.com/yetone/magpie/commit/65148a224ccd055f2e7f4f5aefe41ab0f1096db8)，fork 仍为 `7a22122`。[offfor.js:32–39](https://github.com/yetone/magpie/blob/65148a224ccd055f2e7f4f5aefe41ab0f1096db8/internal/gui/assets/offfor.js#L32-L39) 在提交临时停用后读取服务商的 `offUntil` 并展示恢复时间。下一轮可用独立夹具验证临时停用、永久停用与自动恢复的用户反馈；不把夹具计时当成真实后端验证。

v0.2.43 上游仍是 `65148a2`，fork 为 `7a22122`。新增 [临时停用规则](../skills/magpie-components/references/timed-pause.md)，区分 Magpie 源码与示例里的延迟确认策略。下一轮覆盖回到前台后补查、核实失败和旧读回不能盖过用户新决定；尚未验证设备睡眠或真实后端。

v0.2.44 上游仍是 `65148a2`，fork 为 `7a22122`。完成前台补查、读取失败与旧回包保护的独立验收，这些是自主改进，不给 Magpie 添加行为归因。下一轮转向 [Routing 的快捷展开命名](https://github.com/yetone/magpie/blob/65148a224ccd055f2e7f4f5aefe41ab0f1096db8/internal/gui/tests/routing-open-names.test.cjs)，研究显式点击与程序触发如何共享详情高亮，同时只在用户要求时滚动。

v0.2.45 上游前进五个提交至 [47df17e](https://github.com/yetone/magpie/commit/47df17e62630dec4159a4e5c4f6c569ed21411ec)，包含余额走势和 GUI 对应用例；Routing 客户端文件不在这五个提交的差异里。fork 仍为 `7a22122`。本轮以 [openNamed 证据](../skills/magpie-interaction/references/intentional-reveal.md) 验收局部定位，无 Magpie 动效参数归因。下一轮可验证显式定位的可选平滑动效：减少动态时立即定位，中途人工滚动时接管，不能延迟抢回焦点。

v0.2.46 上游前进四个提交到 [0e19342](https://github.com/yetone/magpie/commit/0e1934286b0be09594e91fdb533af06e4461e955)，变更集中于 Library 上下文模式及相关测试；fork 仍是 `7a22122`。独立平滑定位使用自己的时间与接管规则。下一轮可验证快速重定向到另一个位置与动态容器尺寸变化，防止旧目标后来抢焦或被固定栏遮住。

v0.2.47 上游前进六个提交至 [b308728](https://github.com/yetone/magpie/commit/b3087287e493a92c84e964379d7283fc7c4c9bc9)，未变更 GUI 资源，fork 仍是 `7a22122`。独立定位已验证反向换目标和吸顶栏变高；没有把独立动画参数归给上游。下一轮转向 [余额曲线回归](https://github.com/yetone/magpie/blob/47df17e62630dec4159a4e5c4f6c569ed21411ec/internal/gui/tests/balance-curve.test.cjs)，研究图表如何区分零值、未知和历史缺口。

v0.2.48 上游前进九个提交至 [832d8c6](https://github.com/yetone/magpie/commit/832d8c69e40dec62e34f71eb0a7585f97970829d)，涉及 Routing 分组顺序、代理及插件文档；本轮余额曲线证据仍固定在 `47df17e`，fork 为 `7a22122`。新增 [缺口规则](../skills/magpie-design-system/references/series-gaps.md)；下一轮检验如何用线型与文字区分观测和未来预测，预测不能填历史缺口。

v0.2.49 上游前进七个提交至 [d8f84fd](https://github.com/yetone/magpie/commit/d8f84fdc4f43572a4c7cf72a7cfa96a9ff5cb416)，含手填余额、高级设置及额度组相关 GUI，fork 仍为 `7a22122`。预测独立规则仍以 `47df17e` 的 [balanceCurve 绘制](https://github.com/yetone/magpie/blob/47df17e62630dec4159a4e5c4f6c569ed21411ec/internal/gui/assets/app.js#L17264-L17290) 为来源，示例的三天边界不是 Magpie 参数。下一轮验证键盘查询特定日期的精确读数，区分历史空档和预测，不因焦点切换滚动整页。

v0.2.50 上游前进四个提交至 [1a9be5a](https://github.com/yetone/magpie/commit/1a9be5a7345a0eb9b0180af29fded7f7236922c8)，包含 Usage 界面的价格参照与对应用例；fork 仍为 `7a22122`。本轮日期入口是自主改进，未声称上游具备同样的键盘交互。下一轮将图表、列表刷新和焦点管理组合到一个独立运维页面，检查这些规则一起使用时会不会互相干扰。模型有/无 Skill 的真实对照仍待安排，浏览器验收不等同模型效果。

v0.2.51 上游前进三个提交至 [77d425a](https://github.com/yetone/magpie/commit/77d425a03249e20c85d7b432c28c201b4d1071f0)，涉及 Library 与 [项目 Skills 安装回归](https://github.com/yetone/magpie/blob/77d425a03249e20c85d7b432c28c201b4d1071f0/internal/gui/tests/project-skills-install.test.cjs)，fork 仍为 `7a22122`。本轮交付图表、列表与焦点的 [独立运维组合例](../skills/magpie-ui-review/references/ops-composition.md)。下一轮核查上游项目级 Skills 安装的新行为，并复验本仓库的安装路径与七个入口，不把发现入口当成模型已使用。

v0.2.52 上游前进两个提交至 [2815c81](https://github.com/yetone/magpie/commit/2815c81dd6c7d1da2d1a1292aa05bc656ea2351c)，涉及 Kimi 状态栏和网关调整，fork 仍是 `7a22122`。项目安装对照 `77d425a` GUI 与后端测试；用真实 Linux Magpie/Codex 复验七项落盘、发现、范围和停用，不声称验证 GUI 与模型选择。下一轮验证从一个项目导出、在第二个项目应用后是否仍能只发现应有的七项，明确库里缺少包时的使用边界。

v0.2.53 上游前进四个提交至 [92ea86e](https://github.com/yetone/magpie/commit/92ea86ed8dde0ed3963daf0a4f647a6ec0c5d3b2)，涉及 Routing、峰值策略与账号加载，fork 仍是 `7a22122`。项目导出与应用的源码记录锁定在 `2815c81`；用 Magpie CLI 0.1.6216 复验模板与本地导出一致、独立空库拒绝、导入后重复应用，以及 Codex 目标项目发现七项。下一轮检查离线安装包是否能在不访问 GitHub 的情况下完整分发，继续分开记录安装和模型使用。

v0.2.54 对比上游 `92ea86e…19de138`（两个提交，Agent 与网关，无 GUI 路径改动），fork 仍为 `7a22122`。打包是本仓库的分发改进，不归因于 Magpie；Magpie 的实际验证仍使用已核验的 0.1.6216 CLI。下一轮回到 Routing 最近的界面变化，优先核对异步加载时面板是否保留焦点和交互状态。

v0.2.55 上游前进九个提交到 [0ce3479](https://github.com/yetone/magpie/commit/0ce3479e4800a537e9514cb8e8eb0b099493c09c)，包含 Routing 高度、Provider 分组、Usage 界面；fork 仍为 `7a22122`。核对手动刷新和列表复用边界；[不打断编辑的用量台](../skills/magpie-interaction/references/refresh-in-place.md)是自主改进。下一轮核对高窗口的并列列表如何共享高度，以及窄屏是否还能及时看到第二块。

v0.2.56 上游前进三个提交到 [c4d2dc8](https://github.com/yetone/magpie/commit/c4d2dc8adb7324b6ab4e92f30dea5a7fc137a5ef)，GUI 差异在 Sessions，fork 仍为 `7a22122`。本轮继续固定 `0ce3479` 的 Routing 高度与浏览器回归为证据；[投递双栏](../skills/magpie-layout/references/parallel-panes.md)额外检验宽窗窄容器与键盘定位。下一轮看 Sessions 状态如何标明范围，并在无结果或加载失败时区分原因。

v0.2.57 上游前进两个提交至 [12bb3a5](https://github.com/yetone/magpie/commit/12bb3a58febede71c848d3ac0cf254c820355385)，GUI 涉及 Linux 桌面主题与提供方测试，fork 仍为 `7a22122`。本轮基于固定 `c4d2dc8` 的 Sessions 分范围查询，新增 [搜索索引进度与局部失败](../skills/magpie-components/references/scoped-search.md)，不归因于上游已有重试交互。下一轮调查上游新增的未保存提供方配置测试，继续区分草稿、已保存状态和连接结果。

v0.2.58 上游前进三个提交至 [acd00ae](https://github.com/yetone/magpie/commit/acd00ae355aa8deec34f3db9ebbca1ad44876657)，包含账户上限及 Routing 文案，fork 仍为 `7a22122`。本轮固定 `12bb3a5` 核对未保存测试的前后端与无写入断言；[编辑代次和晚回包拦截](../skills/magpie-components/references/draft-probe.md)是独立实现。下一轮核对达到用户设定上限、供应方余额耗尽、状态未知时界面怎样区分。

v0.2.59 上游前进两个提交至 [4e54341](https://github.com/yetone/magpie/commit/4e54341c1312e0fb9dbb30c48821689a98005a5d)，GUI 差异在 Agent 连接测试，fork 仍为 `7a22122`。本轮固定 `acd00ae` 作为 Routing 与积分解释的证据；[额度面板](../skills/magpie-design-system/references/quota-reasons.md)是自主设计，实测读数、政策标记和真实可用性分开。下一轮重点核查同一原因在紧凑行、详情与键盘路径中的文字一致性及长文案。

v0.2.60 上游前进两个提交至 [220fcb1](https://github.com/yetone/magpie/commit/220fcb1b1d7918e9e339699f90dc0e4daa60dff9)，GUI 变更在更新实现与用例；fork 仍为 `7a22122`。查阅固定 `acd00ae` 的 Routing 与 Gateway 跨视图断言；[额度详情](../skills/magpie-design-system/references/quota-reasons.md)为自主实现，不把原生展开或键盘路径归给上游。下一轮查更新状态怎样区分已检测、已下载和待重启，不把进度误报成已经更新。

v0.2.61 上游前进五个提交至 [a3bb0f4](https://github.com/yetone/magpie/commit/a3bb0f421504a203c0db26195f42b85f4d2e0c7d)，包括 Gateway 模式与 Library；fork 仍为 `7a22122`。本轮固定 `220fcb1` 核对更新状态与目标，验证 [独立发布台](../skills/magpie-interaction/references/update-stages.md)。下一轮研究等待空闲时的取消与重新安排。

v0.2.62 上游前进四个提交至 [81e3f13](https://github.com/yetone/magpie/commit/81e3f135a36be5566857a36506f171ec851101d3)，含 Routing 舞台及余额，fork 仍为 `7a22122`。核对固定 `220fcb1` 的等待空闲与取消入口；同一发布台用独立安排编号拦截旧信号，不称 Magpie 使用相同机制。下一轮回到 Routing，核查舞台进入时保留当前浏览位置。

### v0.2.63：折叠与具名编辑分开

核对上游 `81e3f13` 的 [Routing 事件](https://github.com/yetone/magpie/blob/81e3f135a36be5566857a36506f171ec851101d3/internal/gui/assets/plugins/routing/client.js#L3323-L3328)和[浏览器断言](https://github.com/yetone/magpie/blob/81e3f135a36be5566857a36506f171ec851101d3/internal/gui/tests/routing-stage-open.test.cjs#L108-L128)；同期上游 main 已到 [`32b3a1d`](https://github.com/yetone/magpie/compare/81e3f135a36be5566857a36506f171ec851101d3...32b3a1d9d311df767613f2b0d325fd4b39606fe5)，后续 3 个提交未改本轮的前端证据文件；用户 fork 仍在 `7a22122`。独立示例添加双滚动不变和关闭还焦，不归为上游实测。下一轮检查打开详情后延迟出现的定位目标是否应在用户已自行滚动时保持静默。

### v0.2.64：迟到的目标不打断读取

比对上游 [`a045904`](https://github.com/yetone/magpie/compare/81e3f135a36be5566857a36506f171ec851101d3...a045904388c32d0ade72c279632f6fc1d4b688ae)，Routing 源码未变；应用新增外部工具接入指引，而 `scrollOnPurpose` 仅因前文插入而移位。用户 fork 保持 `7a22122`。独立台账增加晚到定位的用户接管和防旧回报，不归为上游已实现。下一轮核对“已连接”与“还需要去外部工具批准”如何同时说清楚。

### v0.2.65：外部批准单列

核对上游 [`a045904` 的状态分支](https://github.com/yetone/magpie/blob/a045904388c32d0ade72c279632f6fc1d4b688ae/internal/gui/assets/app.js#L1525-L1535)；最新 [`7a8f411`](https://github.com/yetone/magpie/compare/a045904388c32d0ade72c279632f6fc1d4b688ae...7a8f4118e02a67725ec42411b41e0ce87fb17b35) 未变更 GUI；fork 仍在 `7a22122`。独立示例增加版本隔离与批准门槛，不归为上游实现。下一轮核查同一区域的两项准备动作，确认复制反馈不会把另一项或批准步骤误标为完成。

### v0.2.66：多项复制的粒度

上游 [`a045904`](https://github.com/yetone/magpie/blob/a045904388c32d0ade72c279632f6fc1d4b688ae/internal/gui/assets/app.js#L1528-L1535) 对文件路径和键使用具名复制入口；官网主线 [`d3e028b`](https://github.com/yetone/magpie/compare/a045904388c32d0ade72c279632f6fc1d4b688ae...d3e028bec7490feb52e1257cc1edc5eb163cbd12) 未改 `app.js`，fork 保持 `7a22122`。并发隔离和本地反馈为独立实现。下一轮检查 Library 同名技能是否能以来源身份区分，避免替换错对象。

### v0.2.67：同名来源冲突

核对上游 [`d3e028b` 的比较与确认](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L12498-L12558)，到 [`aa38dad`](https://github.com/yetone/magpie/compare/d3e028bec7490feb52e1257cc1edc5eb163cbd12...aa38dadee48bf1e0dc37332d24c076f5beb89ba6) 的 6 个提交未改 GUI，fork 仍在 `7a22122`。案例独立增加候选版本失效防护，未执行安装。下一轮检查多目标批量工作时是否能先预览冲突，不把无冲突的选择与冲突覆盖混在一起。

### v0.2.68：批量冲突预览

上游 [`d3e028b` 的冲突分流](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L12543-L12558)和全局策略确认分开核对。[同期主线 `468e3c6`](https://github.com/yetone/magpie/compare/d3e028bec7490feb52e1257cc1edc5eb163cbd12...468e3c6b25684028760a0df0d7095d8d03d454a3) 未改 GUI，fork 仍在 `7a22122`。独立案例只改内存绑定，不验证真实备份。下轮继续核查部分执行失败时的逐项回执和只重试失败项。

### v0.2.69：部分失败和重试

对照 [`d3e028b` 的批量更新回执](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L10870-L10895)，不把源项目的更新 API 与切换绑定的 API 混为一谈。[同期上游 `d692676`](https://github.com/yetone/magpie/compare/d3e028bec7490feb52e1257cc1edc5eb163cbd12...d6926761f6a9b2c0b5d5d880b8a498988561a36d) 尚未改 GUI，fork 仍在 `7a22122`。下一轮回到交付包，按两份不同版本、同一沙盒目标检查当前安装器的升级/冲突语义。

### v0.2.70：离线升级预览

使用 [v0.2.68](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/commit/9d2c57d7c11483c65b91f53cce6b7d71a678ff2a) 与 [v0.2.69](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/commit/e279b42b02750e1f2c2f8ffdd3f4b2b5181f1843) 的包快照核对纯版本差异与本地修改；这是本站安装器行为，不是 Magpie 安装器特性。Codex/Claude Code/OpenCode 的临时项目路径全通过，未运行本机宿主。下一轮验证显式应用时的安全替换与失败回退策略，继续保持默认只读。

### v0.2.71：单项升级与恢复

以 [v0.2.68 包快照](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/commit/9d2c57d7c11483c65b91f53cce6b7d71a678ff2a)为基线，三种宿主路径在临时目录升级原版 `magpie-components`、核对原目录并拒绝修改过的副本。注入把暂存目录移入目标时的故障，原件恢复。不是 Windows 实机、崩溃恢复或 Magpie Library 的替换功能。下一轮核查备份恢复能否带清晰预览、冲突提示，以及恢复期间不覆盖后加的修改。

### v0.2.72：恢复前的只读检查

基于 [v0.2.71 单项升级](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/commit/a355fc08d7f70713d8c97c0ab5f13ca08cbe01b6)产生的备份布局，当前新增相对路径与文件 SHA-256 记录，模拟比较三种项目路径。有记录才判断升级后的变化；旧记录缺失不推断。不是 Magpie Library 行为，不自动回滚或测试 Windows 实机。下一轮用实际 Codex 技能发现检查保留备份是否会造成同名条目，以及相邻项目是否不受影响。

### v0.2.73：备份的实际宿主发现

在隔离 Linux 配置用 Codex CLI 0.172.0-alpha.2 和 [v0.2.68](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/commit/9d2c57d7c11483c65b91f53cce6b7d71a678ff2a) 旧包验证实际升级：前后都只列目标项目的七个活动路径，邻近项目无同套技能；暂时移走本次升级的活动项仅剩六项，证明同名备份未被发现。把备份的副本放到活动目录后重新可见。下一轮复核 OpenCode 项目目录的相同场景；不把 Codex 观测外推给其他宿主，不调用模型。


### v0.2.74：OpenCode 升级后的目录发现

来源边界：按 [OpenCode 官方技能目录](https://opencode.ai/docs/skills/)配置活动路径，以真实 OpenCode 1.19.6 的 `debug skill` 输出为验收依据。用 [v0.2.68 旧包的技能目录](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/tree/9d2c57d7c11483c65b91f53cce6b7d71a678ff2a/skills)升级一项，实测目标项目包内条目 7 → 7 → 6 → 7，隔壁项目始终 0；没有模型调用。此轮记录源仓 `80728fa`、fork `7a22122`，未从本测试推导任何 Magpie 源码行为。下一轮优先确认 Claude Code 项目目录的同类行为；Windows 原生和模型 A/B 不在本轮测试范围。

### v0.2.75：Claude Code 升级后的项目发现

[官方项目技能路径](https://code.claude.com/docs/en/skills)是来源范围；证据为 Linux 隔离配置下 Claude Code 2.1.337 的真实初始化命令目录。对 [v0.2.68 技能目录](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/tree/9d2c57d7c11483c65b91f53cce6b7d71a678ff2a/skills)实测 7 → 7 → 6 → 7，邻近项目 0。仅核对项目来源标签，不主张绝对路径、插件市场升级或模型调用。读取 [上游 `b174e35` 的变更清单](https://github.com/yetone/magpie/compare/80728fafec8f6fa67e5efe6a8ef078d53f38bd07...b174e35f7752ea31533389230929f6441fdcfc82)，fork 仍在 `7a22122`。下一轮回到 GUI，优先检查备份同步界面的状态切换与反馈连续性；不从变更文件名推断交互行为。

### v0.2.76：备份同步验证的状态与动效

[上游浏览器交接与轮询](https://github.com/yetone/magpie/blob/b174e35f7752ea31533389230929f6441fdcfc82/internal/gui/assets/syncfiles.js#L69-L107)及[拒绝与关闭的测试](https://github.com/yetone/magpie/blob/b174e35f7752ea31533389230929f6441fdcfc82/internal/gui/tests/gdrive-sync.test.cjs#L199-L219)为源码依据；[独立规则与验证](../skills/magpie-interaction/references/sync-handoff.md)额外包含跨次晚到回执、稳定状态区域和减动效。上游 main 本轮观测为 `99be47a`，fork 仍为 `7a22122`；以上行为仅绑定已读快照。下一轮核对保存前预览与当前已保存目标并存时，怎样呈现差异和错误。

### v0.2.77：已配置目标上的同步预览

[上游方向和差异](https://github.com/yetone/magpie/blob/99be47a5f5ceab7666922cd687da0088b7e61d1e/internal/gui/assets/syncfiles.js#L620-L665)及[确认和重审路径](https://github.com/yetone/magpie/blob/99be47a5f5ceab7666922cd687da0088b7e61d1e/internal/gui/assets/syncfiles.js#L668-L697)是证据，[原创规则](../skills/magpie-interaction/references/sync-preview.md)要求显式刷新、明确未写入才用原计划重试。同轮上游 main `331d091`，fork `7a22122`；不回标源码。下一轮核对撤回同步时如何保护同步之后的本地修改。

### v0.2.78：撤回同步与后续本地修改

[上游撤回确认及冲突反馈](https://github.com/yetone/magpie/blob/331d091c528219f4093484511416185ec605a5c2/internal/gui/assets/syncfiles.js#L700-L744)是证据；[独立逐项方案](../skills/magpie-interaction/references/sync-undo.md)要求默认保留已编辑项，以及版本变化后显式重审。上游 main 本轮观测为 `2c08911`，fork `7a22122`；不主张上游有逐项控制。下一轮回到优先动效范围，核对状态更新期间面板高度、焦点与减动效的联动。

### v0.2.79：异步状态改变时保留焦点与几何连续性

上游 [同步预览重绘及重新聚焦](https://github.com/yetone/magpie/blob/2c08911a526c15aa143b95e63954e2a09900c4d8/internal/gui/assets/syncfiles.js#L673-L697)为交互对照。上游 main 本轮仍为 `2c08911`，fork `7a22122`。[原创策略](../skills/magpie-motion/references/status-retarget.md)不重建编辑节点、文案先于动画稳定、减少动效时立即收敛。下一轮检查动画运行中容器变窄导致的重换行，及旧目标是否在结束时产生跳变。

### v0.2.80：状态换行后的高度目标更新

[主弹层尺寸变化时修正关键帧](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9349-L9363)为机制对照。[原创状态区](../skills/magpie-motion/references/status-retarget.md#运行中改变宽度)用内层自然高度更新目标，只花剩余播放时长。上游 main 观测 `37adb8c`，fork `7a22122`；事实绑定所引快照。下一轮验证字体或语言切换导致的延迟换行，以及状态区何时应放弃高度动画。

### v0.2.81：译文与大字反馈

依据是[五种语言的窄版上游测试 @ 37adb8c](https://github.com/yetone/magpie/blob/37adb8cf4b7a5ff6e0e18cd0d6f5edc670fecdf9/internal/gui/tests/provider-advanced-fold.test.cjs#L54-L96)；[原创状态区](../skills/magpie-motion/references/status-retarget.md#翻译与字号变化)在同状态译文变化时接续，超出预算直接到位。上游 main 观测为 `272f7d9`，fork 为 `7a22122`。下一轮优先验证整组动效回归，区分失效用例和环境阻断。

### v0.2.82：整组动效回归与字体预检

以 [前一版 `7c5bf4e`](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/commit/7c5bf4e7065f9f56cbdb214d705d6aaf3ef66b07) 为回归基线，[统一入口](BROWSER-TESTS.md#v0282-动效整组复跑)补齐字体渲染阻断诊断。上游 main 观测 `3dd0425`，fork `7a22122`，动效矩阵 16 个入口与引擎组合全部通过；本轮是测试工程，不新增上游实现结论。未运行原生宿主、真实读屏或模型。下一轮扩大到最近新增的同步交互组与布局联用检查。

### v0.2.83：同步、布局和动效组合回归

[组合入口](BROWSER-TESTS.md#同步流程组合验收)以六个已有夹具跨三个 Skills 复用，避免只测同步状态、漏掉窄屏操作区或焦点。来源依据保留在[验证交接](../skills/magpie-interaction/references/sync-handoff.md)、[预览](../skills/magpie-interaction/references/sync-preview.md)和[撤回](../skills/magpie-interaction/references/sync-undo.md)。观测上游 main `3c3b345`，fork `7a22122`；不新增上游实现结论。下一轮优先验证将这些规则同时放入一个独立页面时，窄屏连续交互是否仍保持焦点和编辑范围。

### v0.2.84：同页联用

[备份工作台](../skills/magpie-interaction/references/sync-workspace.md)将验证、预览过期、应用、撤回和不遮挡错误放进同一次前端会话。证据从既有三个 Magpie 源码专题链接递进；同轮观察 upstream main `a4080bf`、fork `7a22122`，本轮不新推断其行为。此轮达到页面联用一关，不是模型 A/B 或生产同步验收；下一轮冻结真实项目的首个同模型对照任务、评分与零付费运行条件。


v0.2.85 查到上游 main [1e13ff1](https://github.com/yetone/magpie/commit/1e13ff131eee3ca1e1f9a14ec763314dca9e4a57)，fork main 仍是 `7a22122`。继续用已核对的 `ededd3b` 策略图更新入口，不外推到新提交。[Nexus 真实项目试点](../benchmarks/NEXUS-FLOW-AB.md) 已冻结条件并复现基线；下一步验证等预算模型环境和评分矩阵，再生成 A/B 样本。


v0.2.86 核对上游 main [4058f1c](https://github.com/yetone/magpie/commit/4058f1c1d3bdb6a0d23ad810cc5f639736e16a49)，fork main 仍是 `7a22122`；对上轮多出的四个提交只看了文件清单，不加入行为结论。[真实项目评分器](../benchmarks/NEXUS-FLOW-AB.md) 在 Chromium / WebKit 用原版、校准版和断开面板命名的坏例核对键盘与语义。仍缺实际动效评分和六份模型样本。


v0.2.87 观察上游 main [da7f2be](https://github.com/yetone/magpie/commit/da7f2bea13355399d2b7994a751ed150f3791304)，fork main 仍为 `7a22122`。动效评分明确标注原生动画观察范围；真实源码 [侧栏高亮](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/navlamp.js#L24-L67) 通过 RAF 改样式变量，不能由原生轨迹观测推断有无动效。下一轮检查装饰轨迹之外的可见反馈及零付费模型运行条件。


v0.2.88 观察上游 main [3fb7d9b](https://github.com/yetone/magpie/commit/3fb7d9b743b50d481d900b7afd9a1ba9c2f9d7e2)，fork main 仍为 `7a22122`。用两引擎实测 [Nexus 正文溢出](../benchmarks/NEXUS-FLOW-AB.md)，与 Magpie 研究中的[长文本约束](../skills/magpie-layout/references/policy-preview.md)分别记录，不把 Nexus 缺陷说成 Magpie 行为。下一步在可验证零付费条件下试跑真实模型样本，并保持不同宿主的数据分开。


v0.2.89 观察上游 main [720ef5a](https://github.com/yetone/magpie/commit/720ef5a61fea286c2de6b6bda8d55e9dbbb96ac5)，fork main 仍是 `7a22122`；看了五个差异提交的文件清单，不增加 Magpie 行为推论。[首批实际本地模型试验](../benchmarks/NEXUS-LOCAL-CONTEXT.md) 仅比较有无固定参考上下文，不计入正式 Codex 样本。下一步换能力更强的离线模型，保持本轮任务与评分条件可对照。


v0.2.90 观察上游 main [ba7358c](https://github.com/yetone/magpie/commit/ba7358c3853514afc6f649ca913066d39b6d7696)，fork main 仍是 `7a22122`；相对上轮的一个提交未包含 GUI 路径。[本地 7B 单对诊断](../benchmarks/NEXUS-LOCAL-CONTEXT.md) 实测焦点与选中项分离的失败。下一轮将两者拆成可单独复核的规范验收点，不据单对推断总体收益。


v0.2.91 核对上游 [47b14cc](https://github.com/yetone/magpie/commit/47b14ccb35d2bc91afae4532be212b2216d706ae) 的导入来源与纵向子导航代码，fork main 仍在 `7a22122`。[三态验收](../skills/magpie-interaction/references/tab-states.md) 将实际 7B 坏例转成自动激活的独立检查，留出手动激活、读屏、原生宿主验证边界。下一轮优先验证延迟加载下的手动激活与返回焦点，或在零付费条件满足时复测新规则。


v0.2.92 观测 [上游 main `13b5dac`](https://github.com/yetone/magpie/commit/13b5dac2bc40ea8933cd04711247de796ffd7bc4) 与 fork `7a22122`；重新核对固定 `47b14cc` 的子导航路径，不从新提交推断异步状态。[慢面板验收](../skills/magpie-interaction/references/manual-tab-load.md)覆盖旧回执、重试、取消与焦点修复；真实网络和辅助技术不在本轮。下一轮做多条交互规则联用的回归审查，再推进第二个独立应用验证。

v0.2.93 观测 [上游 main `3435edf`](https://github.com/yetone/magpie/commit/3435edf0c2806828b80ed401fcbe618be27c3295)，fork 仍在 `7a22122`。本轮是[慢面板与草稿联用](../skills/magpie-interaction/references/manual-tab-load.md#与编辑联用)的独立扩展，仍以已核对的子导航和编辑证据为边界，不推断新提交的 GUI 实现。未验证 IME、持久化及读屏；下一轮优先选择并锁定第二个可转移的完整应用场景。

v0.2.94 观测 [上游 main `d08c390`](https://github.com/yetone/magpie/commit/d08c390986e9f724f791f790b8102838af7be4c9)，fork 仍在 `7a22122`。锁定[第二个应用 TodoMVC](../benchmarks/TODOMVC-TRANSFER.md)，双引擎在未经修改的同版产物测首轮基线。不从此推断 Magpie 新提交行为，也不把应用基线计为模型结果；下轮验证原创隔离校准与对应坏例。

v0.2.95 观测 [上游 main `98aa7c5`](https://github.com/yetone/magpie/commit/98aa7c50329c9e9c329aaab504f799a1fd13f409)，fork 仍在 `7a22122`。[TodoMVC 隔离校准](../benchmarks/TODOMVC-TRANSFER.md#双引擎隔离校准v0295)把具名编辑、返焦与真实路由拆开验收，每引擎 26 项全过且检出三种坏例。这是人工迁移的单流程证据，不是 Agent 自动选用或有无技能对照；下一轮优先清点成熟度尚缺证据，补测一个与动效或真实宿主有关的关键缺口。

v0.2.96 观测 [上游 main `9341157`](https://github.com/yetone/magpie/commit/9341157ed3a216afb22ac30d00bae01c865e2233)，fork 仍在 `7a22122`。重新核对 [固定版本 navlamp](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/navlamp.js#L24-L67) 的 RAF 路径。[脚本逐帧验收](../skills/magpie-motion/references/frame-sampled-marker.md)拓宽独立示例的运动观察范围，不将此结果当作真实项目的合成/帧率。下一轮优先检查在低刷新或丢帧条件下，时间驱动的标记能否继续跟住最新意图。

v0.2.97 观测 [上游 main `5dd91c8`](https://github.com/yetone/magpie/commit/5dd91c8b373c35d68f370cb1acb3b6fe976c9feb)，fork 仍在 `7a22122`。[跨帧验收](../skills/magpie-motion/references/frame-sampled-marker.md#回调稀疏时的时间与所有权)明确分开上游按回调追随与原创的定时轨迹，并覆盖旧回调竞争。未实测系统休眠或真实后台恢复；下一轮验证动效已中断时页面恢复是否重新对准，而不把模拟生命周期写成设备验证。

v0.2.98 观测 [上游 main `9880f90`](https://github.com/yetone/magpie/commit/9880f9015f13856340ca9bd51817ea461c5850b2)，fork 仍在 `7a22122`。按已核对的 [Magpie 窗口隐藏 CSS](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L153-L163)区分宿主控制与浏览器事件。[恢复验收](../skills/magpie-motion/references/frame-sampled-marker.md#离开页面后回到当前位置)覆盖模拟事件和真实普通历史返回；未命中真实 BFCache。下一轮清点成熟度与运行宿主的实测证据，避免用附加微测试冒充模型验证。

v0.2.99 观测 [上游 main `5b66763`](https://github.com/yetone/magpie/commit/5b66763c64d27894fb815416e58d0036621db628)，fork 仍在 `7a22122`。不从此次上游观察新增 UI 结论；用 [OpenCode 实际回执](../benchmarks/OPENCODE-TOOL-CALL.md)验证技能正文到达真实宿主的一层，[完成度](STATUS.md)保留发现、调用、自动选用和生成效果的差别。下一轮用不出现技能名的一道动效题测试单宿主自动选择。

v0.2.100 观测 [上游 main `1099c5f`](https://github.com/yetone/magpie/commit/1099c5f58d97f75c47a04e9e760ae614eb89a4ce)，fork 仍在 `7a22122`。对新增六个提交检查路径，并核对 [MiniMax Code 的库目录断言](https://github.com/yetone/magpie/blob/1099c5f58d97f75c47a04e9e760ae614eb89a4ce/internal/library/minimax_skills_test.go#L8-L23)；它是 Magpie 分发映射证据，不代表工具实际加载或 UI 行为结论。[OpenCode 单对实测](../benchmarks/OPENCODE-AUTO-ROUTE.md) 两组均无调用，区分目录发现、正文与答题。下轮只加通用的技能查阅提示，不点名，检验选择行为。

v0.2.101 观测 [上游 main `3e5d6c0`](https://github.com/yetone/magpie/commit/3e5d6c017baca9132da41f349a7cca3a47e0c835)，fork 仍在 `7a22122`。核对 [Library 分发文档](https://github.com/yetone/magpie/blob/3e5d6c017baca9132da41f349a7cca3a47e0c835/docs/subsystems/library.md#L122-L128)仍区分落盘与目标工具，[OpenCode 通用提示](../benchmarks/OPENCODE-AUTO-ROUTE.md#仅加一句通用提醒)实测调用相邻的 Interaction，但没有 Motion。下一轮只调整两个技能的任务描述，在隔离项目按同提示对照，未确认之前不改正式路由。

v0.2.102 再查上游仍为 [`3e5d6c0`](https://github.com/yetone/magpie/commit/3e5d6c017baca9132da41f349a7cca3a47e0c835)，fork `7a22122`，没有新的上游行为结论。[两条技能描述的隔离实测](../benchmarks/OPENCODE-DESCRIPTION-SCOPE.md)同题同宿主重复了误选与超时；未推送候选描述到正式技能。下一轮测试只暴露 Motion 的显式限制，不将其记作自主选择。

v0.2.103 复核上游仍为 [`3e5d6c0`](https://github.com/yetone/magpie/commit/3e5d6c017baca9132da41f349a7cca3a47e0c835)，fork 仍为 `7a22122`。[只暴露一个项目技能的实测](../benchmarks/OPENCODE-MOTION-ONLY.md)真实加载 Motion 一次，进程正常退出但没有回答动效场景。对这个小模型不继续用单一题调措辞；下一轮回到全量双引擎与离线发包验收，归拢可用范围与未验证项目。
