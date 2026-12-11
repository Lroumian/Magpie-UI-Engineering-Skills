# 同名技能不能按名字替换

**源码事实。** Magpie [同名行](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L12498-L12535)显示路径、涉及的工具、同源或不同源状态及比较入口；采用库版本的文案说明原副本会备份。[默认询问分支](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/assets/plugins/library/client.js#L12539-L12558)只针对新选中的同名冲突目标，已有保留或采用策略时走另外分支。[上游回归](https://github.com/yetone/magpie/blob/d3e028bec7490feb52e1257cc1edc5eb163cbd12/internal/gui/tests/same-name-skill.test.cjs#L177-L207)断言打开询问不发写入、保持本地副本不发写入、采用只发送指定工具，并保留滚动位置。这不证明上游使用独立来源 ID、事务守卫或版本比较。

**规则。** 展示可辨认的范围、来源路径或仓库、当前与候选版本；可见名称只是标签。操作绑定到不可变目标 ID、候选来源 ID 和版本，确认时再核对当前版本；真实后端应原子检查期望版本和权限，不能只靠客户端拦按钮。取消不写入。冲突明确显示保留和采用的后果，不在打开比较时顺带启用。只有确认原件确实留存且可取回，才说保留或备份。

**独立示例。** [来源选择器](../examples/source-choice.html)把两个同名目标绑定到各自 ID。团队仓库固定，模拟版本刷新使已打开比较失效；原生对话框默认焦点在保持原来源，退出回原按钮。采用动作只改目标的内存绑定，不执行安装、文件移动或网络调用；个人副本路径作为保留信息展示，不请求真实备份。

**反面案例与验收。** 以显示名批量改两条、开比较就写、确认过时版本。320/960 CSS px 使用键盘比较、保持、Escape、重开与确认；核对目标范围、路径、版本、另一目标不变、返回焦点与无横向溢出。检查比较失效时阻止确认。这个例子没有验证真实安装、备份还原、多用户并发或读屏体验。

```sh
node scripts/ui-check.cjs --check source-choice --engine chromium --engine webkit
```
