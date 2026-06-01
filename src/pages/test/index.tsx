import { Button, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useEffect, useMemo, useRef, useState } from 'react'
import { saveTestHistory } from '@/services/history'
import { questions } from '@/utils/data'
import { calculateResult, getResultStorageKey } from '@/utils/scoring'
import './index.scss'

export default function TestPage() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [isTransitioning, setIsTransitioning] = useState(false)
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentQuestion = questions[currentIndex]
  const selectedAnswer = answers[currentQuestion.id]
  const progressText = `进度：${currentIndex + 1} / ${questions.length}`
  const progressPercent = `${((currentIndex + 1) / questions.length) * 100}%`

  const canGoPrevious = useMemo(() => currentIndex > 0, [currentIndex])

  useEffect(() => {
    Taro.setNavigationBarTitle({
      title: `测验进度 (${currentIndex + 1}/${questions.length})`
    })
  }, [currentIndex])

  useEffect(() => {
    return () => {
      if (transitionTimer.current) {
        clearTimeout(transitionTimer.current)
      }
    }
  }, [])

  const handleSelect = (optionId: string) => {
    if (isTransitioning) return

    const nextAnswers = {
      ...answers,
      [currentQuestion.id]: optionId
    }
    setAnswers(nextAnswers)
    setIsTransitioning(true)

    if (currentIndex < questions.length - 1) {
      transitionTimer.current = setTimeout(() => {
        setCurrentIndex((index) => index + 1)
        setIsTransitioning(false)
      }, 240)
      return
    }

    transitionTimer.current = setTimeout(async () => {
      const result = calculateResult(nextAnswers)
      Taro.setStorageSync(getResultStorageKey(), result)
      await saveTestHistory(result)
      Taro.redirectTo({ url: `/pages/result/index?id=${result.id}` })
    }, 240)
  }

  const goPrevious = () => {
    if (!canGoPrevious || isTransitioning) return
    setCurrentIndex((index) => index - 1)
  }

  const goHome = () => {
    if (isTransitioning) return
    Taro.switchTab({ url: '/pages/index/index' })
  }

  return (
    <View className='test-page'>
      <View className='progress-header'>
        <View className='progress-meta'>
          <Text className='progress-count'>{progressText}</Text>
          <Text className='progress-tip'>答题即刻切页 ✨</Text>
        </View>
        <View className='progress-track'>
          <View className='progress-fill' style={{ width: progressPercent }} />
        </View>
      </View>

      <View
        key={currentQuestion.id}
        className={`question-card ${isTransitioning ? 'is-leaving' : ''}`}
      >
        <View className='question-block'>
          <Text className='question-title'>{currentQuestion.text}</Text>
        </View>

        <View className='options'>
          {currentQuestion.options.map((option) => (
            <Button
              key={option.id}
              className={`option-button ${selectedAnswer === option.id ? 'is-selected' : ''}`}
              disabled={isTransitioning}
              onClick={() => handleSelect(option.id)}
            >
              <Text className='option-id'>{option.id}</Text>
              <Text className='option-text'>{option.text}</Text>
            </Button>
          ))}
        </View>
      </View>

      {canGoPrevious && (
        <View className='footer-actions'>
          <Button className='secondary-button' onClick={goHome}>
            返回首页
          </Button>
          <Button className='secondary-button' onClick={goPrevious}>
            上一题
          </Button>
        </View>
      )}
    </View>
  )
}
