# 离线安装包：解压就能装

ZIP 包含七个完整技能、示例、验证脚本和 Magpie 项目模板，不包含 Agent 程序、账户、令牌、机器路径或模型。已经有目标工具和 Python 3 时，安装无需 GitHub 或网络。模型生成仍取决于工具自身的登录和模型。

## 直接装进项目

解压后，在 `magpie-ui-engineering` 文件夹内打开终端。这里用 Windows PowerShell 举例，将目标路径改成**已存在**的项目目录：

```powershell
python -X utf8 scripts/install.py codex --project "D:\Work\MyApp"
python -X utf8 scripts/install.py codex --project "D:\Work\MyApp" --apply
```

第一条只预览，第二条写入。Claude Code 把 `codex` 换成 `claude`，OpenCode 换成 `opencode`。重复安装不覆盖项目中修改过的技能。装完后在**目标项目**新开对话，用 [首次使用提示词](../README.md#第一次使用) 确认入口被发现。无需安装也可直接打开 [动效示例](../skills/magpie-motion/examples/reversible-panel.html)。

## 已有 Magpie CLI

不要为同一项目两次安装同名技能。在解压目录运行：

```powershell
magpie library plugin import "." magpie-ui-engineering agents=none
magpie library project apply "examples/magpie-project-codex.json" "D:\Work\MyApp"
```

第一条把本地文件导入 Library，第二条按模板在项目内启用。只有 JSON、没有先导入技能文件时不能安装。更多宿主和路径说明见 [安装与验证](INSTALL.md)。

## 重建和验收

```sh
python -X utf8 scripts/build_offline.py Magpie-UI-Engineering-Skills.zip
python -X utf8 tests/offline_pack_test.py
```

构建只读取 [明确列出的文件](../scripts/offline-files.txt)，不会扫描打包本地配置或临时文件。相同文件字节会得到相同 ZIP 和 SHA-256；新加分发文件要更新清单。回归从新解压目录检查打包完整性、三种本地项目路径、重复安装和冲突保护。源码引用要联网打开；浏览器测试需要自己安装相应测试工具。离线安装不等于在四个宿主都实测了模型使用。
