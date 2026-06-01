import Taro from '@tarojs/taro'
import type { TypeMatch } from '@/types'
import imageStylesData from '@/data/imageStyles.json'
import typeExtrasData from '@/data/typeExtras.json'

interface TypeExtra {
  compliment: string
  socialTip: string
  shareLine: string
  visualPrompt: string
}

type CloudApi = typeof Taro & {
  cloud?: {
    callFunction: (options: { name: string; data?: Record<string, unknown> }) => Promise<{
      result?: unknown
    }>
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(message))
    }, timeoutMs)

    promise
      .then((value) => {
        clearTimeout(timer)
        resolve(value)
      })
      .catch((error) => {
        clearTimeout(timer)
        reject(error)
      })
  })
}

interface GenerateImageResult {
  success: boolean
  imageUrl?: string
  fileID?: string
  style?: string
  cached?: boolean
  revised_prompt?: string
  code?: string
  message?: string
}

interface ShareCodeResult {
  success: boolean
  imageUrl?: string
  fileID?: string
  scene?: string
  code?: string
  message?: string
}

const typeExtras = typeExtrasData as Record<string, TypeExtra>
const imageStyles = imageStylesData as Array<{ id: string; name: string; prompt: string }>

export function getTypeExtra(code: string): TypeExtra | undefined {
  return typeExtras[code]
}

function pickRandomStyle() {
  return imageStyles[Math.floor(Math.random() * imageStyles.length)] || imageStyles[0]
}

export function buildTypeImagePrompt(type: TypeMatch, styleId?: string) {
  const extra = getTypeExtra(type.code)
  const style = imageStyles.find((item) => item.id === styleId) || pickRandomStyle()
  const visualPrompt = extra?.visualPrompt ?? `${type.code} ${type.name} personality character`

  return [
    style.prompt,
    '统一构图，正方形图片，同一系列人格角色设定。',
    '微信小程序人格测试结果卡片用图，卡通半身角色，不要文字，不要水印，不要真实照片。',
    `人格代号：${type.code}，人格名称：${type.name}。`,
    `角色设定：${visualPrompt}。`
  ].join('\n')
}

export async function fetchRandomTypeImage(type: TypeMatch): Promise<GenerateImageResult> {
  const cloud = (Taro as CloudApi).cloud
  if (!cloud) {
    return {
      success: false,
      code: 'CLOUD_UNAVAILABLE',
      message: '当前环境不可调用微信云函数'
    }
  }

  try {
    const response = await withTimeout(
      cloud.callFunction({
        name: 'getTypeImage',
        data: {
          typeCode: type.code
        }
      }),
      20000,
      '读取缓存图超时，请检查 getTypeImage 云函数是否已部署'
    )
    return response.result as GenerateImageResult
  } catch (error) {
    return {
      success: false,
      code: 'CALL_FAILED',
      message: error instanceof Error ? error.message : '读取缓存卡通图失败'
    }
  }
}

export async function generateTypeImage(type: TypeMatch, styleId = pickRandomStyle().id): Promise<GenerateImageResult> {
  const cloud = (Taro as CloudApi).cloud
  if (!cloud) {
    return {
      success: false,
      code: 'CLOUD_UNAVAILABLE',
      message: '当前环境不可调用微信云函数'
    }
  }

  try {
    const response = await withTimeout(
      cloud.callFunction({
        name: 'generateImage',
        data: {
          prompt: buildTypeImagePrompt(type, styleId),
          typeCode: type.code,
          style: styleId,
          cache: true
        }
      }),
      90000,
      '生图超时，请检查 generateImage 云函数日志或云开发 AI 权限'
    )
    return response.result as GenerateImageResult
  } catch (error) {
    return {
      success: false,
      code: 'CALL_FAILED',
      message: error instanceof Error ? error.message : '调用生图云函数失败'
    }
  }
}

export async function fetchShareCode(typeCode: string): Promise<ShareCodeResult> {
  const cloud = (Taro as CloudApi).cloud
  if (!cloud) {
    return {
      success: false,
      code: 'CLOUD_UNAVAILABLE',
      message: '当前环境不可调用微信云函数'
    }
  }

  try {
    const response = await withTimeout(
      cloud.callFunction({
        name: 'getShareCode',
        data: {
          typeCode
        }
      }),
      20000,
      '生成小程序码超时，请检查 getShareCode 云函数是否已部署'
    )
    return response.result as ShareCodeResult
  } catch (error) {
    return {
      success: false,
      code: 'CALL_FAILED',
      message: error instanceof Error ? error.message : '生成小程序码失败'
    }
  }
}
