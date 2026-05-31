import React, { useState } from 'react';
import Taro, { useDidShow } from '@tarojs/taro';
import { View, Text, Button, ScrollView } from '@tarojs/components';
import { PERSONALITY_TYPES } from '../../data/sbtiData';
import './index.scss';

export default function Leaderboard() {
  const [filter, setFilter] = useState<'all' | 'sp' | 'so' | 'sx'>('all');
  const [stats, setStats] = useState<any>(null);

  useDidShow(() => {
    fetchStats();
  });

  const fetchStats = async () => {
    try {
      const res = await Taro.cloud.callFunction({ name: 'getLeaderboardStats' });
      setStats(res.result);
    } catch {
      // Mock / local stats fallback
      setStats({
        distribution: {
          "1sp": 142, "1so": 98, "1sx": 64,
          "2sp": 178, "2so": 240, "2sx": 115,
          "3sp": 310, "3so": 412, "3sx": 185,
          "4sp": 125, "4so": 167, "4sx": 210,
          "5sp": 389, "5so": 145, "5sx": 118,
          "6sp": 420, "6so": 275, "6sx": 154,
          "7sp": 298, "7so": 195, "7sx": 312,
          "8sp": 134, "8so": 204, "8sx": 167,
          "9sp": 530, "9so": 341, "9sx": 248
        }
      });
    }
  };

  const showItemDetail = (pt) => {
    Taro.showModal({
      title: `${pt.emoji} ${pt.name} (${pt.code})`,
      content: `${pt.subtitle}\n\n💡 简介画像:\n${pt.summary}\n\n典型行止:\n${pt.details.join('\n')}`,
      confirmColor: '#07C160',
      showCancel: false
    });
  };

  return (
    <View className="min-h-screen bg-[#12131a] text-white p-5">
      {/* Tab Filter switcher */}
      <View className="bg-zinc-950 p-1 rounded-xl border border-zinc-805 grid grid-cols-4 gap-1 mb-4">
        {(['all', 'sp', 'so', 'sx'] as const).map((t) => (
          <Button
            key={t}
            onClick={() => setFilter(t)}
            className={`text-[10px] font-bold py-2 rounded-lg transition uppercase tracking-wider ${
              filter === t
                ? 'bg-zinc-800 text-slate-100 shadow-sm'
                : 'bg-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {t === 'all' && '全部'}
            {t === 'sp' && '自保'}
            {t === 'so' && '社交'}
            {t === 'sx' && '性力'}
          </Button>
        ))}
      </View>

      <Text className="text-[10px] text-zinc-500 text-center block mb-4">
        点击对应卡片即可唤起微信深度档案交互解读
      </Text>

      {/* Grid List ScrollView */}
      <ScrollView scrollY className="max-h-[75vh]">
        <View className="space-y-3">
          {Object.values(PERSONALITY_TYPES)
            .filter(pt => filter === 'all' || pt.instinct === filter)
            .map((pt) => {
              const count = stats?.distribution[pt.code] || 0;
              return (
                <View
                  key={pt.code}
                  onClick={() => showItemDetail(pt)}
                  className="bg-linear-to-r from-zinc-900 to-[#1b1c2b] border border-slate-800 rounded-xl p-3.5 flex items-center justify-between shadow-md"
                >
                  <View className="flex items-center space-x-3">
                    <Text className="text-3xl shrink-0">{pt.emoji}</Text>
                    <View>
                      <View className="flex items-center gap-1.5">
                        <Text className="text-xs font-bold text-slate-100">{pt.name}</Text>
                        <Text className="text-[9px] font-mono bg-zinc-800 border border-zinc-700/60 font-semibold px-1 py-0.2 rounded text-zinc-400 uppercase">
                          {pt.code}
                        </Text>
                      </View>
                      <Text className="text-[10px] text-zinc-400 mt-0.5 truncate block">{pt.subtitle}</Text>
                    </View>
                  </View>

                  <View className="text-right">
                    <Text className="text-[9px] text-slate-500 font-semibold uppercase block">云测计</Text>
                    <Text className="text-xs font-bold font-mono text-[#07C160] mt-0.5 block">
                      {count.toLocaleString()} 人
                    </Text>
                  </View>
                </View>
              );
            })}
        </View>
      </ScrollView>
    </View>
  );
}
