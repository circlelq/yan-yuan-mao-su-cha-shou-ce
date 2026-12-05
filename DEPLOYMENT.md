# 部署与发布指南

本文介绍如何将项目部署为自己的微信小程序。后端使用支付宝小程序云，小程序端不需要安装 npm 依赖。

## 1. 准备账号和工具

- 一个已注册的微信小程序，以及它的 AppID 和 AppSecret。
- 已开通支付宝小程序云，并创建一个环境。
- 微信开发者工具、Node.js 18 或更高版本。

AppSecret 只能在微信公众平台的“开发管理 → 开发设置 → 开发者 ID”中查看或重置。不要将它写进小程序代码、上传压缩包以外的普通文件或 Git 仓库。

> 代码采用 MIT License，但猫咪照片、科普文字和北大猫协品牌内容不随代码授权。部署自己的版本前，请替换“关于”页、图片和示例数据，并确认你拥有相应内容的使用权。

## 2. 导入项目

1. 用微信开发者工具导入 `miniprogram/` 目录。
2. 在导入界面选择自己的小程序 AppID。若直接修改 `miniprogram/project.config.json`，同时替换其中的 `appid` 和 `projectname`。
3. 按需修改 `miniprogram/app.json` 中的导航栏标题，以及“关于”页的协会介绍和联系方式。
4. 图片默认使用 `miniprogram/app.js` 中 `globalData.url` 指定的 OSS 地址。公开部署时应换成自己的图片服务，并同步替换页面中写死的图片链接。

## 3. 创建数据库集合

进入支付宝小程序云控制台的“数据服务”，创建以下集合：

| 集合名                 | 用途                 |
| ---------------------- | -------------------- |
| `SCCAPKU`              | 猫咪档案             |
| `SCCAPKUAdministrator` | 管理员 OpenID 白名单 |
| `NewPeople`            | 匿名访问记录         |

集合名必须与表格完全一致。猫咪数据可从原 Serverless 数据库导出后，按控制台要求以 JSON Lines 格式导入。`manage/` 中提供了 Excel 与 JSON 转换脚本，具体用法见 `manage/数据转换说明.md`。

猫咪记录至少应包含 `name` 和 `status`。首页使用的状态值为 `在校`、`送养`、`失踪`、`离世`；可用字段以 `alipay-cloud/functions/catApi/index.js` 中的 `CAT_FIELDS` 为准。云函数兼容字符串、ObjectId 和 `$oid` 三种 `_id` 返回形式。

首次部署时 `SCCAPKUAdministrator` 可以为空，但必须先创建集合，否则获取 OpenID 和管理员校验会失败。

## 4. 部署 catApi 云函数

1. 在支付宝小程序云的“函数服务”中新建函数：
   - 名称：`catApi`
   - 运行环境：Node.js 18 或 20
2. 在项目根目录执行：

   ```bash
   cd alipay-cloud/functions/catApi
   npm install
   zip -r ../../catApi.zip index.js package.json package-lock.json node_modules
   ```

3. 回到函数的“代码”页，选择“本地上传”，上传生成的 `alipay-cloud/catApi.zip`。压缩包根目录必须直接包含 `index.js`，不能再套一层文件夹。
4. 在“配置 → 环境变量”中添加：

   | Key                 | Value                  |
   | ------------------- | ---------------------- |
   | `WECHAT_APP_ID`     | 自己微信小程序的 AppID |
   | `WECHAT_APP_SECRET` | 对应小程序的 AppSecret |

5. 保存配置并发布函数。旧版迁移过来的环境如仍有 `ADMIN_SETUP_TOKEN`，可以删除；当前版本不使用独立管理员口令。

## 5. 配置 HTTPS 访问服务

1. 在“环境管理 → 访问服务”中开启 HTTP 访问，为 `catApi` 配置路径 `/cat-api`。
2. 将访问服务域名和路径拼成完整地址，例如：

   ```text
   https://你的访问服务域名/cat-api
   ```

3. 修改 `miniprogram/utils/backend.js`：

   ```js
   export const ALIPAY_API_URL = "https://你的访问服务域名/cat-api";
   ```

4. 在微信公众平台的“开发管理 → 开发设置 → 服务器域名”中，将访问服务的 **HTTPS 域名**加入 `request 合法域名`。只填写域名，不带 `/cat-api` 路径。
5. 回到微信开发者工具，点击“详情 → 本地配置”，保持“校验合法域名”开启，再重新编译。

支付宝云默认访问域名的生产限制、ICP 备案和自定义域名要求可能调整，请以控制台当前提示为准。正式发布前若默认域名不允许生产流量，需要先绑定自己的已备案域名。

## 6. 联调并添加首位管理员

建议先在开发者工具中完成以下步骤，再上传正式版本：

1. 编译后能看到猫咪列表，并测试搜索和详情页。
2. 打开“关于”页，等待页面显示当前微信的 OpenID，点击复制。
3. 在支付宝云数据库的 `SCCAPKUAdministrator` 集合中添加：

   ```json
   {
     "openid": "刚刚复制的 OpenID",
     "name": "管理员姓名",
     "enabled": true
   }
   ```

4. 重新进入“关于”页。页面每次显示时都会自动校验，不需要手动刷新；显示“当前管理员”后，即可测试新增、编辑和删除猫咪。
5. 添加其他管理员时，让对方先打开你的小程序并复制自己的 OpenID，再重复上述步骤。OpenID 与具体小程序绑定，不能混用其他小程序的 OpenID。
6. 停用管理员时，将对应记录的 `enabled` 改为 `false`，或删除记录。无需重新部署云函数或发布小程序。

管理员鉴权由云函数完成：前端通过 `wx.login()` 获取一次性 `code`，云函数向微信换取真实 OpenID。新增、修改和删除都会重新验证，前端不能直接提交 OpenID 代替 `code`。`lastEditAdministrator` 也由云函数写入。

## 7. 发布前检查与上传

- 猫咪列表、分类、搜索和详情均正常。
- 非管理员不能新增、修改或删除数据。
- 管理员写操作正常，操作人名称正确。
- `ALIPAY_API_URL` 使用 HTTPS，微信后台已配置对应的 request 合法域名。
- 仓库和前端代码中没有 AppSecret、云密钥或管理员口令。
- 已替换无权使用的图片、文字、协会信息及第三方小程序跳转。
- 使用真机预览，检查网络请求、图片和音频。

确认无误后，在微信开发者工具右上角点击“上传”，填写版本号和备注；再前往微信公众平台的“版本管理”，将开发版本提交审核。审核通过后在后台发布。

## 常见问题

**提示“请先在 utils/backend.js 配置 ALIPAY_API_URL”**  
尚未填写访问服务完整地址，完成第 5 节后重新编译。

**提示“url not in domain list”**  
微信公众平台的 request 合法域名未配置、刚配置尚未生效，或实际请求域名与配置不一致。

**OpenID 或管理员状态获取失败**  
检查云函数环境变量是否与当前小程序 AppID 对应、函数是否已发布、`SCCAPKUAdministrator` 集合是否存在，并查看云函数日志。

**能浏览但不能编辑**  
确认管理员记录中的 `openid` 与“关于”页完全一致，且 `enabled` 为布尔值 `true`，不是字符串 `"true"`。

**导入数据后 `_id` 查询异常**  
确认导入的是原始 24 位十六进制 ID，不要重复包装 `$oid`。云函数已兼容常见的 ObjectId 返回格式。
