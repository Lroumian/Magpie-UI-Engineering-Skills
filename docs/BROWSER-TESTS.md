# 浏览器回归

从仓库根目录运行。测试加载本仓库的原创 HTML，不需要 AI API、Magpie 或联网应用。统一入口不安装任何依赖；如果尚未准备 Playwright，可按[官方安装说明](https://playwright.dev/docs/browsers)先装需要的引擎。

## 统一入口

```sh
node scripts/ui-check.cjs --list
node scripts/ui-check.cjs
node scripts/ui-check.cjs --suite interaction --engine webkit
node scripts/ui-check.cjs --check layered-menu --engine webkit
node scripts/ui-check.cjs --suite all --engine chromium --engine webkit
```

- 默认 `quick` 用 Chromium 检查宿主关闭、菜单返焦和工具栏收纳。范围可选跨技能 `sync-workflow`，或 `motion`、`interaction`、`layout`、`components`、`design-system`、`ui-review`；`all` 跑当前清单的 50 个入口，不扫描执行目录里任意脚本。
- `--check <id>` 只跑该项；不能与 `--suite` 同时使用。可用 `--list --check <id>` 查脚本和规则，不启动浏览器。
- 可重复传 `--engine`，每个脚本和引擎单独记结果。缺浏览器、脚本超时和断言失败都会返回 1，参数错误返回 2；没有静默跳过。汇总单位是「脚本 × 引擎」，不是逐条断言。Firefox、性能压测、基准评测和旧的单引擎排序脚本不在统一清单内。
- 下方命令仍可单独调用历史用例。无浏览器时，可运行 `node --test tests/ui-check.test.cjs` 测入口本身。已在 Linux 验证入口，未在原生 Windows 复跑。

## 给 AI 或 CI 读的结果

```sh
node scripts/ui-check.cjs --engine chromium --engine webkit --json > report.json
```

- stdout 只有 JSON（`schemaVersion: 1`）；探测提示和测试原始日志走 stderr。报告对每个「脚本 × 引擎」记录 `passed`（实际跑通）、`failed`（测试进程异常）或 `blocked`（引擎预检失败，脚本没有运行）。一个引擎被阻断不会妨碍另一个跑完。
- 按 `preflight` / `checks` 的 `reason` 判断：`playwright_load` 要检查依赖，`browser_launch` 要检查浏览器或其系统依赖；`font_layout` 表示浏览器已启动，但基础文字未正常渲染或换行，先检查运行账号可访问的字体与字体配置；`test_exit` 要看原始测试日志，不能自动等同于产品缺陷。另有超时、信号和进程启动失败。报告没有本机路径、原始日志或凭据字段；分享 stderr 前自行检查。
- 每个结果包含 `rule`（仓库内最相关的 Skill 规则路径）和 `rerun`（可执行文件及参数数组）。从仓库根目录用同一引擎复跑，不必重跑全组。程序应分别传递参数，不要把数组拼成 shell 字符串执行。单项报告的 `suite` 是 `single`，`check` 是 ID；原有范围报告的 `check` 为 null。报告不保存自定义夹具和环境变量，复现时需自行恢复原条件。
- 退出码 0 表示所请求项目全通过，1 表示有失败或阻断，2 表示命令参数不合法（无测试报告）。不要吞掉退出码，也不要把 blocked 当成跳过后通过。Windows PowerShell 旧版重定向可能生成 UTF-16 文件；交给程序时使用 UTF-8。实测在 Linux。

## 动效矩阵

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium webkit
node skills/magpie-motion/tests/matrix.cjs chromium webkit
```

Linux 缺少浏览器系统依赖时，按 Playwright 的报错安装对应依赖。可另装 Firefox 并用 `node skills/magpie-motion/tests/matrix.cjs firefox` 单测；省略参数会运行全部三个引擎。任一启动失败或断言不通过都返回非零，不会静默跳过。使用已有 Chromium 可选设置 `CHROMIUM_EXECUTABLE`。CI 或本地报告里请记录实际打印的引擎版本。

| 测试 | 可复查的验收 |
|---|---|
| 反转面板 | 连续点击不会让旧退出隐藏新面板；键盘激活关闭后归还焦点；系统与应用减动效都生效。 |
| 浮层尺寸重定向 | 动画中宽度改为 420px，随后打断并关闭；过渡交接时 x/y/宽/高偏移均不超过 2 CSS px，保留 280ms 的剩余预算。两数都只是示例验收值。 |
| 折叠撑高弹窗 | 控制时间轴复测内外两层在打开/关闭反转处的首帧；误差 ≤2 CSS px，提前进入字段不遮焦点，窄屏可内滚。 |
| 轻量折叠 | 高度立即落定，只动箭头 transform；测键盘、快速切换、系统减动效，以及上限已卡住时不创建空外框轨迹。 |
| 弹窗能力降级 | 遮蔽 animate / finished / inert / showModal 及组合，验证静态组件、键盘、两类关闭和返焦。不是旧 Safari 真测。 |
| 非线性反转 | 在 25% / 75% 双向反转，新轨迹时间 0 的 x/y/宽/高误差 ≤2 CSS px。量的是位置，不是速度。 |
| 播放中减动效 | 在浮层开/合播放到 35% 时切系统偏好，检查终态、焦点、残留轨迹和恢复不重播；本地选项用键盘切换。 |
| 滚动接管 | 验证真实滚轮从回顶前的起点继续向下、没有被后续帧拉回；分别验证合成滚轮/PageDown 的同步清理、重复揭开与减动效。若支持锚定属性，还须无损恢复内联声明值和优先级。 |

v0.2.3：Linux 上 Chromium 140.0.7339.0 与 Playwright WebKit 26.5 各跑当时的三组。Firefox 在同一环境下载后启动超时，未取得结果；WebKit 引擎测试不是 macOS/iOS Safari、Magpie 原生宿主或触屏验收。v0.2.6 跨引擎增加第四组（折叠撑高弹窗）。v0.2.8 增加第五组（轻量折叠）。v0.2.13 双引擎增加第六组（播放中减动效），v0.2.14 增加第七组（非线性反转），v0.2.15 增加第八组（模拟动效/弹窗 API 缺失）。此处只验证示例行为，不替代模型有/无技能对照、视觉基准或生产性能检查。

## 组件的提示气泡

```sh
node skills/magpie-components/tests/tooltip.cjs chromium webkit
```

打开 320×480 的独立示例：鼠标横扫不会闪提示，停留后才显示，指针进入气泡不隐藏；Tab 立即获得提示，Escape 不移焦，继续 Tab 得到下一个控件。真实设备的触摸与读屏暂不在此覆盖内。

## 触屏就地帮助

```sh
node skills/magpie-components/tests/touch-help.cjs chromium webkit
```

两引擎以 320×520 仿真触屏确认 `touchend.isTrusted`、开合、44px 目标、正文不横滚、触碰别处保留状态与草稿。Chromium 140.0.7339.0 报一个触点；Playwright WebKit 26.5 报零个，但浏览器确实派发可信触摸事件。另以禁用 JS 的桌面上下文验证键盘操作与关闭后 Tab 路径。不等同于实机 iOS/Android 或读屏验收。

## 列表重绘与滚动锚定

```sh
node skills/magpie-components/tests/refresh-anchor.cjs chromium webkit
```

Chromium 140.0.7339.0 / WebKit 26.5 在 320 和 900 CSS px 验证：列表内部 DOM 确实被替换，行锚点相对位置误差 ≤2 CSS px；准备刷新后的真实滚轮改写当前读取行；提交后的滚轮仍能向下；锚点删除后保留同屏后继位置。样例固定外层容器，未覆盖更换交互行焦点、触摸惯性或嵌套滚动。

## 嵌套滚动与边界接力

```sh
node skills/magpie-layout/tests/nested-scroll.cjs chromium webkit
```

Chromium 140.0.7339.0 / WebKit 26.5 在 360/960 CSS px 验证外层中心被预览占据、真实滚轮命中、边界时局部 contain 与默认链式滚动的差异及键盘进出。每个边界用新页面隔离上一次滚轮。真机触控板动量、触屏和原生 WebView 不在范围内。

## 客户端身份与图标降级

```sh
node skills/magpie-design-system/tests/client-identity.cjs chromium webkit
```

在 320/960 CSS px 的浅/暗组合中用真实解码错误对照健康图标。预留槽、名称区和整行几何不变；同名来源和未知值可在行头读取；主字/次字色在示例底色分别达浅色 15.48/7.03、暗色 13.87/9.58。旧图片的迟到事件用合成错误单独复验，未测生产 CDN 与辅助技术。

## 客户端改名与实体筛选

```sh
node skills/magpie-design-system/tests/client-alias.cjs chromium webkit
```

两引擎在 320/960 CSS px 验证两个同名客户端仍分别筛出 1,408 / 642 个请求；改名后再次同名仍不混，未知桶保持 18，总数仍为 2,159。另测空白校验、保存时焦点和稳定行节点。这是离线示例，不是生产聚合验证。

## 保存后无法验证

```sh
node skills/magpie-components/tests/save-verify.cjs chromium webkit
```

两引擎在 320/960 CSS px 用受控页面时钟验证「保存成功、验证超时」、不重复写入的重验、保存拒绝、晚到旧响应和键盘留焦。夹具没有网络和持久化，不能视为真实连通性或端口测试。

## 高级设置的能力与覆盖值

```sh
node skills/magpie-components/tests/capability-setting.cjs chromium webkit
```

两引擎各在 320/960 CSS px 断言关闭、开启、无改动省略、不支持省略、明确恢复继承及相邻字段保存。检查隐藏项不占用 Tab 顺序；测试离线 PATCH 模型，不是 Magpie 后端验证。

## 复制失败后的手动路径

```sh
node skills/magpie-interaction/tests/copy-recovery.cjs chromium webkit
```

两引擎各在 320/960 CSS px 验证键盘选取内容、模拟剪贴板成功/拒绝/缺失、未决去重与换值后的过时回执。不写入真实系统剪贴板。

## 随设置变化的紧凑图解

```sh
node skills/magpie-layout/tests/policy-preview.cjs chromium webkit
```

两引擎在 320/960 CSS px 验证英德文及桌面压窄容器，另用 Chromium 模拟强制颜色。比较选择后的实际文本归属、边界、键盘焦点与不适用时隐藏。

## 策略图的局部变化提示

```sh
node skills/magpie-motion/tests/policy-cues.cjs chromium webkit
```

两引擎在 320/960 CSS px 只给变化项播放装饰轨迹；控制实际轨迹时间验证行位置、快速回切、取消、偏好切换与 API 缺失。此处不测 FPS。

## 侧栏分隔条与窄屏焦点

```sh
node skills/magpie-layout/tests/resizable-workspace.cjs chromium webkit
```

双引擎验证拖动、取消回滚、键盘步长、620px 容器限幅、320px 堆叠和偏好恢复。取消事件为合成，非真机触摸。

## 实时更新保留悬停与键盘

```sh
node skills/magpie-interaction/tests/live-hover.cjs chromium webkit
```

实际鼠标固定在同一行，六次数据变化；两个宽度检查中间帧的身份、悬停阴影、键盘焦点、明确固定选择和跨预览区。虚拟时钟采样不代表实际 FPS。

## 工具栏的收纳与焦点

`node skills/magpie-layout/tests/priority-toolbar.cjs chromium webkit`：v0.2.31 回归覆盖 960/520/350/320 CSS px（含宽视口内窄容器）、原节点搬迁、Escape/Enter/Tab、焦点位于表单时不抢焦、320px 无文档横滚和禁用 JS 后按钮可见。负例为隐藏主按钮和取消焦点恢复。未测真实读屏、系统缩放、长译文或 RTL。

`node skills/magpie-layout/tests/toolbar-localization.cjs chromium webkit`：v0.2.32 每引擎 8 个组合（德语 LTR / 阿语 RTL、根字号 100% / 200%、320 CSS px 视口 / 960px 视口中的 352px 容器）。检测原始点击区和行框几何、文档横滚、Tab / Escape 与焦点指示状态。旧触发器锚点也用同一命令复现越界。放大根字号不是原生浏览器缩放；RTL 验收仅覆盖示例操作组。

## 固定操作区与表单错误

`node skills/magpie-layout/tests/protected-form.cjs chromium webkit`：v0.2.33 每引擎测试 960×680、320×640、320×360。真实 Tab/Shift+Tab 进入折叠内，保存失败后检查输入和错误的边界及命中点，再修复、重试并核对草稿。短视口要求文档而非面板滚动。两个负例分别覆盖遮挡与遗漏展开。没有实机软键盘或读屏验收。

`node skills/magpie-layout/tests/action-bar-budget.cjs chromium webkit`：v0.2.34 在 320×520、600×500 给页脚追加多行文字，窗口不变。检查同一个输入保持焦点、完整可见、草稿不丢、两种滚动归属与回切缓冲。另屏蔽 ResizeObserver；每个引擎保留表单验证。负例使用只按 viewport 高度切换的 v0.2.33 示例。

## 并行验证与低噪声反馈

`node skills/magpie-interaction/tests/parallel-checks.cjs chromium webkit`：v0.2.35 通过 320/960 CSS px；控制浏览器时钟模拟乱序返回，检查进度、行身份、混合结果、焦点及单一状态节点只更新两次。缓存整批结果、每行改写状态区两个反例都失败。不是播报实测、真实服务连通性或模型基准。

同脚本 v0.2.36 验证：重试只将失败行置为等待，成功行的 MutationObserver 计数是零；本次进度 1/1、全组汇总 3/3；键盘焦点留在原按钮。负例改为重跑全组或完成后移除当前焦点按钮；不等同于真实服务容错验收。

`node skills/magpie-interaction/tests/parallel-cancel.cjs chromium webkit`：v0.2.37 在 320/960 CSS px 先取消再立即重开，浏览器受控时钟让旧的行回调和批次结尾先到；均不能覆盖现状或解锁新批次。取消重试后恢复旧失败并可再次重试。分开删除行与整批保护的反例被捕获。

## 菜单逐层退出

`node skills/magpie-interaction/tests/layered-menu.cjs chromium webkit`：v0.2.38、320/960 CSS px；实际 Esc、方向键、Enter、Tab 双向和点外，验证菜单可见性、展开语义与焦点。一次关闭两层和只隐藏不返焦的负例均失败。未测原生桌面、读屏或 RTL。

## 关闭宿主和子层

`node skills/magpie-motion/tests/host-layer-lifecycle.cjs chromium webkit`：v0.2.39，双引擎各三组（320px 和 960px 正常动效，320px 减动效）。动画暂停在各自 35% 后直接关闭检查、同任务内重开、外部原生 close；验证顶层状态、旧轨迹、返焦。没有实机或读屏认证。

## 临时停用的截至时间和恢复确认

`node scripts/ui-check.cjs --check timed-pause --engine chromium --engine webkit`：320/960 CSS px 以 Asia/Shanghai 和受控时钟验证绝对时间、到期后仍停用、手动查看后确认恢复、无期限模式、键盘焦点与横滚。纯离线模拟，不涉及生产 API、读屏、系统睡眠或真实跨时区同步。

v0.2.44 另模拟隐藏时到期、回到前台发起核实、失败后保留已知的时间、重试期间提交新决定、旧 Active 回复不得覆盖新手动暂停。可见性用事件与属性注入，非真实标签页后台节流、窗口休眠或屏幕阅读器测试。

## 静默高亮与显式定位

`node scripts/ui-check.cjs --check intentional-reveal --engine chromium --engine webkit`：在 320/960 CSS px、外层和列表均已有滚动偏移时测背景高亮、草稿和焦点；实际键盘 Enter/Space 定位，保证焦点可见且重复命令不重置滚动。未测平滑滚动、中途取消或虚拟化列表。

`node scripts/ui-check.cjs --check reveal-handoff --engine chromium --engine webkit`：v0.2.46 在 320/960 CSS px 暂停时钟、启动平滑定位，再用真实滚轮、PageUp、Tab 接管；切系统偏好测试即时落定及下一次直接定位。与上面的默认即时测试分开。未测原生窗口或真机触摸惯性。

`node scripts/ui-check.cjs --check reveal-retarget --engine chromium --engine webkit`：v0.2.47 在 320/960 CSS px 中途换成反向目标，检查接续首帧和旧截止时间；另缩小滚动口并抬高吸顶栏，证明未延长预算且目标未被遮住。

## 真实零值与历史缺口

`node scripts/ui-check.cjs --check series-gaps --engine chromium --engine webkit`：320/960 CSS px 及浅暗主题，核对 SVG 点与线段、时间位、零轴、最新读数与语义表格；不含生产数据、完整视觉对比或屏幕阅读器。

`node scripts/ui-check.cjs --check series-forecast --engine chromium --engine webkit`：v0.2.49 在 320/960 CSS px、浅暗主题用键盘切场景，验证观测截止、虚线、实际时间位、实测表与三种不画预测的原因。没有验收真实模型准确性或读屏。

`node scripts/ui-check.cjs --check series-inspect --engine chromium --engine webkit`：v0.2.50 在 320/960 CSS px 实际操作 Tab 和方向键，验证五类读数、精确时间位、焦点与页面滚动；保留同一历史表节点，不把预测写入表。未测读屏与真实生产数据。

## 投递运维组合验收

`node scripts/ui-check.cjs --suite ui-review --engine chromium --engine webkit`：320/960 CSS px、浅暗主题，同一数据快照更新两个组件。检查保留真实零、旧缺口、选择、焦点、草稿和 ±2 CSS px 行锚点；键盘 Enter 仍可显式换日期。非网络并发、生产监控或模型验证。

## 手动刷新不中断编辑

`node scripts/ui-check.cjs --check refresh-in-place --engine chromium --engine webkit`：320/960 CSS px 下以键盘发起并重复触发，转入草稿保持焦点与选区；失败保留旧值，原位重试。窄屏验证减少动态。使用本地模拟数据，没有生产后端、原生宿主或读屏结论。

## 双栏高度与窄屏入口

`node scripts/ui-check.cjs --check parallel-panes --engine chromium --engine webkit`：宽屏同一底线、标题占高后自动回收、两边独立滚动；窄容器堆叠仍保留任务焦点，320px 可用键盘直接到第二栏。未实测原生宿主、浏览器缩放或手机软键盘。

## 分范围搜索

`node scripts/ui-check.cjs --check scoped-search --engine chromium --engine webkit`：区分索引未完成、确定无结果和局部失败；失败范围独立重试，旧响应不补写已切走的范围，原输入与键盘焦点保持。数据、进度和异常均为本地模拟。

## 草稿连接测试

`node scripts/ui-check.cjs --check draft-probe --engine chromium --engine webkit`：覆盖不保存即测试、编辑 A→B→A、两条回包乱序、保留备注焦点和选区、测试失败不动保存回执。实际请求数为零，延迟和结果都是本地模拟。

## 额度读数和原因

`node scripts/ui-check.cjs --check quota-reasons --engine chromium --engine webkit`：两主题两宽度，检查额度真零与未知、政策和服务方原因共存、已用／剩余切换、具名仪表、键盘焦点、标签填充对比度。v0.2.60 逐卡片用 Tab、Enter、Space 开关详情，比较原因文字与顺序，检查关闭后保焦和长规则名换行。离线样本没有读取生产额度。

## 更新各阶段

`node scripts/ui-check.cjs --check update-stages --engine chromium --engine webkit`：双宽度用键盘验证字节收齐不能重启、失败可重试以及模拟启动确认前版本不变。没有生产更新请求。

v0.2.62 同一更新回归增加忙时等待、键盘取消及返焦、重新安排时拒绝已取消的空闲回报；仍保留无任务时的路径。

### 披露与具名详情

`node scripts/ui-check.cjs --check split-detail --engine chromium --engine webkit`：320/960 CSS px 下分别点按、Enter、Space；验证编辑不改折叠、开关不动页面和列表阅读位置、展开草稿保留并还焦到具名按钮。植入“打开设置也切换折叠”的负例，Chromium 在折叠状态断言失败。使用本地原生对话框，不涉及真实设置。

v0.2.64 同一入口追加晚到目标：正常定位只移动对话框字段区；受控回报前用真实滚轮或方向键改变字段区位置，等原生滚动稳定后再放行回报。核对不跳转、可再定位，及旧对话框的回报不能写入新对话框。无惯性触屏或真实网络验证。

### 外部批准

`node scripts/ui-check.cjs --check external-approval --engine chromium --engine webkit`：320/960 CSS px 检查本地与外部独立回执、键盘重试、超时、旧回执隔离和无水平溢出。全程无 HTTP 请求；故意提前启用依赖动作、接受旧回执均应触发失败。

v0.2.66 同一入口追加两项复制：未决时第二项不能写；首项成功和次项失败各显示在原位；失败后用 Shift+Tab 返回公开值，聚焦时选中；换包后晚到成功不得标新值，授权状态不变。剪贴板使用注入 Promise，不接触系统剪贴板。

### 同名来源比较

`node scripts/ui-check.cjs --check source-choice --engine chromium --engine webkit`：320/960 CSS px 以键盘验证不自动切换、比较中的旧版本变为不可确认、仅指定目标切换及退出还焦。刻意允许旧版选择、串写同名目标时均失败。只改页面内存，不安装真实 Skill。

v0.2.68 同一入口追加批量预览：安全项与冲突分开，当前版本不重复提交；取消无写入，确认只改选中项，候选更新后旧计划在按钮和提交处理器两处被挡。反例强制预选冲突或删除旧计划守卫。

v0.2.69 同一入口追加部分失败：同批出现成功、保留与本地写入模拟失败；只重试失败行，尝试次数可复核，成功行与焦点不受影响。换候选版本后拒绝旧重试。植入串写成功行和接受过期重试两个反例。

### 备份目标验证交接

`node scripts/ui-check.cjs --check sync-handoff --engine chromium --engine webkit`：320 CSS px 暗色减动效、900 CSS px 亮色常规动效。检查等待区不推移操作区、取消还焦、旧回执隔离、验证不等于保存。真实浏览器、模拟异步回调，无 HTTP 请求。Chromium 负例分别去掉回执 ID 核对和在验证时偷偷保存，两处均被对应断言拦截。

### 同步差异预览

`node scripts/ui-check.cjs --check sync-preview --engine chromium --engine webkit`：320/900 CSS px 分别检查双向差异、过期拦截、键盘还焦、拒绝后重试与无差异。只模拟确定未写入的错误；不验证真实同步。

### 撤回同步保留后续编辑

`node scripts/ui-check.cjs --check sync-undo --engine chromium --engine webkit`：320/900 CSS px 检查默认安全子集、旧确认失效、重新勾选、内存快照和键盘还焦。模拟数据，不写真实文件或远端。

### 异步状态换行与高度反转

`node scripts/ui-check.cjs --check status-retarget --engine chromium --engine webkit`：320/900 CSS px 量首帧、核对单轨道、选区、焦点和运行中减动效。验收需安装可用字体；不等于真实性能压测。

### 动画中途改宽度

`node scripts/ui-check.cjs --check status-resize --engine chromium --engine webkit`：900 → 320 → 480 CSS px；真实换行配合固定动画采样点，核对首尾帧、剩余播放时长、选区与无观察器回退。

### 译文与字号变动

`node scripts/ui-check.cjs --check status-locale --engine chromium --engine webkit`：420 CSS px 英德切换与 CSS 大字模拟，检查高度、播放预算、语言标签和焦点。未模拟网络字体请求。

### v0.2.82 动效整组复跑

`node scripts/ui-check.cjs --suite motion --engine chromium --engine webkit --json`。计数按八个统一入口 × 两引擎；其中 `matrix` 在每个引擎内另跑八个历史子脚本，不重复计入顶层。Linux 实测 16 通过、0 失败、0 阻断：Chromium 140.0.7339.0 / Playwright WebKit 26.5。空字体配置的 Chromium 对照应报 `font_layout`，而不是把用例记为失败或通过。


### 同步流程组合验收

```sh
node scripts/ui-check.cjs --suite sync-workflow --engine chromium --engine webkit --json
```

v0.2.83 的六个独立入口：验证回执交接、同步预览、撤回同步、状态区动效、表单避遮挡、底部操作区释放空间。[交互证据](../skills/magpie-interaction/references/evidence.md)与各 Skill 的验收规则仍单独归属；`all` 不重复统计。每项的失效原因和单项回放命令保留在 JSON。Linux Chromium 140.0.7339.0 与 Playwright WebKit 26.5 实测 12 通过、0 失败、0 阻断；故意允许过期预览写入后，Chromium 仅标记对应预览用例失败，并返回该规则和同引擎复跑命令。独立布局组另跑 16 个组合全部通过，其中 4 个与此组合重叠，不叠加计数。这里只是独立示例联用验收，不是同一应用的实际云同步。


v0.2.84 新增第七项 `sync-workspace`：[单页验收](../skills/magpie-interaction/references/sync-workspace.md)在同一会话里跑连续操作，重点看 320×420 短窗的错误和焦点。新版组合共 14 项通过、0 失败、0 阻断；单页过期写入负例被拦截。仅前端模拟，无真实云端或模型。


### 标签页三态（v0.2.91）

`node scripts/ui-check.cjs --check tab-states --engine chromium --engine webkit`。自动激活的正例覆盖 320/960 CSS px 和浅暗两色；每引擎另用三个负例只打坏焦点、选中或面板之一。未验证原生宿主、读屏或手动激活路径。

### 慢面板手动激活

`node scripts/ui-check.cjs --check manual-tab-load --engine chromium --engine webkit`。320/960 CSS px、浅暗两色，分别覆盖最新意图、失败重试、迟到成功、取消及焦点修复。每引擎分别检出误请求、陈旧失败和陈旧成功三种坏例。延迟是本地模拟，不是网络取消或读屏播报验收。

v0.2.93 在同一入口追加编辑场景：响应到达前从标签条 Tab 到旧面板的文本框并做实际文字选区，检查选区、焦点及编辑框边界未变；按钮显式切换、返回保留草稿，取消会移除就绪动作。双引擎另检出绕过编辑保护的第四种坏例。

### 脚本逐帧装饰标记

`node scripts/ui-check.cjs --check frame-sampled-marker --engine chromium --engine webkit`。受控时钟下采样真实 DOM 几何，即使 `getAnimations()` 为零也可验收移位、反向及减动。检查终点不留 RAF；320/960 CSS px 双引擎，各检出四种预设坏例。不能用此结果宣称设备帧率或 GPU 合成。

v0.2.97 同一入口增加虚拟时钟跨帧：130 ms 仅一个回调、三次快速改选、330 ms 后首帧对准最新项；额外检出按帧计时和重复回调所有权两种坏例。未实测真实设备丢帧、后台冻结或休眠。

v0.2.98 在同一入口增加离开/恢复（三坏例）；另用 `node skills/magpie-motion/tests/frame-history.cjs chromium`（WebKit 替换末参）真实后退，核对 `pageshow` 当下的标记和表单选中。后者用回环地址，非线上，输出标明是否实际 BFCache 命中。
