# OpenCode：只改描述，能否把动效交给 Motion

[上一轮](OPENCODE-AUTO-ROUTE.md#仅加一句通用提醒)的抽屉题在加载 Interaction 三次后超时。这个试验只修改隔离项目的两个 `description:`，不改技能名、正文或正式分发目录。仍用相同 OpenCode 1.19.6 / 本地 Qwen 7B / 420 秒，主提示逐字节同一题（含一句通用查阅建议、无技能名）。这还是一个小样本，不是广义同模型质量跑分。

## 变更与证据

- **宿主源码事实：** [OpenCode 的 system prompt](https://github.com/anomalyco/opencode/blob/f4e363c8295fa90a03dddc451882fffe8fbce357/packages/opencode/src/session/system.ts#L107-L117)取可用技能，[格式化](https://github.com/anomalyco/opencode/blob/f4e363c8295fa90a03dddc451882fffe8fbce357/packages/opencode/src/skill/index.ts#L320-L336)把名称和描述放在列表；[原生工具](https://github.com/anomalyco/opencode/blob/f4e363c8295fa90a03dddc451882fffe8fbce357/packages/opencode/src/tool/skill.ts#L45-L61)调用后返回正文。因此本轮可只改调用前看到的描述，工具正文不变。不能单凭源码保证模型会选中正确项。
- **候选分工：** [实验覆盖表](tasks/opencode-route-descriptions.json)让 Motion 聚焦播放中反转、避免连续旧轨迹和切换减动，包含键盘触发的动效；Interaction 聚焦键盘操作与焦点等交互语义，对时间、反转和减动指向 Motion。只改项目专用的两行；可用的七项数量不变。
- **判断：** 先核对原生工具调用的目标与实际正文；重复读取不是额外能力。再按原题 R1–R3 判定答复，超时不设分。即使命中，也需用至少一个以纯键盘返焦为主的反例证明未把 Interaction 错分给 Motion。未经反向过闸，不替换正式描述。

## 复跑

同一份 [宿主配置](OPENCODE-TOOL-CALL.md)与本地模型运行条件。下面只准备新目录，不启动模型、联网或改正式 Skills。

```sh
python benchmarks/opencode-prepare-probe.py ./stock-probe --variant generic-hint --installation installed --descriptions stock
python benchmarks/opencode-prepare-probe.py ./scoped-probe --variant generic-hint --installation installed --descriptions scoped
```

复用各自独立 HOME，分别把工作目录设为其中的 `project`，以配置的回环模型执行各自的 `prompt.txt`。用 [日志核对器](opencode-route-audit.cjs)检查同组实际安装目录。

## 结果：不发布候选描述

[结构化回执](results/opencode-scoped-descriptions.json)。OpenCode 发现了更新后的两条描述和其余五项。提示与宿主配置哈希与对照相同，两个正文和配套文件也未改。目录元数据从 1,368 增至 1,440 字节，六条首读体积仍在预算内；这是 UTF-8 体积，不是模型 token 数。

| 运行 | 确切加载 | Motion 调用 | 最终答复 |
|---|---|---|---|
| 原描述 | Interaction ×3 | 无 | 420 秒到限，无答复 |
| 细化分工 | Interaction ×3 | 无 | 420 秒到限，无答复 |

因此只改这两行没有解决本模型的错选或重复加载，不把它写进正式安装包。两组 R1–R3 均未评分。下一轮先验证更可靠的做法：对已明确是动效的任务，只在一个隔离项目暴露 Motion，再区分它选对、重复加载、或最终完成；这是一条**显式限制**，不能当成自主选择变强。
