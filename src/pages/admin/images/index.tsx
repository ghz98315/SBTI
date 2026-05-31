import { Button, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useMemo, useState } from 'react'
import imageStylesData from '@/data/imageStyles.json'
import { sbtiTypes } from '@/utils/data'
import { buildTypeImagePrompt } from '@/services/image'
import type { TypeMatch } from '@/types'
import './index.scss'

const batchSize = 4
const imageStyles = imageStylesData as Array<{ id: string; name: string; prompt: string }>

function toTypeMatch(type: (typeof sbtiTypes)[number]): TypeMatch {
  return {
    code: type.code,
    name: type.cn,
    intro: type.intro,
    description: type.desc,
    score: 0,
    matchPercent: 100
  }
}

export default function AdminImagesPage() {
  const [cursor, setCursor] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [logs, setLogs] = useState<string[]>([])

  const tasks = useMemo(
    () =>
      sbtiTypes.flatMap((type) =>
        imageStyles.map((style) => ({
          type,
          style
        }))
      ),
    []
  )

  const appendLog = (message: string) => {
    setLogs((items) => [message, ...items].slice(0, 80))
  }

  const runNextBatch = async () => {
    if (isRunning) return
    setIsRunning(true)

    const currentTasks = tasks.slice(cursor, cursor + batchSize)
    try {
      for (const task of currentTasks) {
        const typeMatch = toTypeMatch(task.type)
        appendLog(`${task.type.code}/${task.style.id} 开始生成`)
        const response = await Taro.cloud.callFunction({
          name: 'generateImage',
          data: {
            typeCode: task.type.code,
            style: task.style.id,
            prompt: buildTypeImagePrompt(typeMatch, task.style.id),
            cache: true
          }
        })
        const result = response.result as { success?: boolean; code?: string; message?: string; cached?: boolean }
        appendLog(
          `${task.type.code}/${task.style.id} ${result.success ? (result.cached ? '已缓存' : '已生成') : result.code || result.message || '失败'}`
        )
      }
      setCursor((value) => Math.min(value + currentTasks.length, tasks.length))
    } catch (error) {
      appendLog(error instanceof Error ? error.message : '云函数调用失败')
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <View className='admin-page'>
      <Text className='title'>人格图预生成</Text>
      <Text className='summary'>
        {cursor}/{tasks.length}，每批 {batchSize} 张
      </Text>
      <Button className='primary-button' loading={isRunning} onClick={runNextBatch}>
        {isRunning ? '生成中' : cursor >= tasks.length ? '已完成' : '生成下一批'}
      </Button>
      <ScrollView className='log-list' scrollY>
        {logs.map((item, index) => (
          <Text className='log-item' key={`${item}-${index}`}>
            {item}
          </Text>
        ))}
      </ScrollView>
    </View>
  )
}
