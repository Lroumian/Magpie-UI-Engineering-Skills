# OpenCode：明确点名时，是否真的加载了 Motion

这个单任务检查分开三个问题：宿主能否找到技能；被明确要求后能否真正读入正文；使用后会不会做得更好。只测第二项，未做自动路由或有无技能对照。

## 输入与复跑

- OpenCode **1.19.6**，Linux CLI，原生 [skill 工具](https://github.com/anomalyco/opencode/blob/f4e363c8295fa90a03dddc451882fffe8fbce357/packages/opencode/src/tool/skill.ts#L12-L65)返回相应正文；[JSON 输出路径](https://github.com/anomalyco/opencode/blob/f4e363c8295fa90a03dddc451882fffe8fbce357/packages/opencode/src/cli/cmd/run.ts#L714-L716)记录实际工具落地事件。不是把提示拼接给模型后假装使用了工具。
- 在独立项目按 [项目安装路径](../docs/INSTALL.md)放入同版七个技能目录，新 HOME/XDG；所有工具权限禁用，仅允许 `skill`。只将合成审查题发送到本机回环提供商，不调用托管模型，不使用真实密钥。
- 模型是 [Qwen2.5-Coder-7B-Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-Coder-7B-Instruct-GGUF/tree/13fb94bfda8c8cf22497dc57b78f391a9acb426a)，用 [llama.cpp b6500](https://github.com/ggml-org/llama.cpp/releases/tag/b6500) CPU。端点参数：`--alias qwen-local --host 127.0.0.1 --port 19863 --jinja -c 8192 -np 1 -t 6 -tb 6 -n 512 -nr --temp 0`。模型 SHA-256：`509287f78cb4d4cf6b3843734733b914b2c158e43e22a7f4bf5e963800894d3c`。
- 在该版本的配置中指定 `enabled_providers` 仅包含 `loopback`；为 `provider.loopback` 配置 `npm: "@ai-sdk/openai-compatible"`，`options.baseURL: "http://127.0.0.1:19863/v1"`、任意仅本地占位的 API key，并把 `models.qwen-local` 的 `tool_call` 设为 true，`limit` 设 `context: 8192, output: 512`。主模型和小模型都设为同一个 `loopback/qwen-local`；非该版本查 [OpenCode 官方提供商文档](https://opencode.ai/docs/providers/)，不要混用配置格式。

```sh
opencode run --format json --model loopback/qwen-local 'Audit an imaginary settings drawer, read-only. Call the skill tool exactly once with name magpie-motion. Then state one check from the loaded skill for an animation interrupted by reduced motion. Do not edit files.' > run.ndjson
```

返回本仓库运行：

```sh
node benchmarks/opencode-skill-receipt.cjs RUN.ndjson SKILL.md
node --test benchmarks/test-opencode-skill-receipt.cjs
```

`SKILL.md` 指向安装的 `magpie-motion/SKILL.md`。验证器核对一次成功调用、确切正文和调用之后的完整答复；以合成坏例校验自我声明、旧版或错误正文、未完成答复不能算成功。共享回执时只给结构化结论，不分享包含绝对路径和上下文的原始运行日志。

## 实测结果

进程正常退出，OpenCode 日志恰好一条加载成功的原生 `skill` 调用，参数为 `magpie-motion`。工具正文与[固定提交的安装正文](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/blob/8c0d5a3df9d28d87dd3fe0ae46cec69d8a8ebb2f/skills/magpie-motion/SKILL.md)一致，后续出现终止正常的模型答复。见[匿名结构化回执](results/opencode-motion-load.json)。

**内容验收没有通过。** 模型答复泛泛说动画可中断与恢复，没有说开启减动效时清掉旧轨迹、直接落到最新状态，关闭后也不该重播。成功加载正文不等于遵守正文。此轮不对 Codex、Claude Code 或 Magpie 原生界面推断效果，也不估计 A/B 提升。
