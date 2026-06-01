import { Button, Canvas, Image, Text, View } from '@tarojs/components'
import Taro, { useLoad, useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { useState } from 'react'
import { fetchRandomTypeImage, fetchShareCode, getTypeExtra } from '@/services/image'
import { getResultStorageKey } from '@/utils/scoring'
import type { TestResult } from '@/types'
import './index.scss'

function getImageStorageKey(resultId: string) {
  return `sbti_result_image_${resultId}`
}

function getShareTitle(targetResult: TestResult | null) {
  if (!targetResult) return '来测测你的 SBTI 人格'
  return `我是SBTI人格类型【${targetResult.primary.code}】，你的呢？`
}

function getSharePath(targetResult: TestResult | null) {
  if (!targetResult) return '/pages/index/index?from=share'
  return `/pages/index/index?from=share&type=${targetResult.primary.code}`
}

function getShareQuery(targetResult: TestResult | null) {
  if (!targetResult) return 'from=timeline'
  return `from=timeline&type=${targetResult.primary.code}`
}

function getResultEmoji(code: string) {
  const emojis = ['🐕', '🦢', '🦅', '🐨', '🦋', '🦊', '🐼', '🐯', '🐳', '🦜', '👑', '✨']
  const seed = code.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return emojis[seed % emojis.length]
}

function getShortCode(code: string) {
  return code.length > 4 ? code.slice(0, 4).toUpperCase() : code.toUpperCase()
}

function pickSentences(text: string, start: number, count: number) {
  const sentences = text
    .split(/[。！？!?\n]/)
    .map((item) => item.trim())
    .filter(Boolean)

  if (sentences.length === 0) return []
  return sentences.slice(start, start + count)
}

function compactText(text: string, maxLength: number) {
  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text
}

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

function drawCanvas(ctx: Taro.CanvasContext) {
  return new Promise<void>((resolve) => {
    ctx.draw(false, () => {
      setTimeout(resolve, 180)
    })
  })
}

const POSTER_CANVAS_WIDTH = 375
const POSTER_CANVAS_HEIGHT = 600
const POSTER_EXPORT_WIDTH = 750
const POSTER_EXPORT_HEIGHT = 1200
const POSTER_SCALE = 0.5

function drawRoundRect(ctx: Taro.CanvasContext, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function fillText(ctx: Taro.CanvasContext, text: string, x: number, y: number, size: number, color: string) {
  ctx.setFillStyle(color)
  ctx.setFontSize(size)
  ctx.fillText(text, x, y)
}

function wrapText(
  ctx: Taro.CanvasContext,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
) {
  let line = ''
  let lineCount = 0

  for (const char of text) {
    const nextLine = line + char
    const width = ctx.measureText ? ctx.measureText(nextLine).width : nextLine.length * 26

    if (width > maxWidth && line) {
      ctx.fillText(line, x, y + lineCount * lineHeight)
      line = char
      lineCount += 1

      if (lineCount >= maxLines - 1) {
        break
      }
    } else {
      line = nextLine
    }
  }

  if (line && lineCount < maxLines) {
    ctx.fillText(lineCount === maxLines - 1 && line.length < text.length ? `${line}...` : line, x, y + lineCount * lineHeight)
  }
}

function downloadImage(url: string) {
  return new Promise<string>((resolve, reject) => {
    Taro.downloadFile({
      url,
      success: (response) => {
        if (response.statusCode && response.statusCode >= 400) {
          reject(new Error(`下载图片失败：${response.statusCode}`))
          return
        }
        resolve(response.tempFilePath)
      },
      fail: (error) => {
        reject(new Error(error.errMsg || '下载图片失败'))
      }
    })
  })
}

function canvasToTempFilePath(canvasId: string) {
  return new Promise<string>((resolve, reject) => {
    Taro.canvasToTempFilePath({
      canvasId,
      x: 0,
      y: 0,
      width: POSTER_CANVAS_WIDTH,
      height: POSTER_CANVAS_HEIGHT,
      destWidth: POSTER_EXPORT_WIDTH,
      destHeight: POSTER_EXPORT_HEIGHT,
      success: (response) => {
        resolve(response.tempFilePath)
      },
      fail: (error) => {
        reject(new Error(error.errMsg || '导出分享图失败'))
      }
    })
  })
}

export default function ResultPage() {
  const [result, setResult] = useState<TestResult | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [posterUrl, setPosterUrl] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [imageError, setImageError] = useState('')
  const [showShareSheet, setShowShareSheet] = useState(false)
  const [showPosterCanvas, setShowPosterCanvas] = useState(false)

  useLoad(() => {
    Taro.showShareMenu({
      withShareTicket: true,
      showShareItems: ['shareAppMessage', 'shareTimeline']
    })

    const storedResult = Taro.getStorageSync<TestResult>(getResultStorageKey())
    if (storedResult) {
      setResult(storedResult)
      setImageUrl(Taro.getStorageSync<string>(getImageStorageKey(storedResult.id)) || '')
      loadRandomImage(storedResult)
    }
  })

  useShareAppMessage(() => ({
    title: getShareTitle(result),
    path: getSharePath(result),
    imageUrl: imageUrl || posterUrl || undefined
  }))

  useShareTimeline(() => ({
    title: getShareTitle(result),
    query: getShareQuery(result),
    imageUrl: imageUrl || posterUrl || undefined
  }))

  const restart = () => {
    Taro.redirectTo({ url: '/pages/test/index' })
  }

  const openTimelineMenu = () => {
    Taro.showShareMenu({
      withShareTicket: true,
      showShareItems: ['shareTimeline']
    })
    Taro.showToast({
      title: '点右上角分享到朋友圈',
      icon: 'none'
    })
  }

  const saveMiniProgram = () => {
    Taro.showToast({
      title: '可点右上角添加小程序',
      icon: 'none'
    })
  }

  const openShareSheet = () => {
    Taro.pageScrollTo({
      scrollTop: 0,
      duration: 0,
      complete: () => {
        setShowShareSheet(true)
      }
    })
  }

  const loadRandomImage = async (targetResult = result) => {
    if (!targetResult) return
    setIsGenerating(true)
    setImageError('')
    const response = await fetchRandomTypeImage(targetResult.primary)
    setIsGenerating(false)

    if (response.success && response.imageUrl) {
      setImageUrl(response.imageUrl)
      Taro.setStorageSync(getImageStorageKey(targetResult.id), response.imageUrl)
      return
    }

    setImageError(response.message || '还没有预生成这个人格的卡通图')
  }

  const generateSharePoster = async () => {
    if (!result || isGenerating) return

    setIsGenerating(true)
    setImageError('')
    setShowPosterCanvas(true)

    try {
      await wait(120)

      const extraForPoster = getTypeExtra(result.primary.code)
      const posterFeatures = [
        extraForPoster?.shareLine || `我的 SBTI 是 ${result.primary.code}，${result.primary.name}`,
        extraForPoster?.compliment || result.primary.intro,
        extraForPoster?.socialTip || '31题测出隐藏社交人格，适合发给朋友互相鉴定。'
      ].map((item) => compactText(item, 34))
      const shareCodeResponse = await fetchShareCode(result.primary.code)

      if (!shareCodeResponse.success || !shareCodeResponse.imageUrl) {
        throw new Error(shareCodeResponse.message || '小程序码生成失败')
      }

      const [avatarPath, codePath] = await Promise.all([
        imageUrl ? downloadImage(imageUrl) : Promise.resolve(''),
        downloadImage(shareCodeResponse.imageUrl)
      ])
      const ctx = Taro.createCanvasContext('sharePosterCanvas')
      ctx.scale(POSTER_SCALE, POSTER_SCALE)
      const bg = ctx.createLinearGradient(0, 0, 750, 1200)
      bg.addColorStop(0, '#1a1c2c')
      bg.addColorStop(0.48, '#4a1942')
      bg.addColorStop(1, '#0d2a45')

      ctx.setFillStyle(bg)
      ctx.fillRect(0, 0, 750, 1200)

      ctx.setFillStyle('rgba(236, 72, 153, 0.18)')
      ctx.beginPath()
      ctx.arc(118, 130, 190, 0, 2 * Math.PI)
      ctx.fill()

      ctx.setFillStyle('rgba(59, 130, 246, 0.16)')
      ctx.beginPath()
      ctx.arc(650, 980, 220, 0, 2 * Math.PI)
      ctx.fill()

      ctx.setFillStyle('rgba(255, 255, 255, 0.08)')
      drawRoundRect(ctx, 44, 54, 662, 1088, 36)
      ctx.fill()

      fillText(ctx, '我的 SBTI 人格测试结果', 82, 116, 30, 'rgba(255, 255, 255, 0.78)')

      ctx.setFillStyle('rgba(236, 72, 153, 0.22)')
      drawRoundRect(ctx, 548, 78, 112, 48, 24)
      ctx.fill()
      fillText(ctx, shortCode, 576, 112, 24, '#f9a8d4')

      ctx.setTextAlign('center')
      fillText(ctx, result.primary.code, 375, 218, result.primary.code.length > 5 ? 74 : result.primary.code.length > 4 ? 92 : 122, '#ffffff')
      fillText(ctx, result.primary.name, 375, 282, 40, '#f9a8d4')
      if (avatarPath) {
        ctx.save()
        drawRoundRect(ctx, 245, 316, 260, 260, 48)
        ctx.clip()
        ctx.drawImage(avatarPath, 245, 316, 260, 260)
        ctx.restore()
      } else {
        ctx.setFillStyle('rgba(255, 255, 255, 0.12)')
        drawRoundRect(ctx, 245, 316, 260, 260, 48)
        ctx.fill()
        fillText(ctx, resultEmoji, 375, 484, 120, '#ffffff')
      }
      ctx.setTextAlign('left')
      ctx.setFillStyle('rgba(255, 255, 255, 0.76)')
      ctx.setFontSize(25)
      wrapText(ctx, result.primary.intro, 132, 632, 486, 34, 2)

      ctx.setFillStyle('rgba(0, 0, 0, 0.18)')
      drawRoundRect(ctx, 82, 718, 586, 172, 28)
      ctx.fill()
      fillText(ctx, '我的人格特征', 116, 772, 30, '#f9a8d4')
      ctx.setFillStyle('rgba(255, 255, 255, 0.86)')
      ctx.setFontSize(27)
      posterFeatures.slice(0, 2).forEach((item, index) => {
        wrapText(ctx, `· ${item}`, 116, 820 + index * 44, 510, 34, 1)
      })

      ctx.setFillStyle('rgba(255, 255, 255, 0.09)')
      drawRoundRect(ctx, 82, 918, 276, 106, 24)
      ctx.fill()
      fillText(ctx, '匹配度', 112, 962, 24, 'rgba(255, 255, 255, 0.58)')
      fillText(ctx, `${result.primary.matchPercent}%`, 112, 1004, 36, '#ffffff')

      const posterTopFriend = result.topMatches[1] || result.topMatches[0]
      ctx.setFillStyle('rgba(255, 255, 255, 0.09)')
      drawRoundRect(ctx, 392, 918, 276, 106, 24)
      ctx.fill()
      fillText(ctx, '最像好友', 422, 962, 24, 'rgba(255, 255, 255, 0.58)')
      ctx.setFillStyle('#ffffff')
      ctx.setFontSize(28)
      wrapText(ctx, posterTopFriend ? posterTopFriend.name : '等你来匹配', 422, 1004, 214, 34, 1)

      ctx.setFillStyle('rgba(255, 255, 255, 0.96)')
      drawRoundRect(ctx, 516, 1052, 104, 104, 18)
      ctx.fill()
      ctx.drawImage(codePath, 524, 1060, 88, 88)

      fillText(ctx, '来测测你是什么社交人格', 92, 1084, 28, '#ffffff')
      fillText(ctx, '看看你的 ', 92, 1126, 24, 'rgba(255, 255, 255, 0.76)')
      fillText(ctx, 'SBTI', 196, 1126, 28, '#f9a8d4')
      fillText(ctx, ' 是哪一种？', 260, 1126, 24, 'rgba(255, 255, 255, 0.76)')

      await drawCanvas(ctx)

      const nextPosterUrl = await canvasToTempFilePath('sharePosterCanvas')
      setPosterUrl(nextPosterUrl)
      setShowShareSheet(false)
      await wait(80)

      await Taro.previewImage({
        current: nextPosterUrl,
        urls: [nextPosterUrl]
      })
      Taro.showToast({
        title: '分享图已生成',
        icon: 'success'
      })
    } catch (error) {
      setImageError(error instanceof Error ? error.message : '生成分享图失败')
    } finally {
      setShowPosterCanvas(false)
      setIsGenerating(false)
    }
  }

  if (!result) {
    return (
      <View className='result-page empty'>
        <Text className='empty-title'>还没有测试结果</Text>
        <Button className='primary-button' onClick={restart}>
          开始测试
        </Button>
      </View>
    )
  }

  const extra = getTypeExtra(result.primary.code)
  const resultEmoji = getResultEmoji(result.primary.code)
  const shortCode = getShortCode(result.primary.code)
  const resultCodeSize = result.primary.code.length > 5 ? '82rpx' : result.primary.code.length > 4 ? '98rpx' : '126rpx'
  const shareCodeSize = result.primary.code.length > 5 ? '58rpx' : result.primary.code.length > 4 ? '72rpx' : '92rpx'
  const keywords = [`#${result.primary.name}`, '#最顺眼和利', '#气氛流动护', '#和平均大使']
  const detailBullets = pickSentences(result.primary.description, 1, 4)
  const weaknessBullets = pickSentences(result.primary.description, 5, 2)
  const shareFeatureLines = [
    extra?.shareLine || `我的 SBTI 是 ${result.primary.code}，${result.primary.name}`,
    extra?.compliment || result.primary.intro,
    extra?.socialTip || detailBullets[0] || '31题测出隐藏社交人格，适合发给朋友互相鉴定。'
  ].map((item) => compactText(item, 42))
  const topFriend = result.topMatches[1] || result.topMatches[0]
  const topFriendText = topFriend ? `${topFriend.name} ${topFriend.matchPercent}%` : '等你来匹配'

  return (
    <View className='result-page'>
      {showPosterCanvas && (
        <Canvas
          canvasId='sharePosterCanvas'
          className='poster-canvas'
          style={{ width: `${POSTER_CANVAS_WIDTH}px`, height: `${POSTER_CANVAS_HEIGHT}px` }}
        />
      )}
      <View className='result-card'>
        <View className='card-topline'>
          <Text className='label'>🔖 SBTI 青年社交档案</Text>
        </View>

        <View className='result-hero-showcase'>
          <Text className='result-code-display' style={{ fontSize: resultCodeSize }}>
            {result.primary.code}
          </Text>
          <Text className='result-name'>{result.primary.name}</Text>
          <View className='result-visual-focus'>
            {imageUrl ? (
              <Image className='result-avatar' src={imageUrl} mode='aspectFill' />
            ) : (
              <Text className='result-emoji'>{resultEmoji}</Text>
            )}
          </View>
          <Text className='result-subtitle'>{result.primary.intro}</Text>
        </View>

        <View className='keyword-list'>
          {keywords.map((tag) => (
            <Text className='keyword' key={tag}>
              {tag}
            </Text>
          ))}
        </View>

        <View className='analysis-panel'>
          <Text className='panel-title'>◎ 核心画像剖析</Text>
          <Text className='panel-text'>{extra?.compliment || result.primary.description}</Text>
        </View>

        <View className='detail-section'>
          <Text className='section-heading'>♡ 典型行为细节</Text>
          {(detailBullets.length ? detailBullets : [result.primary.description]).map((item) => (
            <Text className='bullet' key={item}>
              · {item}
            </Text>
          ))}
        </View>

        <View className='detail-section'>
          <Text className='section-heading'>ⓘ 潜藏人格弱点（刺痛点）</Text>
          {(weaknessBullets.length ? weaknessBullets : [extra?.socialTip || '你很容易把自己的节奏藏起来，偶尔也需要被认真看见。']).map((item) => (
            <Text className='bullet' key={item}>
              · {item}
            </Text>
          ))}
        </View>

        <View className='top-match-section'>
          <View className='top-title-row'>
            <Text className='section-heading'>🎯 最雷神仙死党 TOP 5</Text>
            <Text className='match-total'>匹配契合度</Text>
          </View>
          <View className='match-grid'>
            {result.topMatches.slice(0, 5).map((item) => (
              <View className='match-card' key={item.code}>
                <Text className='match-name'>{item.name}</Text>
                <Text className='match-percent'>{item.matchPercent}%</Text>
              </View>
            ))}
          </View>
        </View>

        <Text className='result-footer-cta'>
          来测测你是什么社交人格，看看你的 <Text className='result-footer-code'>SBTI</Text> 是哪一种？
        </Text>

        {imageError && <Text className='image-error'>{imageError}</Text>}
      </View>

      <View className='actions'>
        <Button className='share-button' onClick={openShareSheet}>
          ⛓ 分享匹配档案
        </Button>
        <Button className='primary-button' onClick={restart}>
          ↻ 重新测试一次
        </Button>
      </View>

      {showShareSheet && (
        <View className='share-mask' catchMove onClick={() => setShowShareSheet(false)}>
          <View className='share-sheet' onClick={(event) => event.stopPropagation()}>
            <View className='share-body'>
              <View className='share-preview'>
                <View className='share-card-topline'>
                  <Text className='share-kicker'>我的 SBTI 人格测试结果</Text>
                  <Text className='share-code'>{shortCode}</Text>
                </View>

                <View className='share-hero'>
                  <Text className='share-code-big' style={{ fontSize: shareCodeSize }}>
                    {result.primary.code}
                  </Text>
                  <Text className='share-title'>{result.primary.name}</Text>
                  <View className='share-visual-focus'>
                    {imageUrl ? (
                      <Image className='share-avatar' src={imageUrl} mode='aspectFill' />
                    ) : (
                      <Text className='share-emoji'>{resultEmoji}</Text>
                    )}
                  </View>
                  <Text className='share-desc'>{extra?.shareLine || result.primary.intro}</Text>
                </View>

                <View className='share-stats'>
                  <View className='share-stat-item'>
                    <Text className='share-stat-label'>匹配度</Text>
                    <Text className='share-stat-value'>{result.primary.matchPercent}%</Text>
                  </View>
                  <View className='share-stat-item'>
                    <Text className='share-stat-label'>最像好友</Text>
                    <Text className='share-stat-value'>{topFriendText}</Text>
                  </View>
                </View>

                <View className='share-feature-panel'>
                  <Text className='share-section-title'>我的人格特征</Text>
                  {shareFeatureLines.slice(0, 2).map((item) => (
                    <Text className='share-feature-line' key={item}>
                      · {item}
                    </Text>
                  ))}
                </View>

                <Text className='share-cta'>
                  来测测你是什么社交人格，看看你的 <Text className='share-cta-code'>SBTI</Text> 是哪一种？
                </Text>
              </View>
            </View>

            <View className='share-footer'>
              <View className='share-options'>
                <Button className='share-option' openType='share' onClick={() => setShowShareSheet(false)}>
                  <Text className='share-icon pink'>↗</Text>
                  <Text className='share-option-text'>发送给朋友</Text>
                </Button>
                <Button className='share-option' onClick={openTimelineMenu}>
                  <Text className='share-icon purple'>◎</Text>
                  <Text className='share-option-text'>分享到朋友圈</Text>
                </Button>
                <Button className='share-option' loading={isGenerating} onClick={generateSharePoster}>
                  <Text className='share-icon blue'>⌁</Text>
                  <Text className='share-option-text'>生成分享图</Text>
                </Button>
                <Button className='share-option' onClick={saveMiniProgram}>
                  <Text className='share-icon amber'>▱</Text>
                  <Text className='share-option-text'>添加我的小程序</Text>
                </Button>
              </View>

              <Button className='cancel-button' onClick={() => setShowShareSheet(false)}>
                取消
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
