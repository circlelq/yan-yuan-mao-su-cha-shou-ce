import { checkAdmin } from "../../utils/admin";
import { fetchCats, recordVisit } from "../../utils/db";

const app = getApp();

Page({
  data: {
    fostered_cat: [],
    unknown_cat: [],
    dead_cat: [],
    navbar: ["在校", "毕业", "休学", "喵星"],
    currentTab: 0,
    url: app.globalData.url,
  },

  navbarTap: function (e) {
    this.setData({
      currentTab: e.currentTarget.dataset.idx,
    });
  },

  onLoad(options) {
    if (Object.keys(options).length !== 0) {
      this.setData({
        currentTab: parseInt(options.currentTab),
      });
    }
    this.loadMoreCat_fostered();
    this.loadMoreCat_unknown();
    this.loadMoreCat_dead();
    checkAdmin().catch((err) => console.error("恢复管理员登录失败", err));
    recordVisit().catch((err) => console.error("记录访问失败", err));
  },

  editCat(e) {
    const _id = e.currentTarget.dataset._id;
    if (app.globalData.isAdministrator) {
      wx.navigateTo({
        url: "/pages/editCat/editCat?_id=" + _id,
      });
    }
  },

  imageTap() {
    if (app.globalData.isAdministrator) {
      wx.navigateTo({
        url: "/pages/addCat/addCat",
      });
    } else {
      wx.showToast({ title: "管理员配置方法请见“关于”页", icon: "none" });
    }
  },

  onReachBottom: function () {
    if (this.data.currentTab === 1) {
      this.loadMoreCat_fostered();
    }
    if (this.data.currentTab === 2) {
      this.loadMoreCat_unknown();
    }
    if (this.data.currentTab === 3) {
      this.loadMoreCat_dead();
    }
  },

  loadMoreCat_fostered() {
    const fostered_cat = this.data.fostered_cat;
    fetchCats({
      status: "送养",
      sortField: "deliveryTime",
      skip: fostered_cat.length,
      limit: 20,
    })
      .then((data) => {
        this.setData({
          fostered_cat: fostered_cat.concat(data),
        });
      })
      .catch(console.error);
  },

  loadMoreCat_unknown() {
    const unknown_cat = this.data.unknown_cat;
    fetchCats({
      status: "失踪",
      sortField: "missingTime",
      skip: unknown_cat.length,
      limit: 20,
    })
      .then((data) => {
        this.setData({
          unknown_cat: unknown_cat.concat(data),
        });
      })
      .catch(console.error);
  },

  loadMoreCat_dead() {
    const dead_cat = this.data.dead_cat;
    fetchCats({
      status: "离世",
      sortField: "deathTime",
      skip: dead_cat.length,
      limit: 20,
    })
      .then((data) => {
        this.setData({
          dead_cat: dead_cat.concat(data),
        });
      })
      .catch(console.error);
  },

  //转发此页面的设置
  onShareAppMessage: function () {
    return {
      path: "pages/index/index?currentTab=" + this.data.currentTab,
    };
  },

  // 转发到朋友圈
  onShareTimeline: function () {
    return {
      path: "pages/index/index?currentTab=" + this.data.currentTab,
    };
  },
});
