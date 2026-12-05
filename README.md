# 燕园猫速查

“燕园猫速查手册”是北京大学学生流浪猫关爱协会的猫咪档案微信小程序，以猫咪证件照及档案为主要内容，涵盖名称、外貌、绝育、送养及亲人情况等信息，帮助师生认识校内猫咪，建立更好的人猫互动关系。

项目由北大猫协日常部部长 circle 于 2019 年 9 月开发并开源，方便其他小动物保护组织部署自己的猫咪档案小程序。也可以参考北大猫协使用的[完整项目](https://gitee.com/circlelq/SCCAPKU-miniprogram)。

## 部署自己的小程序

当前版本使用 **微信小程序 + 支付宝小程序云**，数据库读写统一经过 `catApi` 云函数：

```text
微信小程序 → HTTPS 访问服务 → catApi 云函数 → 支付宝云 NoSQL
```

从零配置、数据导入、云函数部署、管理员设置及正式发布，请参阅 **[部署与发布指南](DEPLOYMENT.md)**。

云函数源码位于 `alipay-cloud/functions/catApi/`；小程序请求、数据访问和管理员校验分别封装在 `miniprogram/utils/backend.js`、`miniprogram/utils/db.js` 和 `miniprogram/utils/admin.js`。

## 原有教程

- [文字教程](https://docs.qq.com/doc/DSUJOTmNwdkFFVkZZ)
- [视频教程](https://www.bilibili.com/video/BV1kV4y1a7QA)

> 原有教程可能仍介绍旧版 Serverless 架构，部署当前代码请以《部署与发布指南》为准。

## 授权与联系

代码采用 MIT License，但不包括猫咪照片和科普文字等内容。如需使用北大猫协的照片，请联系北大猫协；如需使用小程序中的科普内容，请在“北大猫协”公众号内留言。

打算使用或已经使用本项目的话，欢迎发送邮件至 yuanlq@pku.edu.cn 告诉我们。

## 关注我们

### 燕园猫速查

<img src="./小程序.jpg" width="200" height="200" alt="燕园猫速查小程序码" />

### 北大猫协公众号

<img src="./公众号.jpeg" width="200" alt="北大猫协公众号二维码" />

关注公众号后提供捐赠途径。
