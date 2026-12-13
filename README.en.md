<p align="center">
  <img src="docs/assets/cover.svg" alt="Magpie UI Engineering Skills" width="100%">
</p>

# Magpie UI Engineering Skills

**Evidence-backed UI engineering skills for coding agents.** Build panels that reverse a transition without snapping, forms that keep drafts when a request fails, and dialogs that restore keyboard focus on close.

[简体中文](README.md) · [Installation](docs/INSTALL.md) · [Examples](docs/DEMO.md) · [Validation status](docs/STATUS.md) · [MIT](LICENSE)

## Try it

Open the [reversible panel](skills/magpie-motion/examples/reversible-panel.html) locally. While it is opening, close it again. The animation continues from its current position. No backend, API key, or model needed.

In your UI project's root, preview the package and then install at project scope:

```sh
npx skills add Lroumian/Magpie-UI-Engineering-Skills --list
npx skills add Lroumian/Magpie-UI-Engineering-Skills
```

See the [installation guide](docs/INSTALL.md) for Codex, Claude Code, OpenCode, and Magpie. The detailed skill and test reference material is primarily in Simplified Chinese.

## Seven skills

[Engineering](skills/magpie-ui-engineering/SKILL.md) helps route the work. [Motion](skills/magpie-motion/SKILL.md), [Interaction](skills/magpie-interaction/SKILL.md), [Design System](skills/magpie-design-system/SKILL.md), [Components](skills/magpie-components/SKILL.md), [Layout](skills/magpie-layout/SKILL.md), and [UI Review](skills/magpie-ui-review/SKILL.md) cover distinct UI tasks.

## What we tested

[Browser regression](docs/BROWSER-TESTS.md): 50 checks per engine on Chromium and WebKit. [Nexus Docs](benchmarks/NEXUS-FLOW-AB.md) and [TodoMVC](benchmarks/TODOMVC-TRANSFER.md) provide application-level checks. Skill discovery was tested in isolated Linux profiles; better model output, native Windows installation, and screen-reader behavior are not established. See [validation status](docs/STATUS.md).

## License and attribution

The original project material is [MIT-licensed](LICENSE). This independent project draws on [yetone/magpie](https://github.com/yetone/magpie). See [attribution](NOTICE.md) for the upstream reference and license boundaries.
