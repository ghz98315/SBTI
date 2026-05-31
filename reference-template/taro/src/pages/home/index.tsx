import React from 'react';
import Taro from '@tarojs/taro';
import { View, Text, Button } from '@tarojs/components';
import './index.scss'; // styles configured with Tailwind CSS

export default function Home() {
  const startTest = () => {
    Taro.navigateTo({
      url: '/pages/test/index'
    });
  };

  return (
    <View className="min-h-screen bg-[#12131a] text-white p-5 flex flex-col justify-between">
      {/* Hero Banner */}
      <View className="text-center py-8 flex flex-col items-center rounded-3xl bg-linear-to-br from-[#121422] to-[#1e1f37] border border-slate-800 shadow-xl px-4 relative">
        <View className="px-3 py-1 bg-indigo-500/10 border border-indigo-400/20 text-indigo-400 rounded-full text-[10px] font-bold tracking-wider mb-2">
          🔥 WeChat Trending v2.0
        </View>
        <Text className="text-5xl font-black bg-linear-to-r from-teal-400 to-indigo-500 bg-clip-text text-transparent">
          SBTI
        </Text>
        <Text className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-wide">
          Social Behavior Type Indicator
        </Text>
        <Text className="mt-4 text-[13px] text-zinc-300 px-4 leading-relaxed font-sans text-center">
          MBTI测烦了？来测宇宙级沙雕性格测试！基于九型人格27种深度副型，挖掘你隐藏的社恐、智识隐士还是显眼包基因！
        </Text>
      </View>

      {/* Meta Stats Row */}
      <View className="grid grid-cols-2 gap-3 text-center my-4">
        <View className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col justify-center">
          <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">已测试人数</Text>
          <Text className="text-lg font-black text-amber-400 font-mono mt-0.5">1,208,495+</Text>
        </View>
        <View className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col justify-center">
          <Text className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">数据云服务</Text>
          <Text className="text-[11px] font-bold text-[#07C160] mt-1">微信云开发已连接</Text>
        </View>
      </View>

      {/* Highlights Grid */}
      <View className="bg-[#171a25] border border-slate-800 p-4 rounded-2xl flex flex-col space-y-3.5 shadow-xl">
        <Text className="text-xs font-bold text-slate-400 uppercase tracking-widest pb-1.5 border-b border-slate-800">
          ✨ 27种特定社交副型
        </Text>
        <View className="flex flex-col space-y-2 text-xs text-zinc-300">
          <View className="flex items-center gap-2">
            <Text className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-mono font-bold">sp</Text>
            <Text>自保型：温和吃货、隐形卷王、自闭隐士</Text>
          </View>
          <View className="flex items-center gap-2">
            <Text className="w-5 h-5 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-400 font-mono font-bold">so</Text>
            <Text>社交型：气氛万能胶、舞台显眼包、教父老大</Text>
          </View>
          <View className="flex items-center gap-2">
            <Text className="w-5 h-5 rounded-full bg-pink-500/10 flex items-center justify-center text-pink-400 font-mono font-bold">sx</Text>
            <Text>性力型：带刺玫瑰、勾心高手、绝对极客</Text>
          </View>
        </View>
      </View>

      {/* Button */}
      <Button
        onClick={startTest}
        className="w-full bg-linear-to-r from-emerald-400 to-indigo-500 text-[#0d0f14] font-black py-4.5 rounded-2xl shadow-[0_4px_20px_rgba(7,193,96,0.3)] tracking-widest uppercase transition flex items-center justify-center mt-6"
      >
        开启 SBTI 奇幻漂流
      </Button>

      {/* Footer */}
      <View className="text-center text-[10px] text-zinc-500 pt-6">
        深圳市沙雕人格测评发展联合会 © 2026
      </View>
    </View>
  );
}
