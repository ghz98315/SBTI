import React, { useState } from 'react';
import Taro from '@tarojs/taro';
import { View, Text, Button, Progress } from '@tarojs/components';
import { QUESTIONS } from '../../data/sbtiData';
import './index.scss';

export default function Test() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<{ [qId: number]: number }>({});
  const [loading, setLoading] = useState(false);

  const selectOption = (optIdx: number) => {
    const q = QUESTIONS[currentIdx];
    const newAns = { ...answers, [q.id]: optIdx };
    setAnswers(newAns);

    if (currentIdx < QUESTIONS.length - 1) {
      setTimeout(() => {
        setCurrentIdx(prev => prev + 1);
      }, 200);
    } else {
      setTimeout(() => {
        submitTest(newAns);
      }, 250);
    }
  };

  const goBack = () => {
    if (currentIdx > 0) {
      setCurrentIdx(prev => prev - 1);
    } else {
      Taro.navigateBack();
    }
  };

  const submitTest = async (finalAnswers: { [qId: number]: number }) => {
    setLoading(true);
    Taro.showLoading({ title: '微信云算法精密计算中...' });

    // Enneagram type tallying logic
    const scoreMap: { [num: number]: number } = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
    const instinctMap = { sp: 0, so: 0, sx: 0 };

    QUESTIONS.forEach(q => {
      const idx = finalAnswers[q.id];
      if (idx !== undefined) {
        const option = q.options[idx];
        if (option.scoreShift.type) scoreMap[option.scoreShift.type] += 1;
        if (option.scoreShift.instinct) instinctMap[option.scoreShift.instinct] += 1;
      }
    });

    // Solve highest
    let bestType = 3;
    let maxT = -1;
    for (let i = 1; i <= 9; i++) {
      if (scoreMap[i] > maxT) {
        maxT = scoreMap[i];
        bestType = i;
      }
    }

    let bestInstinct: 'sp' | 'so' | 'sx' = 'so';
    let maxIns = -1;
    (['sp', 'so', 'sx'] as const).forEach(k => {
      if (instinctMap[k] > maxIns) {
        maxIns = instinctMap[k];
        bestInstinct = k;
      }
    });

    const resultCode = `${bestType}${bestInstinct}`;

    // Write to WeChat Cloud Database
    try {
      const db = Taro.cloud.database();
      await db.collection('sbti_history').add({
        data: {
          timestamp: Date.now(),
          answers: finalAnswers,
          resultCode,
          scores: { types: scoreMap, instincts: instinctMap }
        }
      });
    } catch (err) {
      console.warn("WeChat Cloud DB not configured. Using local fallback.", err);
      // Fallback local persistence inside Mini Program
      const localHistory = Taro.getStorageSync('local_sbti_history') || [];
      localHistory.unshift({
        id: 'local-' + Date.now().toString(36),
        timestamp: Date.now(),
        answers: finalAnswers,
        resultCode,
        scores: { types: scoreMap, instincts: instinctMap }
      });
      Taro.setStorageSync('local_sbti_history', localHistory);
    } finally {
      Taro.hideLoading();
      setLoading(false);
      Taro.redirectTo({
        url: `/pages/result/index?code=${resultCode}`
      });
    }
  };

  const q = QUESTIONS[currentIdx];

  return (
    <View className="min-h-screen bg-[#12131a] text-white p-5 flex flex-col justify-between">
      {/* Top progress metrics */}
      <View className="space-y-2">
        <View className="flex justify-between items-center text-xs text-slate-400">
          <Text>进度：{currentIdx + 1} / 31</Text>
          <Text className="text-[#07C160]">自动切换下一题</Text>
        </View>
        <Progress 
          percent={((currentIdx + 1) / QUESTIONS.length) * 100} 
          strokeWidth={4} 
          activeColor="#07C160" 
          backgroundColor="#1a1b24" 
          borderRadius={5}
        />
      </View>

      {/* Main question cards content */}
      <View className="my-auto py-8">
        <Text className="text-xl font-bold text-slate-100 leading-snug">{q.title}</Text>

        <View className="mt-8 space-y-4">
          {q.options.map((option, idx) => {
            const isChosen = answers[q.id] === idx;
            return (
              <Button
                key={idx}
                onClick={() => selectOption(idx)}
                className={`w-full text-left p-4 rounded-xl border text-sm transition flex items-start gap-3 ${
                  isChosen
                    ? 'bg-[#07C160]/10 border-[#07C160] text-slate-100 font-semibold'
                    : 'bg-zinc-900/60 border-slate-800 text-slate-300'
                }`}
              >
                <Text className={`w-5 h-5 rounded-full flex items-center justify-center text-xs border font-mono shrink-0 mt-0.5 ${
                  isChosen ? 'bg-[#07C160] border-[#07C160] text-black font-black' : 'border-slate-600 text-slate-400'
                }`}>
                  {idx === 0 ? 'A' : 'B'}
                </Text>
                <Text>{option.text}</Text>
              </Button>
            );
          })}
        </View>
      </View>

      {/* Bottom controls */}
      <View className="pt-4 border-t border-slate-900 flex justify-between items-center">
        <Button
          onClick={goBack}
          className="text-xs px-4 py-2 bg-transparent border border-slate-800 rounded-lg text-slate-300"
        >
          {currentIdx === 0 ? '返回主页' : '上一题'}
        </Button>
        <Text className="text-[9px] text-zinc-500 font-mono">CLOUD SECURE STREAM</Text>
      </View>
    </View>
  );
}
