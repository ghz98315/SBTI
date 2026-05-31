import React, { useState } from 'react';
import Taro, { useDidShow } from '@tarojs/taro';
import { View, Text, Button, ScrollView } from '@tarojs/components';
import { PERSONALITY_TYPES } from '../../data/sbtiData';
import './index.scss';

export default function My() {
  const [history, setHistory] = useState<any[]>([]);

  useDidShow(() => {
    fetchHistory();
  });

  const fetchHistory = async () => {
    try {
      const db = Taro.cloud.database();
      const res = await db.collection('sbti_history').get();
      setHistory(res.data);
    } catch {
      // Offline fallback inside WeChat storage
      const local = Taro.getStorageSync('local_sbti_history') || [];
      setHistory(local);
    }
  };

  const deleteRecord = async (id, e) => {
    e.stopPropagation();
    Taro.showModal({
      title: '删除提示',
      content: '确定要从云数据库彻底删除本条测评档案吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const db = Taro.cloud.database();
            await db.collection('sbti_history').doc(id).remove();
          } catch {
            const local = Taro.getStorageSync('local_sbti_history') || [];
            const filtered = local.filter(x => x.id !== id);
            Taro.setStorageSync('local_sbti_history', filtered);
          }
          Taro.showToast({ title: '删除成功', icon: 'success' });
          fetchHistory();
        }
      }
    });
  };

  const loadRecordDetail = (resultCode) => {
    Taro.navigateTo({
      url: `/pages/result/index?code=${resultCode}`
    });
  };

  const goTest = () => {
    Taro.navigateTo({
      url: '/pages/test/index'
    });
  };

  return (
    <View className="min-h-screen bg-[#12131a] text-white p-5 flex flex-col justify-between">
      <View className="space-y-4">
        {/* User Card */}
        <View className="bg-[#1b1c2b] border border-slate-800 rounded-2xl p-4 flex items-center space-x-4 shadow-xl">
          <View className="w-12 h-12 rounded-full border-[2.5px] border-[#07C160]/40 flex items-center justify-center bg-[#07c160]/5 text-2xl">
            👑
          </View>
          <View>
            <View className="flex items-center gap-1.5">
              <Text className="text-sm font-bold text-slate-100">微信测试用户</Text>
              <Text className="text-[8px] bg-[#07C160]/10 border border-[#07C160]/30 text-[#07C160] px-1.5 py-0.5 rounded-full font-bold">
                Cloud Active
              </Text>
            </View>
            <Text className="text-[10px] text-[#07C160] font-semibold mt-0.5 block">• 微信号：sbti_user_cloud</Text>
          </View>
        </View>

        {/* Local Cloud Storage Title */}
        <Text className="text-xs font-bold text-slate-400 tracking-widest pt-2 block uppercase">
          📂 微信云数据库 (db.sbti_history)
        </Text>

        {/* History records */}
        <ScrollView scrollY className="max-h-[50vh]">
          <View className="space-y-3">
            {history.length === 0 ? (
              <View className="text-center py-10 text-xs text-zinc-500 space-y-2">
                <Text className="block">☁ 云端暂无测验报告记录</Text>
                <Button 
                  onClick={goTest}
                  className="text-[#07C160] underline mt-2 bg-transparent text-xs"
                >
                  开展首次诊断 →
                </Button>
              </View>
            ) : (
              history.map((record) => {
                const pObj = PERSONALITY_TYPES[record.resultCode];
                if (!pObj) return null;
                return (
                  <View
                    key={record.id}
                    onClick={() => loadRecordDetail(record.resultCode)}
                    className="bg-zinc-900 border border-slate-800 p-3 rounded-xl flex justify-between items-center shadow-sm"
                  >
                    <View className="flex items-center space-x-3">
                      <Text className="text-2xl shrink-0">{pObj.emoji}</Text>
                      <View>
                        <View className="flex items-center gap-1.5">
                          <Text className="text-xs font-bold text-slate-100">{pObj.name}</Text>
                          <Text className="text-[9px] font-mono text-zinc-500 uppercase">{record.resultCode}</Text>
                        </View>
                        <Text className="text-[9px] text-zinc-500 mt-0.5 block font-mono">
                          {new Date(record.timestamp).toLocaleString()}
                        </Text>
                      </View>
                    </View>

                    <Button
                      onClick={(e) => deleteRecord(record.id, e)}
                      className="p-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] rounded hover:bg-rose-500/20"
                    >
                      删除
                    </Button>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>

      <View className="text-center text-[9px] text-slate-600 font-mono py-4">
        SECRET WECHAT HANDSHAKE COMPLETED v2.4.0
      </View>
    </View>
  );
}
