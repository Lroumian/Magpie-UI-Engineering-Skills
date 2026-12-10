# 高级设置：显露错误，不重置折叠

**源码事实（锁定 fe12465）：**
- [app.js:9872–9880](https://github.com/yetone/magpie/blob/fe12465846f2bf255637d15dfbf562ca77ee3ca1/internal/gui/assets/app.js#L9872-L9880) 按正在编辑的提供方保留手动开合；没有手动选择时按非默认设置确定初态。
- [app.js:8155–8177](https://github.com/yetone/magpie/blob/fe12465846f2bf255637d15dfbf562ca77ee3ca1/internal/gui/assets/app.js#L8155-L8177) 用 details/summary，`shown` 从错误字段向外打开每一层折叠；[app.js:10872–10889](https://github.com/yetone/magpie/blob/fe12465846f2bf255637d15dfbf562ca77ee3ca1/internal/gui/assets/app.js#L10872-L10889) 的若干字段校验路径在显露后聚焦。
- [app.js:8180–8237](https://github.com/yetone/magpie/blob/fe12465846f2bf255637d15dfbf562ca77ee3ca1/internal/gui/assets/app.js#L8180-L8237) 把手动意图写在动画前，避免重绘读取旧状态；快速反转从当前高度接续，旧结束回调不能覆盖新状态。上游同动效协调抽屉高度与内部折叠；本示例未移植这套动效。

**可迁移规则：**
1. 只把真正低频的配置折起。保存后有效的非默认值可默认展开；如果用户已显式选择，后台刷新不重置开合、焦点或草稿。按编辑对象记录手动意图，不滥用同一全局布尔值。
2. 保存被拦截时，先展开错误字段的全部祖先，再补字段级错误、聚焦并确认可见。这个临时显露不是用户偏好。不得等待高度动画完毕才设置错误或聚焦。
3. 用原生交互作基线。需要空间过渡时再加载 Motion，准备从当前高度反转，退出回调校验本次所有权，支持减少动态效果。

**独立示例：** [通知策略编辑器](../examples/advanced-disclosure.html) 只给箭头旋转，字段即时可操作。它模拟后台读取但只更新只读元数据；没有提交到真实服务。输入 90 并关闭两层折叠后保存，会展开并聚焦 Attempts，保留填过的名称和数值。反例：后台每次重建整表单；报错只放弹窗顶端，错误字段藏在折叠里。

**验收命令（仓库根目录，安装 Playwright 和浏览器）：**

```sh
node skills/magpie-components/tests/advanced-disclosure.cjs chromium webkit
```

覆盖手动打开、手动关合、后台读取保焦点与草稿、不同编辑对象的初态、两层显露后的聚焦和视口可见、修复重试、360 CSS px 横向溢出与减少动态效果。不把这些测试当作读屏合规、复杂表单性能或上游动画验证。
