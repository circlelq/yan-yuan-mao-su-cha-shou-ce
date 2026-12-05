import { checkAdmin } from "../../utils/admin";

Page({
  data: {
    isAdministrator: false,
    administratorName: "",
    openid: "",
    checkingAdmin: false,
    adminError: "",
  },

  onShow() {
    this.refreshAdmin();
  },

  async refreshAdmin() {
    this.setData({ checkingAdmin: true, adminError: "" });
    try {
      const body = await checkAdmin();
      this.setData({
        isAdministrator: body.isAdmin,
        administratorName: body.name || "",
        openid: body.openid,
      });
    } catch (err) {
      this.setData({ adminError: err.message });
    } finally {
      this.setData({ checkingAdmin: false });
    }
  },

  copyOpenId() {
    if (!this.data.openid) return;
    wx.setClipboardData({ data: this.data.openid });
  },

  //转发功能
  onShareAppMessage: function () {
    return {
      path: "pages/about/about", // 路径，传递参数到指定页面。
    };
  },

  // 转发到朋友圈
  onShareTimeline: function () {
    return {
      path: "pages/about/about", // 路径，传递参数到指定页面。
    };
  },

  onPullDownRefresh: function () {
    wx.stopPullDownRefresh();
  },

  copy1: function () {
    wx.setClipboardData({
      data: "北大猫协", //需要复制的内容
    });
  },

  copy2: function () {
    wx.setClipboardData({
      data: "https://gitee.com/circlelq/yan-yuan-mao-su-cha-shou-ce", //需要复制的内容
    });
  },
  codeimgdata: {
    images: "https://pku-lostangel.oss-cn-beijing.aliyuncs.com/二维码.jpg",
    imgList: ["https://pku-lostangel.oss-cn-beijing.aliyuncs.com/二维码.jpg"],
  },
  previewImg: function () {
    var current = this.codeimgdata.images;
    wx.previewImage({
      current: current,
      urls: this.codeimgdata.imgList,
    });
  },

  // 跳转高校动保
  naviToMini: function () {
    wx.navigateToMiniProgram({
      appId: "wx0fb7b06a5065be09",
      envVersion: "release",
    });
  },
});
