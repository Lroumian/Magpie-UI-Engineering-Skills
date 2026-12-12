# 本地模型上下文试验：与 Codex 试点分开

这是本地补全模型的上下文试验，不是 Codex、Claude Code、OpenCode 或 Magpie 自己发现、加载或调用 Skills 的验证。

- 基线仍是 [Nexus Docs 固定源码](https://github.com/Lroumian/nexus-docs/commit/8aec47e90dbff1415eb9526b015a0e914057a291) 和同一[任务正文](tasks/nexus-flow-tabs.md)。两组都看原组件及同一个既有 CSS 节选。为适配文本推理，输出协议改成一个完整 Vue fenced block，无工具、无二次修正、不看全仓；因此与 Codex 原试点不合并。
- B 组额外收到 [冻结的 v0.2.88](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/commit/c6a2ccfb9df3fa218f85e6333f6aa14a84fb8d1e) 中的 Motion 规则 1–4、Interaction 规则 1–2、Layout 工作流规则 1–4。A 不加任何补充上下文。输入 token 不相等，衡量的是整份附加上下文对产出的影响，不能归因于某一句规则或排除提示长度影响。
- [llama.cpp b6500](https://github.com/ggml-org/llama.cpp/releases/tag/b6500) CPU，固定 [Qwen2.5-Coder-1.5B-Instruct Q4_K_M checkpoint](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF/tree/f86cb2c1fa58255f8052cc32aeede1b7482d4361)，8192 context、2200 输出上限、150 秒单次期限、4 线程、温度 0.35、三对种子 19/37/83；每对并行，各自干净进程。明确阻断并检查 IPv4/IPv6 socket 创建，不使用付费 API。
- 冻结处理：退出非零单列（超时不是空答）；只接受一个完整代码块且块外无其它内容；只去掉 b6500 [运行器自己附加的 EOG 标记](https://github.com/ggml-org/llama.cpp/blob/b6500/tools/main/main.cpp#L962-L965)，不清洗或手改生成内容。先按匿名样本检查格式、步骤与提示原文，再审查生成代码才允许运行 VitePress 构建。能构建才运行键盘/动效/视觉评分器；没有进入的阶段填未运行，不记 0 分。本试验不含人工盲审，匿名编号只用于自动检查。
- 不公开 Nexus 组件副本、生成代码或模型权重；结果只留阶段状态、计数、耗时和摘要。

## 复现冻结输入

```sh
python benchmarks/nexus-local-ab.py PINNED_NEXUS_SOURCE NEW_OUTPUT_DIR --prepare-only
```

先核对输出的 `locked.json`：脚本拒绝不匹配的提示材料。正式生成需自行准备校验过的 b6500、本地模型及验证网络封锁的 Python wrapper，再传 `--cli`、`--model`、`--offline-wrapper`。wrapper 从 argv 接收可执行文件及其参数，成功阻断 AF_INET 和 AF_INET6 后调用该命令；不要用只假装隔离的透传程序。脚本不会自动下载安装模型或运行生成代码。

## 实际结果（6 次生成）

[运行与产物摘要](results/nexus-local-qwen15b-linux.json) 包括固定输入、六个样本哈希和测量值。每次推理都正常退出。

| 组别 | 模型完成 | 可提取组件 / 构建成功 | 任务通过 |
|---|---:|---:|---:|
| A：无补充上下文 | 3/3 | 3/3 | 0/3 |
| B：额外技能摘录 | 3/3 | 0/3 | 0/3 |

- A 的三个组件都以原来的实现开头，回显既有 CSS；VitePress 可以构建，不代表改动生效。Chromium 每个产物 8 条通过、16 条不通过，另 4 条动效检查因键盘前置失败未跑。每个产物的 8 张静态帧里，320 px 的 4 张仍越界，最大 102 px。
- B 的三个回答也回显了提示材料，但都未交付要求的单一完整代码块；不构建、不计浏览器 0 分。A 输入 1,624 tokens，B 输入 2,442 tokens，不能把结果差异归因于摘录内容而排除长度影响。
- 这批只说明 **在此模型、任务和提示格式下，附加摘录没有产出合格改动**。不是 Skills 没价值，也不推断其他模型结果。下一轮先用更强的离线代码模型保持题面、输入结构和评分口径；正式 Codex 样本仍是 0/6。

## 7B 探索复测：一对样本（v0.2.90）

选择同系列的 [Qwen2.5-Coder-7B-Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-Coder-7B-Instruct-GGUF/tree/13fb94bfda8c8cf22497dc57b78f391a9acb426a)，另起记录，不合并 1.5B 数据。使用原先两个逐字节匹配的提示、相同输出上限与评分；使用种子 19、温度 0.35、8,192 上下文、2,200 生成上限、4 线程和每样本 450 秒墙钟。无付费 API，继续在禁止进程创建 IPv4/IPv6 socket 的环境执行。

- 并行、默认权重重排：两项都在 450 秒超时，没有交付。随后改为串行并加 `-nr`（禁用权重重排），两项均在期限内退出。这次同时改了两个运行参数，不能判断哪一项单独改善了速度。用 `--prepare-only` 复现提示；下述串行复测分别取原计划的 `K4P/prompt.txt` 和 `T7Q/prompt.txt`，在原来离线 wrapper 下运行 `llama-cli -m MODEL -c 8192 -t 4 -n 2200 -s 19 -nr --temp 0.35 -no-cnv --no-context-shift --no-display-prompt --simple-io -f PROMPT`。
- 串行严格验收仍为 **0/2 合格**：两份都给了 Vue 代码块，却又在块外附加自测说明，违反冻结输出约束。没有把它们记成严格交付通过。
- 另立**诊断，不参与评分**：只提取两份完整代码块，不手改实现，两份都可构建。Chromium 按右方向键：A 选中和焦点都不动；B 选中切到 FLOATING，但焦点仍在 NODE_LOCKED。两份都未补齐面板语义，且 320 px 保留同样的长路径越界，最大 102 px。两份的原定动效检查均因键盘前置失败未运行。
- 这个单对信号说明**切换选中项不等于键盘导航已完成**，不证明 Skills 的总体效果。下一轮把选中项、可见面板与实际焦点写成三个独立验收点，用坏例验证不会把只会切换的实现评为合格。

[7B 运行摘要](results/nexus-local-qwen7b-linux.json) 保留并行超时、串行退出和诊断分开；正式 Codex 样本仍为 0/6。

另见[仅修 CSS 的本地配对](NEXUS-LAYOUT-PAIR.md)。它降低了交付格式负担，仍独立于此完整组件试验及正式 Codex 试点。
