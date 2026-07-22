/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  BarChart as RechartsBarChart, Bar, XAxis, YAxis, Tooltip, Legend, 
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, CartesianGrid 
} from 'recharts';
import { 
  Search, Trash2, Download, RefreshCw, BarChart2, MousePointerClick, 
  Layers, User, Calendar, FileJson, AlertCircle, Info 
} from 'lucide-react';
import { TelemetryEvent } from '../types.js';
import { matchFields } from '../lib/search.js';

export const TelemetryStats: React.FC = () => {
  const [events, setEvents] = useState<TelemetryEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [pageFilter, setPageFilter] = useState<string>('ALL');

  // Load telemetry data
  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/telemetry');
      if (res.ok) {
        const data = await res.json();
        // Sort newest first for table
        setEvents(data || []);
      }
    } catch (err) {
      console.error('Failed to load telemetry events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // Clear tracking data
  const handleClearTelemetry = async () => {
    if (!window.confirm('您确定要清除所有系统埋点统计数据吗？此操作不可逆！')) {
      return;
    }
    try {
      const res = await fetch('/api/telemetry', { method: 'DELETE' });
      if (res.ok) {
        setEvents([]);
        alert('系统埋点数据已成功重置清空');
      } else {
        const errData = await res.json();
        alert(errData.error || '重置失败');
      }
    } catch (err) {
      console.error('Clear telemetry error:', err);
    }
  };

  // Export as JSON
  const handleExportJSON = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(events, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `contract_telemetry_export_${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err) {
      console.error('Export telemetry failed:', err);
    }
  };

  // Filter events
  const filteredEvents = events.filter(evt => {
    const matchesSearch = matchFields([evt.name, evt.description, evt.operator, evt.page], searchQuery);
    
    const matchesCategory = categoryFilter === 'ALL' || evt.category === categoryFilter;
    const matchesPage = pageFilter === 'ALL' || evt.page === pageFilter;

    return matchesSearch && matchesCategory && matchesPage;
  });

  // Calculate stats
  const totalCount = events.length;
  const businessLogicCount = events.filter(e => e.category === 'business_logic').length;
  const uniqueActionNames = Array.from(new Set(events.map(e => e.name))).length;
  const activeOperators = Array.from(new Set(events.map(e => e.operator))).length;

  // Prepare chart data: Daily trend for the past 7 days
  const getTimelineData = () => {
    const dailyMap: Record<string, { date: string; interaction: number; navigation: number; business_logic: number }> = {};
    const today = new Date();
    
    // Initialize 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 24 * 3600 * 1000);
      const dateStr = d.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
      dailyMap[dateStr] = { date: dateStr, interaction: 0, navigation: 0, business_logic: 0 };
    }

    events.forEach(evt => {
      const evtDate = new Date(evt.timestamp);
      const dateStr = evtDate.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
      if (dailyMap[dateStr]) {
        if (evt.category === 'interaction') dailyMap[dateStr].interaction++;
        else if (evt.category === 'navigation') dailyMap[dateStr].navigation++;
        else if (evt.category === 'business_logic') dailyMap[dateStr].business_logic++;
      }
    });

    return Object.values(dailyMap);
  };

  // Prepare chart data: Category Pie distribution
  const getCategoryPieData = () => {
    const counts = { interaction: 0, navigation: 0, business_logic: 0 };
    events.forEach(e => {
      if (e.category === 'interaction') counts.interaction++;
      else if (e.category === 'navigation') counts.navigation++;
      else if (e.category === 'business_logic') counts.business_logic++;
    });

    return [
      { name: '用户交互 (Interaction)', value: counts.interaction, color: '#3B82F6' },
      { name: '页面导向 (Navigation)', value: counts.navigation, color: '#10B981' },
      { name: '核心业务操作 (Business)', value: counts.business_logic, color: '#F59E0B' }
    ].filter(item => item.value > 0);
  };

  // Get Top 5 events
  const getTopEventsData = () => {
    const nameMap: Record<string, { name: string; count: number; category: string }> = {};
    events.forEach(e => {
      if (!nameMap[e.name]) {
        nameMap[e.name] = { name: e.name, count: 0, category: e.category };
      }
      nameMap[e.name].count++;
    });

    return Object.values(nameMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  // Unique pages
  const uniquePages = Array.from(new Set(events.map(e => e.page)));

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  const timelineData = getTimelineData();
  const categoryPieData = getCategoryPieData();
  const topEventsData = getTopEventsData();

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      
      {/* Scrollable Container */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        
        {/* Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-[#1D2132] dark:to-[#171A27] p-6 rounded-2xl border border-blue-100/40 dark:border-blue-900/20">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <BarChart2 className="text-blue-500" size={18} />
              全链路用户埋点统计与行为轨迹分析
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              通过无感自动及精细交互埋点，采集系统在客户透视、合同核销、审计等场景下的交互动作，提供科学的数据分析辅助，指导产品后续演进。
            </p>
          </div>
          <div className="flex gap-2">
            <button
              id="telemetry-refresh-btn"
              onClick={fetchEvents}
              className="px-3 py-1.5 bg-white dark:bg-[#25252D] hover:bg-gray-50 dark:hover:bg-[#2E2E35] border border-gray-200 dark:border-[#2E2E35] rounded-xl text-xs text-gray-700 dark:text-gray-300 font-bold flex items-center gap-1.5 cursor-pointer transition shadow-xs"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              <span>刷新数据</span>
            </button>
            <button
              id="telemetry-export-btn"
              onClick={handleExportJSON}
              className="px-3 py-1.5 bg-white dark:bg-[#25252D] hover:bg-gray-50 dark:hover:bg-[#2E2E35] border border-gray-200 dark:border-[#2E2E35] rounded-xl text-xs text-gray-700 dark:text-gray-300 font-bold flex items-center gap-1.5 cursor-pointer transition shadow-xs"
            >
              <Download size={13} />
              <span>导出JSON</span>
            </button>
            <button
              id="telemetry-clear-btn"
              onClick={handleClearTelemetry}
              className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Trash2 size={13} />
              <span>重置埋点</span>
            </button>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] text-gray-400 dark:text-gray-500 font-bold block uppercase tracking-wider">全部埋点数据流量</span>
              <span className="text-2xl font-display font-extrabold text-gray-900 dark:text-white block tracking-tight">
                {totalCount} <span className="text-xs font-normal text-gray-400">次触发</span>
              </span>
            </div>
            <div className="p-3 bg-blue-500/10 text-blue-500 rounded-xl">
              <MousePointerClick size={20} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] text-gray-400 dark:text-gray-500 font-bold block uppercase tracking-wider">核心业务操作事件</span>
              <span className="text-2xl font-display font-extrabold text-yellow-600 dark:text-yellow-400 block tracking-tight">
                {businessLogicCount} <span className="text-xs font-normal text-gray-400">次触发</span>
              </span>
            </div>
            <div className="p-3 bg-yellow-500/10 text-yellow-500 rounded-xl">
              <Layers size={20} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] text-gray-400 dark:text-gray-500 font-bold block uppercase tracking-wider">独立触发操作指令</span>
              <span className="text-2xl font-display font-extrabold text-emerald-600 dark:text-emerald-400 block tracking-tight">
                {uniqueActionNames} <span className="text-xs font-normal text-gray-400">个模块</span>
              </span>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
              <BarChart2 size={20} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] text-gray-400 dark:text-gray-500 font-bold block uppercase tracking-wider">活跃操作管理员</span>
              <span className="text-2xl font-display font-extrabold text-purple-600 dark:text-purple-400 block tracking-tight">
                {activeOperators} <span className="text-xs font-normal text-gray-400">位账户</span>
              </span>
            </div>
            <div className="p-3 bg-purple-500/10 text-purple-500 rounded-xl">
              <User size={20} />
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trend Area Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">📈 近 7 日用户行为活跃度走势</h3>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">按行为类别聚合近一周每日捕获的埋点发生频次，评估系统活跃度。</p>
            </div>
            <div className="h-64">
              {totalCount === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400">
                  <AlertCircle size={32} className="mb-2" />
                  <span className="text-xs">暂无埋点数据，图表未激活</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timelineData}>
                    <defs>
                      <linearGradient id="colorInteraction" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorBusiness" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2E2E35" opacity={0.08} />
                    <XAxis dataKey="date" stroke="#888" fontSize={10} tickLine={false} />
                    <YAxis stroke="#888" fontSize={10} tickLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1C1C21', borderColor: '#2E2E35', borderRadius: '8px' }}
                      labelStyle={{ color: '#fff', fontWeight: 'bold', fontSize: '11px' }}
                      itemStyle={{ fontSize: '11px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                    <Area type="monotone" name="页面跳转/导航" dataKey="navigation" stroke="#10B981" fillOpacity={0} strokeWidth={2} />
                    <Area type="monotone" name="交互操作" dataKey="interaction" stroke="#3B82F6" fill="url(#colorInteraction)" strokeWidth={2} />
                    <Area type="monotone" name="业务核心操作" dataKey="business_logic" stroke="#F59E0B" fill="url(#colorBusiness)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Category Distribution Pie */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">🍩 动作类别数据流量分配</h3>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">剖析行为在互动、菜单跳转和业务管理上的流量占比。</p>
            </div>
            <div className="h-64 flex flex-col items-center justify-center">
              {totalCount === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400">
                  <AlertCircle size={32} className="mb-2" />
                  <span className="text-xs">暂无数据</span>
                </div>
              ) : (
                <>
                  <div className="w-full h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {categoryPieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value) => [`${value}次`, '点击数']}
                          contentStyle={{ backgroundColor: '#1C1C21', borderColor: '#2E2E35', borderRadius: '8px', fontSize: '10px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  
                  {/* Legend lists */}
                  <div className="w-full space-y-1.5 mt-2">
                    {categoryPieData.map((entry, idx) => {
                      const percentage = ((entry.value / totalCount) * 100).toFixed(1);
                      return (
                        <div key={idx} className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                          <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }}></div>
                            <span className="font-medium truncate max-w-44">{entry.name}</span>
                          </div>
                          <span className="font-mono text-[11px] font-bold text-gray-800 dark:text-gray-200">{entry.value}次 ({percentage}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Top 5 actions bar & info block */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Top 5 action list */}
          <div className="lg:col-span-2 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">🔥 最频繁使用的功能指令 Top 5</h3>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">统计触发频度最高的交互指令，用以验证产品设计的流线体验和核心价值。</p>
            </div>
            
            <div className="space-y-3">
              {topEventsData.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-400">暂无事件排行</div>
              ) : (
                topEventsData.map((item, idx) => {
                  const maxCount = topEventsData[0].count;
                  const ratio = Math.max(10, (item.count / maxCount) * 100);
                  const color = item.category === 'business_logic' ? '#F59E0B' : item.category === 'navigation' ? '#10B981' : '#3B82F6';
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-gray-700 dark:text-gray-300">
                        <span className="font-mono text-xs font-bold flex items-center gap-2 text-gray-900 dark:text-white">
                          <span className="inline-flex w-4 h-4 items-center justify-center bg-gray-100 dark:bg-[#232329] text-[10px] rounded-full text-gray-500">{idx + 1}</span>
                          {item.name}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-gray-500 dark:text-gray-400">触发 {item.count} 次</span>
                      </div>
                      <div className="w-full bg-gray-100 dark:bg-[#232329] h-2 rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full transition-all duration-500" 
                          style={{ width: `${ratio}%`, backgroundColor: color }}
                        ></div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Guide & Value proposition card */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-6 shadow-xs space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5 uppercase tracking-wider">
                <Info size={14} className="text-blue-500" />
                埋点采集对进化的商业价值
              </h4>
              <ul className="space-y-2.5 text-xs text-gray-500 dark:text-gray-400 leading-relaxed list-disc list-inside">
                <li><strong className="text-gray-700 dark:text-gray-300">流失率归因</strong>: 可根据 {"「新建合同 -> 添加收款阶段 -> 平账核销」"} 的阶段日志，计算业务漏斗转化，发现体验阻碍。</li>
                <li><strong className="text-gray-700 dark:text-gray-300">高频指令加速</strong>: 合同检索与快速平账具有极高黏性，未来可将这些模块提供全局快捷指令 (如 Cmd+K 智能触发)。</li>
                <li><strong className="text-gray-700 dark:text-gray-300">无感体验改进</strong>: 无感采集用户交互不仅能了解活跃度，还能避免由于弹窗询问带来的用户反感。</li>
              </ul>
            </div>
            
            <div className="p-3 bg-gray-50 dark:bg-[#232329] rounded-xl flex items-start gap-2 border border-gray-100 dark:border-[#2E2E35]">
              <FileJson className="text-blue-500 shrink-0 mt-0.5" size={14} />
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-gray-800 dark:text-gray-300 block">数据导出支持</span>
                <span className="text-[9px] text-gray-400 dark:text-gray-500 block">您可以一键导出全量埋点轨迹数据至 Excel/BI 或本地 Python 脚本中进一步多维深度挖掘。</span>
              </div>
            </div>
          </div>
        </div>

        {/* Data List Section */}
        <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">📋 行为日志流水明细明册 ({filteredEvents.length} 条数据)</h3>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">显示详细的操作流水，支持对指令名、描述和操作人进行全局即时检索。</p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Category selector */}
              <select
                id="telemetry-category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#1C1C21] text-xs text-gray-700 dark:text-gray-300 focus:outline-none cursor-pointer"
              >
                <option value="ALL">全部类型</option>
                <option value="interaction">交互动作 (Interaction)</option>
                <option value="navigation">页面导航 (Navigation)</option>
                <option value="business_logic">核心业务操作 (Business)</option>
              </select>

              {/* Page selector */}
              <select
                id="telemetry-page-filter"
                value={pageFilter}
                onChange={(e) => setPageFilter(e.target.value)}
                className="px-2.5 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#1C1C21] text-xs text-gray-700 dark:text-gray-300 focus:outline-none cursor-pointer"
              >
                <option value="ALL">全部页面</option>
                {uniquePages.map((p, idx) => (
                  <option key={idx} value={p}>{p}</option>
                ))}
              </select>

              {/* Search input */}
              <div className="relative w-48">
                <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-gray-400">
                  <Search size={12} />
                </span>
                <input
                  id="telemetry-search-input"
                  type="text"
                  placeholder="搜索埋点..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-7 pr-3 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#1C1C21] text-xs text-gray-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="border border-gray-100 dark:border-[#2E2E35] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 dark:bg-[#232329] text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">
                    <th className="p-3">事件时间 (UTC)</th>
                    <th className="p-3">事件指令名</th>
                    <th className="p-3">行为分类</th>
                    <th className="p-3">所在页面</th>
                    <th className="p-3">操作主体</th>
                    <th className="p-3">动作描述</th>
                    <th className="p-3">日志元数据</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#2E2E35] text-xs">
                  {filteredEvents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-xs text-gray-400 dark:text-gray-500">
                        未匹配到符合条件的埋点记录
                      </td>
                    </tr>
                  ) : (
                    filteredEvents.slice().reverse().map((evt) => (
                      <tr key={evt.id} className="hover:bg-gray-50/50 dark:hover:bg-[#232329]/30 transition-colors">
                        <td className="p-3 font-mono text-[10px] text-gray-400 dark:text-gray-500 truncate max-w-44">
                          {new Date(evt.timestamp).toLocaleString('zh-CN')}
                        </td>
                        <td className="p-3 font-mono font-bold text-gray-800 dark:text-gray-200 text-xs">
                          {evt.name}
                        </td>
                        <td className="p-3">
                          <span className={`px-1.5 py-0.5 rounded-[5px] text-[9px] font-bold ${
                            evt.category === 'business_logic' 
                              ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400' 
                              : evt.category === 'navigation'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                          }`}>
                            {evt.category === 'business_logic' ? '业务操作' : evt.category === 'navigation' ? '菜单导向' : '用户互动'}
                          </span>
                        </td>
                        <td className="p-3 text-gray-500 dark:text-gray-400 font-medium">
                          {evt.page}
                        </td>
                        <td className="p-3 font-mono text-gray-600 dark:text-gray-300">
                          {evt.operator}
                        </td>
                        <td className="p-3 text-gray-700 dark:text-gray-300">
                          {evt.description}
                        </td>
                        <td className="p-3 font-mono text-[10px] text-gray-400 dark:text-gray-500 truncate max-w-44" title={evt.metadata}>
                          {evt.metadata || <span className="text-gray-300 dark:text-gray-600">-</span>}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
