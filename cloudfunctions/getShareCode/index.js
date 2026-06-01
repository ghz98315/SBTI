const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

async function toTempUrl(fileID) {
  const result = await cloud.getTempFileURL({
    fileList: [fileID]
  })
  return result.fileList[0] && result.fileList[0].tempFileURL
}

exports.main = async (event) => {
  const typeCode = String(event.typeCode || '').trim()
  const scene = typeCode ? `type=${encodeURIComponent(typeCode)}` : 'from=poster'
  const cloudPath = `share-codes/${typeCode || 'default'}.png`

  try {
    const response = await cloud.openapi.wxacode.getUnlimited({
      scene,
      page: 'pages/index/index',
      check_path: false
    })

    const uploadResult = await cloud.uploadFile({
      cloudPath,
      fileContent: response.buffer
    })

    return {
      success: true,
      fileID: uploadResult.fileID,
      imageUrl: await toTempUrl(uploadResult.fileID),
      scene
    }
  } catch (error) {
    console.error('getShareCode:error', error)
    return {
      success: false,
      code: 'SHARE_CODE_FAILED',
      message: error.message || '生成小程序码失败'
    }
  }
}
