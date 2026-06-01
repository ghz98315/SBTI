# 云函数说明

## 整体策略

生图耗时较长，所以结果页默认不再现场生成，而是：

1. 从数据库集合 `type_images` 随机读取当前人格的缓存图。
2. 返回云存储临时 URL。
3. 如果没有缓存图，结果页允许手动现场生成一张，并自动写入缓存。

最终建议预生成：

```text
27 种人格 × 4 种风格 = 108 张图
```

## getTypeImage

结果页默认调用这个函数：

```js
wx.cloud.callFunction({
  name: 'getTypeImage',
  data: {
    typeCode: 'CTRL'
  }
})
```

它会从 `type_images` 集合中随机取一张对应人格缓存图。

## generateImage

用于现场生成或预生成图片：

```js
wx.cloud.callFunction({
  name: 'generateImage',
  data: {
    typeCode: 'CTRL',
    style: 'sticker',
    prompt: '统一风格的人格卡通图提示词',
    cache: true
  }
})
```

这个函数会：

1. 先查 `type_images` 是否已有同一人格、同一风格的缓存图。
2. 如果有，直接返回。
3. 如果没有，调用云开发 AI 混元生图。
4. 下载生成图并上传到云存储。
5. 写入 `type_images` 集合。

当前使用 CloudBase Node SDK：

```text
ai.createImageModel('hunyuan-exp')
```

默认模型：

```text
hunyuan-image
```

可选环境变量：

```text
HUNYUAN_IMAGE_MODEL=hunyuan-image
HUNYUAN_IMAGE_VERSION=v1.9
HUNYUAN_IMAGE_SIZE=1024x1024
```

## 数据库集合

需要创建集合：

```text
type_images
```

记录结构：

```json
{
  "typeCode": "CTRL",
  "style": "sticker",
  "fileID": "cloud://...",
  "prompt": "...",
  "revisedPrompt": "...",
  "status": "ready",
  "createdAt": "server date"
}
```

## 四种风格

```text
sticker 贴纸头像风
trend   潮流头像风
manga   轻漫画半身风
emoji   表情包风
```

## getShareCode

用于生成结果海报底部的小程序码：

```js
wx.cloud.callFunction({
  name: 'getShareCode',
  data: {
    typeCode: 'CTRL'
  }
})
```

这个函数会：

1. 调用 `wxacode.getUnlimited` 生成跳转到首页的小程序码。
2. scene 中携带当前人格类型，例如 `type=CTRL`。
3. 上传到云存储 `share-codes/`。
4. 返回临时 URL，供前端 canvas 合成分享海报。

部署前需要确认云函数权限包含：

```json
{
  "permissions": {
    "openapi": [
      "wxacode.getUnlimited"
    ]
  }
}
```
