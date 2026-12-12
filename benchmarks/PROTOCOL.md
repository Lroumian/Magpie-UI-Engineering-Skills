# 验证 Skills 有没有改变交付结果

这个基准分开看三件事：宿主发现技能、Agent 是否选对技能、生成结果是否真的改善。测试工具的自检不是模型有无技能的对照结果。

## 任务与固定套件

- **动态浮层（桌面工具）**：实现从触发按钮展开的概览面板；内容在进入过程中可改变面板宽度；关闭或重新打开不闪跳；操作结束归还焦点。为了可自动评测，输出 `index.html`，用 `#source`、`#overlay`、`#done` 作为触发器、面板、关闭按钮。进入轨 400ms，120ms 时测试从 300px 改到 420px，再触发关闭；CSS px 偏差上限是 2，不是视觉通用规范。应尊重系统减动效。对应测试接受环境变量 `OVERLAY_FIXTURE`。它使用可控的 Web Animations 时间轴；用其他技术时，先声明测试接口差异，报告人工复核，不算自动通过。
- **作业队列（SaaS）**：实现 Alpha/Beta/Gamma 切换，服务端 `/jobs?team=...` 返回 `[{id,label,fetchedAt}]`；窗口重新获焦时静默刷新。列表用 `#records`，状态区用具有 `role=status` 的 `#report`，选择器可访问名为 Team，每条记录按 `label` 命名为按钮。相同内容不丢焦点/滚动；请求失败保留已有记录；更早的响应不能覆盖新选择。对应测试接受环境变量 `REFRESH_FIXTURE`。

- **工单收件箱归档（运营后台）**：在指定任务上，无写入取消，防重复提交，后端拒绝时不删行且可键盘重试，成功后焦点跟到下一个任务，没有任务时跟到空态。对应 `ARCHIVE_FIXTURE`，只模拟同源 `POST /archive`。从 [Magpie 的取消与焦点处理](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L7803-L7849) 和 [触发入口消失时的回退](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9410-L9429) 提取验收要点。工单、后端合约和后继焦点是独立设计，不是 Magpie 功能。

`classic` 是已有两题，对已冻结的 12 个样本不改编号；`operations` 增加工单归档题，共 18 个样本。不要让两组用不同套件，也不要把旧计划产物复用为新计划样本。

[真实项目试点：Nexus 策略流程标签页](NEXUS-FLOW-AB.md) 单独冻结，不改变以上样本编号，也不视为已完成模型对照。

## 执行与记分

1. 同一宿主、同一模型、同一预算、同一任务文本，各开干净会话，随机交错执行 A/B。A 不装本包；B 只安装本包，让入口选择需要的专项技能。既有通用技能、框架和其它输入保持一致。不给任何一组看参考实现或答案。
2. 分别保存输出、宿主与模型版本、实际调用的技能（能取到时）、修正次数和耗时；至少每任务每组 3 个样本。没有资格或模型额度则标记未执行，不能用示例替代。
3. 运行对应测试，记录关键断言通过率、程序错误、边缘状态。评审人按[统一盲评表](REVIEW.md)在相同视口人工比较视觉层级、焦点可见性与即时反馈。用[固定条件脚本](SCREENSHOTS.md)附截图或另附录像；不把某一组的美观分解释成可用性。
4. 同时报告稳定性与安装代价。有缺失的数据填 N/A，不算 0 分。同一宿主各组差异才可比较；不同宿主表现分开列。

`python benchmarks/smoke.py` 对已知正确的独立示例和故意引入缺陷的对照做裁判自检：滚动/焦点丢失、旧请求获胜或动效跳帧识别失败，应阻止发布基准。需 Node.js Playwright 和 Chromium 环境。通过不等于已经执行 A/B。

## 可复跑：冻结任务，盲测产物

- 固定题面：[动态浮层](tasks/overlay.md) · [作业队列](tasks/queue.md) · [工单归档](tasks/archive.md)。每个任务的 A/B 使用对应文件的**同一文本**。两组都不看本仓库的示例和裁判；B 只使用实际项目安装的 Skills。
- 冻结分组以后，按计划顺序启动全新会话。A 不安装本包，B 安装锁定版本；通用说明、预算、模型和时间限制一致。若工具不能设相同预算，不把结果混成公平对照。记录真实使用的模型和预算设置，而不是照抄命令里的占位值。

```sh
python benchmarks/replay.py plan plan.json --suite operations --host 'tool + version' --model 'model + revision' --budget 'same output/time limits' --skills-revision 'git SHA' --seed 47
# 各样本的输出放入 artifacts/<case-id>/index.html，先审查再在隔离环境运行。
python benchmarks/replay.py grade plan.json artifacts > blind-results.json
```

上面命令生成三题 × 两组 × 各三次，共 18 个交错样本。省略套件或使用 `--suite classic`，仍生成原两题 12 个样本。评分输出不写入 A/B 标签；人工评审只拿到编号与产物，记录完视觉层级、焦点可见性和反馈后再解盲。 `missing` 是未交付，`runner_error` 是评测器故障，两者不记作通过，也不要并入模型失败率；`fail` 回看失败断言。评测只覆盖指定的浏览器行为子集；例如浮层的减动效和连续重开需另作人工复核。评测器不调用模型、不判断预算有没有真的被宿主遵守，也不自动宣称 Skills 有提升。

### 工单任务的验收边界

```sh
node benchmarks/archive.test.cjs chromium webkit
```

独立裁判用浏览器拦截请求，不写真实系统。基准批量重放默认 Chromium；以上可加 WebKit 复核。已知正确示例、去掉去重守卫和去掉成功后返焦的两个变异版本用于裁判自检。视觉层级、焦点轮廓、读屏与真实设备仍需独立复核，未运行真实模型 A/B。
