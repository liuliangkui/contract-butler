/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { Search, ShieldAlert, Clock, User, FileClock } from 'lucide-react';
import { AuditLog } from '../types.js';
import { matchFields } from '../lib/search.js';

export const AuditLogs: React.FC = () => {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/logs');
      const data = await res.json();
      setLogs(data);
    } catch (e) {
      console.error('Failed to load logs:', e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = logs.filter(log => 
    matchFields([log.description, log.module, log.operator, log.action], searchQuery)
  );

  return (
    <div id="logs-tab-view" className="flex-1 overflow-y-auto p-8 bg-gray-50 dark:bg-[#121215] flex flex-col select-none">
      {/* Search & Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 shrink-0 gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShieldAlert size={20} className="text-brand-primary" />
            {t('logs')}
          </h2>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            不可篡改的全链路合规操作审计。详细记录每一笔客户、合同台账变动、资金核销以及平账细节。
          </p>
        </div>

        <div className="flex gap-4">
          <div className="relative w-64">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
              <Search size={14} />
            </span>
            <input
              id="logs-search-input"
              type="text"
              placeholder="搜索审计行为、操作模块或说明..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#1C1C21] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
            />
          </div>
        </div>
      </div>

      {/* Main logs timeline */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div id="logs-empty-state" className="flex-1 flex flex-col items-center justify-center bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-12 shadow-sm">
          <svg className="w-32 h-32 text-gray-200 dark:text-gray-800 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">当前无任何可供追溯的审计日志</span>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl shadow-sm overflow-hidden flex-1 flex flex-col">
          <div className="overflow-x-auto flex-1">
            <table id="logs-table" className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F8FA] dark:bg-[#232329] border-b border-gray-100 dark:border-[#2E2E35] text-[11px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">
                  <th className="py-4 px-6 w-48">发生时间 (UTC)</th>
                  <th className="py-4 px-6 w-36">操作员 / 角色</th>
                  <th className="py-4 px-6 w-32">审计模块</th>
                  <th className="py-4 px-6 w-32">操作行为</th>
                  <th className="py-4 px-6">合规详情说明</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-gray-100 dark:divide-[#2E2E35]">
                {filtered.map((log) => (
                  <tr 
                    id={`log-row-${log.id}`}
                    key={log.id} 
                    className="hover:bg-gray-50/50 dark:hover:bg-[#232329]/30 transition-colors"
                  >
                    <td className="py-4 px-6 font-mono text-gray-500 dark:text-gray-400">
                      <div className="flex items-center gap-1.5">
                        <Clock size={12} className="text-gray-400 shrink-0" />
                        <span>{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5">
                        <User size={12} className="text-brand-primary shrink-0" />
                        <span className="font-semibold text-gray-800 dark:text-gray-200">{log.operator}</span>
                        <span className="text-[9px] px-1 bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400 rounded">
                          {log.role}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-brand-primary dark:bg-blue-950/30 dark:text-blue-400 font-bold text-[10px]">
                        {log.module}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-mono font-bold text-gray-600 dark:text-gray-300 uppercase text-[10px]">
                      {log.action}
                    </td>
                    <td className="py-4 px-6 font-medium text-gray-700 dark:text-gray-300">
                      {log.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
