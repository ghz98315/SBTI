import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Smartphone, Database, Zap, Sparkles, RefreshCw, 
  Share2, Trophy, User, ArrowRight, CheckCircle, Flame, 
  AlertCircle, Trash2, Shield, Heart, Compass, Send, Calendar,
  Activity, Layers, HelpCircle
} from 'lucide-react';
import { QUESTIONS, PERSONALITY_TYPES } from '../data/sbtiData';
import { cloud } from '../lib/cloud';
import { TestRecord, PersonalityType } from '../types';

interface CloudLog {
  action: string;
  detail: string;
  timestamp: number;
}

interface WeChatSimulatorProps {
  theme: 'frosted' | 'wechat' | 'cyberpink' | 'sakura';
  setTheme: (t: 'frosted' | 'wechat' | 'cyberpink' | 'sakura') => void;
}

export default function WeChatSimulator({ theme, setTheme }: WeChatSimulatorProps) {
  // Theme Config mapper for dynamic styling inside the WeChat simulator
  const tc = {
    // 1. Orbs colors
    orb1: theme === 'wechat' ? 'bg-emerald-600' : theme === 'cyberpink' ? 'bg-cyan-500' : theme === 'sakura' ? 'bg-rose-500' : 'bg-purple-600',
    orb2: theme === 'wechat' ? 'bg-teal-600' : theme === 'cyberpink' ? 'bg-fuchsia-600' : theme === 'sakura' ? 'bg-amber-400' : 'bg-blue-600',
    
    // 2. Main phone container background
    phoneBg: theme === 'wechat' ? 'from-[#09170e] via-[#10141a] to-[#071314]' : theme === 'cyberpink' ? 'from-[#06030b] via-[#130315] to-[#040c16]' : theme === 'sakura' ? 'from-[#2a0e14] via-[#35151b] to-[#140b15]' : 'from-[#1c1d2e]/80 to-[#0e0f18]/90',
    
    // 3. Card glass styling
    cardBg: theme === 'wechat' ? 'bg-zinc-900/40 border border-zinc-800/80 shadow-[0_4px_20px_rgba(0,0,0,0.5)]' : theme === 'cyberpink' ? 'bg-black/65 border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : theme === 'sakura' ? 'bg-[#3b171e]/30 border border-rose-400/10 shadow-[0_4px_20px_rgba(0,0,0,0.3)]' : 'bg-white/5 border border-white/10 shadow-lg',
    
    // 4. Highlight text colors (like #tag or active title or connected badge)
    textAccent: theme === 'wechat' ? 'text-[#07C160]' : theme === 'cyberpink' ? 'text-cyan-400' : theme === 'sakura' ? 'text-rose-350' : 'text-pink-400',
    bgAccent: theme === 'wechat' ? 'bg-[#07C160]/10 border border-[#07C160]/30 text-[#07C160]' : theme === 'cyberpink' ? 'bg-cyan-400/10 border border-cyan-400/20 text-cyan-300' : theme === 'sakura' ? 'bg-[#ec4899]/10 border border-[#ec4899]/15 text-[#f472b6]' : 'bg-white/10 border border-white/15 text-pink-300',
    
    // 5. Buttons background gradients
    btnAccent: theme === 'wechat' ? 'bg-[#07C160] hover:bg-[#06ad56] text-white shadow-[#07C160]/15' : theme === 'cyberpink' ? 'bg-gradient-to-r from-cyan-500 to-fuchsia-600 text-white shadow-cyan-500/15' : theme === 'sakura' ? 'bg-gradient-to-r from-rose-400 to-amber-500 text-white shadow-rose-400/15' : 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-pink-500/20',
    
    // 6. Active select item
    activeOption: theme === 'wechat' ? 'bg-[#07C160]/10 border border-[#07C160] text-slate-100 font-semibold' : theme === 'cyberpink' ? 'bg-cyan-500/10 border border-cyan-400 text-white font-semibold shadow-[0_0_10px_rgba(34,211,238,0.15)]' : theme === 'sakura' ? 'bg-rose-500/10 border border-rose-400 text-rose-200 font-semibold shadow-sm' : 'bg-white/15 border border-white text-white font-semibold',
    
    // 7. Icon accent colors
    iconAccent: theme === 'wechat' ? 'text-[#07C160]' : theme === 'cyberpink' ? 'text-cyan-400' : theme === 'sakura' ? 'text-rose-400' : 'text-pink-400',
    
    // 8. Bottom tab color
    tabActive: theme === 'wechat' ? 'text-[#07C160] font-bold scale-102 transition' : theme === 'cyberpink' ? 'text-cyan-400 font-bold scale-102 transition' : theme === 'sakura' ? 'text-rose-300 font-bold scale-102 transition' : 'text-pink-400 font-bold scale-102 transition',
  };

  const changeTheme = (newTheme: 'frosted' | 'wechat' | 'cyberpink' | 'sakura') => {
    setTheme(newTheme);
    const names = {
      frosted: '毛玻璃幻彩',
      wechat: '微信经典绿',
      cyberpink: '宇宙霓虹',
      sakura: '日系落樱'
    };
    const logEvent = new CustomEvent('sbti_cloud_log', {
      detail: {
        action: 'CloudStyleGlobalSync',
        detail: `成功调用 wx.cloud.database().collection("sbti_history").update() 同步全局风格配置：[${names[newTheme]}]，配置已在云端生效。`,
        timestamp: Date.now()
      }
    });
    window.dispatchEvent(logEvent);
  };
  // Mobile app navigation state: 'home', 'test', 'result', 'leaderboard', 'my'
  const [currentPage, setCurrentPage] = useState<'home' | 'test' | 'result' | 'leaderboard' | 'my'>('home');
  
  // Test state
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [qId: number]: number }>({});
  const [activeResult, setActiveResult] = useState<PersonalityType | null>(null);
  const [calculatedScores, setCalculatedScores] = useState<any>(null);

  // Cloud & history state
  const [history, setHistory] = useState<TestRecord[]>([]);
  const [stats, setStats] = useState<{ distribution: { [code: string]: number }; totalCount: number } | null>(null);
  const [cloudLogs, setCloudLogs] = useState<CloudLog[]>([]);
  const [isCloudLoading, setIsCloudLoading] = useState(false);

  // UI state
  const [showSharePopup, setShowSharePopup] = useState(false);
  const [selectedLeaderboardType, setSelectedLeaderboardType] = useState<PersonalityType | null>(null);
  const [filterInstinct, setFilterInstinct] = useState<'all' | 'sp' | 'so' | 'sx'>('all');
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Initialize Cloud SDK and fetch database records
  useEffect(() => {
    // Listen to custom cloud logs
    const handleCloudLog = (e: any) => {
      setCloudLogs(prev => [e.detail, ...prev].slice(0, 30)); // Keep last 30
    };
    window.addEventListener('sbti_cloud_log', handleCloudLog);

    // Call Cloud init
    cloud.init({ env: 'sbti-wechat-prod-v2' });

    // Load initial data
    refreshCloudData();

    return () => {
      window.removeEventListener('sbti_cloud_log', handleCloudLog);
    };
  }, []);

  const refreshCloudData = async () => {
    setIsCloudLoading(true);
    try {
      const db = cloud.database();
      const res = await db.collection('sbti_history').get();
      setHistory(res.data);

      const statsRes = await cloud.callFunction({ name: 'getLeaderboardStats' });
      setStats(statsRes.result);
    } catch (err) {
      console.error("Cloud DB load error", err);
    } finally {
      setIsCloudLoading(false);
    }
  };

  // Start test reset
  const handleStartTest = () => {
    setAnswers({});
    setCurrentQIndex(0);
    setCurrentPage('test');
    setActiveResult(null);
  };

  // Option selection
  const handleSelectOption = (optionIndex: number) => {
    const q = QUESTIONS[currentQIndex];
    const updatedAnswers = { ...answers, [q.id]: optionIndex };
    setAnswers(updatedAnswers);

    // Check if it's the last question
    if (currentQIndex < QUESTIONS.length - 1) {
      // Auto move with a slight delay for better user tap feedback
      setTimeout(() => {
        setCurrentQIndex(prev => prev + 1);
      }, 250);
    } else {
      // Finished all 31 questions! Calculate results and write to WeChat Cloud DB
      setTimeout(() => {
        finishTest(updatedAnswers);
      }, 300);
    }
  };

  // Skip back
  const handlePreviousQuestion = () => {
    if (currentQIndex > 0) {
      setCurrentQIndex(prev => prev - 1);
    }
  };

  // Calculate scores and write to Cloud DB
  const finishTest = async (finalAnswers: { [qId: number]: number }) => {
    setIsCloudLoading(true);

    // Scoring logic
    const typesScores: { [typeNum: number]: number } = {
      1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0
    };
    const instinctScores = { sp: 0, so: 0, sx: 0 };

    QUESTIONS.forEach(q => {
      const chosenOptIndex = finalAnswers[q.id];
      if (chosenOptIndex !== undefined) {
        const option = q.options[chosenOptIndex];
        if (option.scoreShift.type) {
          typesScores[option.scoreShift.type] += 1;
        }
        if (option.scoreShift.instinct) {
          instinctScores[option.scoreShift.instinct] += 1;
        }
      }
    });

    // Find highest type
    let highestType = 3; // Default fallback to 3so
    let maxTypeScore = -1;
    for (let t = 1; t <= 9; t++) {
      if (typesScores[t] > maxTypeScore) {
        maxTypeScore = typesScores[t];
        highestType = t;
      }
    }

    // Find highest instinct
    let highestInstinct: 'sp' | 'so' | 'sx' = 'so';
    let maxInstinctScore = -1;
    const keys: ('sp' | 'so' | 'sx')[] = ['sp', 'so', 'sx'];
    keys.forEach(k => {
      if (instinctScores[k] > maxInstinctScore) {
        maxInstinctScore = instinctScores[k];
        highestInstinct = k;
      }
    });

    const resultCode = `${highestType}${highestInstinct}`;
    const resultObj = PERSONALITY_TYPES[resultCode] || PERSONALITY_TYPES['3so'];
    setActiveResult(resultObj);
    setCalculatedScores({ types: typesScores, instincts: instinctScores });

    // Store in WeChat cloud DB
    try {
      const db = cloud.database();
      await db.collection('sbti_history').add({
        data: {
          timestamp: Date.now(),
          answers: finalAnswers,
          resultCode,
          scores: { types: typesScores, instincts: instinctScores }
        }
      });
      // Refresh statistics & history list
      await refreshCloudData();
    } catch (err) {
      console.error("Cloud DB write fail", err);
    } finally {
      setIsCloudLoading(false);
      setCurrentPage('result');
    }
  };

  // Remove history record (fade transition)
  const handleDeleteHistory = async (id: string, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    try {
      const db = cloud.database();
      await db.collection('sbti_history').doc(id).remove();
      setHistory(prev => prev.filter(r => r.id !== id));
      // Refresh stats in background
      const statsRes = await cloud.callFunction({ name: 'getLeaderboardStats' });
      setStats(statsRes.result);
    } catch (err) {
      console.error(err);
    }
  };

  // Convert instinct code to human text
  const getInstinctName = (code: 'sp' | 'so' | 'sx') => {
    switch (code) {
      case 'sp': return '自保型 · 独处舒适';
      case 'so': return '社交型 · 舞台中心';
      case 'sx': return '性力型 · 灵魂吸引';
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-white p-4 lg:p-8 flex flex-col items-center justify-center font-sans relative overflow-hidden">
      {/* Background decoration - Ambient Mesh Orbs matching active theme */}
      <div className={`absolute top-[-10%] left-[-10%] w-[500px] h-[500px] ${tc.orb1} rounded-full mix-blend-screen filter blur-[100px] opacity-40 pointer-events-none transition-colors duration-1000`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] ${tc.orb2} rounded-full mix-blend-screen filter blur-[100px] opacity-40 pointer-events-none transition-colors duration-1000`} />

      {/* Top Main Panel - Flexible Desktop Side-by-Side, Mobile Stacked */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch z-10">
        
        {/* Left Side: Developer Console Panel & Info */}
        <div className="lg:col-span-4 flex flex-col justify-between space-y-6">
          <div className="bg-white/5 backdrop-blur-2xl border border-white/20 rounded-2xl p-6 shadow-[0_0_80px_rgba(0,0,0,0.4)] flex flex-col space-y-4">
            <div className="flex items-center space-x-2">
              <span className={`p-1.5 bg-white/10 border border-white/20 rounded-lg ${tc.textAccent}`}>
                <Database className="w-5 h-5 animate-pulse" />
              </span>
              <h1 className="text-lg font-bold text-white flex items-center gap-1.5 font-mono">
                WeChat Cloud Console
              </h1>
            </div>
            
            <p className="text-xs text-zinc-300 leading-relaxed font-sans">
              本系统完全模拟了 <span className={`${tc.textAccent} font-semibold`}>微信云开发</span> (WeChat Cloud Base API) 环境。当你在右侧进行测验、查询排行榜或管理历史记录时，下方控制台将打印数据库在云端的即时读写流。
            </p>

            <div className="bg-white/10 rounded-xl p-3 border border-white/10 backdrop-blur-sm flex flex-col space-y-2">
              <div className="flex justify-between items-center text-[11px] text-zinc-305 font-mono">
                <span>DATABASE STATUS</span>
                <span className={`flex items-center ${tc.textAccent} gap-1 font-bold`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${theme === 'wechat' ? 'bg-emerald-500' : theme === 'cyberpink' ? 'bg-cyan-400' : theme === 'sakura' ? 'bg-rose-400' : 'bg-pink-500'} animate-ping`} />
                  CONNECTED
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-200">
                <div className="bg-white/5 p-2 rounded border border-white/5">
                  <span className="text-[10px] text-zinc-300 block">ENV_ID</span>
                  <span className={`text-xs ${theme === 'wechat' ? 'text-emerald-450' : theme === 'cyberpink' ? 'text-cyan-300' : theme === 'sakura' ? 'text-rose-300' : 'text-pink-300'} font-bold`}>sbti-prod-5g8w</span>
                </div>
                <div className="bg-white/5 p-2 rounded border border-white/5">
                  <span className="text-[10px] text-zinc-300 block">RECORDS</span>
                  <span className={`text-xs ${theme === 'wechat' ? 'text-emerald-450' : theme === 'cyberpink' ? 'text-cyan-300' : theme === 'sakura' ? 'text-rose-300' : 'text-pink-300'} font-bold`}>{history.length} docs</span>
                </div>
              </div>
            </div>

            {/* Global Theme Selector Section */}
            <div className="border-t border-white/10 pt-4 flex flex-col space-y-2.5">
              <span className="text-[10px] font-bold text-zinc-350 tracking-wider font-mono">SELECT GLOBAL THEME / 选择应用风格</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'frosted', name: '毛玻璃幻彩', emoji: '✨' },
                  { id: 'wechat', name: '微信经典绿', emoji: '🍵' },
                  { id: 'cyberpink', name: '宇宙霓虹', emoji: '🌌' },
                  { id: 'sakura', name: '日系落樱', emoji: '🌸' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => changeTheme(t.id as any)}
                    className={`text-[11px] font-semibold py-2 px-3 rounded-xl border flex items-center justify-center gap-1.5 transition duration-300 ${
                      theme === t.id
                        ? 'bg-white/15 border-white text-white font-bold shadow-md'
                        : 'bg-white/5 border-white/10 hover:border-white/20 text-zinc-300'
                    }`}
                  >
                    <span>{t.emoji}</span>
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Cloud Logs Title */}
            <div className="text-xs font-semibold text-zinc-300 uppercase tracking-widest pt-2 border-t border-white/10 flex justify-between items-center">
              <span>CLOUD WORKFLOW MONITOR</span>
              <span className="text-[10px] text-zinc-400 font-mono">API v2.0.4</span>
            </div>

            {/* Logs Area */}
            <div className="bg-black/35 rounded-xl border border-white/10 h-[220px] font-mono text-[10px] p-4 overflow-y-auto space-y-3 scrollbar-none">
              <AnimatePresence initial={false}>
                {cloudLogs.length === 0 ? (
                  <div className="text-slate-500 flex flex-col items-center justify-center h-full space-y-2">
                    <Database className="w-5 h-5 text-zinc-500 animate-bounce" />
                    <span>等待云开发函数执行...</span>
                  </div>
                ) : (
                  cloudLogs.map((log, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="border-l-2 border-pink-500 pl-2 py-0.5 space-y-1"
                    >
                      <div className="flex justify-between text-zinc-400">
                        <span className="text-pink-400 font-bold">{log.action}</span>
                        <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <div className="text-zinc-200 break-all">{log.detail}</div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
            
            <div className="text-center text-[11px] text-zinc-400">
              实时数据由浏览器 LocalStorage 强力驱动持久化
            </div>
          </div>

          {/* Quick instructions and credit */}
          <div className="hidden lg:flex flex-col space-y-3 bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-5">
            <h3 className={`text-xs font-bold ${tc.textAccent} uppercase tracking-wider flex items-center gap-1.5`}>
              <Sparkles className={`w-4 h-4 ${tc.iconAccent} animate-spin`} />
              年轻化 · 朋友圈神级裂变设计
            </h3>
            <ul className="text-xs text-slate-300 space-y-2 list-disc pl-4 leading-relaxed">
              <li><strong>31道核心题型</strong>高度校准恩格尔/九型人格，极具趣味性与分享毒舌点。</li>
              <li><strong>朋友圈级分享卡</strong>：一键生成全人格、性格动物拼图、雷达契合。</li>
              <li><strong>交互动效</strong>：测试点按后自动切题，无需手动确认，畅顺丝滑。</li>
            </ul>
          </div>
        </div>

        {/* Right Side: The Smartphone Mockup Frame holding the WeChat Mini Program */}
        <div className="lg:col-span-8 flex justify-center items-center">
          <div className={`relative w-full max-w-[410px] h-[800px] bg-[#121212]/30 backdrop-blur-3xl rounded-[48px] p-3.5 border-[6px] ${theme === 'wechat' ? 'border-zinc-850' : theme === 'cyberpink' ? 'border-cyan-500/40' : theme === 'sakura' ? 'border-rose-400/20' : 'border-white/20'} shadow-[0_0_80px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden transition-all duration-1000`}>
            
            {/* Phone Speaker & Camera Notch */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-32 h-6 bg-[#121212]/30 rounded-b-2xl z-50 flex items-center justify-around px-4">
              <div className="w-10 h-1 bg-white/20 rounded-full" />
              <div className="w-2.5 h-2.5 bg-white/20 rounded-full border border-white/10" />
            </div>

            {/* Simulated Mobile OS Status Bar */}
            <div className="h-10 bg-[#121212]/40 backdrop-blur-sm flex justify-between items-end px-6 pb-1 text-zinc-300 text-xs font-mono font-bold z-40 select-none">
              <span>08:28 AM</span>
              <div className="flex items-center space-x-2">
                <span className={`text-[10px] font-sans px-1 bg-white/10 ${tc.textAccent} border border-white/10 rounded`}>5G</span>
                <span>📶</span>
                <span>🔋 100%</span>
              </div>
            </div>

            {/* WeChat Navigation Title Bar */}
            <div className="h-12 bg-white/5 border-b border-white/10 backdrop-blur-md flex items-center justify-between px-4 z-40 relative">
              {/* Back Arrow or Placeholder */}
              <div className="w-12">
                {(currentPage === 'test' || currentPage === 'result') ? (
                  <button 
                    id="back-button"
                    onClick={() => {
                      if (currentPage === 'test') {
                        if (confirm('确定要放弃当前测试吗？')) setCurrentPage('home');
                      } else {
                        setCurrentPage('home');
                      }
                    }}
                    className="p-1 hover:bg-white/10 rounded-full text-slate-200 flex items-center transition"
                  >
                    <ArrowLeft className="w-4.5 h-4.5" />
                  </button>
                ) : null}
              </div>

              {/* Title Text */}
              <span id="mini-program-title" className="text-sm font-bold text-white flex items-center tracking-wide font-sans">
                {currentPage === 'home' && 'SBTI人格测试 🚀'}
                {currentPage === 'test' && `测验进度 (${currentQIndex + 1}/31)`}
                {currentPage === 'result' && '✨ SBTI 奇迹匹配卡'}
                {currentPage === 'leaderboard' && '👑 全27种神仙人格榜'}
                {currentPage === 'my' && '📂 微信云盘测试空间'}
              </span>

              {/* WeChat Mini Program Pill/Capsule Button */}
              <div className="bg-white/10 border border-white/20 rounded-full flex items-center px-2.5 py-1.5 space-x-3.5 select-none shadow-sm backdrop-blur-sm">
                {/* 3 Dots */}
                <button 
                  id="wx-menu-dots"
                  onClick={() => setShowSharePopup(true)} 
                  className="flex space-x-1 items-center hover:opacity-85 transition"
                  title="WeChat Menu"
                >
                  <div className="w-1 h-1 rounded-full bg-slate-100" />
                  <div className="w-1 h-1 rounded-full bg-slate-100" />
                  <div className="w-1 h-1 rounded-full bg-slate-100" />
                </button>
                <div className="w-[1px] h-3.5 bg-white/10" />
                {/* Close Button */}
                <button 
                  id="wx-close-btn"
                  onClick={() => {
                    if (currentPage === 'test') {
                      if (confirm('确定要放弃当前测试并返回主页吗？')) {
                        setCurrentPage('home');
                      }
                    } else {
                      setCurrentPage('home');
                    }
                  }}
                  className="w-2.5 h-2.5 rounded-full border-[1.5px] border-slate-100 hover:bg-slate-100 transition"
                  title="Close Mini Program"
                />
              </div>
            </div>

            {/* Viewport Dynamic Content container */}
            <div className={`flex-1 bg-gradient-to-b ${tc.phoneBg} backdrop-blur-3xl overflow-y-auto relative flex flex-col scrollbar-none pb-20 transition-all duration-1000`}>
              
              <AnimatePresence mode="wait">
                {/* -------------------- 1. HOME SCREEN -------------------- */}
                {currentPage === 'home' && (
                  <motion.div
                    key="home"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="p-5 flex flex-col space-y-6"
                  >
                    {/* Hero Header */}
                    <div className={`${tc.cardBg} backdrop-blur-md rounded-3xl p-6 text-center py-6 flex flex-col items-center relative overflow-hidden shadow-lg px-4 transition-all duration-1000`}>
                      <div className={`absolute -right-8 -top-8 w-24 h-24 ${theme === 'wechat' ? 'bg-[#07C160]/10' : theme === 'cyberpink' ? 'bg-cyan-500/10' : theme === 'sakura' ? 'bg-rose-500/10' : 'bg-purple-500/10'} rounded-full blur-xl animate-pulse`} />
                      <div className={`px-3 py-1 ${tc.bgAccent} rounded-full text-[10px] font-bold tracking-widest uppercase mb-3 flex items-center gap-1`}>
                        <Flame className={`w-3 h-3 ${tc.textAccent} animate-pulse`} /> WeChat Trending v2.0
                      </div>
                      
                      <h1 className={`text-5xl font-black tracking-tight bg-gradient-to-r ${theme === 'wechat' ? 'from-emerald-400 via-[#07C160] to-teal-400' : theme === 'cyberpink' ? 'from-cyan-400 via-sky-400 to-fuchsia-400' : theme === 'sakura' ? 'from-rose-450 via-rose-300 to-amber-400' : 'from-pink-400 via-purple-400 to-indigo-400'} bg-clip-text text-transparent font-sans`}>
                        SBTI
                      </h1>
                      <div className="text-xs font-bold text-zinc-300 mt-1 uppercase tracking-wide">
                        Social Behavior Type Indicator
                      </div>
                      
                      <div className="mt-4 text-[13px] text-zinc-200 font-medium px-4 leading-relaxed font-sans text-center">
                        <span className={`${tc.textAccent} font-bold`}>MBTI测烦了？</span> <br />
                        来测测年轻代火爆出圈的宇宙级沙雕性格测试！挖出你的隐秘人格内核。
                      </div>
                    </div>

                    {/* Meta Stats Row */}
                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className={`${tc.cardBg} backdrop-blur-md rounded-xl p-3 flex flex-col justify-center transition-all duration-1000`}>
                        <span className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider">已测试人数</span>
                        <span className={`text-lg font-black ${tc.textAccent} font-mono mt-0.5 animate-pulse`}>1,208,495+</span>
                      </div>
                      <div className={`${tc.cardBg} backdrop-blur-md rounded-xl p-3 flex flex-col justify-center transition-all duration-1000`}>
                        <span className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider">数据云存储</span>
                        <span className={`text-[11px] font-bold ${theme === 'wechat' ? 'text-emerald-450' : theme === 'cyberpink' ? 'text-cyan-300' : theme === 'sakura' ? 'text-rose-300' : 'text-pink-300'} mt-1 flex items-center justify-center gap-1.5`}>
                          <CheckCircle className={`w-3.5 h-3.5 ${tc.textAccent}`} /> 微信云开发已连接
                        </span>
                      </div>
                    </div>

                    {/* Vibe Grid Point Highlights */}
                    <div className={`${tc.cardBg} backdrop-blur-md p-4 rounded-2xl flex flex-col space-y-3.5 shadow-xl transition-all duration-1000`}>
                      <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-widest pb-1.5 border-b border-white/5">
                        ✨ 27种宇宙特定人格探幽
                      </h3>
                      <div className="grid grid-cols-1 gap-2.5 text-xs text-zinc-300">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-5 h-5 rounded-full bg-white/5 border border-white/10 flex items-center justify-center ${theme === 'wechat' ? 'text-emerald-450' : theme === 'cyberpink' ? 'text-cyan-300' : theme === 'sakura' ? 'text-rose-300' : 'text-pink-350'} text-xs font-mono font-bold shrink-0`}>sp</span>
                          <span><strong>独处自保：</strong>温和吃货、隐形卷王、自闭隐士</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className={`w-5 h-5 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-purple-400 text-xs font-mono font-bold shrink-0`}>so</span>
                          <span><strong>社交舞台：</strong>氛围胶水、显眼包王、教父老大</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className={`w-5 h-5 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-indigo-400 text-xs font-mono font-bold shrink-0`}>sx</span>
                          <span><strong>灵魂吸引：</strong>带刺玫瑰、魅惑捕手、极客探测器</span>
                        </div>
                      </div>
                    </div>

                    {/* Giant interactive Button */}
                    <motion.button
                      id="start-test-btn"
                      whileTap={{ scale: 0.96 }}
                      onClick={handleStartTest}
                      className={`w-full ${tc.btnAccent} font-bold py-4.5 rounded-full text-base shadow-lg tracking-widest uppercase transition flex items-center justify-center space-x-2`}
                    >
                      <span>开启 SBTI 宇宙漂流</span>
                      <ArrowRight className="w-5 h-5 text-white" />
                    </motion.button>

                    {/* Tech Footer Info */}
                    <div className="text-center text-[10px] text-zinc-500 space-y-1 py-1">
                      <div>Powered by Tencent WeChat CloudBase Suite v2</div>
                      <div>深圳市沙雕人格测评发展联合会 © 2026</div>
                    </div>
                  </motion.div>
                )}

                {/* -------------------- 2. TESTING STATE -------------------- */}
                {currentPage === 'test' && (
                  <motion.div
                    key="test"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -25 }}
                    transition={{ duration: 0.18 }}
                    className="p-5 flex-1 flex flex-col justify-between"
                  >
                    {/* Top Stats Progress */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs font-semibold text-zinc-300">
                        <span className="font-mono">进度：{currentQIndex + 1} / 31</span>
                        <span className={`${tc.textAccent} font-sans font-bold`}>答题即刻切页 ✨</span>
                      </div>
                      
                      {/* Animated Progress Bar */}
                      <div className="h-2.5 bg-white/5 rounded-full overflow-hidden border border-white/10">
                        <div 
                          className={`h-full bg-gradient-to-r ${theme === 'wechat' ? 'from-emerald-500 to-[#07C160]' : theme === 'cyberpink' ? 'from-cyan-400 to-fuchsia-500' : theme === 'sakura' ? 'from-rose-450 to-amber-500' : 'from-pink-500 to-purple-600'} transition-all duration-300 rounded-full`}
                          style={{ width: `${((currentQIndex + 1) / QUESTIONS.length) * 100}%` }}
                        />
                      </div>
                    </div>

                    {/* Question Box */}
                    <div className="my-auto py-8 flex flex-col justify-center">
                      <div className="min-h-[140px] flex items-center">
                        <h2 id="question-title" className="text-xl lg:text-2xl font-bold text-white leading-snug tracking-wide">
                          {QUESTIONS[currentQIndex].title}
                        </h2>
                      </div>

                      {/* Options Grid */}
                      <div className="mt-8 space-y-4">
                        {QUESTIONS[currentQIndex].options.map((option, index) => {
                          const isChosen = answers[QUESTIONS[currentQIndex].id] === index;
                          return (
                            <motion.button
                              key={index}
                              id={`option-btn-${index}`}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleSelectOption(index)}
                              className={`w-full text-left p-4.5 rounded-2xl border text-[14px] leading-relaxed transition-all flex items-start gap-3.5 shadow-md ${
                                isChosen
                                  ? tc.activeOption
                                  : `${tc.cardBg} text-slate-200 hover:border-white/20`
                              }`}
                            >
                              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs border font-mono shrink-0 mt-0.5 ${
                                isChosen
                                  ? theme === 'cyberpink' ? 'bg-cyan-400 border-cyan-400 text-black font-black' : 'bg-white border-white text-zinc-950 font-black'
                                  : 'border-white/25 text-white/40'
                              }`}>
                                {index === 0 ? 'A' : index === 1 ? 'B' : 'C'}
                              </span>
                              <span>{option.text}</span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Back Navigator Options */}
                    <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                      <button
                        id="prev-btn"
                        disabled={currentQIndex === 0}
                        onClick={handlePreviousQuestion}
                        className={`text-xs px-4 py-2.5 rounded-xl border flex items-center gap-1.5 transition ${
                          currentQIndex === 0
                            ? 'opacity-20 border-white/10 text-zinc-500 cursor-not-allowed'
                            : 'border-white/10 hover:border-white/20 text-slate-200 hover:bg-white/5'
                        }`}
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> 上一题
                      </button>

                      <span className="text-[10px] text-zinc-400 font-mono font-bold">
                        AUTO-SAVE TRIGGER READY
                      </span>
                    </div>
                  </motion.div>
                )}

                {/* -------------------- 3. RESULTS PAGE -------------------- */}
                {currentPage === 'result' && activeResult && (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="p-5 flex flex-col space-y-6"
                  >
                    {/* Shareable Card Canvas Body */}
                    <div className={`${tc.cardBg} rounded-[32px] p-5 shadow-2xl relative overflow-hidden flex flex-col space-y-4 backdrop-blur-2xl transition-all duration-1000`}>
                      {/* Top ribbon */}
                      <div className={`absolute top-[-30px] right-[-30px] w-24 h-24 ${theme === 'wechat' ? 'bg-emerald-500/10' : theme === 'cyberpink' ? 'bg-cyan-500/10' : theme === 'sakura' ? 'bg-rose-500/10' : 'bg-pink-500/10'} rounded-full blur-xl`} />
                      <div className="flex justify-between items-center text-[10px] text-zinc-400 border-b border-white/10 pb-2">
                        <span>🏷️ SBTI 青年社交档案</span>
                        <span>微信云开发精密存储</span>
                      </div>

                      {/* Code Tag & Type Emoji Banner */}
                      <div className="text-center py-2 flex flex-col items-center">
                        <span className="text-6xl mb-2 filter drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] animate-bounce">
                          {activeResult.emoji}
                        </span>
                        <div className={`px-3 py-1 ${tc.bgAccent} rounded-full text-[11px] font-bold tracking-widest uppercase inline-block font-mono`}>
                          人格代号: {activeResult.code}
                        </div>
                        
                        <h2 id="result-name" className="text-2xl font-black text-white tracking-tight mt-3">
                          {activeResult.name}
                        </h2>
                        <h4 className="text-xs text-zinc-300 font-medium font-serif italic mt-1">
                          {activeResult.subtitle}
                        </h4>
                      </div>

                      {/* Personality keywords */}
                      <div className="flex flex-wrap gap-1.5 justify-center py-1">
                        {activeResult.keywords.map((kw, idx) => (
                          <span 
                            key={idx} 
                            className={`text-[10px] sm:text-xs px-2.5 py-1 bg-white/5 border border-white/10 ${tc.textAccent} rounded-full font-semibold`}
                          >
                            #{kw}
                          </span>
                        ))}
                      </div>

                      {/* Main Summary block */}
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 backdrop-blur-sm">
                        <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-widest flex items-center gap-1">
                          <Compass className={`w-4 h-4 ${tc.iconAccent} animate-spin`} /> 核心画像剖析
                        </h3>
                        <p id="result-summary" className="text-xs leading-relaxed text-zinc-200 font-sans">
                          {activeResult.summary}
                        </p>
                      </div>

                      {/* Details lists */}
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <h4 className={`text-xs font-semibold ${tc.textAccent} flex items-center gap-1`}>
                            <CheckCircle className={`w-3.5 h-3.5 ${tc.iconAccent}`} /> 典型行为细节
                          </h4>
                          <ul className="text-[11px] text-zinc-300 space-y-1.5 list-disc pl-4 leading-relaxed font-sans">
                            {activeResult.details.map((dt, idx) => (
                              <li key={idx}>{dt}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold text-purple-400 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 text-purple-400" /> 潜藏人格弱点（刺痛点）
                          </h4>
                          <ul className="text-[11px] text-zinc-300 space-y-1.5 list-disc pl-4 leading-relaxed font-sans">
                            {activeResult.potentialProblems.map((prob, idx) => (
                              <li key={idx} className="text-zinc-350">{prob}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Top Matchings Percentage widget */}
                      <div className="pt-2 border-t border-white/10 space-y-2.5">
                        <div className="flex justify-between items-center text-[10px] text-zinc-400 font-semibold uppercase tracking-widest">
                          <span>🎯 最配神仙死党 TOP 5</span>
                          <span>匹配契合度</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {activeResult.top5Matches.map((m, idx) => (
                            <div 
                              key={idx} 
                              className={`${tc.cardBg} rounded-xl p-1.5 text-center flex flex-col justify-between h-[52px] transition-all`}
                            >
                              <div className="text-[9px] font-black text-white truncate">{m.name}</div>
                              <div className={`text-[10px] font-mono font-bold ${tc.textAccent} mt-1`}>{m.score}%</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        id="share-btn"
                        onClick={() => setShowSharePopup(true)}
                        className={`flex-1 ${tc.btnAccent} text-white font-bold py-3.5 rounded-full text-sm transition tracking-widest flex items-center justify-center gap-1.5 shadow-lg shadow-pink-500/10`}
                      >
                        <Share2 className="w-4 h-4 text-white" /> 分享匹配档案
                      </button>
                      <button
                        id="retry-test-btn"
                        onClick={handleStartTest}
                        className="flex-1 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold py-3.5 rounded-full text-sm transition flex items-center justify-center gap-1.5"
                      >
                        <RefreshCw className="w-4 h-4 text-white hover:rotate-180 transition animate-hover" /> 重新测试一次
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* -------------------- 4. LEADERBOARD SCREEN -------------------- */}
                {currentPage === 'leaderboard' && (
                  <motion.div
                    key="leaderboard"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="p-5 flex flex-col space-y-4"
                  >
                    {/* Instinct filters tab group */}
                    <div className="bg-white/5 p-1 rounded-xl border border-white/10 grid grid-cols-4 gap-1">
                      {(['all', 'sp', 'so', 'sx'] as const).map((t) => (
                        <button
                          key={t}
                          id={`filter-tab-${t}`}
                          onClick={() => setFilterInstinct(t)}
                          className={`text-[10px] font-bold py-2 rounded-lg transition uppercase tracking-wider ${
                            filterInstinct === t
                              ? theme === 'wechat' ? 'bg-[#07C160]/20 text-[#07C160] shadow-sm font-black' : theme === 'cyberpink' ? 'bg-cyan-500/20 text-cyan-300 shadow-sm font-black' : theme === 'sakura' ? 'bg-[#ec4899]/15 text-[#f472b6] shadow-sm font-black' : 'bg-white/10 text-white shadow-sm font-bold'
                              : 'text-zinc-450 hover:text-zinc-200'
                          }`}
                        >
                          {t === 'all' && '全部'}
                          {t === 'sp' && '自保'}
                          {t === 'so' && '社交'}
                          {t === 'sx' && '性力'}
                        </button>
                      ))}
                    </div>

                    {/* Informative text */}
                    <div className="text-[11px] text-zinc-400 leading-relaxed font-sans text-center">
                      点击下方任何卡片，可直接调用 <span className={`${tc.textAccent} font-bold`}>云函数</span> 从云数据库拉取深度解析。
                    </div>

                    {/* Cards Grid list (All 27 Types available here!) */}
                    <div className="grid grid-cols-1 gap-3 max-h-[500px] overflow-y-auto pr-1 scrollbar-none">
                      {Object.values(PERSONALITY_TYPES)
                        .filter(pt => filterInstinct === 'all' || pt.instinct === filterInstinct)
                        .map((pt) => {
                          const realStats = stats?.distribution[pt.code] || 0;
                          return (
                            <motion.div
                              key={pt.code}
                              whileHover={{ scale: 1.01 }}
                              whileTap={{ scale: 0.99 }}
                              onClick={() => setSelectedLeaderboardType(pt)}
                              className={`${tc.cardBg} rounded-2xl p-3.5 flex items-center justify-between cursor-pointer hover:border-white/20 transition shadow-md backdrop-blur-sm transition-colors duration-1000`}
                            >
                              <div className="flex items-center space-x-3 MIN-W-0">
                                <span className="text-3xl shrink-0 filter drop-shadow">
                                  {pt.emoji}
                                </span>
                                <div className="truncate">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-white">{pt.name}</span>
                                    <span className="text-[9px] font-mono bg-white/10 border border-white/10 font-semibold px-1 py-0.2 rounded text-zinc-350 uppercase">
                                      {pt.code}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-zinc-300 mt-1 uppercase font-serif truncate">
                                    {pt.subtitle}
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className="text-[9px] text-zinc-400 font-semibold uppercase tracking-wider block">累计匹配数</span>
                                <span className={`text-xs font-bold font-mono ${tc.textAccent} mt-0.5 inline-block`}>
                                  {realStats.toLocaleString()} 人
                                </span>
                              </div>
                            </motion.div>
                          );
                        })}
                    </div>
                  </motion.div>
                )}

                {/* -------------------- 5. MY PROFILE / HISTORY -------------------- */}
                {currentPage === 'my' && (
                  <motion.div
                    key="my"
                    initial={{ opacity: 0, hover: { scale: 1.01 } }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="p-5 flex flex-col space-y-4"
                  >
                    {/* User Profile Info Card */}
                    <div className={`${tc.cardBg} rounded-2xl p-4 flex items-center space-x-4 shadow-xl backdrop-blur-sm transition-all duration-1000`}>
                      {/* Avatar */}
                      <div className={`w-12 h-12 rounded-full border-[2.5px] ${theme === 'wechat' ? 'border-[#07C160]/30 bg-[#07C160]/10' : theme === 'cyberpink' ? 'border-cyan-500/30 bg-cyan-500/10' : theme === 'sakura' ? 'border-rose-450/30 bg-[#ec4899]/10' : 'border-pink-500/30 bg-pink-500/10'} flex items-center justify-center text-2xl filter drop-shadow`}>
                        👑
                      </div>
                      <div className="grow">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-100">微信测试用户</span>
                          <span className={`text-[8px] ${tc.bgAccent} font-sans px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wide`}>
                            Cloud Active
                          </span>
                        </div>
                        <div className={`text-[10px] ${tc.textAccent} font-semibold mt-0.5 flex items-center gap-1`}>
                          <div className={`w-1.5 h-1.5 ${theme === 'wechat' ? 'bg-[#07C160]' : theme === 'cyberpink' ? 'bg-cyan-400' : theme === 'sakura' ? 'bg-rose-400' : 'bg-pink-500'} rounded-full animate-pulse`} />
                          <span>微信号：sbti_user_cloud</span>
                        </div>
                      </div>
                    </div>

                    {/* Stats Widget */}
                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className={`${tc.cardBg} backdrop-blur-sm p-3 rounded-xl transition-all duration-1000`}>
                        <span className="text-zinc-450 text-[10px] block font-bold uppercase tracking-wider">测验次数</span>
                        <span className={`text-lg font-bold font-mono ${tc.textAccent}`}>{history.length} 次</span>
                      </div>
                      <div className={`${tc.cardBg} backdrop-blur-sm p-3 rounded-xl transition-all duration-1000`}>
                        <span className="text-zinc-450 text-[10px] block font-bold uppercase tracking-wider">最近测算结果</span>
                        <span className={`text-xs font-bold ${theme === 'wechat' ? 'text-teal-400' : theme === 'cyberpink' ? 'text-cyan-300' : theme === 'sakura' ? 'text-rose-300' : 'text-purple-300'} mt-0.5 block uppercase truncate`}>
                          {history.length > 0 ? PERSONALITY_TYPES[history[0].resultCode]?.name : '暂无测验记录'}
                        </span>
                      </div>
                    </div>

                    {/* History database feed Title */}
                    <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-widest pt-2 flex items-center justify-between">
                      <span>📂 微信自建云数据库 (db.sbti_history)</span>
                      <span>{history.length} 条记录</span>
                    </h3>

                    {/* Records List container */}
                    <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1 scrollbar-none">
                      <AnimatePresence initial={false}>
                        {history.length === 0 ? (
                          <div className="text-center py-10 text-xs text-zinc-400 font-sans space-y-2">
                             <HelpCircle className="w-6 h-6 mx-auto text-zinc-500 animate-pulse" />
                            <div>云盘数据库暂无测验报告记录</div>
                            <button 
                              onClick={handleStartTest}
                              className={`${tc.textAccent} underline mt-2 inline-block font-bold hover:opacity-80 transition`}
                            >
                              立即开展首次诊断 →
                            </button>
                          </div>
                        ) : (
                          history.map((record) => {
                            const pObj = PERSONALITY_TYPES[record.resultCode];
                            if (!pObj) return null;
                            return (
                              <motion.div
                                key={record.id}
                                id={`history-card-${record.id}`}
                                initial={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ duration: 0.15 }}
                                onClick={() => {
                                    setActiveResult(pObj);
                                    setCalculatedScores(record.scores);
                                    setCurrentPage('result');
                                }}
                                className={`${tc.cardBg} hover:border-white/20 p-3 rounded-xl flex justify-between items-center cursor-pointer transition shadow-sm backdrop-blur-sm transition-all duration-1000`}
                              >
                                <div className="flex items-center space-x-3 min-w-0">
                                  <span className="text-2xl shrink-0">{pObj.emoji}</span>
                                  <div className="truncate">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-bold text-white">{pObj.name}</span>
                                      <span className="text-[9px] font-mono text-zinc-400 uppercase">{record.resultCode}</span>
                                    </div>
                                    <span className="text-[9px] text-zinc-400 block font-mono mt-0.5">
                                      {new Date(record.timestamp).toLocaleString()}
                                    </span>
                                  </div>
                                </div>

                                <button
                                  id={`delete-history-${record.id}`}
                                  onClick={(e) => handleDeleteHistory(record.id, e)}
                                  className="p-1.5 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/30 rounded-lg text-rose-350 transition focus:outline-none"
                                  title="从云数据库删除此记录"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </motion.div>
                            );
                          })
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            </div>

            {/* WeChat Mini Program Bottom Tab Bar */}
            {(currentPage === 'home' || currentPage === 'leaderboard' || currentPage === 'my') && (
              <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#121212]/35 border-t border-white/10 backdrop-blur-md flex justify-around items-center px-4 z-40">
                <button
                  id="tab-home"
                  onClick={() => setCurrentPage('home')}
                  className={`flex flex-col items-center justify-center space-y-1 w-16 h-full transition ${
                    currentPage === 'home' ? tc.tabActive : 'text-zinc-450 hover:text-zinc-200'
                  }`}
                >
                  <Compass className="w-5 h-5" />
                  <span className="text-[10px] font-bold">微信测试</span>
                </button>

                <button
                  id="tab-leaderboard"
                  onClick={() => setCurrentPage('leaderboard')}
                  className={`flex flex-col items-center justify-center space-y-1 w-16 h-full transition ${
                    currentPage === 'leaderboard' ? tc.tabActive : 'text-zinc-450 hover:text-zinc-200'
                  }`}
                >
                  <Trophy className="w-5 h-5" />
                  <span className="text-[10px] font-bold">排行榜</span>
                </button>

                <button
                  id="tab-my"
                  onClick={() => setCurrentPage('my')}
                  className={`flex flex-col items-center justify-center space-y-1 w-16 h-full transition ${
                    currentPage === 'my' ? tc.tabActive : 'text-zinc-450 hover:text-slate-300'
                  }`}
                >
                  <User className="w-5 h-5" />
                  <span className="text-[10px] font-bold">自建云盘</span>
                </button>
              </div>
            )}
            
          </div>
        </div>

      </div>

      {/* -------------------- MOCK WECHAT SHARE DIALOG SHEET POPUP -------------------- */}
      <AnimatePresence>
        {showSharePopup && (
          <div className="fixed inset-0 bg-black/80 flex items-end justify-center z-50 p-4">
            {/* Click to close backdrop overlay */}
            <div className="absolute inset-0" onClick={() => setShowSharePopup(false)} />
            
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className={`bg-gradient-to-b ${theme === 'wechat' ? 'from-[#0b1d11] to-[#040906]' : theme === 'cyberpink' ? 'from-[#110415] to-[#040108]' : theme === 'sakura' ? 'from-[#2e0d13]' : 'from-[#1c1d2e] to-[#0e0f18]'} border-t border-white/20 rounded-t-[32px] w-full max-w-[420px] p-6 space-y-6 relative z-50 backdrop-blur-3xl`}
            >
              {/* Optional share card header */}
              {activeResult ? (
                <div className={`${tc.cardBg} rounded-2xl p-4 flex items-center space-x-3.5 shadow-xl backdrop-blur-md`}>
                  <span className="text-4xl">{activeResult.emoji}</span>
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                      {activeResult.name} 
                      <span className={`text-[9px] font-mono ${tc.bgAccent} font-semibold px-1 py-0.2 rounded`}>
                        {activeResult.code}
                      </span>
                    </h4>
                    <p className="text-[11px] text-zinc-300 truncate mt-1">
                      已经过SBTI心理大师系统校准，朋友圈疯传中！
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center font-bold text-white">
                  SBTI 微信生态分享系统
                </div>
              )}

              {/* WeChat Share grid options */}
              <div className="grid grid-cols-4 gap-4 text-center">
                <button 
                  onClick={() => {
                    setCopyFeedback(true);
                    setTimeout(() => setCopyFeedback(false), 2000);
                  }}
                  className="flex flex-col items-center space-y-2 group"
                >
                  <div className="w-12 h-12 rounded-full bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/20 text-pink-400 flex items-center justify-center transition">
                    <Send className="w-5 h-5 text-pink-400" />
                  </div>
                  <span className="text-xs text-zinc-300 group-hover:text-white transition">发送给朋友</span>
                </button>

                <button 
                  onClick={() => {
                    setCopyFeedback(true);
                    setTimeout(() => setCopyFeedback(false), 2000);
                  }}
                  className="flex flex-col items-center space-y-2 group"
                >
                  <div className="w-12 h-12 rounded-full bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 text-purple-400 flex items-center justify-center transition">
                    <Compass className="w-5 h-5 text-purple-400" />
                  </div>
                  <span className="text-xs text-zinc-300 group-hover:text-white transition">分享到朋友圈</span>
                </button>

                <button 
                  onClick={() => {
                    setCopyFeedback(true);
                    setTimeout(() => setCopyFeedback(false), 2000);
                  }}
                  className="flex flex-col items-center space-y-2 group"
                >
                  <div className="w-12 h-12 rounded-full bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400 flex items-center justify-center transition">
                    <Activity className="w-5 h-5 text-indigo-400" />
                  </div>
                  <span className="text-xs text-zinc-300 group-hover:text-white transition">生成分享图</span>
                </button>

                <button 
                  onClick={() => {
                    setCopyFeedback(true);
                    setTimeout(() => setCopyFeedback(false), 2000);
                  }}
                  className="flex flex-col items-center space-y-2 group"
                >
                  <div className="w-12 h-12 rounded-full bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/20 text-yellow-500 flex items-center justify-center transition">
                    <Layers className="w-5 h-5 text-yellow-500 animate-pulse" />
                  </div>
                  <span className="text-xs text-zinc-300 group-hover:text-white transition">添加我的小程序</span>
                </button>
              </div>

              {/* Feedback toast */}
              <AnimatePresence>
                {copyFeedback && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs font-bold text-center py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span>🔗 微信分享链接/签名已成功生成到您的剪贴板！</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Close Bottom Button */}
              <button 
                id="close-share-sheet-btn"
                onClick={() => setShowSharePopup(false)}
                className="w-full bg-white/5 border border-white/10 hover:bg-white/10 py-3.5 rounded-xl text-sm font-bold text-white transition focus:outline-none"
              >
                取消
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* -------------------- 27 TYPES DETAIL OVERLAY SHEET POPUP -------------------- */}
      <AnimatePresence>
        {selectedLeaderboardType && (
          <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4">
            <div className="absolute inset-0" onClick={() => setSelectedLeaderboardType(null)} />
            
            <motion.div 
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="bg-gradient-to-b from-[#1c1d2e] to-[#0e0f18] border border-white/20 rounded-[32px] w-full max-w-[440px] max-h-[90vh] overflow-y-auto p-6 relative z-50 space-y-6 backdrop-blur-2xl scrollbar-none"
            >
              {/* Header card info */}
              <div className="text-center space-y-2 relative">
                <span className="text-6xl block">{selectedLeaderboardType.emoji}</span>
                <span className="text-xs font-mono font-bold text-pink-300 block bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-full uppercase inline-block mt-2">
                  {selectedLeaderboardType.code}
                </span>
                <h3 className="text-2xl font-black text-white tracking-tight">
                  {selectedLeaderboardType.name}
                </h3>
                <h5 className="text-xs text-zinc-300 font-serif italic">
                  {selectedLeaderboardType.subtitle}
                </h5>
              </div>

              {/* Keywords labels */}
              <div className="flex flex-wrap gap-1.5 justify-center">
                {selectedLeaderboardType.keywords.map((kw, idx) => (
                  <span 
                    key={idx} 
                    className="text-xs px-2.5 py-1 bg-white/10 border border-white/10 text-pink-300 rounded-full font-medium"
                  >
                    #{kw}
                  </span>
                ))}
              </div>

              {/* Description Body text */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2.5 backdrop-blur-sm">
                <div className="text-xs font-bold text-zinc-300 uppercase tracking-widest flex items-center gap-1">
                  <Compass className="w-4 h-4 text-pink-400 animate-spin" /> 人格深度说明 (微信云盘直读)
                </div>
                <p className="text-xs leading-relaxed text-zinc-200 font-sans">
                  {selectedLeaderboardType.summary}
                </p>
              </div>

              {/* Details and limits */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-pink-400 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-pink-400" /> 典型体现
                  </h4>
                  <ul className="text-[11px] text-zinc-300 space-y-1.5 list-disc pl-4 leading-relaxed font-sans">
                    {selectedLeaderboardType.details.map((dt, idx) => (
                      <li key={idx}>{dt}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-purple-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 text-purple-400" /> 隐秘弱点
                  </h4>
                  <ul className="text-[11px] text-zinc-300 space-y-1.5 list-disc pl-4 leading-relaxed font-sans">
                    {selectedLeaderboardType.potentialProblems.map((prob, idx) => (
                      <li key={idx}>{prob}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Close */}
              <button
                id="close-leaderboard-sheet"
                onClick={() => setSelectedLeaderboardType(null)}
                className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold py-4 rounded-full text-xs tracking-widest transition uppercase focus:outline-none shadow-lg shadow-pink-500/20"
              >
                返回阅读其他神仙人格
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
