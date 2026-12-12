# 当前完成度：可以在项目里试用，尚未证明模型会做得更好

先分开看三个问题：**装进去能不能发现、模型有没有读正文、读过以后成品有没有更好。**

| 验收项 | 已有证据 | 尚未证明 |
|---|---|---|
| 七个 Skills 与统一入口 | [源码证据](COVERAGE.md)、[安装与离线升级](INSTALL.md)、首读体积检查 | 不宣称覆盖所有界面 |
| 浏览器中的 UI 行为 | [Chromium / WebKit 回归](BROWSER-TESTS.md)覆盖动效反转、减动、键盘、窄屏等；[等待提示](../benchmarks/WAIT-CUE.md)验了 Chromium 无障碍树；[编辑与组词](../skills/magpie-interaction/references/manual-tab-load.md)验了 Chromium 组合输入 | Firefox 153 在已记录的 Linux 环境启动被阻塞；Windows 原生宿主、操作系统输入法、实际读屏、设备帧率和 BFCache 命中未验 |
| 跨应用迁移 | [Nexus Docs](../benchmarks/NEXUS-FLOW-AB.md)与 [TodoMVC](../benchmarks/TODOMVC-TRANSFER.md)都有独立基线和人工校准 | 不是整站验收，也不是模型提升 |
| 宿主安装、实际发现 | [Codex、Claude Code、OpenCode](INSTALL.md)在隔离 Linux 发现七项；Magpie 项目分发与 Codex / OpenCode 的 Router 差异另有真实 CLI 复验 | Windows 原生安装、其他宿主的全分发矩阵 |
| 模型确实读了 Skill | [OpenCode 点名 Motion](../benchmarks/OPENCODE-TOOL-CALL.md)核对返回正文和安装文件一致；[不点名试点](../benchmarks/OPENCODE-AUTO-ROUTE.md)发现七项却没调用；[只提供 Motion](../benchmarks/OPENCODE-MOTION-ONLY.md)读对一次但未答题 | 不默认认为装上就会自动选对，其他宿主没有同等级真实调用证据 |
| 生成质量 | [本地 Qwen 窄屏对照](../benchmarks/NEXUS-LAYOUT-PAIR.md)有无 Layout 摘录均为 0/3；[完整 Vue 题](../benchmarks/NEXUS-LOCAL-CONTEXT.md)也记录了失败 | [强模型 Codex 正式对照](../benchmarks/NEXUS-FLOW-AB.md)仍为 0/6；隔离 CLI 没有可核实的无额外付费额度，不用小模型的失败替代该结论 |

**现在怎么用：** 先装到目标项目，而不是全局。给 Agent 一个具体 UI 任务，点名一个主 Skill，并给出你能复验的条件，例如「快速关开不会闪回、减少动态效果下仍可用、键盘关闭会回焦」。查实际 Skill 文件读取，再用浏览器检查产出；一句「已加载」不算证据。

保留后续验收：有可核实的无额外付费环境时，再做同模型、同题、同预算的实际改码对照；Windows 原生安装和真实辅助技术由可用宿主单独验证。例子可用不等于模型已经证明有效。
