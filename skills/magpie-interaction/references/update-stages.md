# 发现、下载、待重启和已生效分别确认

## 源码事实

- Magpie [更新状态生成](https://github.com/yetone/magpie/blob/220fcb1b1d7918e9e339699f90dc0e4daa60dff9/internal/gui/update.go#L953-L975)分别返回当前运行版本、检查结果和可重启状态。旧的检查结果不能再证明已是最新版；已备好的版本在重新检查期间仍可能可使用。
- [界面找到更新与待重启分支](https://github.com/yetone/magpie/blob/220fcb1b1d7918e9e339699f90dc0e4daa60dff9/internal/gui/assets/app.js#L22093-L22121)提供不同操作；[重启目标的用例](https://github.com/yetone/magpie/blob/220fcb1b1d7918e9e339699f90dc0e4daa60dff9/internal/gui/update_ready_test.go#L50-L63)确认看到新版本时不一定更换已经备好的重启目标。

## 独立规则

| 事实 | 提示与操作 |
|---|---|
| 查到新版 | 显示可用版本，未下载则保持该事实；按产品策略决定下载操作。 |
| 文件到 100% | 只代表字节收齐，待验证或准备完成前不开放重启。 |
| 验证失败 | 明说失败，保留原运行版本，给重试路径。 |
| 已备好 | 显示确切的重启目标，有正在运行的任务时说明影响。 |
| 发出重启请求 | 等新进程报告启动版本；不凭计时或点击宣称完成。 |
| 新进程报告版本 | 以确认到的运行版本更新显示；不以下载版本覆盖。 |

未知总长用不确定进度；可计算时用有名称的原生 progress。视觉可更新字节进度，live region 只报告阶段变化。保留焦点，不以等待为由禁用整个表单。旧事件的关联 ID、回滚及用户推迟重启属于额外契约，不能从下面的单次模拟推导。

**反例：** 收到最后一个字节就允许重启；下载失败却把运行版本改掉；启动确认前显示完成；新版本出现时偷偷换掉用户看到的重启目标。

[原创发布台](../examples/update-stages.html)只模拟流程，没有包下载、签名校验、系统重启或后端启动确认。

```sh
node scripts/ui-check.cjs --check update-stages --engine chromium --engine webkit
```

320/960 CSS px，用键盘经过发现、字节收齐、验证失败和重试、已备好且不自动重启、等待确认到模拟新版本；页面实际 HTTP 请求数为零。
