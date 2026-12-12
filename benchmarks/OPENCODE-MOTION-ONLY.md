# OpenCode：已知是动效任务时，只提供 Motion

[提示查阅](OPENCODE-AUTO-ROUTE.md#仅加一句通用提醒)与[划分技能描述](OPENCODE-DESCRIPTION-SCOPE.md)都没有选中 Motion。本轮不再赌模型从七个技能中会选到哪一个，在新项目只放入原版 `magpie-motion`。**这是用户或流程事先限定任务范围，不是模型自主分类。** 不删除或停用已有项目技能。

## 条件与复跑

- 只改变目标项目安装范围。同一题面（包含上一轮的通用查阅建议、不出现技能名）、同一宿主 JSON、OpenCode 1.19.6、同一 Qwen2.5-Coder-7B-Instruct Q4_K_M / b6500 / Linux CPU / 回环服务，墙钟上限 420 秒。Motion 的正文、描述和配套资源按原版复制；不把候选描述混进来。宿主先用 `debug skill` 确认本套只显示 Motion；宿主自带的 `customize-opencode` 仍在目录里，没有额外改权限。模型只可调用原生 `skill` 工具。
- [OpenCode 的系统提示实现](https://github.com/anomalyco/opencode/blob/f4e363c8295fa90a03dddc451882fffe8fbce357/packages/opencode/src/session/system.ts#L107-L117)从可用技能列表起步，[工具正文返回](https://github.com/anomalyco/opencode/blob/f4e363c8295fa90a03dddc451882fffe8fbce357/packages/opencode/src/tool/skill.ts#L45-L61)是另一层。只提供一项能缩小候选，不能保证调用一次，更不能保证照着做。这段结论不适用于 Magpie 桌面宿主的内部路由。
- 先检查是否确实取回 Motion 正文、取了几次、是否正常完成，再沿用[原题 R1–R3](OPENCODE-AUTO-ROUTE.md#冻结设置)判定完整文本。测试样本仍只有一次，不在测试中改代码或验证浏览器输出。

```sh
python benchmarks/opencode-prepare-probe.py ./motion-probe --variant generic-hint --installation installed --selection motion-only
```

新目录必须不存在。脚本只写项目和文件，不启动或安装模型；使用[已锁定的本机服务](OPENCODE-TOOL-CALL.md)与 `motion-probe/home` 的干净配置。从新目录内的 `project` 运行，提示用新目录根下的 `prompt.txt`，保存 NDJSON。再用 [核对器](opencode-route-audit.cjs)对比新项目的 `.opencode/skills`；重复已成功加载的同一个正文独立列出。

## 实测：调用成功，任务没答

| 条件 | 实际正文读取 | 会话终止 | 抽屉验收 |
|---|---|---|---|
| 装全套，原描述 | Interaction ×3 | 420 秒超时 | 无最终答复 |
| 只提供原版 Motion | Motion ×1 | 正常退出 | 末条文字只宣告要加载 Motion，没有回答 |

[单次结构化回执](results/opencode-motion-only.json)核对返回正文逐字对应实际安装文件，无同名重复。主模型首次输入 2,434 tokens；上次全装条件是 2,922，相差 488，仅指这一对实测的首个主模型请求，不是固定节省。末条文本生成后正常结束不等于回答了题，R1–R3 仍不计分。它验证了可以人为缩小候选，不能证明解决了答复质量，也不能代替使用更强模型或浏览器验收。
