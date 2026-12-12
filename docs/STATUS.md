# 当前完成度：可用于项目，调用效果尚未验收完

不要把「检索到目录」「真的调用」「生成结果更好」合并成一项。下面是可在仓库中复核的实测范围。

| 验收项 | 已有证据 | 仍缺什么 |
|---|---|---|
| 七个 Skills 与统一入口 | [源码覆盖](COVERAGE.md)、[安装与升级](INSTALL.md)、首读体积检查 | 不从文件数量推断覆盖所有界面 |
| 双引擎动效和键盘 | [50 个浏览器入口](BROWSER-TESTS.md)，包括反转、减动、历史恢复；各入口如实区分引擎与边界 | 真 Windows 宿主、读屏、设备帧率和实际 BFCache 命中未验 |
| 跨应用迁移 | [Nexus Docs](../benchmarks/NEXUS-FLOW-AB.md) 和 [TodoMVC](../benchmarks/TODOMVC-TRANSFER.md) 都有独立基线与人工校准 | 只覆盖明确流程，不是整站验收或模型提升 |
| Windows 安装文档与宿主发现 | [Codex / Claude Code / OpenCode](INSTALL.md) 已在隔离 Linux 发现七项；Magpie CLI 的桥接实测到 Codex 发现 | 实际 Windows 安装、各宿主自动选择、可复跑的同模型配对 |
| 真实宿主调用 | [OpenCode 点名加载 Motion](../benchmarks/OPENCODE-TOOL-CALL.md)，本地模型工具回执与安装正文一致 | [不点名试点](../benchmarks/OPENCODE-AUTO-ROUTE.md)装包但未调用；通用提醒触发 Interaction 三次，未选 Motion。其他三条宿主链路未做同类实测 |
| 生成质量归因 | [本地 Qwen 上下文试验](../benchmarks/NEXUS-LOCAL-CONTEXT.md)记录真实失败，没有把手写校准计作模型 | 同宿主、同模型、同预算、无额外付费的配对尚未完成 |

推荐现在装到一个临时或低风险项目，先让 Agent 评审一个已有的弹窗或侧栏。要验证有没有实际调用，查运行日志中的工具和返回内容，别只看自然语言里说「已加载」。要评估有没有提升，记录相同提示的无技能对照、实际浏览器结果和失败原因。

[调整两条描述](../benchmarks/OPENCODE-DESCRIPTION-SCOPE.md)仍未解决错选或重复加载，候选未发布。[只在项目提供 Motion](../benchmarks/OPENCODE-MOTION-ONLY.md)时，这组回放只调用一次且正常退出，但末条未回答任务。OpenCode 首次真实调用的正文核对通过，但答复没有遵守「开启减动效立即落定，解除不重播」。因此，真实工具调用只是通过了一层，不是「完全体」。
