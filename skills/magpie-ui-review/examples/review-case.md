# 原创审查用例：独立项目名称编辑器

对象：`../../magpie-components/examples/async-editor.html`。也可以把输入、确认、返回焦点对应到自己的业务。这里的验收表是测试说明，不是通过记录。

| 用例 | 操作 | 通过断言 |
| --- | --- | --- |
| 键盘 | Tab 到编辑并 Enter，Tab 遍历弹窗，再 Escape | 初始焦点为名称；背景控件不可操作，退出还焦编辑键 |
| 失败恢复 | 名称写 fail，提交 | 不关闭，错误出现在 alert；名称仍是 fail；可继续编辑 |
| 异步重复 | 名称改为新值，连续按 Enter 或双击保存 | 一次新请求，完成前界面说明保存中；只保存一次 |
| 成功后语义 | 保存正常名称 | 页面显示新名称，status 可读，焦点落到入口 |
| 取消 | 输入其他名称后取消重进 | 上次已保存值不被草稿污染 |
| 视觉 | 360 px、1280 px，亮暗；二次以 200% 字体/缩放 | 无页面横滚，标签与按钮不截断，聚焦边界可见 |

失败报告示例（模拟，不是运行结果）：
> 高：慢网重复提交。Chromium，360×760，模拟延时 450 ms；连续按 Enter，网络捕获 2 次写入，期望 1。提交流程增加同步 pending 守卫，并断言请求计数。截屏不足以验证该问题，保留网络轨迹。

## 进阶：排除「截图看起来一样，其实每次都重建了」的回归

在包含组件与审查技能的目录中运行（需安装 Playwright 和 Chromium）：
```sh
node --test magpie-ui-review/examples/steady-refresh.test.cjs
```
使用已有 Chromium 时可传 CHROMIUM_PATH；测试不访问真实 API。它冻结 API 响应时序，以 DOM 实例、MutationObserver、实际焦点与滚动位置为断言，不只找相同文案。失败刷新保留旧结果并报错，后发 Gamma 先完成、迟到 Beta 也不能覆盖；重复读取只改变不可见时间戳，不应触发重建。

负面对照：复制 `magpie-components/examples/refresh-stable.html` 到临时目录，只删掉位于读取成功分支的 `if (ticket !== version) return;`，用 REFRESH_FIXTURE 指向副本执行同一命令。预期败在「Beta 记录出现」。实际业务也应加删除选中行、筛选 A→B→A 和多条目重排案例；本夹具不声称覆盖这些条件。
