import React, { useState, useEffect } from 'react';
import Taro, { useRouter } from '@tarojs/taro';
import { View, Text, Button } from '@tarojs/components';
import { PERSONALITY_TYPES } from '../../data/sbtiData';
import './index.scss';

export default function Result() {
  const router = useRouter();
  const code = router.params.code || '3so'; // default fallback
  const result = PERSONALITY_TYPES[code] || PERSONALITY_TYPES['3so'];
  const [showShare, setShowShare] = useState(false);

  // Set WeChat native share config on page load
  useEffect(() => {
    Taro.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  }, []);

  const shareToFriends = () => {
    setShowShare(true);
  };

  const reTest = () => {
    Taro.redirectTo({ url: '/pages/test/index' });
  };

  const goHome = () => {
    Taro.switchTab({ url: '/pages/home/index' });
  };

  return (
    <View className="min-h-screen bg-[#12131a] text-white p-5 flex flex-col justify-between">
      {/* Result Card Canvas area */}
      <View className="bg-linear-to-br from-[#1c1e2d] to-[#12131c] border border-slate-800 rounded-3xl p-5 shadow-2xl relative overflow-hidden flex flex-col space-y-4">
        
        {/* Banner Headers */}
        <View className="flex justify-between items-center text-[10px] text-zinc-500 border-b border-zinc-900/60 pb-2">
          <Text>🏷️ SBTI 宇宙社交测评卡</Text>
          <Text>微信云开发加密存档</Text>
        </View>

        {/* Character Title */}
        <View className="text-center py-2 flex flex-col items-center">
          <Text className="text-6xl mb-2">{result.emoji}</Text>
          <View className="px-3 py-0.5 bg-amber-500/10 border border-amber-400/20 text-amber-300 rounded-full text-[10px] font-bold tracking-widest uppercase inline-block font-mono">
            人格代号: {result.code}
          </View>
          <Text className="text-2xl font-black text-slate-100 tracking-tight mt-3">{result.name}</Text>
          <Text className="text-xs text-zinc-400 font-medium italic mt-1">{result.subtitle}</Text>
        </View>

        {/* Tags */}
        <View className="flex flex-wrap gap-1.5 justify-center py-1">
          {result.keywords.map((kw, idx) => (
            <Text 
              key={idx} 
              className="text-xs px-2.5 py-1 bg-[#07C160]/10 border border-[#07C160]/20 text-emerald-400 rounded-full font-semibold"
            >
              #{kw}
            </Text>
          ))}
        </View>

        {/* 画像说明 */}
        <View className="bg-black/30 border border-zinc-900 rounded-2xl p-4">
          <Text className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">🧭 宿命画像剖析</Text>
          <Text className="text-xs leading-relaxed text-slate-300">{result.summary}</Text>
        </View>

        {/* Behaviours list details */}
        <View className="space-y-3">
          <View className="space-y-1">
            <Text className="text-xs font-semibold text-teal-400 block font-sans">✓ 典型行动细节</Text>
            <View className="text-[11px] text-zinc-400 space-y-1 pl-2">
              {result.details.map((dt, idx) => (
                <Text key={idx} className="block">• {dt}</Text>
              ))}
            </View>
          </View>

          <View className="space-y-1">
            <Text className="text-xs font-semibold text-rose-400 block font-sans">⚠ 潜藏人格弱点（刺痛点）</Text>
            <View className="text-[11px] text-zinc-400 space-y-1 pl-2">
              {result.potentialProblems.map((p, idx) => (
                <Text key={idx} className="block text-zinc-400">• {p}</Text>
              ))}
            </View>
          </View>
        </View>

        {/* Compatibility TOP 5 */}
        <View className="pt-2 border-t border-zinc-900">
          <Text className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest block mb-2">🎯 最配神仙死党 TOP 5</Text>
          <View className="grid grid-cols-5 gap-1.5">
            {result.top5Matches.map((m, idx) => (
              <View key={idx} className="bg-zinc-900 border border-zinc-800 rounded-lg p-1 text-center flex flex-col justify-between h-12">
                <Text className="text-[10px] font-black text-slate-100 truncate block">{m.name}</Text>
                <Text className="text-[10px] font-mono font-bold text-[#07C160]">{m.score}%</Text>
              </View>
            ))}
          </View>
        </View>

      </View>

      {/* Buttons */}
      <View className="flex flex-col gap-3 mt-6">
        <Button
          openType="share"
          onClick={shareToFriends}
          className="w-full bg-[#07C160] text-black font-black py-4.5 rounded-2xl tracking-widest text-center shadow-lg"
        >
          📤 呼叫微信死党匹配
        </Button>
        <View className="grid grid-cols-2 gap-3">
          <Button
            onClick={reTest}
            className="bg-zinc-900 border border-slate-800 text-slate-200 font-bold py-3.5 rounded-2xl text-xs text-center"
          >
            🔄 再测一次
          </Button>
          <Button
            onClick={goHome}
            className="bg-zinc-900 border border-slate-800 text-slate-200 font-bold py-3.5 rounded-2xl text-xs text-center"
          >
            🏠 返回首页
          </Button>
        </View>
      </View>
    </View>
  );
}
