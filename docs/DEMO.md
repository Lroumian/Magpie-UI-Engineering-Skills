# 示例展厅

每个演示都是本仓库的原创离线 HTML，不含 Magpie 应用代码。先下载或克隆本仓库，再用浏览器打开对应的本地文件。GitHub 的文件链接用于看源码，不是已部署的演示。无需安装 Skill、启动服务或调用模型。

在仓库目录的 Windows PowerShell 中试其中一个：

```powershell
Start-Process (Resolve-Path 'skills/magpie-layout/examples/policy-preview.html').Path
```

不使用终端也可以：在解压后的目录找到对应的 `.html`，双击用默认浏览器打开。

## 动效与布局

| 试什么 | 怎么试 |
|---|---|
| [宿主关闭与子层清理](../skills/magpie-motion/examples/host-layer-lifecycle.html) | 打开编辑器和格式选择，再直接按 Close editor；观察子浮层不会残留。 |
| [可反转面板](../skills/magpie-motion/examples/reversible-panel.html) | 还没开完就关，再打开；画面从当前状态继续。 |
| [设置规则预览](../skills/magpie-layout/examples/policy-preview.html) | Tab 到规则组，按方向键切换；只有变化项有微反馈。把浏览器缩窄，或在本地文件 URL 后加 `?lang=de` 看长文案。 |
| [归档设置浮层](../skills/magpie-motion/examples/disclosure-shell.html) | 对比双层高度动画和 **Light: arrow only**；快速往返开合检查中断。 |
| [缓动浮层与减动效](../skills/magpie-motion/examples/anchored-overlay.html) | 在非线性进退过程中反向，或开启减少动效，观察立即落定。 |
| [滚动接管](../skills/magpie-motion/examples/scroll-handoff.html) | 向下滚后打开筛选，再用滚轮接管回顶。 |
| [可调侧栏](../skills/magpie-layout/examples/resizable-workspace.html) | 拖分隔条或操作方向键，再缩窄窗口；当前项不变，变宽后回到你选的宽度。 |
| [固定操作区与表单错误](../skills/magpie-layout/examples/protected-form.html) | 空着保存，焦点到折叠内的错误字段；缩短窗口后固定栏让位给编辑。 |
| [报告工具栏](../skills/magpie-layout/examples/priority-toolbar.html) | 用 Tab 选中导出按钮，再缩窄窗口；焦点跟到 More actions，主操作一直可见。 |
| [投递双栏](../skills/magpie-layout/examples/parallel-panes.html) | 拉高窗口让两栏一起变高，再缩窄并用 Jump to capacity 直达第二块。 |
| [嵌套滚动](../skills/magpie-layout/examples/nested-scroll.html) | 对比预览到底后是否把后续滚动交给外层。 |

## 组件与交互

