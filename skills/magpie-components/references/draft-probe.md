# 可以测试未保存的草稿，但测试不能代替保存

## 源码事实

- [Magpie 的 `testBody`](https://github.com/yetone/magpie/blob/12bb3a58febede71c848d3ac0cf254c820355385/internal/gui/assets/formtests.js#L10-L19)送当前表单值；新配置另加 `new` 与来源信息。[服务端](https://github.com/yetone/magpie/blob/12bb3a58febede71c848d3ac0cf254c820355385/internal/gui/providers.go#L3863-L3882)把新配置构造成临时对象；[`unsavedProvider`](https://github.com/yetone/magpie/blob/12bb3a58febede71c848d3ac0cf254c820355385/internal/gui/providers.go#L4928-L4946)在复制或预设分支中也清除 ID，使测试推导出的设置不写回来源。
- [上游单测](https://github.com/yetone/magpie/blob/12bb3a58febede71c848d3ac0cf254c820355385/internal/gui/test_unsaved_test.go#L67-L91)验证预设、复制配置及测试未改动或新增记录；[浏览器测试](https://github.com/yetone/magpie/blob/12bb3a58febede71c848d3ac0cf254c820355385/internal/gui/tests/provider-add-test.test.cjs#L150-L168)验证 Add 表单发测试请求但不发保存请求。
- [模型测试结果以草稿对象为键](https://github.com/yetone/magpie/blob/12bb3a58febede71c848d3ac0cf254c820355385/internal/gui/assets/formtests.js#L47-L65)且重绘前比较对象；下面的「编辑代次」方案不等于上游已拦住同一对象内的每一种旧回包。

## 可迁移实现

- 用清楚的两个动词：**测试草稿**只读取点击当时的参数快照；**保存设置**才写入和推进持久版本。不要要求用户「先临时保存」再测试，也不要用测试通过自动启用。已经 [保存再验证](save-verify.md) 的流程是另外一条链路，验证目标是已保存快照。
- 测试接口本身不得写配置；没有 ID 的临时对象也不能暗用某个持久记录 ID。复制时只用获准且实际需要的字段；对外日志和状态提示不回显密钥，不把探测地址重定向为未获准目标。
- 将草稿中会影响结果的参数视为一代。条件改动、取消或新测试后，旧回包不能改当前结果或清除新测试的等待状态。即便 A→B→A，也不直接复用旧 A 的回包。无关备注不应该让连接结果失效。
- 草稿结果不能写到已保存版本的状态栏。失败留原草稿、保存回执和操作焦点。显式保存也不能把之前草稿结果改名为「已验证保存项」。

**反面案例：** 测试按钮请求保存接口；测试通过但回包写进另一草稿；存储回执被测试失败清空；用户刚 Tab 到备注时，被完成的测试抢回操作焦点。

## 独立验收

```sh
node scripts/ui-check.cjs --check draft-probe --engine chromium --engine webkit
```

[原创设置页](../examples/draft-probe.html)用本地模拟 North、West、Offline 三条路径。两种屏宽用键盘验证草稿测试不写入、A→B→A 不继承结果、晚到 North 不覆盖 West、备注选区和焦点稳定、后续 Offline 失败不动 West 保存回执。测试拦截 HTTP 请求并断言零请求；示例不含密钥、实际探测或持久存储。
