# 离线安装包：解压就能装

ZIP 包含七个完整技能、示例、验证脚本和 Magpie 项目模板，不包含 Agent 程序、账户、令牌、机器路径或模型。已经有目标工具和 Python 3 时，安装无需 GitHub 或网络。模型生成仍取决于工具自身的登录和模型。

## 直接装进项目

解压后，在 `magpie-ui-engineering` 文件夹内打开终端。这里用 Windows PowerShell 举例，将目标路径改成**已存在**的项目目录：

```powershell
python -X utf8 scripts/install.py codex --project "D:\Work\MyApp"
python -X utf8 scripts/install.py codex --project "D:\Work\MyApp" --apply
```

第一条只预览，第二条写入。Claude Code 把 `codex` 换成 `claude`，OpenCode 换成 `opencode`。重复安装不覆盖项目中修改过的技能。装完后在**目标项目**新开对话，用 [首次使用提示词](../README.md#第一次使用) 确认入口被发现。无需安装也可直接打开 [动效示例](../skills/magpie-motion/examples/reversible-panel.html)。

## 已经装过旧版：先检查差异

保留当时安装用的旧 ZIP，并解压到单独目录。在**新包**目录运行：

```powershell
python -X utf8 scripts/install.py codex --project "D:\Work\MyApp" --baseline "D:\Downloads\OldMagpiePack\magpie-ui-engineering"
```

`--baseline` 指向当初实际安装的旧包根目录，不指向 `skills` 子目录。报告按字节比较旧包、项目现状、新包，表明哪边变了；不打印内容。

- `package-only`：项目仍与旧包相同，只有新包变了。
- `local-only`：新旧包相同，但项目不同；`both-changed`：新包和项目都与旧包不同，先人工比对。
- `current`：已与新包相同；`missing`：目标未安装；`no-baseline`：目标有同名内容且不同，但旧包没有可比较记录。

单独使用 `--baseline` 是只读诊断，**不能与 `--apply` 同用**。普通安装仍拒绝覆盖不同的目录；报告也不代替备份或语义合并。没有旧包就不要用随便找的一版冒充基线：可把新版先装到另一个空项目查看差异。

## 只升级一项未修改的技能

先运行上面的只读预览，选择 `package-only` 的技能。关闭正在使用该项目的 Agent 和其他安装进程，在**新包**目录明确运行：

```powershell
python -X utf8 scripts/install.py codex --project "D:\Work\MyApp" --baseline "D:\Downloads\OldMagpiePack\magpie-ui-engineering" --upgrade magpie-components
```

每次只允许一个包内技能名，不会顺带补装或改其他目录。执行前重新核对目标与原始旧包；有本地差异则拒绝。脚本先准备并验证新版，再移走旧目录；成功则打印保留的原件路径，原件位于宿主目录内的 `.magpie-upgrade-…`，但不在 `skills/` 内。普通文件操作失败且目标仍空时会尝试移回原件。脚本被强制结束、停电或有其他进程同时写入的情况不保证自动恢复；有异常先保留备份，不要重复执行覆盖命令。手工恢复需先把当前版本另存并检查新改动，再把备份移回原目录。未在原生 Windows 验证文件占用情形。

## 恢复前先检查备份

从一次 `--upgrade` 打印的 **Previous copy** 路径取值（包含末尾的 Skill 目录）。在新包根目录运行：

```powershell
python -X utf8 scripts/install.py codex --project "D:\Work\MyApp" --inspect-backup "D:\Work\MyApp\.agents\.magpie-upgrade-示例\magpie-components"
```

这是只读检查，不能与安装、升级参数合用。新版升级会在备份旁留下按相对路径记录的文件 SHA-256：

- `backup-matches`：备份文件符合记录；`backup-changed`：备份后来有改动，先停止恢复并核对。
- `unchanged-since-upgrade`：当前文件仍符合那次升级的记录；`installed-changed`：先保存列出的文件，别直接移回旧版。没有当前目录时会提示 `missing-current`。
- `legacy-unverified`：早期备份没有记录，只能人工比较备份与当前内容；记录坏了会报错，不当作安全。

报告只比较相对路径和文件字节，不包含原文，也不是防篡改签名、权限核查或恢复承诺。该命令不会恢复、删除、合并或覆盖任何文件。

## 已有 Magpie CLI

不要为同一项目两次安装同名技能。在解压目录运行：

```powershell
magpie library plugin import "." magpie-ui-engineering agents=none
magpie library project apply "examples/magpie-project-codex.json" "D:\Work\MyApp"
```

第一条把本地文件导入 Library，第二条按模板在项目内启用。只有 JSON、没有先导入技能文件时不能安装。更多宿主和路径说明见 [安装与验证](INSTALL.md)。

升级备份放在项目的加载目录之外。已用 [Codex、OpenCode 和 Claude Code 实际发现回归](INSTALL.md#实测升级备份不重复加载) 确认各自的默认项目目录不会把备份列为第二份同名技能；其他宿主和自定义扫描目录不外推。

## 重建和验收

```sh
python -X utf8 scripts/build_offline.py Magpie-UI-Engineering-Skills.zip
python -X utf8 tests/offline_pack_test.py
```

构建只读取 [明确列出的文件](../scripts/offline-files.txt)，不会扫描打包本地配置或临时文件。相同文件字节会得到相同 ZIP 和 SHA-256；新加分发文件要更新清单。回归从新解压目录检查打包完整性、三种本地项目路径、重复安装和冲突保护。源码引用要联网打开；浏览器测试需要自己安装相应测试工具。离线安装不等于在四个宿主都实测了模型使用。
