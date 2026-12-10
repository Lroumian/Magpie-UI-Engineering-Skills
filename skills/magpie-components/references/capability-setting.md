# 高级设置：关闭、继承与不支持

## 源码事实

- Magpie [vendorRows / vendorBody](https://github.com/yetone/magpie/blob/b25360fef8a760c24e7ce640bd8254fbb470a097/internal/gui/assets/vendorrows.js#L7-L35) 分开处理能力与设置值。仅当 `takesNativeFetch` 为真时显示开关，并在保存请求发送布尔值；不支持时不写这个键。相邻的图片和服务层配置各自检查能力。
- [高级区加载](https://github.com/yetone/magpie/blob/b25360fef8a760c24e7ce640bd8254fbb470a097/internal/gui/assets/app.js#L10302-L10308) 仅在命中相关能力时加载模块；[保存路径](https://github.com/yetone/magpie/blob/b25360fef8a760c24e7ce640bd8254fbb470a097/internal/gui/assets/app.js#L10691-L10696) 调用 `vendorBody`。上游[回归](https://github.com/yetone/magpie/blob/b25360fef8a760c24e7ce640bd8254fbb470a097/internal/gui/tests/provider-native-fetch.test.cjs#L100-L148) 覆盖默认关闭、开启、从 CLI 开启后在界面明确关闭，以及不支持时不发送相关字段。
- 这里没有把 Magpie 的原生二值开关说成三态，也不把下面的 `null` 规则归给 Magpie。

## 推论与独立改进

先定义能力，再定义有效值和用户覆盖值。支持时如果只有开/关，用 checkbox；如果产品真的允许继承组织或工作区默认值，给三个可读选项，用原生 select 或同名 radio，并显示当前继承会得到什么。能力不支持时不显示可编辑控件，必要时就地解释原因。提交边界仍需独立做能力检查，不能依赖隐藏控件来过滤草稿。

[原创归档配置](../examples/capability-setting.html) 演示一个**部分更新**契约。字段未变或不支持则省略；显式开/关写 `true`/`false`；清除已经存在的覆盖值才写 `null`。接入真实服务前确认它的缺省与清除约定。缺省键并不普遍等于重置；仅修改相邻字段不能抹掉已保存设置。后端仍需独立校验能力和契约。

| 操作 | 示例提交 |
|---|---|
| 初始继承且未改；仍按工作区默认开 | `{}` |
| 在支持的档案关闭 | `{"detailedMetadata":false}` |
| 在支持的档案开启 | `{"detailedMetadata":true}` |
| 从已覆盖恢复继承 | `{"detailedMetadata":null}` |
| 在不支持的旧档案改校验，即使有残留配置 | `{"verifyChecksum":false}` |

反例：`if (value) patch.setting = value` 丢弃合法的 `false`；全量展开表单草稿会把不支持的残留覆盖值发给服务端。不能靠把字段换成默认关闭来解决前两者。

## 验收

```sh
node skills/magpie-components/tests/capability-setting.cjs chromium webkit
```

320/960 CSS px 检查键盘路径，确认不支持的项不在控件树或 Tab 顺序中；逐次检查序列化后的 JSON，以及切换对象后草稿与相邻字段独立保留。模拟器无网络、无真实持久化；没有验证后端迁移、真实 API 或读屏。
