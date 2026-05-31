import { Button, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useMemo, useState } from 'react'
import { fetchTestHistory } from '@/services/history'
import type { TestResult } from '@/types'
import { getHistoryStorageKey } from '@/utils/scoring'
import './index.scss'

function formatDate(value: string) {
  const date = new Date(value)
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')
  const second = `${date.getSeconds()}`.padStart(2, '0')
  return `${date.getFullYear()}/${month}/${day} ${hour}:${minute}:${second}`
}

function getResultEmoji(code: string) {
  const emojis = ['🐕', '🐼', '🦊', '🦋', '🦢', '🐯', '🐳', '🦜']
  const seed = code.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return emojis[seed % emojis.length]
}

export default function ProfilePage() {
  const [history, setHistory] = useState<TestResult[]>([])

  const recentResult = useMemo(() => {
    return history[0]?.primary.name || '暂无测算结果'
  }, [history])

  const recentCode = useMemo(() => {
    return history[0]?.primary.code || '--'
  }, [history])

  const visibleHistory = useMemo(() => {
    return history.slice(0, 3)
  }, [history])

  const loadHistory = async () => {
    const data = await fetchTestHistory()
    setHistory(data)
  }

  useDidShow(() => {
    loadHistory()
  })

  const startTest = () => {
    Taro.navigateTo({ url: '/pages/test/index' })
  }

  const deleteRecord = (targetId: string) => {
    const nextHistory = history.filter((item) => item.id !== targetId)
    Taro.setStorageSync(getHistoryStorageKey(), nextHistory)
    setHistory(nextHistory)
  }

  return (
    <View className='profile-page'>
      <View className='user-card'>
        <View className='avatar'>👑</View>
        <View className='user-copy'>
          <View className='user-title-row'>
            <Text className='user-name'>我的人格云档案</Text>
            <Text className='active-badge'>CLOUD ACTIVE</Text>
          </View>
          <Text className='user-id'>每次测试都会自动保存到本机与云端</Text>
        </View>
      </View>

      <View className='stats-grid'>
        <View className='stat-card'>
          <Text className='stat-label'>测验次数</Text>
          <Text className='stat-value'>{history.length} 次</Text>
        </View>
        <View className='stat-card'>
          <Text className='stat-label'>最近人格</Text>
          <Text className='stat-code'>{recentCode}</Text>
          <Text className='stat-name'>{recentResult}</Text>
        </View>
      </View>

      <View className='db-title-row'>
        <Text className='db-title'>最近档案</Text>
        <Text className='db-count'>最多显示 3 条</Text>
      </View>

      {history.length === 0 ? (
        <View className='empty-state'>
          <Text className='empty-title'>还没有人格档案</Text>
          <Text className='empty-copy'>完成一次测试后，这里会生成你的 SBTI 历史记录。</Text>
          <Button className='link-button' onClick={startTest}>
            去测一次 →
          </Button>
        </View>
      ) : (
        <View className='history-list'>
          {visibleHistory.map((item) => (
            <View className='history-card' key={item.id}>
              <Text className='record-emoji'>{getResultEmoji(item.primary.code)}</Text>
              <View className='record-main'>
                <View className='record-title-row'>
                  <Text className='record-name'>{item.primary.name}</Text>
                  <Text className='record-code'>{item.primary.code}</Text>
                </View>
                <Text className='record-time'>{formatDate(item.createdAt)}</Text>
              </View>
              <Button className='delete-button' onClick={() => deleteRecord(item.id)}>
                ⌫
              </Button>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
