const app = getApp();

Page({
  data: {
    cat: {},
    url: app.globalData.url,
    relatedCatsId: [],
    photoArray: [],
    audioArr: [],
  },

  onLoad: function (options) {
    const _id = options._id;
    app.mpServerless.db
      .collection("SCCAPKU")
      .find(
        {
          _id: _id,
        },
        {},
      )
      .then((res) => {
        this.setData({
          cat: res.result[0],
        });
      })
      .then(() => {
        if (this.data.cat.addPhotoNumber > 0) {
          for (
            var photoNum = 1;
            photoNum <= this.data.cat.addPhotoNumber;
            ++photoNum
          ) {
            this.setData({
              photoArray: this.data.photoArray.concat(photoNum),
            });
          }
        }
        if (this.data.cat.audioNumber > 0) {
          for (
            var audioNum = 1;
            audioNum <= this.data.cat.audioNumber;
            ++audioNum
          ) {
            var audioTemp = {
              bl: false,
              src:
                this.data.url +
                encodeURIComponent(this.data.cat.name) +
                audioNum.toString() +
                ".m4a",
            };
            this.setData({
              audioArr: this.data.audioArr.concat(audioTemp),
            });
          }
        }
        if (this.data.cat.relatedCats) {
          var relatedCats = this.data.cat.relatedCats.split(" ");
          for (var i = 0; i < relatedCats.length; ++i) {
            app.mpServerless.db
              .collection("SCCAPKU")
              .find(
                {
                  name: relatedCats[i],
                },
                {},
              )
              .then((res) => {
                this.setData({
                  relatedCatsId: this.data.relatedCatsId.concat(res.result),
                });
              });
          }
          this.setData({
            relatedCats: relatedCats,
          });
        }
      });
  },

  //音频播放
  audioPlay(e) {
    var that = this,
      key = e.currentTarget.dataset.key,
      audioArr = that.data.audioArr;

    //设置状态
    audioArr.forEach((v, i) => {
      v.bl = false;
      if (i == key) {
        v.bl = true;
      }
    });
    that.setData({
      audioArr: audioArr,
      audKey: key,
    });

    myaudio.autoplay = true;
    var audKey = that.data.audKey,
      vidSrc = audioArr[audKey].src;
    myaudio.src = vidSrc;

    myaudio.play();

    //结束监听
    myaudio.onEnded(() => {
      audioArr[key].bl = false;
      that.setData({
        audioArr: audioArr,
      });
    });

    //错误回调
    myaudio.onError((err) => {
      console.log(err);
      audioArr[key].bl = false;
      that.setData({
        audioArr: audioArr,
      });
    });
  },

  // 音频停止
  audioStop() {
    var that = this,
      audioArr = that.data.audioArr;
    //设置状态
    audioArr.forEach((v) => {
      v.bl = false;
    });
    that.setData({
      audioArr: audioArr,
    });

    myaudio.stop();
  },

  previewImage: function (e) {
    let src = e.currentTarget.dataset.src;
    wx.previewImage({
      current: src,
      urls: [src],
    });
  },

  onShareAppMessage: function () {
    return {
      title: this.data.cat.name,
      path: "/pages/catDetail/catDetail?_id=" + this.data.cat._id,
    };
  },

  onShareTimeline: function () {
    return {
      title: this.data.cat.name,
      path: "/pages/catDetail/catDetail?_id=" + this.data.cat._id,
    };
  },
});
//创建audio控件
const myaudio = wx.createInnerAudioContext();
