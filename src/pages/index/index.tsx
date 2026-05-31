import { Button, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import './index.scss'

export default function HomePage() {
  const startTest = () => {
    Taro.navigateTo({ url: '/pages/test/index' })
  }

  return (
    <View className='home-page'>
      <View className='hero'>
        <View className='trend-badge'>♪ WECHAT TRENDING V2.0</View>
        <Text className='hero-title'>SBTI</Text>
        <Text className='hero-subtitle'>Social Behavior Type Indicator</Text>
        <Text className='hero-hot'>MBTI测烦了？</Text>
        <Text className='hero-copy'>31题测出你的隐藏人格宇宙，看看你是哪一种神仙状态。</Text>

        <View className='metric-row'>
          <View className='metric-item'>
            <Text className='metric-value'>31</Text>
            <Text className='metric-label'>题</Text>
          </View>
          <View className='metric-item'>
            <Text className='metric-value'>27</Text>
            <Text className='metric-label'>人格</Text>
          </View>
          <View className='metric-item'>
            <Text className='metric-value'>2</Text>
            <Text className='metric-label'>分钟</Text>
          </View>
        </View>

        <Button className='primary-button' onClick={startTest}>
          开始测试 →
        </Button>
      </View>

      <Text className='footer-note'>娱乐测试，仅供快乐参考</Text>
    </View>
  )
}
