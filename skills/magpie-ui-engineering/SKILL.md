---
name: magpie-ui-engineering
description: "Use when designing, implementing, or reviewing product UI and you need to select only the relevant Magpie-inspired UI engineering guidance."
---

# Magpie UI Engineering 入口

先确定**要改什么或要验收什么**：只做评审走 review；要改代码就用影响主任务最大的风险分流。常规任务首轮只加载本入口和一个主技能，不预读其它技能、参考资料或示例。第二个风险真的影响交付时，才加载一个辅助技能；评审也最多补一个与当前失败有关的专项技能。不要把“顺便看看”当成第二个风险。

| 路由 | 首要问题 | 主技能 | 仅必要时辅助 |
|---|---|---|---|
| `visual` | 主题、色彩、字体、密度 | magpie-design-system | magpie-layout |
| `motion` | 动画时序、打断、无动效 | magpie-motion | magpie-interaction |
| `interaction` | 焦点、热键、拖拽、反馈 | magpie-interaction | magpie-components |
| `components` | 组件 API、组合、表单与菜单 | magpie-components | magpie-interaction |
| `layout` | 网格、分栏、响应式、长文本 | magpie-layout | magpie-design-system |
| `review` | 只评审、回归或放行验收 | magpie-ui-review | — |

优先让宿主按名称加载；若宿主不支持程序化调用，读取同目录兄弟目录的 SKILL.md。不存在就说清，不假称加载，也不为了补缺加载整套。任务混合且不清楚时才看 [分流示例](references/dispatch.md)。

1. 先检查目标项目已有组件和设计规范。区分触发、状态、反馈、异常恢复。
2. 构建最小可运行切片；验收只选择影响此次变化的键盘、宽度、减动效等。只有需要源码依据或验证示例时，才打开对应参考。
3. 报告主技能、实际用了哪个辅助、复现步骤和未测项。把上游事实、跨项目推论与独立参数分开。未加载的规范不需要逐个复述。

最低验收：只调 hover 不读全部规范；不把截图当交互测试，不把 Magpie 的设计值当目标项目的品牌规则。
