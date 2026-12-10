# 源码证据

固定版本：`7a221222aba91424976620debf5dfd2fc5acce59`。以下为测试源码表达的行为，不是本次运行全部上游测试的结论。

| 分类 | 结论 | 依据 |
| --- | --- | --- |
| 源码事实 | 两种默认浏览器引擎；用路由替换后端并服务真实 UI 资源。亮暗主题下量测代表性的说明和表单文字。 | [readable-focus.test.cjs:19–47](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/tests/readable-focus.test.cjs#L19-L47)、[readable-focus.test.cjs:71–101](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/tests/readable-focus.test.cjs#L71-L101) |
| 源码事实 | 审查不只看按钮和页面截图：测试验证模型 ID 选中不触发行；错误文字可选择；焦点移动与点按画面不应相互干扰。 | [readable-focus.test.cjs:114–180](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/tests/readable-focus.test.cjs#L114-L180) |
| 源码事实 | 蒙层拖动的回归测试覆盖内部拖出、外部拖入与真实外部点击；二级确认层关闭后仍保留主编辑器及改过的值。 | [dialog-backdrop-drag.test.cjs:65–101](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/tests/dialog-backdrop-drag.test.cjs#L65-L101) |
| 源码事实 | 对比测试使用亮度比例及透明色叠合计算；暗色壁纸/帮助文本采用不同宽度与语言场景。 | [dim-text-contrast.test.cjs:78–95](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/tests/dim-text-contrast.test.cjs#L78-L95)、[dim-text-contrast.test.cjs:122–164](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/tests/dim-text-contrast.test.cjs#L122-L164) |
| 源码事实 | 回窗用焦点/可见性事件触发刷新，监测 bar 节点被移除、图表被隐藏、骨架或 dim；状态不变要求节点身份保留，变化则要求值更新且没有骨架闪动。 | [usage-focus-steady.test.cjs:84–112](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/tests/usage-focus-steady.test.cjs#L84-L112)、[usage-focus-steady.test.cjs:131–152](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/tests/usage-focus-steady.test.cjs#L131-L152) |
| 研究推论 | 用真实 UI 加受控假 API 复现具体线上反馈，比只断言组件属性更容易发现焦点、输入与异步重绘冲突。 | 上述浏览器和路由夹具 |
| 自主改进 | 根据可观察条件等待，新增屏幕阅读器与强制颜色实测；用 [WCAG 2.2](https://www.w3.org/TR/WCAG22/) 判断条件，不把现有测试覆盖等同合规证明。 | 上游单个测试并不是整站合规报告 |

## 反面案例

- 「截图像设计稿，审查通过」：没检查 320 px、键盘和错误路径。修正：记录窗口、焦点、恢复方式和缺失证据。
- 「颜色 token 对比合格，所有背景都通过」：暗图像、半透明浮层或滚动时的内容可能改变有效背景。修正：检查合成色与边缘/光亮区域，有纹理则抽最差点。
- 「测了 Playwright Chromium，所以 Windows WebView2、WKWebView 都没问题」：未覆盖真实宿主、原生标题栏和系统快捷键，列作未测试。
- 「只要出现一个成功 toast，就是保存完成」：重复提交可能在后端执行两次。修正：统计写入且校验服务端返回的数据。
