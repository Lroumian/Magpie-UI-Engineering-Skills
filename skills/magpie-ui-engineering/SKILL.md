---
name: magpie-ui-engineering
description: "Use when designing, implementing, or reviewing product UI and you need to select only the relevant Magpie-inspired UI engineering guidance."
---

# Magpie UI Engineering 入口

不默认读全套。先识别主要风险，按表只加载一个主技能。确有第二类风险才加载一个辅助技能；验收阶段按需打开审查技能。优先让宿主按名称加载；若宿主不支持程序化调用，读取同目录兄弟目录的 SKILL.md。两者都不可用时，说明缺失并使用下面的最低验收，不能假称已加载。

| 首要问题 | 主技能 | 可选辅助 |
|---|---|---|
| 主题、色彩、字体、密度 | magpie-design-system | magpie-layout |
| 动画时序、打断、无动效 | magpie-motion | magpie-interaction |
| 焦点、热键、拖拽、反馈 | magpie-interaction | magpie-components |
| 组件 API、组合、表单与菜单 | magpie-components | magpie-interaction |
| 网格、分栏、响应式、长文本 | magpie-layout | magpie-design-system |
| 评审或回归排查 | magpie-ui-review | 只补最相关技能 |

1. 先识别项目现有组件、token 与技术约束；不覆盖既有规范。
2. 写明触发 → 状态 → 反馈 → 异常恢复；如适用加入键盘、缩放、motion reduce。
3. 构建最小可运行切片，报告验证入口、执行结果、证据与未测项。上游事实、跨项目推论、独立设计值必须分开。
4. 不以截图替代交互验收；不以主观相似替代证据。

反例：改一个导航 hover 就装入六份规范，或者直接拿 Magpie 数值当强制品牌标准。
验收：至少说清主技能、加载理由、未加载模块、验收动作；上游证据引用固定提交。
