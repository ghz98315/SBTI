import { Button, Image, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { useEffect, useMemo, useState } from 'react'
import { fetchRandomTypeImage, getTypeExtra } from '@/services/image'
import type { TypeMatch } from '@/types'
import { sbtiTypes, typeMap } from '@/utils/data'
import './index.scss'

function getFallbackType() {
  return sbtiTypes[0]
}

function toTypeMatch(type: (typeof sbtiTypes)[number]): TypeMatch {
  return {
    code: type.code,
    name: type.cn,
    intro: type.intro,
    description: type.desc,
    score: 0,
    matchPercent: 0
  }
}

function splitParagraphs(text: string) {
  return text
    .split(/(?<=。|！|？|!|\?)/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export default function TypeDetailPage() {
  const router = useRouter()
  const [imageUrl, setImageUrl] = useState('')

  const type = useMemo(() => {
    const rawCode = String(router.params?.code || '')
    const code = decodeURIComponent(rawCode)
    return typeMap[code] || getFallbackType()
  }, [router.params?.code])

  const extra = getTypeExtra(type.code)
  const paragraphs = useMemo(() => splitParagraphs(type.desc), [type.desc])

  useEffect(() => {
    let disposed = false

    const loadImage = async () => {
      const response = await fetchRandomTypeImage(toTypeMatch(type))
      if (!disposed && response.success && response.imageUrl) {
        setImageUrl(response.imageUrl)
      }
    }

    loadImage()

    return () => {
      disposed = true
    }
  }, [type])

  const goBack = () => {
    Taro.navigateBack({
      fail: () => {
        Taro.switchTab({ url: '/pages/ranking/index' })
      }
    })
  }

  const startTest = () => {
    Taro.navigateTo({ url: '/pages/test/index' })
  }

  return (
    <View className='type-detail-page'>
      <View className='detail-hero'>
        <Text className='hero-kicker'>SBTI 深度解析</Text>
        <Text className='hero-code'>{type.code}</Text>
        <Text className='hero-name'>{type.cn}</Text>
        <Text className='hero-intro'>{type.intro}</Text>

        <View className='hero-image-wrap'>
          {imageUrl ? (
            <Image className='hero-image' src={imageUrl} mode='aspectFill' />
          ) : (
            <Text className='hero-placeholder'>{type.code.slice(0, 2).toUpperCase()}</Text>
          )}
        </View>
      </View>

      <View className='quick-grid'>
        <View className='quick-card'>
          <Text className='quick-label'>高光特征</Text>
          <Text className='quick-value'>{extra?.compliment || type.intro}</Text>
        </View>
        <View className='quick-card'>
          <Text className='quick-label'>社交提示</Text>
          <Text className='quick-value'>{extra?.socialTip || '把这张卡发给朋友，让他们看看准不准。'}</Text>
        </View>
      </View>

      <View className='analysis-panel'>
        <Text className='panel-title'>人格说明</Text>
        {paragraphs.map((paragraph, index) => (
          <Text className='analysis-copy' key={`${type.code}-${index}`}>
            {paragraph}
          </Text>
        ))}
      </View>

      <View className='action-row'>
        <Button className='ghost-button' onClick={goBack}>
          返回榜单
        </Button>
        <Button className='primary-button' onClick={startTest}>
          我也测测
        </Button>
      </View>
    </View>
  )
}
