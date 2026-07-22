/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { 
  Bell, AlertTriangle, CalendarDays, CalendarRange, 
  Coins, Search, CheckCircle, Landmark, LogOut, FileText,
  TrendingUp, RefreshCw, Smartphone, ChevronRight, User, Monitor
} from 'lucide-react';
import { Milestone, Contract, MilestoneStatus, DashboardStats } from '../types.js';
import { trackEvent } from '../lib/telemetry.js';
import { matchFields } from '../lib/search.js';

interface MobileViewProps {
  currentUser: { username: string; role: any } | null;
  onLogout: () => void;
  onOpenQuickBookkeeping: (contractId?: string, milestoneId?: string) => void;
  onViewModeChange?: (mode: 'auto' | 'pc' | 'mobile') => void;
  viewMode?: 'auto' | 'pc' | 'mobile';
}

export const MobileView: React.FC<MobileViewProps> = ({
  currentUser,
  onLogout,
  onOpenQuickBookkeeping,
  onViewModeChange,
  viewMode = 'auto'
}) => {
  const { t } = useLanguage();
  const [activeSegment, setActiveSegment] = useState<'overdue' | 'week' | 'month'>('week');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [allMilestones, setAllMilestones] = useState<Milestone[]>([]);
  const [allContracts, setAllContracts] = useState<Contract[]>([]);

  useEffect(() => {
    fetchMobileData();
    trackEvent('view_mobile_dashboard', 'navigation', '移动端自动载入极速对账提醒看板', 'MobileView');
  }, []);

  const fetchMobileData = async () => {
    try {
      setLoading(true);
      const resStats = await fetch('/api/dashboard/stats');
      const dataStats = await resStats.json();
      setStats(dataStats);

      const resContracts = await fetch('/api/contracts');
      const dataContracts = await resContracts.json();
      setAllContracts(dataContracts);

      const resMilestones = await fetch('/api/milestones');
      const dataMilestones = await resMilestones.json();
      setAllMilestones(dataMilestones);
    } catch (e) {
      console.error('Failed to load mobile dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  // Helper currency formatter
  const formatAmount = (num: number, currency: string = 'CNY') => {
    const symbol = (() => {
      switch (currency.toUpperCase()) {
        case 'USD': return '$';
        case 'EUR': return '€';
        case 'JPY': return '¥';
        case 'KRW': return '₩';
        case 'CNY':
        default: return '¥';
      }
    })();
    return `${symbol}${num.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  // Reminders Filter Logic (Matching the PC Dashboard filtering precisely for data consistency)
  const overdueMilestones = allMilestones.filter(m => {
    return m.expectedDate < '2026-07-17' && 
           !m.isDeleted && 
           m.status !== MilestoneStatus.COMPLETED &&
           m.status !== MilestoneStatus.TOLERATED;
  });

  const weekMilestones = allMilestones.filter(m => {
    return m.expectedDate >= '2026-07-13' && 
           m.expectedDate <= '2026-07-19' && 
           !m.isDeleted && 
           m.status !== MilestoneStatus.COMPLETED &&
           m.status !== MilestoneStatus.TOLERATED;
  });

  const monthMilestones = allMilestones.filter(m => {
    return m.expectedDate.startsWith('2026-07') && 
           !m.isDeleted && 
           m.status !== MilestoneStatus.COMPLETED &&
           m.status !== MilestoneStatus.TOLERATED;
  });

  // Apply search query filter
  const filterBySearch = (items: Milestone[]) => {
    if (!searchQuery.trim()) return items;
    return items.filter(m => {
      const contract = allContracts.find(c => c.id === m.contractId);
      const fieldsToMatch = [
        m.name, 
        m.contractName || '', 
        m.contractNumber || '',
        contract?.name || '',
        contract?.code || '',
        contract?.merchantName || ''
      ];
      return matchFields(fieldsToMatch, searchQuery);
    });
  };

  const displayOverdue = filterBySearch(overdueMilestones);
  const displayWeek = filterBySearch(weekMilestones);
  const displayMonth = filterBySearch(monthMilestones);

  // Total summary calculations for statistics badges
  const sumAmounts = (items: Milestone[]) => {
    return items.reduce((acc, curr) => acc + (curr.expectedAmount - curr.receivedAmount), 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0E0E11] flex flex-col items-center justify-center p-6">
        <div className="w-10 h-10 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mb-3"></div>
        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">正在进入移动端提醒面板...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0E0E11] flex flex-col pb-12 select-none font-sans">
      
      {/* Mobile Top App Bar */}
      <header className="sticky top-0 z-40 bg-white dark:bg-[#1C1C21] border-b border-gray-100 dark:border-[#2E2E35] px-4 py-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center text-sm font-black">
              管
            </div>
            <div>
              <h1 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1">
                AI管家 
                <span className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-[8px] font-black rounded-sm flex items-center gap-0.5">
                  <Smartphone size={8} /> 移动端
                </span>
              </h1>
              <p className="text-[9px] text-gray-400">极速收付款对账提醒</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onViewModeChange && (
              <button
                onClick={() => {
                  onViewModeChange('pc');
                  trackEvent('switch_view_mode', 'interaction', '移动端切换到电脑端', 'MobileView');
                }}
                className="px-2 py-1 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-300 rounded-lg text-[9px] font-bold transition cursor-pointer flex items-center gap-0.5 active:scale-95"
                title="切换到电脑版"
              >
                <Monitor size={10} />
                <span>电脑端</span>
              </button>
            )}

            <div className="flex items-center gap-1.5 px-2 py-1 bg-gray-100 dark:bg-[#25252b] rounded-full text-[9px] font-medium text-gray-600 dark:text-gray-300">
              <User size={10} />
              <span className="font-bold truncate max-w-[60px]">{currentUser?.username}</span>
            </div>
            <button
              onClick={onLogout}
              className="p-1.5 text-gray-400 hover:text-red-500 rounded-full bg-gray-50 dark:bg-[#25252b] transition cursor-pointer"
              title="退出登录"
            >
              <LogOut size={12} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 px-4 py-4 space-y-4">
        
        {/* Statistics Ring Grid */}
        <div className="grid grid-cols-3 gap-2">
          {/* Week Stat Card */}
          <button 
            onClick={() => setActiveSegment('week')}
            className={`p-2.5 rounded-2xl border transition text-left flex flex-col justify-between ${
              activeSegment === 'week' 
                ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/40' 
                : 'bg-white dark:bg-[#1C1C21] border-gray-100 dark:border-[#2E2E35]'
            }`}
          >
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">本周待收</span>
            <div className="mt-1">
              <span className="text-sm font-mono font-black text-blue-600 dark:text-blue-400">
                {formatAmount(sumAmounts(weekMilestones))}
              </span>
              <span className="text-[8px] text-gray-400 block">{weekMilestones.length} 个收款节点</span>
            </div>
          </button>

          {/* Month Stat Card */}
          <button 
            onClick={() => setActiveSegment('month')}
            className={`p-2.5 rounded-2xl border transition text-left flex flex-col justify-between ${
              activeSegment === 'month' 
                ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/40' 
                : 'bg-white dark:bg-[#1C1C21] border-gray-100 dark:border-[#2E2E35]'
            }`}
          >
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">本月待收</span>
            <div className="mt-1">
              <span className="text-sm font-mono font-black text-emerald-600 dark:text-emerald-400">
                {formatAmount(sumAmounts(monthMilestones))}
              </span>
              <span className="text-[8px] text-gray-400 block">{monthMilestones.length} 个收款节点</span>
            </div>
          </button>

          {/* Overdue Stat Card */}
          <button 
            onClick={() => setActiveSegment('overdue')}
            className={`p-2.5 rounded-2xl border transition text-left flex flex-col justify-between ${
              activeSegment === 'overdue' 
                ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/40' 
                : 'bg-white dark:bg-[#1C1C21] border-gray-100 dark:border-[#2E2E35]'
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">已逾期</span>
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            </div>
            <div className="mt-1">
              <span className="text-sm font-mono font-black text-red-600 dark:text-red-400">
                {formatAmount(sumAmounts(overdueMilestones))}
              </span>
              <span className="text-[8px] text-gray-400 block">{overdueMilestones.length} 个收款节点</span>
            </div>
          </button>
        </div>

        {/* Mobile Search Bar */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
            <Search size={14} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索合同、合作商或收款节点..."
            className="w-full pl-9 pr-8 py-2.5 bg-white dark:bg-[#1C1C21] border border-gray-200 dark:border-[#2E2E35] rounded-xl text-xs text-gray-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-600 shadow-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:hover:text-white"
            >
              <RefreshCw size={12} className="animate-spin-once" />
            </button>
          )}
        </div>

        {/* Segmented Navigation bar */}
        <div className="flex bg-gray-100 dark:bg-[#202025] p-1 rounded-xl">
          <button
            onClick={() => setActiveSegment('week')}
            className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all ${
              activeSegment === 'week'
                ? 'bg-white dark:bg-[#2E2E35] text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            本周计划 ({displayWeek.length})
          </button>
          <button
            onClick={() => setActiveSegment('month')}
            className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all ${
              activeSegment === 'month'
                ? 'bg-white dark:bg-[#2E2E35] text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            本月计划 ({displayMonth.length})
          </button>
          <button
            onClick={() => setActiveSegment('overdue')}
            className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all ${
              activeSegment === 'overdue'
                ? 'bg-white dark:bg-[#2E2E35] text-red-600 dark:text-red-400 shadow-xs'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            已逾期催款 ({displayOverdue.length})
          </button>
        </div>

        {/* Milestone Reminders List */}
        <div className="space-y-3">
          {activeSegment === 'overdue' && (
            <>
              {displayOverdue.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400 bg-white dark:bg-[#1C1C21] rounded-2xl border border-gray-100 dark:border-[#2E2E35]">
                  暂无逾期收款计划 🎉
                </div>
              ) : (
                displayOverdue.map(m => (
                  <div 
                    key={m.id} 
                    className="p-4 bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl shadow-xs space-y-3"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="space-y-0.5">
                        <span className="px-2 py-0.5 bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-[9px] font-black rounded-md">
                          已逾期
                        </span>
                        <h4 className="text-xs font-bold text-gray-950 dark:text-white mt-1">
                          {m.name}
                        </h4>
                        <p className="text-[10px] text-gray-400">
                          合同：{m.contractName}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-black text-red-600 dark:text-red-400 whitespace-nowrap">
                        {formatAmount(m.expectedAmount - m.receivedAmount)}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-gray-50 dark:border-[#2E2E35]/60 flex items-center justify-between text-[10px] text-gray-400">
                      <span>应收日期: <strong className="text-red-500">{m.expectedDate}</strong></span>
                      <button
                        onClick={() => onOpenQuickBookkeeping(m.contractId, m.id)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold rounded-lg transition shadow-xs flex items-center gap-1 active:scale-95 cursor-pointer"
                      >
                        <Landmark size={10} />
                        快速核销
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {activeSegment === 'week' && (
            <>
              {displayWeek.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400 bg-white dark:bg-[#1C1C21] rounded-2xl border border-gray-100 dark:border-[#2E2E35]">
                  本周暂无待收计划
                </div>
              ) : (
                displayWeek.map(m => (
                  <div 
                    key={m.id} 
                    className="p-4 bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl shadow-xs space-y-3"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="space-y-0.5">
                        <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[9px] font-black rounded-md">
                          本周待收
                        </span>
                        <h4 className="text-xs font-bold text-gray-950 dark:text-white mt-1">
                          {m.name}
                        </h4>
                        <p className="text-[10px] text-gray-400">
                          合同：{m.contractName}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-black text-blue-600 dark:text-blue-400 whitespace-nowrap">
                        {formatAmount(m.expectedAmount - m.receivedAmount)}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-gray-50 dark:border-[#2E2E35]/60 flex items-center justify-between text-[10px] text-gray-400">
                      <span>应收日期: <strong className="text-blue-500">{m.expectedDate}</strong></span>
                      <button
                        onClick={() => onOpenQuickBookkeeping(m.contractId, m.id)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold rounded-lg transition shadow-xs flex items-center gap-1 active:scale-95 cursor-pointer"
                      >
                        <Landmark size={10} />
                        快速核销
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {activeSegment === 'month' && (
            <>
              {displayMonth.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400 bg-white dark:bg-[#1C1C21] rounded-2xl border border-gray-100 dark:border-[#2E2E35]">
                  本月暂无待收计划
                </div>
              ) : (
                displayMonth.map(m => (
                  <div 
                    key={m.id} 
                    className="p-4 bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl shadow-xs space-y-3"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="space-y-0.5">
                        <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[9px] font-black rounded-md">
                          本月待收
                        </span>
                        <h4 className="text-xs font-bold text-gray-950 dark:text-white mt-1">
                          {m.name}
                        </h4>
                        <p className="text-[10px] text-gray-400">
                          合同：{m.contractName}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {formatAmount(m.expectedAmount - m.receivedAmount)}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-gray-50 dark:border-[#2E2E35]/60 flex items-center justify-between text-[10px] text-gray-400">
                      <span>应收日期: <strong className="text-emerald-500">{m.expectedDate}</strong></span>
                      <button
                        onClick={() => onOpenQuickBookkeeping(m.contractId, m.id)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold rounded-lg transition shadow-xs flex items-center gap-1 active:scale-95 cursor-pointer"
                      >
                        <Landmark size={10} />
                        快速核销
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}
        </div>

        {/* Global Floating Quick Bookkeeping trigger button (Mobile optimization) */}
        <div className="pt-4 text-center">
          <button
            onClick={() => onOpenQuickBookkeeping()}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
          >
            <Coins size={14} />
            <span>极速资金收款录入 (快速记账)</span>
          </button>
        </div>

      </main>
    </div>
  );
};
