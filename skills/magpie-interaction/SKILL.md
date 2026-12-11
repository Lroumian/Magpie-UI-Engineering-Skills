---
name: magpie-interaction
description: "Use when implementing or reviewing keyboard access, menus, dialogs, drag reorder, focus restoration, hover, press, pending, success, or error feedback."
---

# 交互工程

以任务成功、可撤销和可操作为准，不以鼠标录屏为准。若需证明来源，读 [源码证据](references/evidence.md)。

1. **先列事件表。** 对每个组件明确 idle/pending/success/error/cancel：触发源、视觉/可访问状态、焦点去向、请求是否落库。底层操作使用稳定 ID，跳过拖回原位的空提交。
2. **优先原生语义。** 用 `button`、`dialog`、`details` 等覆盖键盘与焦点；自定义菜单才实现 focus 顺序、Esc 关闭还焦、方向键移动、Tab 退出。分别处理菜单项执行与取消。嵌套浮层 Esc 只处理顶层；打开者被移除时，焦点回任务上可解释的下一个入口。不要为不可聚焦图标套一个 hover 就结束。
3. **拖动只是加速器。** 同一重排命令同时提供 可见的上移/下移 或动作菜单；键盘快捷键可以额外提供。按下先区分点击与拖动；移动只预览；释放且目标变化才提交。Esc、pointercancel、失去捕获、窗口失焦及组件卸载撤销量，与有效释放分流。阻断拖动结束后那次点击，不阻断真正点击。
4. **反馈位置匹配任务。** 字段错误贴字段并关联描述；成功/进行中使用预先挂载的 status 区，重大错误按需 alert。报错留下恢复路径，防止旧请求覆盖新反馈。不可用操作附近给出原因，不只用灰色。
5. **区分互动反馈。** hover 只是线索，focus 必须可见，pressed 表示一瞬触发，active/selected 表示持久状态；禁用态不能只降透明度。触屏不依赖 hover，方向键不抢输入框的光标键。

**反例：** 整行 `div` 只有 `onclick`，必须拖动才能排序；移动过程中每帧更新服务器；保存失败仅靠红色 toast。改成具名按钮/菜单，提供非拖动路径，一次提交和可重试反馈。

**验收：** [独立示例](examples/reorder.html) 用纯键盘从 A 顺序上移/下移，焦点始终在同一条目的相邻操作，有可听反馈；取消/失焦不提交，指针有效释放仅改变一次；边界动作不写入且不会让焦点丢到 body；触屏或点击按钮能完成同一任务。实测后标注输入方式及结果。

**嵌套层补充：** 未保存表单的 Esc 可以打开丢弃确认，但同一个键事件不能继续关掉确认。捕获阶段由顶层浮层决定；确认取消后回到原编辑上下文，不回页面根。焦点入口已移除时，按稳定 ID 重新查找；仍不存在则对焦当前任务容器。用独立的两次 Escape、键盘边界与锚点删除场景验证。见 [源码证据 I06](references/evidence.md#nested-escape)。

**复制与恢复：** 仅在有确认回执后显示成功。显式复制失败后在原位给出可选值，不抢焦，不把旧回执贴到新值。详见 [复制失败的手动路径](references/copy-recovery.md)。

**实时悬停：** 更新数值时按稳定 ID 保留按钮与预览，不把悬停当成确认。需要复查多次更新下是否闪烁时看 [悬停与焦点回归](references/live-hover.md)。

## 并行操作的反馈

能独立返回时逐项就地更新；别让快速成功掩盖部分失败。进度与批次汇总分开，状态区只提示重要里程碑。见 [并行检查与回归](references/parallel-checks.md)。

## 菜单逐层退出

Escape 优先交给最上层；关一层就返回本层触发器，宿主关闭清除下属菜单。见 [键盘与层级测试](references/layered-menu.md)。
