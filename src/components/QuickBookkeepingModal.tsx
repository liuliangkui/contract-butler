/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Landmark, X, Check, Search, Calendar, Landmark as Coins, 
  Sparkles, AlertTriangle, CheckCircle2, Clock, AlertCircle, HelpCircle, ArrowRight
} from 'lucide-react';
import { Contract, Milestone, SystemSettings, MilestoneStatus, ContractStatus } from '../types.js';
import { trackEvent } from '../lib/telemetry.js';
import { matchFields } from '../lib/search.js';

interface QuickBookkeepingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  triggerToast: (type: 'success' | 'error' | 'info', message: string) => void;
  initialContractId?: string;
  initialMilestoneId?: string;
}

export const QuickBookkeepingModal: React.FC<QuickBookkeepingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  triggerToast,
  initialContractId,
  initialMilestoneId
}) => {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContractId, setSelectedContractId] = useState<string>('');
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>('');
  
  // Form inputs
  const [receivedAmount, setReceivedAmount] = useState<number | ''>('');
  const [actualReceiveDate, setActualReceiveDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [toleranceReason, setToleranceReason] = useState<string>('');
  const [isIncremental, setIsIncremental] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [reconcileError, setReconcileError] = useState<string>('');

  // Dropdown list visible state
  const [isContractListOpen, setIsContractListOpen] = useState(false);

  // Load contracts and milestones
  const loadData = async () => {
    try {
      const [contractsRes, milestonesRes, settingsRes] = await Promise.all([
        fetch('/api/contracts'),
        fetch('/api/milestones'),
        fetch('/api/settings')
      ]);

      if (contractsRes.ok && milestonesRes.ok && settingsRes.ok) {
        const contractsData: Contract[] = await contractsRes.json();
        const milestonesData: Milestone[] = await milestonesRes.json();
        const settingsData: SystemSettings = await settingsRes.json();

        // Keep active/pending contracts
        setContracts(contractsData.filter(c => c.status !== ContractStatus.FINISHED));
        setMilestones(milestonesData);
        setSettings(settingsData);
      }
    } catch (err) {
      console.error('Failed to load data in QuickBookkeepingModal:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
      trackEvent('open_quick_bookkeeping_modal', 'interaction', '打开「快速记账/收款核销」悬浮面板', 'QuickBookkeeping');
      
      // Reset form
      setSearchQuery('');
      setSelectedContractId(initialContractId || '');
      setSelectedMilestoneId(initialMilestoneId || '');
      setReceivedAmount('');
      setActualReceiveDate(new Date().toISOString().slice(0, 10));
      setToleranceReason('');
      setIsIncremental(false);
      setReconcileError('');
    }
  }, [isOpen, initialContractId, initialMilestoneId]);

  // Automatically populate receivedAmount when selectedMilestoneId or milestones change
  useEffect(() => {
    if (selectedMilestoneId && milestones.length > 0) {
      const m = milestones.find(x => x.id === selectedMilestoneId);
      if (m) {
        const pending = m.expectedAmount - m.receivedAmount;
        setReceivedAmount(pending > 0 ? pending : '');
      }
    }
  }, [selectedMilestoneId, milestones]);

  if (!isOpen) return null;

  // Selected elements
  const selectedContract = contracts.find(c => c.id === selectedContractId);
  const contractMilestones = milestones.filter(m => m.contractId === selectedContractId);
  const selectedMilestone = milestones.find(m => m.id === selectedMilestoneId);

  // Filtered contracts list for selection
  const filteredContracts = contracts.filter(c => 
    matchFields([c.name, c.code, c.merchantName], searchQuery)
  );

  // Re-calculate live feedback
  const getReconcileFeedback = () => {
    if (!selectedMilestone || receivedAmount === '') return null;

    const limit = settings?.toleranceLimit ?? 5;
    const pendingAmount = selectedMilestone.expectedAmount - selectedMilestone.receivedAmount;
    const inputVal = Number(receivedAmount);
    
    // Discrepancy
    const diff = inputVal - pendingAmount;
    const absDiff = Math.abs(diff);

    if (absDiff === 0) {
      return {
        type: 'ok',
        text: '金额与应收尾款完全相符。系统将执行完美对账平账，该节点将标记为“已收款”状态。'
      };
    } else if (absDiff <= limit) {
      return {
        type: 'tolerance',
        text: `差额为 ${diff > 0 ? '+' : ''}${diff.toFixed(2)} 元，在系统设定的核销容差阈值 (${limit} 元) 内。允许进行容差自动化平账核销。`
      };
    } else if (diff > 0) {
      return {
        type: 'over',
        text: `本次收款超额 ${diff.toFixed(2)} 元。系统将进行足额核销，盈余款项计入本次实收总额。`
      };
    } else {
      // Under-paid (diff < 0)
      if (isIncremental) {
        return {
          type: 'under_incremental',
          text: `本次为增量回款。将在原有已收额上累加 ${inputVal.toFixed(2)} 元。累加后节点仍保持“部分收款”，不进行彻底平账。`
        };
      } else {
        return {
          type: 'under_direct',
          text: `少付 ${Math.abs(diff).toFixed(2)} 元（超出容差限额）。直接核销将要求您填写「容差平账原因」以强制清账，或取消勾选“直接核销”选择作为增量款项入账。`
        };
      }
    }
  };

  const feedback = getReconcileFeedback();

  // Handle save
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMilestoneId || receivedAmount === '') {
      setReconcileError('请选择具体的合同收款节点，并输入实收金额');
      return;
    }

    setSubmitting(true);
    setReconcileError('');

    try {
      const res = await fetch(`/api/milestones/${selectedMilestoneId}/reconcile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          receivedAmount: Number(receivedAmount),
          actualReceiveDate,
          toleranceReason: toleranceReason || undefined,
          isIncremental
        })
      });

      if (res.ok) {
        trackEvent(
          'quick_bookkeeping_success', 
          'business_logic', 
          `快速记账对账成功: 合同「${selectedContract?.name}」收款节点「${selectedMilestone?.name}」已收款 ${receivedAmount} 元`, 
          'QuickBookkeeping',
          { contractId: selectedContractId, milestoneId: selectedMilestoneId, amount: Number(receivedAmount) }
        );
        triggerToast('success', '快速记账成功，账务已核销对齐！');
        if (onSuccess) onSuccess();
        onClose();
      } else {
        const errData = await res.json();
        setReconcileError(errData.error || '核销平账失败');
        triggerToast('error', errData.error || '对账核销失败，请检查容差配置');
      }
    } catch (err) {
      console.error(err);
      setReconcileError('网络通信异常，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const formatAmount = (val: number, currency = 'CNY') => {
    const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '¥';
    return `${symbol}${val.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div id="quick-reconcile-overlay" className="fixed inset-0 bg-black/40 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in">
      <div 
        id="quick-reconcile-card" 
        className="w-full h-full max-h-screen sm:h-[80vh] sm:min-h-[550px] lg:min-h-[660px] lg:h-[75vh] sm:w-[95vw] lg:w-[90vw] xl:w-[85vw] sm:max-w-[640px] lg:max-w-[960px] xl:max-w-[1120px] bg-white dark:bg-[#1C1C21] rounded-none sm:rounded-3xl border-0 sm:border border-gray-150 dark:border-[#2E2E35] p-4 sm:p-6 md:p-7 shadow-2xl flex flex-col overflow-hidden transition-all duration-300 animate-fade-in-up"
      >
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-gray-100 dark:border-[#2E2E35] shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Landmark size={18} />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-gray-900 dark:text-white text-xs sm:text-sm">
                快速记账 · 极速收款对账终端
              </h3>
              <p className="text-[9px] sm:text-[10px] text-gray-400 dark:text-gray-500">
                无须进入复杂合同详情，直接搜索合同与收款节点，一键完成实收账务平账核销。
              </p>
            </div>
          </div>
          <button 
            id="quick-reconcile-close-btn"
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition cursor-pointer p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-[#232329]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Container (Scrollable) */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto py-4 space-y-4 pr-1 text-xs">
          
          {reconcileError && (
            <div id="quick-reconcile-err-box" className="p-3 bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/15 rounded-xl text-xs flex gap-2 items-center animate-fade-in shrink-0">
              <AlertTriangle size={14} className="shrink-0" />
              <span>记账对账错误: {reconcileError}</span>
            </div>
          )}

          {/* 1. Select Contract Search Dropdown */}
          <div className="space-y-1.5 relative">
            <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">第一步：选择归属母体合同 *</label>
            
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                <Search size={14} />
              </span>
              <input
                id="quick-contract-search-input"
                type="text"
                value={selectedContract ? `${selectedContract.name} (${selectedContract.code})` : searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (selectedContractId) {
                    setSelectedContractId('');
                    setSelectedMilestoneId('');
                  }
                  setIsContractListOpen(true);
                }}
                onFocus={() => setIsContractListOpen(true)}
                placeholder="键入合同名称、合同编号或合作商拼音检索..."
                className="w-full pl-9 pr-8 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#1C1C21] rounded-xl text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              {selectedContractId && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedContractId('');
                    setSelectedMilestoneId('');
                    setSearchQuery('');
                  }}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Float Dropdown options */}
            {isContractListOpen && !selectedContractId && (
              <div id="quick-contract-dropdown" className="absolute z-50 left-0 right-0 top-full mt-1.5 max-h-[160px] sm:max-h-[240px] md:max-h-[320px] overflow-y-auto bg-white dark:bg-[#1C1C21] border border-gray-200 dark:border-[#2E2E35] rounded-xl shadow-xl divide-y divide-gray-50 dark:divide-[#2E2E35]">
                {filteredContracts.length === 0 ? (
                  <div className="p-4 text-center text-gray-400 text-xs">未找到匹配的待收款合同</div>
                ) : (
                  filteredContracts.map(c => (
                    <div
                      key={c.id}
                      id={`select-contract-option-${c.id}`}
                      onClick={() => {
                        setSelectedContractId(c.id);
                        setIsContractListOpen(false);
                        setSearchQuery('');
                        trackEvent('select_contract_quick_bookkeeping', 'interaction', `快速记账选择合同: ${c.name}`, 'QuickBookkeeping', { contractId: c.id });
                      }}
                      className="p-4 sm:p-3 hover:bg-gray-50 dark:hover:bg-[#232329] cursor-pointer text-left transition"
                    >
                      <div className="flex justify-between items-center font-bold text-gray-800 dark:text-gray-200 text-xs">
                        <span className="truncate max-w-[220px] sm:max-w-[320px]">{c.name}</span>
                        <span className="font-mono text-[9px] sm:text-[10px] text-gray-400">{c.code}</span>
                      </div>
                      <div className="flex justify-between items-center text-[9px] sm:text-[10px] text-gray-400 mt-1">
                        <span className="truncate max-w-[150px] sm:max-w-[200px]">{c.merchantName}</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">总计: {formatAmount(c.amount, c.currency)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Adaptive Multi-Resolution Layout (Responsive Columns) */}
          {selectedContractId && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
              
              {/* Left Column (Step 2 - Milestones selection) */}
              <div className="lg:col-span-5 space-y-2">
                <div className="space-y-2 border border-gray-100 dark:border-[#2E2E35] p-3.5 sm:p-4 rounded-2xl bg-gray-50/40 dark:bg-[#1C1C21]/30">
                  <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">第二步：选择要核销的收款阶段节点 *</label>
                  
                  {contractMilestones.length === 0 ? (
                    <div className="p-4 text-center text-gray-400">该合同没有录入任何收款节点计划</div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 max-h-[220px] lg:max-h-[380px] overflow-y-auto pr-1">
                      {contractMilestones.map(m => {
                        const isSelected = selectedMilestoneId === m.id;
                        const isPaid = m.status === MilestoneStatus.COMPLETED || m.status === MilestoneStatus.TOLERATED || m.status === MilestoneStatus.OVERPAID;
                        const pending = m.expectedAmount - m.receivedAmount;
                        
                        return (
                          <div
                            key={m.id}
                            id={`select-milestone-option-${m.id}`}
                            onClick={() => {
                              if (isPaid) return; // Ignore fully paid
                              setSelectedMilestoneId(m.id);
                              // Default populate received amount with pending amount
                              setReceivedAmount(pending);
                              trackEvent('select_milestone_quick_bookkeeping', 'interaction', `快速记账选择节点: ${m.name}`, 'QuickBookkeeping', { milestoneId: m.id });
                            }}
                            className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                              isPaid ? 'opacity-50 cursor-not-allowed bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-[#2E2E35]' :
                              isSelected ? 'border-emerald-500 bg-emerald-500/5 dark:bg-emerald-500/10 shadow-xs' :
                              'border-gray-150 dark:border-[#2E2E35] bg-white dark:bg-[#1C1C21] hover:border-gray-300 dark:hover:border-gray-600'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate mr-2">
                              {isPaid ? (
                                <CheckCircle2 className="text-emerald-500 shrink-0" size={14} />
                              ) : m.status === MilestoneStatus.PARTIAL ? (
                                <Clock className="text-amber-500 shrink-0" size={14} />
                              ) : (
                                <div className="w-3.5 h-3.5 rounded-full border border-gray-300 dark:border-[#2E2E35] shrink-0"></div>
                              )}
                              <div className="text-left truncate">
                                <span className="font-bold text-gray-800 dark:text-gray-200 block truncate text-[11px]">{m.name}</span>
                                <span className="text-[9px] text-gray-400 font-medium block">
                                  预计: {new Date(m.dueDate).toLocaleDateString('zh-CN')}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-[8px] text-gray-400 dark:text-gray-500 block leading-none mb-0.5">待收尾款 / 总额</span>
                              <span className="font-mono text-[11px] font-bold text-gray-800 dark:text-gray-100 block">
                                {formatAmount(pending, selectedContract.currency)}
                              </span>
                              <span className="font-mono text-[9px] text-gray-400 block leading-none mt-0.5">
                                {formatAmount(m.expectedAmount, selectedContract.currency)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column (Step 3 - Accounting form & Dynamic Reconcile options) */}
              <div className="lg:col-span-7 space-y-4">
                {selectedMilestoneId && selectedMilestone && selectedContract ? (
                  <div className="space-y-4 border border-gray-150 dark:border-[#2E2E35] p-4 rounded-2xl bg-white dark:bg-[#1C1C21] animate-fade-in">
                    <label className="block text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">第三步：录入本次实收与对账核销配置</label>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">本次实收金额 ({selectedContract.currency}) *</label>
                        <input
                          id="quick-received-amount"
                          type="number"
                          step="0.01"
                          required
                          value={receivedAmount}
                          onChange={(e) => setReceivedAmount(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#1C1C21] rounded-xl text-xs text-gray-900 dark:text-white font-mono font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          placeholder="0.00"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">实收收款日期 *</label>
                        <input
                          id="quick-received-date"
                          type="date"
                          required
                          value={actualReceiveDate}
                          onChange={(e) => setActualReceiveDate(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#1C1C21] rounded-xl text-xs text-gray-900 dark:text-white font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    {/* Incremental Selector */}
                    {receivedAmount !== '' && Number(receivedAmount) < (selectedMilestone.expectedAmount - selectedMilestone.receivedAmount) && (
                      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between p-3 bg-gray-50 dark:bg-[#232329] rounded-xl border border-gray-100 dark:border-[#2E2E35]">
                        <div className="space-y-0.5">
                          <span className="text-[10px] font-bold text-gray-800 dark:text-gray-200 block">选择实收核销模式</span>
                          <p className="text-[9px] text-gray-400 dark:text-gray-500">实收额低于待收。选择“增量回款”可暂缓平账，该节点将更新已收总额。</p>
                        </div>
                        <button
                          type="button"
                          id="quick-toggle-incremental"
                          onClick={() => setIsIncremental(!isIncremental)}
                          className={`w-full sm:w-auto px-3 py-2 sm:py-1 rounded-lg text-[10px] font-bold transition cursor-pointer text-center ${
                            isIncremental 
                              ? 'bg-blue-500 text-white shadow-xs' 
                              : 'bg-white dark:bg-[#1C1C21] border border-gray-200 dark:border-[#2E2E35] text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          {isIncremental ? '增量回款 (Keep open)' : '直接平账销账 (Force clear)'}
                        </button>
                      </div>
                    )}

                    {/* Memo/Reason for Direct Tolerance */}
                    {receivedAmount !== '' && !isIncremental && (
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                          核销容差原因 / 账单对账备注 {Math.abs(Number(receivedAmount) - (selectedMilestone.expectedAmount - selectedMilestone.receivedAmount)) > (settings?.toleranceLimit ?? 5) ? ' *' : ''}
                        </label>
                        <input
                          id="quick-tolerance-reason"
                          type="text"
                          value={toleranceReason}
                          onChange={(e) => setToleranceReason(e.target.value)}
                          required={Math.abs(Number(receivedAmount) - (selectedMilestone.expectedAmount - selectedMilestone.receivedAmount)) > (settings?.toleranceLimit ?? 5)}
                          className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#1C1C21] rounded-xl text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 placeholder-gray-400"
                          placeholder="如：汇率汇差扣折、抹零对账、双方确认尾款豁免、或备用款充抵..."
                        />
                      </div>
                    )}

                    {/* Dynamic Discrepancy feedback alert box */}
                    {feedback && (
                      <div id="quick-feedback-alert" className={`p-3 rounded-xl border text-[10px] leading-relaxed flex gap-2.5 ${
                        feedback.type === 'ok' 
                          ? 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/15' :
                        feedback.type === 'tolerance'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/15' :
                        feedback.type === 'over'
                          ? 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/15' :
                            'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/15'
                      }`}>
                        <Sparkles className="shrink-0 mt-0.5" size={14} />
                        <div className="space-y-0.5">
                          <span className="font-bold block uppercase tracking-wider text-[9px]">账务核算实时反馈</span>
                          <p>{feedback.text}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="min-h-[160px] lg:min-h-[240px] border-2 border-dashed border-gray-150 dark:border-[#2E2E35]/60 rounded-2xl flex flex-col items-center justify-center p-6 text-center text-gray-400/80 dark:text-gray-500 bg-gray-50/10 dark:bg-transparent">
                    <Coins size={28} className="text-gray-300 dark:text-gray-700 mb-2 animate-bounce" />
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">请选择收款阶段节点</p>
                    <p className="text-[10px] text-gray-400 mt-1 max-w-[200px] mx-auto leading-relaxed">请在左侧点击一个尚未完成的收款计划，此处将立即唤醒并载入对应的差额分析 and 账务核算器。</p>
                  </div>
                )}
              </div>

            </div>
          )}

          {!selectedContractId && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center border-2 border-dashed border-gray-150 dark:border-[#2E2E35]/60 rounded-2xl bg-gray-50/10 dark:bg-[#1C1C21]/20 min-h-[260px] sm:min-h-[380px] my-4 animate-fade-in">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4 animate-pulse">
                <Search size={22} />
              </div>
              <h4 className="font-bold text-gray-800 dark:text-gray-200 text-sm mb-1.5">
                请输入或选择需要核销的合同台账
              </h4>
              <p className="text-gray-400 dark:text-gray-500 max-w-[340px] leading-relaxed text-[11px]">
                在上方输入框检索合同名称、合同编号或合作客户拼音。选中合同后，系统将自动展开对应的收款计划大盘与实收核算器。
              </p>
            </div>
          )}

        </form>

        {/* Footer controls */}
        <div className="pt-3.5 border-t border-gray-100 dark:border-[#2E2E35] shrink-0 flex items-center justify-between gap-2">
          <div className="text-[9px] text-gray-400 max-w-[120px] sm:max-w-none leading-tight">
            * 带有星号的字段为必填。核销后自动载入系统审计流水。
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              id="quick-reconcile-cancel"
              onClick={onClose}
              disabled={submitting}
              className="px-3.5 py-2.5 sm:py-1.5 bg-gray-50 dark:bg-[#232329] hover:bg-gray-100 dark:hover:bg-[#2E2E35] border border-gray-200 dark:border-[#2E2E35] rounded-xl text-xs text-gray-700 dark:text-gray-300 font-bold cursor-pointer transition shadow-xs"
            >
              取消
            </button>
            <button
              type="button"
              id="quick-reconcile-submit"
              onClick={handleSave}
              disabled={submitting || !selectedMilestoneId || receivedAmount === ''}
              className="px-4 py-2.5 sm:py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-100 disabled:text-gray-400 dark:disabled:bg-[#232329] dark:disabled:text-gray-600 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer transition flex items-center gap-1.5"
            >
              {submitting ? '核销中...' : '确认核销'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
