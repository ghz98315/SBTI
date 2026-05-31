export default defineAppConfig({
  pages: [
    'pages/home/index',
    'pages/test/index',
    'pages/result/index',
    'pages/leaderboard/index',
    'pages/my/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#12131a',
    navigationBarTitleText: 'SBTI人格测试',
    navigationBarTextStyle: 'white',
    backgroundColor: '#12131a'
  },
  tabBar: {
    color: '#8a8a8f',
    selectedColor: '#07C160',
    backgroundColor: '#161722',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '介绍/测试',
        iconPath: 'assets/tabs/home.png',
        selectedIconPath: 'assets/tabs/home-active.png'
      },
      {
        pagePath: 'pages/leaderboard/index',
        text: '人格排行榜',
        iconPath: 'assets/tabs/rank.png',
        selectedIconPath: 'assets/tabs/rank-active.png'
      },
      {
        pagePath: 'pages/my/index',
        text: '我的历史',
        iconPath: 'assets/tabs/my.png',
        selectedIconPath: 'assets/tabs/my-active.png'
      }
    ]
  },
  cloud: true // Enable WeChat Cloud Base development support
})
