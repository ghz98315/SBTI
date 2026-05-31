import { PropsWithChildren, useEffect } from 'react'
import Taro from '@tarojs/taro'
import './app.scss'

function App({ children }: PropsWithChildren) {
  useEffect(() => {
    const taroWithCloud = Taro as typeof Taro & {
      cloud?: { init: (options: Record<string, unknown>) => void }
    }

    if (process.env.TARO_ENV === 'weapp' && taroWithCloud.cloud) {
      taroWithCloud.cloud.init({
        env: 'cloudbase-d9gxb9wig7dcdb4fe',
        traceUser: true
      })
    }
  }, [])

  return children
}

export default App
