import { Button, Image, Text, View } from '@tarojs/components'
import { useEffect, useMemo, useState } from 'react'
import { fetchRandomTypeImage } from '@/services/image'
import type { TypeMatch } from '@/types'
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

function getCount(index: number) {
  const counts = [142, 98, 64, 178, 240, 115, 310, 412, 185, 125, 167, 210]
  return counts[index % counts.length]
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

  const visibleTypes = useMemo(() => {
    const filterIndex = getFilterIndex(activeFilter)
    if (filterIndex < 0) return sbtiTypes
    return sbtiTypes.filter((_, index) => index % 3 === filterIndex)
  }, [activeFilter])

  const totalTests = useMemo(() => {
    return sbtiTypes.reduce((total, _, index) => total + getCount(index), 0)
  }, [])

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
        点击下方任何卡片，可直接调用 <Text className='tip-highlight'>云函数</Text> 从云数据库拉取深度解析。
      </Text>

      <View className='type-list'>
        {visibleTypes.map((item, index) => {
          const originalIndex = sbtiTypes.findIndex((target) => target.code === item.code)
          const safeIndex = originalIndex >= 0 ? originalIndex : index

          return (
            <View className='type-card' key={item.code}>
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
                <Text className='count-value'>{getCount(safeIndex)} 人</Text>
              </View>
            </View>
          )
        })}
      </View>
    </View>
  )
}
