# Nexus Docs 窄屏 CSS 修复：本地同模型配对

这是一个小范围上下文试点，不是 Codex 冻结实验，不测试自动发现 Skill，也不是此前要求交付完整 Vue 组件的题。

- 目标：[Nexus Docs @ 8aec47e](https://github.com/Lroumian/nexus-docs/commit/8aec47e90dbff1415eb9526b015a0e914057a291) 的策略流程页。使用原仓包锁和实际 VitePress 构建。任务是在 320 CSS px 修复长 API 路径超出卡片的问题，保留编号与正文两列、原文、按钮、切换逻辑和桌面布局。只交付追加的 `.nx-play` 范围 CSS，不重写组件。
- 两组都提供原模板与相同 CSS 节选（`widgets.css` 215–301 行）。B 额外读 [Layout Skill 工作流前四条](https://github.com/Lroumian/Magpie-UI-Engineering-Skills/blob/11af83c6ee12ab65d058d6a130d7da818ce00101/skills/magpie-layout/SKILL.md#L12-L15)，A 不加；输入长度不同，不能把差异归因于其中某一句。无需生成完整文件，允许裸 CSS 或单个 CSS 代码围栏。
- 固定 [Qwen2.5-Coder-7B-Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-Coder-7B-Instruct-GGUF/tree/13fb94bfda8c8cf22497dc57b78f391a9acb426a) 与 [llama.cpp b6500](https://github.com/ggml-org/llama.cpp/releases/tag/b6500)，三对种子 23/51/97；上下文 4096、输出最多 320 token、温度 0.35、4 线程、单次限 180 秒。CPU 串行、每次独立进程，限制 IPv4/IPv6 socket；无付费模型调用。同提示对照，先锁顺序再生成。
- 先对匿名产物做范围检查，只接受预先列出的局部布局属性，不手改候选。将候选追加到干净样式再构建。评分在两个浏览器 × 320/960 × 两个策略，共八组，检查边缘越界 ≤1 CSS px、两列仍在、五条步骤和原文可见、策略按钮与 Enter 选步仍有效、无 JS 异常。全过才算该次合格。评分器先用原版与手写修复校准，两者都不记为模型样本。

## 结果

| 条件 | 推理正常结束 | 进入构建 | 八项全过 |
|---|---:|---:|---:|
| A 无 Skill 摘录 | 3/3 | 0/3 | 0/3 |
| B 加 Layout 摘录 | 3/3 | 0/3 | 0/3 |

六份都交了可解析的 CSS，并非没有生成或代码围栏识别失败。六份都被事先限定的局部修改范围挡住，原因包括重排整个控件、附加容器布局/固定宽度变量、或超出预设范围的选择器；正式评分不把这些样本算作已经跑过浏览器。A 输入 991 token，B 输入 1308 token。三对耗时与匿名编号见[记录](results/nexus-layout-local-pair.json)。

原版 Chromium 158 / WebKit 26.5 在 320 CSS px 的两策略溢出分别为 71/32 和 86/34 px，960 px 均不溢出；手写校准两个引擎八组均为 0 px。对照结果只说明 **这套摘录没有让这一批本地 7B 交付合格补丁**，不代表其他模型无效。强模型 Codex 配对仍与本表分开，正式样本 0/6。

### 放宽范围后的额外诊断（不改正式评分）

原样应用六份 CSS，允许这些额外局部样式后都构建成功。双引擎的 24 个窄屏组合仍全有越界：最小 27 px、最大 302 px。一个带摘录的样本改善了节点锁定模式，却没有解决另一模式；另一个反而为正文留下更少宽度。宽屏组合均通过。此诊断在解盲后进行，不补计为原先冻结的实验成绩。

本轮停止用这组 7B 样本试提示词。下一步若能确认无需额外付费的强模型额度，优先验证同一个宿主的实际成品，并继续区分宿主发现、加载和 UI 结果。
