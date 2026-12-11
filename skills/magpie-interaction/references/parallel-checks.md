# 并行验证：逐项显示，按批次播报

**源码事实。** 固定上游 `531153f`：[app.js:12462–12489](https://github.com/yetone/magpie/blob/531153f25045e445745a3f56ea69efa67ebc7f6c/internal/gui/assets/app.js#L12462-L12489) 先置等待状态，再等待一份测试响应；有按凭据返回的结果时交给 [keytests.js:13–31](https://github.com/yetone/magpie/blob/531153f25045e445745a3f56ea69efa67ebc7f6c/internal/gui/assets/keytests.js#L13-L31) 汇总。这个汇总保留各凭据失败详情，即使至少一个凭据对某模型成功；普通路径把排队和失败区分。不能从这些片段推断 Magpie 前端逐项接收中间响应，也不能推断其读屏播报策略。

同一固定快照的 [app.js:12491–12505](https://github.com/yetone/magpie/blob/531153f25045e445745a3f56ea69efa67ebc7f6c/internal/gui/assets/app.js#L12491-L12505) 中，`testOne` 复用结果表，仅把指定模型置为等待、发送单模型请求并写入该条结果。它不是自动挑选失败项重试的实现。

[上游 `e233918` 的 `provTest`／`testButton`](https://github.com/yetone/magpie/blob/e233918c99e2e640a663ef00921b280b8f6b7fac/internal/gui/assets/app.js#L11609-L11637) 为运行分配 ID 和 AbortController，停止时同时中止浏览器请求并向服务发停止信号。另一个独立路径 [`loadQuotaHist`](https://github.com/yetone/magpie/blob/e233918c99e2e640a663ef00921b280b8f6b7fac/internal/gui/assets/app.js#L16251-L16261) 用序号阻止过期读取改写 UI。这两段不是下文同一个批次状态机。

**研究推论。** 用户需要同时知道「总体是否完成」和「哪一项需要处理」。别用一个绿点把部分失败吞掉。服务能独立提供结果时，行内可边完成边更新；只有单批响应时不要伪造逐项完成。

**独立实现。** [离线连接检查](../examples/parallel-checks.html) 使用三个按不同次序返回的模拟任务，稳定地在原行显示结果和原因；进度条说清楚已完成数。一个预先存在的 polite 状态区域只在开始和最终完成时更新，不给每行加实时播报，不抢焦点。运行中保持按钮的焦点和名称，用 `aria-disabled` 加事件守卫防重复；仅设 ARIA 不会阻止真实提交。生产版应把超时、网络错误等转换为各自终态，别让一项失败吞掉其余项。

- 局部重试要从稳定 ID 找出可重试的失败项，不清空成功，也不重跑仍在等待的项。用「本次尝试」定义进度分母、用「全组当前结果」定义结束汇总。当前有焦点的入口完成后失效时，示例保留按钮并标记不可用，键盘和指针都由守卫拦截。若产品决定移除入口，须明确返焦。对于写入动作，先保证幂等或提示后果，不照抄这个只读检查示例。
- 取消时先撤销旧运行的写权限；逐项结果和批次最终清理都要验身份，不能只守一层。已完成项保留，取消局部重试时恢复尚未完成项的旧失败状态。真实网络建议同时用 AbortSignal；离线示例故意让旧 Promise 继续兑现，验证仅靠请求停止也不保险。
- 反例：等所有响应才更新已经完成的快项；按完成顺序重排行；每项都吐一条 toast 或给每行加 live region；用时间猜完成率。
- 验收：人为交换顺序；最快项先可见、原节点和定位不变、失败与成功并存，键盘重复激活不重置，汇总节点只发生两次文本变化。对很长的任务可另设计节流提示或用户可主动查询的进度，不把固定两次当通用阈值。
- 语义参考 W3C [Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)。自动测量的是浏览器中的状态节点更新次数，不是读屏器实际播报，也不请求真实服务。

```sh
node skills/magpie-interaction/tests/parallel-checks.cjs chromium webkit
node skills/magpie-interaction/tests/parallel-cancel.cjs chromium webkit
```
