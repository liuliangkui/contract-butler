/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { Trash2, RotateCcw, Landmark, Users, FileText, AlertCircle } from 'lucide-react';
import { Merchant, Contract, Milestone } from '../types.js';

export const RecycleBin: React.FC = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'merchants' | 'contracts' | 'milestones'>('merchants');
  const [recycleData, setRecycleData] = useState<{ merchants: Merchant[]; contracts: Contract[]; milestones: Milestone[] }>({
    merchants: [],
    contracts: [],
    milestones: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecycleBin();
  }, []);

  const fetchRecycleBin = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/recycle-bin');
      const data = await res.json();
      setRecycleData(data);
    } catch (e) {
      console.error('Failed to fetch recycle bin contents:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (type: 'merchant' | 'contract' | 'milestone', id: string) => {
    try {
      const res = await fetch(`/api/recycle-bin/${type}/${id}/restore`, { method: 'POST' });
      if (res.ok) {
        fetchRecycleBin();
      }
    } catch (e) {
      console.error('Failed to restore item:', e);
    }
  };

  const isEmpty = recycleData.merchants.length === 0 && 
                  recycleData.contracts.length === 0 && 
                  recycleData.milestones.length === 0;

  return (
    <div id="recycle-bin-view" className="flex-1 overflow-y-auto p-8 bg-gray-50 dark:bg-[#121215] flex flex-col select-none">
      {/* Top action bar */}
      <div className="mb-8 shrink-0">
        <h2 className="text-xl font-display font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
          <Trash2 size={20} className="text-brand-primary" />
          系统回收站与安全备份
        </h2>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          严禁物理抹除业务资产。在此可查看并撤销恢复已被软删除的客户信息、合同书或款项节点。
        </p>
      </div>

      {/* Tabs */}
      <div className="flex bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-xl p-1 mb-6 max-w-sm shrink-0 self-start">
        <button
          id="recycle-tab-merchants"
          onClick={() => setActiveTab('merchants')}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition ${
            activeTab === 'merchants' 
              ? 'bg-brand-primary text-white' 
              : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-[#232329]'
          }`}
        >
          <Users size={12} />
          <span>客户 ({recycleData.merchants.length})</span>
        </button>
        <button
          id="recycle-tab-contracts"
          onClick={() => setActiveTab('contracts')}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition ${
            activeTab === 'contracts' 
              ? 'bg-brand-primary text-white' 
              : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-[#232329]'
          }`}
        >
          <FileText size={12} />
          <span>合同 ({recycleData.contracts.length})</span>
        </button>
        <button
          id="recycle-tab-milestones"
          onClick={() => setActiveTab('milestones')}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition ${
            activeTab === 'milestones' 
              ? 'bg-brand-primary text-white' 
              : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-[#232329]'
          }`}
        >
          <Landmark size={12} />
          <span>付款节点 ({recycleData.milestones.length})</span>
        </button>
      </div>

      {/* Lists */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
        </div>
      ) : isEmpty ? (
        <div id="recycle-empty-state" className="flex-1 flex flex-col items-center justify-center bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-12 shadow-sm">
          <Trash2 size={40} className="text-gray-300 dark:text-gray-700 mb-4" />
          <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">回收站一片寂静，没有任何已软删除的资产</span>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl shadow-sm overflow-hidden flex-1 flex flex-col">
          <div className="overflow-y-auto flex-1">
            {activeTab === 'merchants' && (
              <table id="recycle-merchants-table" className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7F8FA] dark:bg-[#232329] border-b border-gray-100 dark:border-[#2E2E35] text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase">
                    <th className="py-3 px-6">客户名称</th>
                    <th className="py-3 px-6">信用代码</th>
                    <th className="py-3 px-6">联系人</th>
                    <th className="py-3 px-6">删除时间</th>
                    <th className="py-3 px-6 text-center">操作</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-gray-100 dark:divide-[#2E2E35]">
                  {recycleData.merchants.map((m) => (
                    <tr id={`recycle-row-merchant-${m.id}`} key={m.id} className="hover:bg-gray-50/50 dark:hover:bg-[#232329]/30">
                      <td className="py-3.5 px-6 font-bold text-gray-800 dark:text-gray-200">{m.name}</td>
                      <td className="py-3.5 px-6 font-mono text-gray-500">{m.code}</td>
                      <td className="py-3.5 px-6">{m.contactPerson}</td>
                      <td className="py-3.5 px-6 font-mono text-gray-400">{new Date(m.updateTime).toLocaleString()}</td>
                      <td className="py-3.5 px-6 text-center">
                        <button
                          id={`restore-merchant-${m.id}`}
                          onClick={() => handleRestore('merchant', m.id)}
                          className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white text-[10px] font-bold rounded-lg button-press-feedback transition shadow-xs flex items-center gap-1.5 mx-auto cursor-pointer"
                        >
                          <RotateCcw size={10} />
                          <span>一键恢复</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'contracts' && (
              <table id="recycle-contracts-table" className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7F8FA] dark:bg-[#232329] border-b border-gray-100 dark:border-[#2E2E35] text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase">
                    <th className="py-3 px-6">合同名称</th>
                    <th className="py-3 px-6">合同编号</th>
                    <th className="py-3 px-6">合同金额</th>
                    <th className="py-3 px-6">删除时间</th>
                    <th className="py-3 px-6 text-center">操作</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-gray-100 dark:divide-[#2E2E35]">
                  {recycleData.contracts.map((c) => (
                    <tr id={`recycle-row-contract-${c.id}`} key={c.id} className="hover:bg-gray-50/50 dark:hover:bg-[#232329]/30">
                      <td className="py-3.5 px-6 font-bold text-gray-800 dark:text-gray-200">{c.name}</td>
                      <td className="py-3.5 px-6 font-mono text-gray-500">{c.number}</td>
                      <td className="py-3.5 px-6 font-mono font-bold text-gray-800 dark:text-gray-100">
                        {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(c.amount)}
                      </td>
                      <td className="py-3.5 px-6 font-mono text-gray-400">{new Date(c.updateTime).toLocaleString()}</td>
                      <td className="py-3.5 px-6 text-center">
                        <button
                          id={`restore-contract-${c.id}`}
                          onClick={() => handleRestore('contract', c.id)}
                          className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white text-[10px] font-bold rounded-lg button-press-feedback transition shadow-xs flex items-center gap-1.5 mx-auto cursor-pointer"
                        >
                          <RotateCcw size={10} />
                          <span>一键恢复</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'milestones' && (
              <table id="recycle-milestones-table" className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7F8FA] dark:bg-[#232329] border-b border-gray-100 dark:border-[#2E2E35] text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase">
                    <th className="py-3 px-6">付款节点</th>
                    <th className="py-3 px-6">应收金额</th>
                    <th className="py-3 px-6">预应截止</th>
                    <th className="py-3 px-6">删除时间</th>
                    <th className="py-3 px-6 text-center">操作</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-gray-100 dark:divide-[#2E2E35]">
                  {recycleData.milestones.map((m) => (
                    <tr id={`recycle-row-milestone-${m.id}`} key={m.id} className="hover:bg-gray-50/50 dark:hover:bg-[#232329]/30">
                      <td className="py-3.5 px-6 font-bold text-gray-800 dark:text-gray-200">{m.name}</td>
                      <td className="py-3.5 px-6 font-mono font-bold text-gray-800 dark:text-gray-100">{m.expectedAmount}</td>
                      <td className="py-3.5 px-6 font-mono text-gray-500">{m.expectedDate}</td>
                      <td className="py-3.5 px-6 font-mono text-gray-400">{new Date(m.updateTime).toLocaleString()}</td>
                      <td className="py-3.5 px-6 text-center">
                        <button
                          id={`restore-milestone-${m.id}`}
                          onClick={() => handleRestore('milestone', m.id)}
                          className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white text-[10px] font-bold rounded-lg button-press-feedback transition shadow-xs flex items-center gap-1.5 mx-auto cursor-pointer"
                        >
                          <RotateCcw size={10} />
                          <span>一键恢复</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
