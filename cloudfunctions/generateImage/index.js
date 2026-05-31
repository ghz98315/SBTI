const cloudbase = require('@cloudbase/node-sdk')
const wxCloud = require('wx-server-sdk')
const https = require('https')

const app = cloudbase.init({
  env: process.env.TCB_ENV || 'cloudbase-d9gxb9wig7dcdb4fe'
})

wxCloud.init({
  env: wxCloud.DYNAMIC_CURRENT_ENV
})

const ai = app.ai()
const db = wxCloud.database()

function downloadBuffer(url, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('下载生图结果超时'))
    }, timeoutMs)

    const request = https
      .get(url, (response) => {
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          clearTimeout(timer)
          resolve(downloadBuffer(response.headers.location, timeoutMs))
          return
        }

        if (response.statusCode !== 200) {
          clearTimeout(timer)
          reject(new Error(`下载生图结果失败，HTTP ${response.statusCode}`))
          return
        }

        const chunks = []
        response.on('data', (chunk) => {
          chunks.push(chunk)
        })
        response.on('end', () => {
          clearTimeout(timer)
          resolve(Buffer.concat(chunks))
        })
      })
      .on('error', (error) => {
        clearTimeout(timer)
        reject(error)
      })

    request.setTimeout(timeoutMs, () => {
      request.destroy(new Error('下载生图结果超时'))
    })
  })
}

async function toTempUrl(fileID) {
  const result = await wxCloud.getTempFileURL({
    fileList: [fileID]
  })
  return result.fileList[0] && result.fileList[0].tempFileURL
}

async function getCachedImage(typeCode, style) {
  if (!typeCode || !style) return null

  const result = await db
    .collection('type_images')
    .where({
      typeCode,
      style,
      status: 'ready'
    })
    .limit(1)
    .get()

  return result.data[0] || null
}

exports.main = async (event) => {
  const prompt = String(event.prompt || '').trim()
  const typeCode = String(event.typeCode || '').trim()
  const style = String(event.style || 'sticker').trim()
  const shouldCache = event.cache !== false

  if (!prompt) {
    return {
      success: false,
      code: 'EMPTY_PROMPT',
      message: '缺少 prompt'
    }
  }

  try {
    console.log('generateImage:start', { typeCode, style, shouldCache })
    const cachedImage = await getCachedImage(typeCode, style)
    if (cachedImage) {
      console.log('generateImage:cache-hit', { typeCode, style, fileID: cachedImage.fileID })
      return {
        success: true,
        cached: true,
        typeCode,
        style,
        fileID: cachedImage.fileID,
        imageUrl: await toTempUrl(cachedImage.fileID),
        revised_prompt: cachedImage.revisedPrompt || cachedImage.prompt || prompt
      }
    }

    console.log('generateImage:call-ai', { typeCode, style })
    const imageModel = ai.createImageModel('hunyuan-exp')
    const response = await imageModel.generateImage({
      model: process.env.HUNYUAN_IMAGE_MODEL || 'hunyuan-image',
      version: process.env.HUNYUAN_IMAGE_VERSION || 'v1.9',
      prompt,
      size: process.env.HUNYUAN_IMAGE_SIZE || '1024x1024',
      n: 1,
      revise: true,
      negative_prompt: '文字，水印，logo，真实照片，低清晰度，畸形手指，重复人物'
    })
    console.log('generateImage:ai-response', {
      typeCode,
      style,
      hasData: Boolean(response && response.data),
      dataLength: response && response.data ? response.data.length : 0
    })

    const image = response.data && response.data[0]
    if (!image || !image.url) {
      return {
        success: false,
        code: 'IMAGE_URL_MISSING',
        message: '云开发 AI 已返回，但没有解析到图片 URL',
        raw: response
      }
    }

    if (shouldCache && typeCode) {
      console.log('generateImage:download', { typeCode, style })
      const fileContent = await downloadBuffer(image.url)
      const cloudPath = `type-images/${typeCode}/${style}-${Date.now()}.png`
      console.log('generateImage:upload', { typeCode, style, cloudPath })
      const uploadResult = await wxCloud.uploadFile({
        cloudPath,
        fileContent
      })

      console.log('generateImage:db-add', { typeCode, style, fileID: uploadResult.fileID })
      await db.collection('type_images').add({
        data: {
          typeCode,
          style,
          fileID: uploadResult.fileID,
          prompt,
          revisedPrompt: image.revised_prompt || prompt,
          status: 'ready',
          createdAt: db.serverDate()
        }
      })

      return {
        success: true,
        cached: false,
        imageUrl: await toTempUrl(uploadResult.fileID),
        fileID: uploadResult.fileID,
        revised_prompt: image.revised_prompt || prompt,
        expiresIn: 86400,
        typeCode,
        style
      }
    }

    return {
      success: true,
      cached: false,
      imageUrl: image.url,
      revised_prompt: image.revised_prompt || prompt,
      expiresIn: 86400,
      typeCode,
      style
    }
  } catch (error) {
    console.error('generateImage:error', error)
    return {
      success: false,
      code: 'CLOUDBASE_AI_IMAGE_FAILED',
      message: error.message || '调用云开发混元生图失败'
    }
  }
}
