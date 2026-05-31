const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

async function toTempUrl(fileID) {
  const result = await cloud.getTempFileURL({
    fileList: [fileID]
  })
  return result.fileList[0] && result.fileList[0].tempFileURL
}

exports.main = async (event) => {
  const typeCode = String(event.typeCode || '').trim()
  console.log('getTypeImage:start', { typeCode })

  if (!typeCode) {
    return {
      success: false,
      code: 'TYPE_CODE_MISSING',
      message: '缺少 typeCode'
    }
  }

  const result = await db
    .collection('type_images')
    .where({
      typeCode,
      status: 'ready'
    })
    .limit(20)
    .get()

  if (!result.data.length) {
    console.log('getTypeImage:miss', { typeCode })
    return {
      success: false,
      code: 'IMAGE_CACHE_MISSING',
      message: '还没有预生成这个人格的卡通图'
    }
  }

  const image = result.data[Math.floor(Math.random() * result.data.length)]
  console.log('getTypeImage:hit', { typeCode, style: image.style, fileID: image.fileID })
  return {
    success: true,
    cached: true,
    typeCode,
    style: image.style,
    fileID: image.fileID,
    imageUrl: await toTempUrl(image.fileID),
    revised_prompt: image.revisedPrompt || image.prompt
  }
}
