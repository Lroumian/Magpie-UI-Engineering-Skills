# 证据与边界

基线：yetone/magpie `7a221222aba91424976620debf5dfd2fc5acce59`。以下为具体 Web GUI，不是整体产品规范。

| 类型 | 依据 | 可迁移结论 |
|---|---|---|
| 源码事实 | [app.css L11–60](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L11-L60) | 页面、卡片、展开编辑器、浮层、控件和图表分开定义；静音控件文字专设 `--ctl-fg`，失败标记不是单靠红色。 |
| 源码事实 | [app.css L62–124](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L62-L124) | 系统暗色排除显式浅色；显式深色有独立覆盖；设置原生 `color-scheme`。注释描述个别 token 的目标，不等于所有文字已做对比度审计。 |
| 源码事实 | [app.css L127–143](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L127-L143)、[L1455–1464](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L1455-L1464) | 色觉增强模式既替换系列色，也用不同图例和线型区分曲线；Windows 单独提供界面与代码字体回退。 |
| 源码事实 | [fonts.js L20–54](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/fonts.js#L20-L54) | 用户字体分别写入 CSS 变量；使用相对默认字重的偏移，并重新适配标题栏。 |
| 源码事实 | [app.css L167–177](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L167-L177)、[L208–215](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L208-L215) | body 默认 13px/1.4；紧凑面板按表面覆盖部分角色。13px 属于实现事实，不是跨项目标准。 |
| 研究推论 | 综合以上 | 将低视觉权重和低操作重要性区分开；同一层级由多个非色彩通道传达。 |
| 独立改进 | [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) | 对产品自己的主题和叠层组合建立验收矩阵；不承诺 Magpie 全部组合满足标准。 |

未覆盖：原生宿主配色、完整背景图合成、插件 iframe 的主题契约、所有交互状态与字体组合。

## 额度与政策原因的区别

见 [Routing 与积分提示的源码与独立色对验收](quota-reasons.md)。
