# Magpie UI Engineering Skills

针对真正让 UI 手感变好的细节：层级、响应速度、状态过渡、键盘与焦点；适用于 SaaS 管理台、桌面工具和普通 Web 应用。不是 Magpie 主题复刻，也不是 Magpie 官方产物。

## 使用

从 `skills/magpie-ui-engineering/SKILL.md` 进入，或直接调用具体技能：design-system、motion、interaction、components、layout、ui-review（均带 `magpie-` 前缀）。入口按风险加载一至两个技能，而不是全读。

复制 `skills/` 下各独立目录到对应项目技能目录。按宿主文档检查：
[Codex](https://learn.chatgpt.com/docs/build-skills)、[Claude Code](https://code.claude.com/docs/en/skills)、[OpenCode](https://opencode.ai/docs/skills/)、[Magpie Library](https://usemagpie.ai/docs/library)。Codex 可用 `.agents/skills/`；Claude Code 可用 `.claude/skills/`；OpenCode 可用 `.opencode/skills/`。Magpie 可由 Library 管理并分发给选中的宿主，不等于已安装或该宿主一定自动调用。首轮只对照格式和文档，未执行四个宿主端到端测试。

## 研究与验证

- [覆盖与欠账](docs/COVERAGE.md) / [版本记录](CHANGELOG.md)。
- 各技能的 evidence 文件将上游事实、可迁移推论、独立改进分开；上游参数不是本包统一规范。
- 本地打开 [Operations inbox](examples/triage.html)；这是无依赖的原创演示。不要把例子的时长与颜色当作 Magpie 原值。
- 执行 `python tests/check_pack.py`；如本地有上游 Git 对象，设置 `MAGPIE_SOURCE=/path/to/magpie` 验证引用范围。
- 浏览器：`python -m pip install playwright`，`python -m playwright install chromium`，然后 `python tests/browser.py`。已有 Chromium 可通过 `CHROMIUM_PATH` 传入。此测试不等于完整 WCAG 审计。
- 来源 [yetone/magpie](https://github.com/yetone/magpie)，上游 [MIT](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/LICENSE)，© 2026 yetone。此仓库记录和示例是独立创作；不打包上游代码、图标、字体或品牌素材。
