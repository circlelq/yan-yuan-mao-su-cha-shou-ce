import { fetchCatByName, searchCats } from "../../utils/db";

const app = getApp();

Page({
  data: {
    cat: [],
    inputValue: "",
    url: app.globalData.url,
  },

  loadMorecat() {
    searchCats(this.data.inputValue)
      .then((data) => {
        this.setData({
          cat: data,
        });
      })
      .catch(console.error);
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom: function () {
    this.loadMorecat();
  },

  editCat(e) {
    const _id = e.currentTarget.dataset._id;
    if (app.globalData.isAdministrator) {
      wx.navigateTo({
        url: "/pages/editCat/editCat?_id=" + _id,
      });
    }
  },

  bindKeyInput: function (e) {
    if (e.detail.value == "") {
      this.setData({
        cat: [],
      });
    } else {
      this.setData({
        inputValue: e.detail.value,
      });
      this.loadMorecat();
    }
  },

  // 搜索栏输入名字后页面跳转
  bindconfirmT: function (e) {
    if (e.detail.value) {
      fetchCatByName(e.detail.value)
        .then((cat) => {
          if (!cat) {
            wx.showToast({ title: "没有找到这只猫", icon: "none" });
            return;
          }
          wx.navigateTo({
            url: "/pages/catDetail/catDetail?_id=" + cat._id,
          });
        })
        .catch(console.error);
    }
  },
});
