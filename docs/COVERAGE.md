# 覆盖状态 / v0.2.3

来源快照：`yetone/magpie` 与 `Lroumian/magpie` 的 main 都是 [7a221222](https://github.com/yetone/magpie/commit/7a221222aba91424976620debf5dfd2fc5acce59)。这是初轮核对时的分支状态。新增滚动证据锁定在上游 [8c65b4c](https://github.com/yetone/magpie/commit/8c65b4ca608745ceb9e1e5a0f042f6f8b9707af0)，此前证据不回标到新版本。本轮比对上游 main [a6dc8ab](https://github.com/yetone/magpie/commit/a6dc8abdec6ba1300a45b465e5a8ff5dc7823e26)，fork main 仍在 `7a22122`。

| 范围 | 首轮证据 | 未覆盖/下一轮 |
|---|---|---|
| 设计系统 | 主应用样式、语义变量、主题与对比度 | 逐类字号与密度、插件各主题 |
| 动效 | 主 GUI 与插件过渡、减动效、浮层重排、中断与滚动接管；[Chromium/WebKit 回归矩阵](BROWSER-TESTS.md) | 真实宿主的帧率、原生窗口与长列表性能 |
| 交互 | 键盘、IME、焦点、点击与反馈的代表路径 | 触摸、跨屏与拖拽替代方案深测 |
| 组件 | 异步操作、模型选择、排序列表/表格、稳态刷新与响应竞态 | Tooltip、输入错误、虚拟列表完整矩阵 |
| 布局 | 桌面/窄屏的代表性样式与结构 | 宿主插件壳和原生平台差异 |
| 工程评审 | 复用状态、加载失败与负例、视觉与键盘测试规程 | 真实项目 A/B 任务表现、Firefox、原生 WebView |
| 宿主 | 标准 SKILL.md；Codex、Claude Code、OpenCode 均确认 7 个；Magpie 项目分发后实际在 Codex 发现全部 | Windows 原生、四工具自动调用及生成基准 |

证据入口：各 `skills/<id>/references/evidence.md`。课题状态是抽样，不是宣称覆盖整个源码。每轮记录两个分支 SHA，按 GUI 路径过滤 diff；旧结论保留原链接，新结论明确适用版本。
