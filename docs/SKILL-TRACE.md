# 验证宿主有没有真的按需加载

[文件体积检查](CONTEXT-BUDGET.md)约束的是方案；这里核对的是**可观察到的加载事件**。目录里有七项、在界面里能搜索到、Agent 自述“我加载了”、请求读取成功，是不同证据。不要混在一起。

## 先用免费检查确认目录发现

在仓库根目录执行：

```sh
python scripts/codex_catalog_probe.py --route motion > catalog-trace.json
python scripts/check_skill_trace.py audit catalog-trace.json
```

探针在一次性项目和配置目录测 [Codex App Server](https://learn.chatgpt.com/docs/app-server) 的 `skills/list`，不发模型请求、不改你的项目或全局配置。另可用 `python scripts/check_skill_trace.py codex-catalog exported-response.json --route motion` 归一化一份自己显式导出的单项目响应；输出只留下本包技能名，不写入源路径。

在 Codex CLI 0.172.0-alpha.2 实测目录发现到七项，审计正确返回 **inconclusive**：没有观察到任何读取。这不是模型路由验证。

## 核对已授权运行的实际工具事件

使用独立项目、固定题面和明确首要风险。比如仅修面板反转的 `motion`。任务故意混杂需要先看分流参考或明确直调专项技能，不套用这份首轮基线。这里只处理你从宿主正常工具输出中**明确观察到、已去除隐私**的事件；不要导入完整对话、密钥、原始命令、代码、工作区绝对路径或私有会话文件。

- `discover`：宿主列出可用技能或显示名称，不代表读取正文。
- `read`：有工具返回已加载技能正文，或完整读取该技能的 `SKILL.md`。仅见尝试、命令打印或 Agent 自述不算。
- `reference`：另行读取某个技能参考；只写所属技能，不传文件内容或路径。
- `startup` 是确定路线、打开正文的初始阶段；`followup` 是执行中需要适用细节的阶段。阶段由实际记录划分，不能为了通过把早读移到后面。要补专项时至多声明一个 `helper`，并写为什么影响任务。
- 默认覆盖度标 `partial`，无法观察内部注入或加载时不能升为 `complete`。只有完整捕获显式读取和宿主隐式加载，并确认时间窗口覆盖整个任务，才能标 `complete`；工具不替你证明覆盖范围。只有目录结果用 `catalog`。

下面是**格式样例**，不是模型运行：

```json
{
  "schema": 1,
  "source": "fixture",
  "route": "motion",
  "coverage": "partial",
  "helper": null,
  "events": [
    {"kind": "read", "phase": "startup", "skill": "magpie-ui-engineering"},
    {"kind": "read", "phase": "startup", "skill": "magpie-motion"}
  ]
}
```

把自己的记录存成 `skill-trace.json`，观察真实运行时把 `source` 标 `observed`，接着执行：

```sh
python scripts/check_skill_trace.py audit skill-trace.json
```

| 返回 | 含义 |
|---|---|
| 0 / `pass` | 输入记录声明完整，并符合顺序与范围；模板标 `fixture` 时只证明规则能跑。 |
| 1 / `fail` | 观察到额外技能、重复读、首轮预读参考等问题，或完整记录缺必需项。 |
| 2 | 输入格式/元数据无效。 |
| 3 / `inconclusive` | 没发现明确违规，但证据不足；不是通过。 |

[OpenCode Skills 文档](https://opencode.ai/docs/skills/)把可用列表和实际加载分开；[Claude Code CLI](https://code.claude.com/docs/en/headless)提供结构化输出。不同宿主的原生事件粒度不一致，目前只自动归一化 Codex 目录响应；其他宿主需从授权记录安全整理。还没有取得可验证的四工具模型调用轨迹、真实 Token 或 A/B 质量对比。
