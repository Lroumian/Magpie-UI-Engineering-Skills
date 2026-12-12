# 动效证据：yetone/magpie @ 7a221222aba91424976620debf5dfd2fc5acce59

|编号|源码事实|可迁移推论 / 自主改进|
|---|---|---|
|M01|[app.css：公共曲线 L5360](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L5360) 定义 `--ease` / `--ease-out`，分别是 cubic-bezier(.2,.8,.2,1) / cubic-bezier(.23,1,.32,1)。[分段控件 L338](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L338) 的 color 180ms、transform 140ms。|推论：不同职责并不要求同速。改进：给消费方项目命名语义 token，避免照搬数值。|
|M02|[app.css L749–782](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L749-L782) 的侧栏 morph 用 320ms 和 cubic-bezier(.77,0,.175,1)，旧页不绘制、新页不再叠加动画。[app.js L23458–23468](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L23458-L23468) 在减少动态效果、缺少 API 或 Linux 时直接执行变更，1500ms 是 watchdog 不是动画时长。|推论：过渡是渐进增强。改进：测试 WebKit/旧平台和 `skipTransition`，不把特定上游 Linux 条件硬编码到新项目。|
|M03|[app.js L8840–8852](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L8840-L8852) 同时判断系统与应用偏好；[L9340–9363](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9340-L9363) 取消旧动画、常态 spring 440ms，减动效下对话框 160ms 淡入，仍有独立 backdrop 动画；尺寸变化更新关键帧，动画 resolve/reject 均释放观察者。[L9388–9419](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9388-L9419) 关闭会保存动画当前样式并取消，旧关闭任务不能清理新任务。|推论：语义状态、遮罩和几何位移要分层。改进：运行中偏好变化也重算或跳过，测关开连击和销毁。|
|M04|[navlamp.js L24–67](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/navlamp.js#L24-L67) 跟随光效用 RAF，达到阈值不再排帧，触屏不启用、减动效立即跟随；[app.css L153–163](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L153-L163) 对不可见窗暂停 CSS 动画，`.view` 例外。|推论：按可见性和输入设备裁剪装饰效果。改进：核对读写批次和目标设备采样；RAF 不等于自动 GPU 加速。|
|M05|[app.css L895–909](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.css#L895-L909) 展开折叠用 0fr/1fr，开合 340/260ms，行附加按索引延迟。|推论：布局位移能解释空间变化，但不是属性白名单的例外通行证。改进：切换大量行时限制 stagger 并对照无布局动画基线。|

未覆盖：插件内 iframe 页面、Wails 各平台实跑、全库所有减少动态效果覆盖。没有凭静态源码验证实际帧率。

## 时长怎么落到实际任务

- **按下/悬停**：目的只是确认指向。对照 Magpie 分段控件的 140/180ms，示例项目可把按压反馈设得比颜色切换短；关注视觉是否初帧出现，而不是让操作必须等动画跑完。
- **面板开合**： Magpie Agents 折叠是 340ms 进入、260ms 退出；provider 编辑器属于更大、有空间出处的过渡，440ms spring 不是所有弹窗的统一规范。示例的 190ms 开/130ms 关是小面板独立选择，优先保障用户连续操作。不要按倍数缩放移植：录制慢速设备、有异步内容和无动画三组。
- **连续状态**：沿着同一几何对象变化时，播放位置就是过渡起点。验证时刻意在动画 25% 和 75% 处反转，检查等待时间、位置跳变、旧完成回调与空闲资源；缺失来源对象时不强做位移。

<a id="advanced-overlay"></a>
## M06：异步重排与中断分别取哪种几何

- **源码事实：** [app.js L9031–9071](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9031-L9071) 用当前连接的触发源或候选 selector 查找出处；离屏/隐藏的触发源无匹配；开场也可以用默认短位移。[L9345–9363](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9345-L9363) 在进入期间用 ResizeObserver 按新的尺寸重写关键帧，并在结束或取消时断开。 [L9392–9423](https://github.com/yetone/magpie/blob/7a221222aba91424976620debf5dfd2fc5acce59/internal/gui/assets/app.js#L9392-L9423) 则在关中途先固定当前值、取消旧动画，再用静止布局取终点并恢复当前 transform 后启动退出。
- **研究推论：** 源对象可在异步刷新中被重建，动画也会跟随数据渲染节奏结束；稳定的交互身份比 CSS 选择器偶然匹配更重要。
- **独立改进：** [anchored-overlay.html](../examples/anchored-overlay.html) 起初使用线性曲线；v0.2.14 改用 [单段非线性缓动](eased-reversal.md)，不复用 Magpie spring。它从上一轨迹和计算后的视觉进度重建可见矩形，在 ResizeObserver 中用新布局重新投影，续跑剩余时间；完成回调核对轨迹对象。示例只比较无旋转几何，未声称保留逐字字形或 Magpie 也达到同一像素误差。生产应用还要涵盖滚动中锚点移动、字体载入、缩放和带弹簧的速度接续。
- **实测：** `node tests/anchored-resize.cjs`（可用 `CHROMIUM_EXECUTABLE` 指定浏览器）冻结入场第 120ms，将浮层从 300px 改为 420px，验证相邻帧四个几何量以及接着退出起点各在 2 CSS px 以内；并检查焦点与语义终态。初轮 Chromium 140 通过；后来纳入双引擎矩阵。Firefox 与原生桌面壳仍未取得结果。

### M07 · 滚动由谁控制

[最新 routing/client.js L7792–L7815](https://github.com/yetone/magpie/blob/8c65b4ca608745ceb9e1e5a0f042f6f8b9707af0/internal/gui/assets/plugins/routing/client.js#L7792-L7815) 通过临时禁用滚动锚定化解程序滚动与展开内容的冲突，到顶或用户输入后恢复。见 [事实、推论和独立回归](scroll-handoff.md)。

## 异步状态变更与高度

见 [同步预览重绘证据与独立保持焦点方案](status-retarget.md)。
