export default {
  pages: ["pages/index/index","pages/room/index", "pages/profile/index", "pages/stats/index", "pages/settlement/index", "pages/test-login/index", "pages/debug/storage-cleaner", "pages/debug/user-status-debug", "pages/debug/qrcode-debug", "pages/debug/scan-debug", "pages/debug/ios-debug", "pages/debug/specific-room-test", "pages/debug/simple-room-join", "pages/debug/cloud-function-status"],
  window: {
    backgroundTextStyle: "light",
    navigationBarBackgroundColor: "#fff",
    navigationBarTitleText: "傻子记账",
    navigationBarTextStyle: "black",
  },
  cloud: true, // 启用云开发
  tabBar: {
    list: [
      {
        pagePath: "pages/room/index",
        text: "记账",
        iconPath: "./styles/icon/room-active.png",
        selectedIconPath: "./styles/icon/room-active.png",
      },
      {
        pagePath: "pages/profile/index",
        text: "我的",
        iconPath: "./styles/icon/profile-active.png",
        selectedIconPath: "./styles/icon/profile-active.png",
      },
    ],
  }
};