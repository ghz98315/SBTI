import { Button, Image, Text, View } from '@tarojs/components'
import Taro, { useLoad, useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { useState } from 'react'
import { fetchRandomTypeImage, generateTypeImage, getTypeExtra } from '@/services/image'
import { getResultStorageKey } from '@/utils/scoring'
import type { TestResult } from '@/types'
import './index.scss'

function getImageStorageKey(resultId: string) {
  return `sbti_result_image_${resultId}`
}

function getShareTitle(targetResult: TestResult | null) {
  if (!targetResult) return '来测测你的 SBTI 人格'
  return `我测出了 ${targetResult.primary.code} ${targetResult.primary.name}，你是哪一种？`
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

export default function ResultPage() {
  const [result, setResult] = useState<TestResult | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [imageError, setImageError] = useState('')
  const [showShareSheet, setShowShareSheet] = useState(false)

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
    imageUrl: imageUrl || undefined
  }))

  useShareTimeline(() => ({
    title: getShareTitle(result),
    query: getShareQuery(result),
    imageUrl: imageUrl || undefined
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

  const generateImage = async () => {
    if (!result || isGenerating) return

    setIsGenerating(true)
    setImageError('')
    const response = await generateTypeImage(result.primary)
    setIsGenerating(false)

    if (response.success && response.imageUrl) {
      setImageUrl(response.imageUrl)
      Taro.setStorageSync(getImageStorageKey(result.id), response.imageUrl)
      return
    }

    setImageError(response.message || response.code || '图片生成失败')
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
  const keywords = [`#${result.primary.name}`, '#最顺眼和利', '#气氛流动护', '#和平均大使']
  const detailBullets = pickSentences(result.primary.description, 1, 4)
  const weaknessBullets = pickSentences(result.primary.description, 5, 2)

  return (
    <View className='result-page'>
      <View className='result-card'>
        <View className='card-topline'>
          <Text className='label'>🔖 SBTI 青年社交档案</Text>
          <Text className='label right'>微信云开发档案存档</Text>
        </View>

        <View className='avatar-wrap'>
          {imageUrl ? (
            <Image className='result-avatar' src={imageUrl} mode='aspectFill' />
          ) : (
            <Text className='result-emoji'>{resultEmoji}</Text>
          )}
          <View className='code-pill'>
            <Text>人格代号：{shortCode}</Text>
          </View>
        </View>

        <Text className='result-name'>{result.primary.name}</Text>
        <Text className='result-subtitle'>{result.primary.intro}</Text>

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

        {imageError && <Text className='image-error'>{imageError}</Text>}
      </View>

      <View className='actions'>
        <Button className='share-button' onClick={() => setShowShareSheet(true)}>
          ⛓ 分享匹配档案
        </Button>
        <Button className='primary-button' onClick={restart}>
          ↻ 重新测试一次
        </Button>
      </View>

      {showShareSheet && (
        <View className='share-mask' onClick={() => setShowShareSheet(false)}>
          <View className='share-sheet' onClick={(event) => event.stopPropagation()}>
            <View className='share-preview'>
              {imageUrl ? (
                <Image className='share-avatar' src={imageUrl} mode='aspectFill' />
              ) : (
                <Text className='share-emoji'>{resultEmoji}</Text>
              )}
              <View className='share-copy'>
                <Text className='share-title'>
                  {result.primary.name}
                  <Text className='share-code'>{shortCode}</Text>
                </Text>
                <Text className='share-desc'>已经过SBTI心理大师系统校准，朋友圈疯传中！</Text>
              </View>
            </View>

            <View className='share-options'>
              <Button className='share-option' openType='share' onClick={() => setShowShareSheet(false)}>
                <Text className='share-icon pink'>↗</Text>
                <Text className='share-option-text'>发送给朋友</Text>
              </Button>
              <Button className='share-option' onClick={openTimelineMenu}>
                <Text className='share-icon purple'>◎</Text>
                <Text className='share-option-text'>分享到朋友圈</Text>
              </Button>
              <Button className='share-option' loading={isGenerating} onClick={generateImage}>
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
      )}
    </View>
  )
}