| 试什么 | 怎么试 |
|---|---|
| [高级设置折叠](../skills/magpie-components/examples/advanced-disclosure.html) | 触发折叠区里的校验错误，检查展开、聚焦与保留草稿。 |
| [提示气泡](../skills/magpie-components/examples/tooltip.html) / [触屏帮助](../skills/magpie-components/examples/touch-help.html) | 用指针、Tab 和 Escape 比较；必要说明不依赖悬停。 |
| [快照命令菜单](../skills/magpie-interaction/examples/layered-menu.html) | 打开 Export as 子菜单，按两次 Esc，看焦点逐层回到入口。 |
| [同名来源比较](../skills/magpie-components/examples/source-choice.html) | 比较同名目标或预览一批变更；试只应用可直接添加项、明确选择冲突目标，或刷新候选让预览失效。勾选 Build helper 模拟失败，查看逐条结果并只重试失败项。 |
| [外部批准](../skills/magpie-components/examples/external-approval.html) | 模拟准备文件后，依次检查等待、没有回报与确认批准，观察可用动作；试复制文件名或公开引用号，反馈分别显示且不改变外部批准。 |
| [路由台账](../skills/magpie-interaction/examples/split-detail.html) | 分别操作「Dispatch notes」和「Edit North Relay」，确认关窗还焦且草稿不丢；点「Locate backup policy」后立刻在字段区手动滚动，等结果出现时不会跳转。 |
| [备份目标验证](../skills/magpie-interaction/examples/sync-handoff.html) | 键盘验证、取消并重试；确认结果不会自动改已保存目标，关闭后晚到结果也不会影响新编辑。 |
| [同步差异预览](../skills/magpie-interaction/examples/sync-preview.html) | 查看写入方向；把模拟状态切到新版后再提交，应拒绝旧计划。刷新后仍要手动确认。 |
| [状态换行动效](../skills/magpie-motion/examples/status-retarget.html) | 在长短反馈之间快速切换，看高度从当前帧接续；播放中调整窗口宽度或切换反馈语言，换行后不重播；启用系统减动效后直接到位。 |
| [备份工作台 · 单页全流程](../skills/magpie-interaction/examples/sync-workspace.html) | 验证后预览，模拟备份版本变化，再显式刷新和提交。回到工作台模拟本地编辑，试取消撤回和确认替换。 |
| [撤回本机同步](../skills/magpie-interaction/examples/sync-undo.html) | 先恢复未编辑项；再选一项有编辑的内容并模拟另一笔改动，确认必须重审。 |
| [发布台](../skills/magpie-interaction/examples/update-stages.html) | 检测新版、下载、模拟验证失败后重试，再手动模拟重启；可勾选模拟任务忙，试等待、取消和重新安排。 |
| [并行连接检查](../skills/magpie-interaction/examples/parallel-checks.html) | 运行模拟检查；可取消再开，或单独重试失败项。 |
| [显式定位](../skills/magpie-interaction/examples/intentional-reveal.html) | 模拟后台标记时列表不动，再按 Locate current item，只有列表滚到高亮行。可勾 Smooth locate，再用滚轮或 PageUp 中途接管。 |
| [实时悬停](../skills/magpie-interaction/examples/live-hover.html) | 启动六次更新，把光标留在一行上，移动到旁边预览，再用键盘固定。 |
| [用量台原位刷新](../skills/magpie-interaction/examples/refresh-in-place.html) | 用键盘开始刷新，Tab 到草稿并输入，等待结束不会被拉回按钮；再试失败和原位重试。 |
| [列表刷新不跳行](../skills/magpie-components/examples/refresh-anchor.html) | 用户正在读时模拟新事件插在前面，确认仍停在当前行。 |
| [额度和政策上限](../skills/magpie-design-system/examples/quota-reasons.html) | 对比政策拦截、供应方额度用尽、未知和真零；切换剩余百分比，再用键盘打开 Why these states?，核对原因与来源。 |
| [积分趋势缺口](../skills/magpie-design-system/examples/series-gaps.html) | 看零轴上的真零、保留时位的断线和表中的未知／未采集说明；选 Measured decline 看未来虚线与假设，再用 Inspect date 精确查读数。 |
| [客户端身份表](../skills/magpie-design-system/examples/client-identity.html) | 给两个客户端同名，按真实身份筛选；图标失败时保留来源。 |
| [分范围归档搜索](../skills/magpie-components/examples/scoped-search.html) | 查 relay、missing 和模拟失败，对比索引中、无结果、局部失败与重试。 |
| [不保存就测试](../skills/magpie-components/examples/draft-probe.html) | 测试 North 后立即改选 West 或 Offline；只在显式保存时更新回执。 |
| [保存与验证](../skills/magpie-components/examples/save-verify.html) | 模拟保存成功但验证超时；重验已保存版本，不覆盖未提交草稿。 |
| [临时停用](../skills/magpie-components/examples/timed-pause.html) | 选 10 秒并勾选模拟延迟，到点不谎报恢复；取消勾选再查询。 |
| [高级配置状态](../skills/magpie-components/examples/capability-setting.html) | 对比显式关闭、继承和不支持，再看下方模拟提交内容。 |
| [复制失败恢复](../skills/magpie-interaction/examples/copy-recovery.html) | 允许访问时按按钮复制演示用编号；浏览器拒绝自动复制时可按 Tab 手动选字。 |
| [安全归档](../skills/magpie-ui-review/examples/work-archive.html) | 取消不移除；本地首次确认模拟失败，重试后焦点跟到剩余任务，最后落到空态。 |
| [投递运维组合验收](../skills/magpie-ui-review/examples/ops-composition.html) | 查 Day 2，写一行草稿，再模拟刷新。最新读数更新，草稿和日期不变。 |
| [工单收件箱](../examples/triage.html) | 在一个完整小页面中观察分栏、工单行与键盘操作。 |

[可复现的浏览器检测](BROWSER-TESTS.md)说明哪些输入、版本和平台实际测过。
