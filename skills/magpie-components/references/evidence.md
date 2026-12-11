# 源码证据

范围：yetone/magpie 的 `7a221222aba91424976620debf5dfd2fc5acce59`，不是所有桌面宿主。

| 分类 | 结论 | 依据 |
| --- | --- | --- |
| 源码事实 | `cardActAsk` 把操作名称、确认文字和账户放在确认层；`cardActRun` 设忙，成功反馈并刷新，失败保留确认层，最后解禁。 | [cardactions.js:21–64](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/cardactions.js#L21-L64) |
| 源码事实 | 模型设置是提供方编辑器内的二级 sheet；嵌入编辑器的草稿仍由编辑器 Save 持久化。搜索或卡片获初焦；周边设为 inert；sheet 有 dialog/label 声明。 | [modelsheet.js:1–34](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/modelsheet.js#L1-L34)、[modelsheet.js:63–101](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/modelsheet.js#L63-L101) |
| 源码事实 | sheet 关闭清理 ARIA 并尝试归还焦点；字段编辑的 Escape 首先恢复字段旧值，IME 合成时不执行关闭逻辑。 | [modelsheet.js:130–169](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/modelsheet.js#L130-L169) |
| 源码事实 | 用量表使用带按钮的列标题和排序 ARIA、支持三态排序；分组折叠有 aria-expanded，重绘后可还焦。 | [quotatable.js:181–222](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/quotatable.js#L181-L222)、[quotatable.js:228–249](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/quotatable.js#L228-L249) |
| 源码事实 | 行操作菜单采用 menu + menuitem，启用项进入按键导航；Escape 归还焦点，Tab 关闭；禁用项有机会说明原因。 | [app.js:4019–4063](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L4019-L4063) |
| 源码事实 | 模型选择器边轨按钮独立具备名称；提示放置以视口两侧空间为准，指针初次进入有延迟，键盘可见焦点立即提示。 | [app.js:5421–5446](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L5421-L5446)、[app.js:5459–5469](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L5459-L5469) |
| 源码事实 | 表单 helper 连接 label 和输入 ID，补名称与说明，同时尊重已有字段的名称属性。 | [app.js:7719–7729](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L7719-L7729) |
| 研究推论 | 优先保持领域状态不变，只转换适合当前任务的呈现和排序；可迁移到账户、作业、许可证等多实体系统。 | [quotatable.js:1–36](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/quotatable.js#L1-L36) |
| 自主改进 | 使用原生 dialog；可逆性弱时，默认聚焦取消而不是执行；有明确设计要求才能覆盖。不要把现代 API 的浏览器支持当成上游实现。 | Magpie 此处聚焦执行按钮：[cardactions.js:29–42](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/cardactions.js#L29-L42)，本技能不照搬 |
| 自主改进 | 排序状态只在当前排序的列头暴露 aria-sort；无障碍回归应在真实辅助技术补测。 | [WAI-ARIA APG sortable table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)；[modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |

## 反面案例：视觉上像按钮，不等于行为是按钮

`<div onclick="save()">保存</div>` 加灰色样式模拟 disabled；按 Enter 的表单提交仍可重复写入；服务端报错后 close 了编辑器。修正：原生控件 + 提交守卫 + 成功时关闭 + 失败保留草稿并展现错误。验证慢请求下快速点两次和连按 Enter，拦截层只记录一次写入。

## 反面案例：所有可点击元素都升格成菜单

给普通的两个设置链接挂 `role=menu`，却没有移动焦点或方向键支持。修正：先用 button 控制链接区域展开；确实需要应用菜单时按 APG 实现完整键盘模型，并验证输入法和关闭还焦。

## 会话查询的范围和未覆盖项

见 [Sessions 检索分支、进度和模拟验收](scoped-search.md)。

## 测试尚未保存的提供方

见 [临时配置与不写入断言](draft-probe.md)。
