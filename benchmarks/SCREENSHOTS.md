# 固定条件的截图证据

这不是自动美观评分。它给 [盲评表](REVIEW.md) 提供一组同条件的图，避免不同评审人停在不同状态。按事件与可观察结果触发截图，不靠等一个随意的毫秒数。

![原创参考示例的 320 CSS px 截图：浮层已打开、队列失败后保留旧数据、归档失败后能重试](../docs/assets/review-reference.webp)

上图是 Chromium 原创参考的三张截图裁剪并排，不是模型样本，也不是 Magpie 界面。

## 生成参考图

需要 Node.js 22.20+、Playwright 和对应引擎。Linux 最小环境若缺字，给评审机安装正常的中英文系统字体；同一批不要换字体、浏览器版本或缩放。先按 [浏览器依赖说明](../docs/BROWSER-TESTS.md)配置。示例输出目录必须不存在。

```sh
node benchmarks/capture.cjs overlay captures-overlay
node benchmarks/capture.cjs queue captures-queue
node benchmarks/capture.cjs archive captures-archive --engine webkit
```

| 题目 | 每个宽度抓三态 |
|---|---|
| 浮层 | 正常打开、关闭并实际回焦、减动效打开。打开时聚焦关闭按钮只是展示可见焦点；关闭后是观察应用的返焦，不由截图脚本代做。 |
| 队列 | 已加载、静默刷新请求未决、刷新拒绝后旧记录和提示同时可见。固定模拟 Alpha 12 条记录。 |
| 工单归档 | 首次写入未决、首次被拒绝、重试成功并聚焦第二条。无真实后端。 |

始终用 320×660 浅色、960×660 深色、DPR 1、en-US、UTC。PNG 与 `manifest.json` 记录截图名、状态、主题、引擎版本和 SHA-256 校验值。有条件触发失败即非零退出；未达到的状态标为 `not_captured`，不生成假占位，不覆盖旧目录。哈希用来识别或核验单次产物，不承诺不同字体、OS 和浏览器间像素相同。

## 给已审查匿名产物截图

```sh
node benchmarks/capture.cjs archive captures-c07 --case c07 --fixture artifacts/c07/index.html
node benchmarks/test-capture.cjs chromium webkit
```

仅在隔离环境打开已审查的独立 HTML。脚本给页面合成入口与固定的本地模拟响应，默认拦截其他普通 HTTP(S)、WebSocket 并禁用 Service Worker；这些措施不是通用沙盒。分组、输入路径和模型不进入清单；产物本身若写了署名，依然要在盲评前注明。截图管线依据 Playwright 的[截图](https://playwright.dev/docs/screenshots)与[网络拦截](https://playwright.dev/docs/network)能力。

截图能确认反馈是否可见、焦点轮廓和窄屏布局；不能证明动画流畅、真实读屏播报或服务端写入。仍须运行行为裁判并做必要人工复核。没有执行模型有无技能的对照。
