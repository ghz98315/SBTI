import { Button, Image, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useEffect, useMemo, useState } from 'react'
import { fetchRandomTypeImage } from '@/services/image'
import { fetchTestHistory } from '@/services/history'
import type { TestResult, TypeMatch } from '@/types'
import { sbtiTypes } from '@/utils/data'
import './index.scss'

type FilterType = 'all' | 'self' | 'social' | 'sexual'

const filters: Array<{ id: FilterType; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'self', label: '自保' },
  { id: 'social', label: '社交' },
  { id: 'sexual', label: '性力' }
]

const emojis = ['🐦', '🦢', '🦅', '🐨', '🦋', '🦊', '🐼', '🐯', '🐳', '🦜', '🐶', '🐕‍🦺']

const BASE_TOTAL_TESTS = 1888
const BASE_TYPE_COUNTS = [
  56, 39, 25, 70, 94, 45, 122, 162, 73,
  49, 66, 83, 56, 39, 25, 70, 94, 45,
  122, 162, 73, 49, 66, 83, 56, 39, 25
]

function getBaseCount(index: number) {
  return BASE_TYPE_COUNTS[index] || 0
}

function getFilterIndex(filter: FilterType) {
  if (filter === 'self') return 0
  if (filter === 'social') return 1
  if (filter === 'sexual') return 2
  return -1
}

function getInstinctCode(index: number) {
  return ['1SP', '1SO', '1SX', '2SP', '2SO', '2SX'][index % 6]
}

export default function RankingPage() {
  const [activeFilter, setActiveFilter] = useState<FilterType>('all')
  const [typeImages, setTypeImages] = useState<Record<string, string>>({})
  const [history, setHistory] = useState<TestResult[]>([])

  const historyCountMap = useMemo(() => {
    return history.reduce<Record<string, number>>((map, item) => {
      map[item.primary.code] = (map[item.primary.code] || 0) + 1
      return map
    }, {})
  }, [history])

  const getTypeCount = (code: string) => {
    const index = sbtiTypes.findIndex((item) => item.code === code)
    return getBaseCount(index) + (historyCountMap[code] || 0)
  }

  const visibleTypes = useMemo(() => {
    const filterIndex = getFilterIndex(activeFilter)
    const filteredTypes = filterIndex < 0 ? sbtiTypes : sbtiTypes.filter((_, index) => index % 3 === filterIndex)
    return [...filteredTypes].sort((a, b) => getTypeCount(b.code) - getTypeCount(a.code))
  }, [activeFilter, historyCountMap])

  const totalTests = useMemo(() => {
    return BASE_TOTAL_TESTS + history.length
  }, [history.length])

  const loadHistory = async () => {
    const data = await fetchTestHistory()
    setHistory(data)
  }

  const openDetail = (item: (typeof sbtiTypes)[number]) => {
    Taro.navigateTo({
      url: `/pages/type-detail/index?code=${encodeURIComponent(item.code)}`
    })
  }

  useDidShow(() => {
    loadHistory()
  })

  useEffect(() => {
    let disposed = false

    const loadImages = async () => {
      await Promise.all(
        sbtiTypes.map(async (item) => {
          const typeForImage: TypeMatch = {
            code: item.code,
            name: item.cn,
            intro: item.intro,
            description: item.desc,
            score: 0,
            matchPercent: 0
          }
          const response = await fetchRandomTypeImage(typeForImage)

          if (!disposed && response.success && response.imageUrl) {
            setTypeImages((current) => ({
              ...current,
              [item.code]: response.imageUrl || ''
            }))
          }
        })
      )
    }

    loadImages()

    return () => {
      disposed = true
    }
  }, [])

  return (
    <View className='ranking-page'>
      <View className='stats-panel'>
        <View className='stat-box'>
          <Text className='stat-label'>累计测试人数</Text>
          <Text className='stat-value'>{totalTests.toLocaleString()}+</Text>
        </View>
        <View className='stat-box'>
          <Text className='stat-label'>人格类型</Text>
          <Text className='stat-value'>{sbtiTypes.length} 种</Text>
        </View>
      </View>

      <View className='segment-control'>
        {filters.map((item) => (
          <Button
            key={item.id}
            className={`segment-button ${activeFilter === item.id ? 'is-active' : ''}`}
            onClick={() => setActiveFilter(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </View>

      <Text className='tip-text'>
        点击下方任何卡片，可查看深度解析。
      </Text>

      <View className='type-list'>
        {visibleTypes.map((item, index) => {
          const originalIndex = sbtiTypes.findIndex((target) => target.code === item.code)
          const safeIndex = originalIndex >= 0 ? originalIndex : index

          return (
            <Button
              className='type-card'
              key={item.code}
              onClick={() => openDetail(item)}
            >
              <View className='emoji-box'>
                {typeImages[item.code] ? (
                  <Image className='type-image' src={typeImages[item.code]} mode='aspectFill' />
                ) : (
                  <Text className='emoji'>{emojis[safeIndex % emojis.length]}</Text>
                )}
              </View>

              <View className='type-main'>
                <View className='name-row'>
                  <Text className='name'>{item.cn}</Text>
                  <Text className='code-badge'>{getInstinctCode(safeIndex)}</Text>
                </View>
                <Text className='subtitle'>
                  {item.cn}人格 ({item.code.toUpperCase()})
                </Text>
              </View>

              <View className='count-box'>
                <Text className='count-label'>累计匹配数</Text>
                <Text className='count-value'>{getTypeCount(item.code)} 人</Text>
                <View className='detail-entry'>
                  查看解析
                </View>
              </View>
            </Button>
          )
        })}
      </View>
    </View>
  )
}
