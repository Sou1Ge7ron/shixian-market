# 拾闲集

拾闲集是一个校园二手闲置物品平台。首页支持按标题搜索、分类筛选和价格排序。注册登录后，可以发布、编辑和删除自己的闲置商品。

## 用 HBuilderX 运行

1. 从本地目录导入本项目。使用支持 Vue 3 的 HBuilderX，项目由其 Vite 编译器构建。
2. 运行到浏览器，或运行到微信开发者工具。微信 AppID 在 `manifest.json` 的 `mp-weixin.appid` 配置。
3. 本地预览可使用演示账号 `student` 和密码 `Student123`，也可注册单独的演示账号。请使用演示专用密码，演示数据保存在当前浏览器或小程序。
4. H5 URL 的 `?mode=demo` 使用本地演示，`?mode=cloud` 使用云端，参数放在 `#` 之前。已关联云空间的工程默认使用云端。微信开发者工具要运行本地演示时，可把 `shared/config.js` 的默认模式改成 `demo` 后重新编译。

如果已发行 Web 产物，在项目根目录运行 `node scripts/serve-demo.cjs`，然后访问 [本机演示](http://localhost:4173/?mode=demo)。

如果微信模拟器切换模式后出现只有 TabBar 的空白页，在微信开发者工具选择「工具 → 清除缓存 → 清除编译缓存」，然后重新编译。也可把微信构建产物导入一个新目录，确认加载的是最新编译结果。

## 云端配置

项目使用支付宝云版 uniCloud。换用服务空间时，按以下顺序配置。

1. 在 HBuilderX 中将 `uniCloud-alipay` 关联到对应服务空间。
2. 运行 `node scripts/init-cloud-config.cjs` 初始化此项目的 uni-id 签名配置。配置文件位于 `shixian-market/identity.local.json`，请与公开源代码分开保存。
3. 初始化 `uni-id-users` 与 `shixian-listings` 的 schema，并上传项目内的商品索引配置。使用已有空间时，先确认该空间的 `uni-id-users` 是否已被其他身份系统使用。
4. 上传 `shixian-market` 云函数及其 `uni-id-common`、`uni-config-center` 依赖。部署 Node.js 18 运行时。
5. H5 正式部署时在 uniCloud 控制台添加站点的安全域名。微信真机联调时，在微信公众平台登记项目服务空间的 request 与图片访问所需合法域名，具体取值参照 DCloud 发行文档。
6. 以云端模式运行，注册测试账号后发布一条有图片的商品，核对首页、详情和我的发布的数据。

- [DCloud uniCloud 快速上手](https://doc.dcloud.net.cn/uniCloud/quickstart.html)
- [DCloud uni-id-common](https://doc.dcloud.net.cn/uniCloud/uni-id/cloud-common.html)
- [DCloud 云存储 API](https://doc.dcloud.net.cn/uniCloud/storage/dev.html)
- [DCloud uniCloud 发行说明](https://doc.dcloud.net.cn/uniCloud/publish.html)

## 源代码

| 目录或文件 | 职责 |
| --- | --- |
| `pages.json`、`pages/` | 八个页面的路由和三个 TabBar 入口 |
| `components/` | easycom 自动注册的账户表单、商品表单、商品卡片和提示状态 |
| `stores/session.js` | Pinia 登录会话与首页刷新标记 |
| `shared/` | 表单校验、路由参数、数据模式和分页 |
| `uniCloud-alipay/` | 数据集合、索引、存储换链和商品云函数 |
| `tests/market.test.cjs` | 业务校验与云函数权限测试，可运行 `npm test` |

## 示例素材

`static/items/` 内的四张演示照片由内置 imagegen 生成后裁切。使用的提示词为：

> Use case: photorealistic-natural. One square 2-by-2 contact sheet for a Chinese campus secondhand marketplace. Four four equal perfectly aligned square photos, flush to one another with no gutter, no framing, hard vertical and horizontal boundaries at exactly 50%. Four distinct centered objects fill 70% of each panel: upper left silver 2000s compact point-and-shoot digital camera with black wrist strap on denim blue cloth, upper right white canvas tote bag with two dark forest green handles leaning against warm ivory wall, lower left cream compact mechanical keyboard with ochre accent key on a light brown wooden tabletop, lower right small stack of three worn bright-colored paperback books on pale moss green table. Each should feel like a real student seller's clean natural window-light photo, slightly editorial, rich color textures, grounded shadows, modest used condition. No readable text, logos, hands, collage overlaps, or borders.

