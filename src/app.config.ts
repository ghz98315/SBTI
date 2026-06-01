export default defineAppConfig({
  sitemapLocation: 'sitemap.json',
  pages: [
    'pages/index/index',
    'pages/test/index',
    'pages/result/index',
    'pages/type-detail/index',
    'pages/ranking/index',
    'pages/profile/index',
    'pages/admin/images/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#25162a',
    navigationBarTitleText: 'SBTI人格测试 🚀',
    navigationBarTextStyle: 'white',
    backgroundColor: '#1a1020'
  },
  tabBar: {
    color: '#f5f5f5',
    selectedColor: '#ec4899',
    backgroundColor: '#12131a',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '开测啦'
      },
      {
        pagePath: 'pages/ranking/index',
        text: '神仙榜'
      },
      {
        pagePath: 'pages/profile/index',
        text: '云档案'
      }
    ]
  }
})
