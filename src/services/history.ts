import Taro from '@tarojs/taro'
import { getHistoryStorageKey } from '@/utils/scoring'
import type { TestResult } from '@/types'

type CloudApi = typeof Taro & {
  cloud?: {
    callFunction: (options: { name: string; data?: Record<string, unknown> }) => Promise<{
      result?: unknown
    }>
  }
}

function getLocalHistory(): TestResult[] {
  return Taro.getStorageSync<TestResult[]>(getHistoryStorageKey()) || []
}

function setLocalHistory(history: TestResult[]) {
  Taro.setStorageSync(getHistoryStorageKey(), history)
}

export async function saveTestHistory(result: TestResult) {
  const history = [result, ...getLocalHistory().filter((item) => item.id !== result.id)].slice(0, 50)
  setLocalHistory(history)

  const cloud = (Taro as CloudApi).cloud
  if (!cloud) return

  try {
    await cloud.callFunction({
      name: 'saveTestHistory',
      data: { result }
    })
  } catch (error) {
    console.info('saveTestHistory cloud fallback:', error)
  }
}

export async function fetchTestHistory(): Promise<TestResult[]> {
  const localHistory = getLocalHistory()
  const cloud = (Taro as CloudApi).cloud
  if (!cloud) return localHistory

  try {
    const response = await cloud.callFunction({
      name: 'getTestHistory'
    })
    const result = response.result as { history?: TestResult[] } | undefined
    return Array.isArray(result?.history) ? result.history : localHistory
  } catch (error) {
    console.info('getTestHistory cloud fallback:', error)
    return localHistory
  }
}

export function clearLocalHistory() {
  Taro.removeStorageSync(getHistoryStorageKey())
}
