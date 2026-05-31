/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import WeChatSimulator from './components/WeChatSimulator';

export default function App() {
  const [theme, setTheme] = useState<'frosted' | 'wechat' | 'cyberpink' | 'sakura'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('sbti_user_theme') as any) || 'frosted';
    }
    return 'frosted';
  });

  useEffect(() => {
    localStorage.setItem('sbti_user_theme', theme);
  }, [theme]);

  // Map theme to App background gradients
  const getAppBg = () => {
    switch (theme) {
      case 'wechat':
        return 'from-[#09170e] via-[#10141a] to-[#071314]';
      case 'cyberpink':
        return 'from-[#06030b] via-[#130315] to-[#040c16]';
      case 'sakura':
        return 'from-[#2a0e14] via-[#35151b] to-[#140b15]';
      case 'frosted':
      default:
        return 'from-[#1a1c2c] via-[#4a1942] to-[#0d2a45]';
    }
  };

  return (
    <div className={`w-full min-h-screen bg-gradient-to-br ${getAppBg()} transition-all duration-1000`}>
      <WeChatSimulator theme={theme} setTheme={setTheme} />
    </div>
  );
}

