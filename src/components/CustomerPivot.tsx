/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { 
  Building2, Users, FileText, Landmark, Search, ArrowRight,
  TrendingUp, CheckCircle2, AlertTriangle, HelpCircle, DollarSign,
  Calendar, Eye, ChevronRight, Ban, X, Sparkles, FolderLock,
  Plus, Trash2, Sliders, Edit, AlertCircle, Save
} from 'lucide-react';
import { Merchant, Contract, Milestone, SystemSettings, MilestoneStatus, ContractStatus } from '../types.js';
import { trackEvent } from '../lib/telemetry.js';
import { matchFields } from '../lib/search.js';

interface CustomerPivotProps {
  initialMerchantId?: string;
  onNavigateToTab?: (tab: string) => void;
}

export const CustomerPivot: React.FC<CustomerPivotProps> = ({ 
  initialMerchantId = '',
  onNavigateToTab
}) => {
  const { t } = useLanguage();
  
  // Pivot Dimension State
  const [pivotDimension, setPivotDimension] = useState<'customer' | 'salesperson'>('customer');
  const [selectedSalesperson, setSelectedSalesperson] = useState<string>('');
  const [allContracts, setAllContracts] = useState<Contract[]>([]);
  const [allMilestones, setAllMilestones] = useState<Milestone[]>([]);

  // Data State
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [selectedMerchantId, setSelectedMerchantId] = useState<string>(initialMerchantId);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Search filter inside select
  const [merchantSearchQuery, setMerchantSearchQuery] = useState('');

  // Reconcile dialog state
  const [selectedMilestone, setSelectedMilestone] = useState<Milestone | null>(null);
  const [isReconcileOpen, setIsReconcileOpen] = useState(false);
  const [receivedAmount, setReceivedAmount] = useState<number>(0);
  const [actualReceiveDate, setActualReceiveDate] = useState('');
  const [toleranceReason, setToleranceReason] = useState('');
  const [reconcileFeedback, setReconcileFeedback] = useState<{ type: 'ok' | 'partial' | 'over' | 'tolerance'; msg: string; diff: number } | null>(null);
  const [reconcileError, setReconcileError] = useState<string | null>(null);

  // Contract Detail Viewer state
  const [viewingContract, setViewingContract] = useState<Contract | null>(null);
  const [viewingMilestones, setViewingMilestones] = useState<Milestone[]>([]);
  const [loadingViewingMilestones, setLoadingViewingMilestones] = useState(false);
  const [selectedContractId, setSelectedContractId] = useState<string>('');

  // Additional milestone states for pivot detailed view drawer
  const [isAddingViewingMilestone, setIsAddingViewingMilestone] = useState(false);
  const [newViewingMilestoneName, setNewViewingMilestoneName] = useState('');
  const [newViewingMilestoneAmount, setNewViewingMilestoneAmount] = useState(0);
  const [newViewingMilestoneDate, setNewViewingMilestoneDate] = useState('');
  const [viewingMilestoneToDeleteId, setViewingMilestoneToDeleteId] = useState<string | null>(null);
  const [partialReconciliationMilestoneId, setPartialReconciliationMilestoneId] = useState<string | null>(null);
  const [partialReceiveInput, setPartialReceiveInput] = useState<number>(0);

  // Contract editing states
  const [isEditingContractInfo, setIsEditingContractInfo] = useState(false);
  const [editContractName, setEditContractName] = useState('');
  const [editContractNumber, setEditContractNumber] = useState('');
  const [editContractAmount, setEditContractAmount] = useState(0);
  const [editContractCurrency, setEditContractCurrency] = useState('CNY');
  const [editContractSignDate, setEditContractSignDate] = useState('');
  const [editContractStartDate, setEditContractStartDate] = useState('');
  const [editContractEndDate, setEditContractEndDate] = useState('');
  const [editContractStatus, setEditContractStatus] = useState<ContractStatus>(ContractStatus.ACTIVE);

  // Load all master data globally
  const fetchCustomerData = async (ignoredParam?: string) => {
    try {
      setLoading(true);
      
      const mRes = await fetch('/api/merchants');
      const mData = await mRes.json();
      setMerchants(mData);

      // Default to first merchant if none is selected
      if (!selectedMerchantId && mData.length > 0) {
        setSelectedMerchantId(mData[0].id);
      }
      
      const conRes = await fetch('/api/contracts');
      const allCons: Contract[] = await conRes.json();
      setAllContracts(allCons);

      const mileRes = await fetch('/api/milestones');
      const allMiles: Milestone[] = await mileRes.json();
      setAllMilestones(allMiles);
    } catch (e) {
      console.error('Failed to load customer details in pivot:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomerData();
    fetchSettings();
    trackEvent('view_customer_pivot', 'navigation', '进入「合作商全局穿透透视」页面', 'CustomerPivot');
  }, []);

  // Sync initialMerchantId if it changes externally
  useEffect(() => {
    if (initialMerchantId) {
      setSelectedMerchantId(initialMerchantId);
      setPivotDimension('customer');
    }
  }, [initialMerchantId]);

  // Extract unique salesperson names from all contracts dynamically
  const uniqueSalespersons = Array.from(
    new Set(allContracts.map(c => c.salesperson).filter(Boolean))
  ) as string[];

  // Set default selected salesperson once salespeople list is loaded
  useEffect(() => {
    if (uniqueSalespersons.length > 0 && !selectedSalesperson) {
      setSelectedSalesperson(uniqueSalespersons[0]);
    }
  }, [allContracts, selectedSalesperson, uniqueSalespersons]);

  // Dynamic Filtering Effect: automatically re-calculates contracts and milestones
  useEffect(() => {
    if (pivotDimension === 'customer') {
      if (selectedMerchantId) {
        const filteredContracts = allContracts.filter(c => c.merchantId === selectedMerchantId && !c.isDeleted);
        setContracts(filteredContracts);
        
        const filteredMilestones = allMilestones.filter(m => 
          filteredContracts.some(c => c.id === m.contractId) && !m.isDeleted
        );
        setMilestones(filteredMilestones);
        
        // Auto-select contract
        if (filteredContracts.length > 0) {
          if (!selectedContractId || !filteredContracts.some(c => c.id === selectedContractId)) {
            setSelectedContractId(filteredContracts[0].id);
          }
        } else {
          setSelectedContractId('');
        }
      } else {
        setContracts([]);
        setMilestones([]);
        setSelectedContractId('');
      }
    } else {
      if (selectedSalesperson) {
        const filteredContracts = allContracts.filter(c => c.salesperson === selectedSalesperson && !c.isDeleted);
        setContracts(filteredContracts);
        
        const filteredMilestones = allMilestones.filter(m => 
          filteredContracts.some(c => c.id === m.contractId) && !m.isDeleted
        );
        setMilestones(filteredMilestones);
        
        // Auto-select contract
        if (filteredContracts.length > 0) {
          if (!selectedContractId || !filteredContracts.some(c => c.id === selectedContractId)) {
            setSelectedContractId(filteredContracts[0].id);
          }
        } else {
          setSelectedContractId('');
        }
      } else {
        setContracts([]);
        setMilestones([]);
        setSelectedContractId('');
      }
    }
  }, [pivotDimension, selectedMerchantId, selectedSalesperson, allContracts, allMilestones, selectedContractId]);

  // Re-calculate financial discrepancy feedback in real-time (exact match with system verification logic)
  useEffect(() => {
    if (!selectedMilestone || !settings) return;
    
    const exp = selectedMilestone.expectedAmount;
    const diff = exp - receivedAmount;
    const tol = settings.toleranceLimit;

    if (receivedAmount === 0) {
      setReconcileFeedback({ type: 'partial', msg: '款项尚未发生，状态将重置为待收(PENDING)', diff });
    } else if (receivedAmount === exp) {
      setReconcileFeedback({ type: 'ok', msg: '实收金额与应收完美一致，核销后账目将自动清结', diff: 0 });
    } else if (receivedAmount > exp) {
      setReconcileFeedback({ type: 'over', msg: `多收 ${Math.abs(diff).toFixed(2)} CNY/USD. 将标记为超额收款(OVERPAID)，溢出金额建议留作下期抵扣`, diff });
    } else {
      if (Math.abs(diff) <= tol) {
        setReconcileFeedback({ 
          type: 'tolerance', 
          msg: `实收差额为 ${diff.toFixed(2)}。小于等于当前配置的动态容差阈值 (${tol} CNY/USD)，系统支持平账，将流转为容差平账(TOLERATED)状态，平账差额将记入系统坏账损益表中。`, 
          diff 
        });
      } else {
        setReconcileFeedback({ 
          type: 'partial', 
          msg: `少收 ${diff.toFixed(2)}。超出容差自动平账阈值，核销后将进入部分收款(PARTIAL)状态，该节点仍然保留，后续需继续催收清尾。`, 
          diff 
        });
      }
    }
  }, [receivedAmount, selectedMilestone, settings]);

  const fetchMerchants = async () => {
    // Kept as dummy or simple refetch to prevent import/declaration breakages
    try {
      const res = await fetch('/api/merchants');
      const data = await res.json();
      setMerchants(data);
    } catch (e) {
      console.error('Failed to load merchants in pivot:', e);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      setSettings(data);
    } catch (e) {
      console.error('Failed to load settings in pivot:', e);
    }
  };

  const handleOpenReconcile = (m: Milestone) => {
    setSelectedMilestone(m);
    setReceivedAmount(m.receivedAmount || m.expectedAmount);
    setActualReceiveDate(m.actualReceiveDate || new Date().toISOString().split('T')[0]);
    setToleranceReason(m.toleranceReason || '');
    setReconcileError(null);
    setIsReconcileOpen(true);
  };

  const handleSaveReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMilestone) return;

    if (receivedAmount < 0) {
      setReconcileError('实收款项金额不能为负数！');
      return;
    }

    try {
      const res = await fetch(`/api/milestones/${selectedMilestone.id}/reconcile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receivedAmount,
          actualReceiveDate,
          toleranceReason: reconcileFeedback?.type === 'tolerance' ? (toleranceReason || `容差平账 (尾差: ${reconcileFeedback.diff.toFixed(2)})`) : toleranceReason
        })
      });

      if (res.ok) {
        setIsReconcileOpen(false);
        if (selectedMerchantId) {
          fetchCustomerData(selectedMerchantId);
        }
      } else {
        const err = await res.json();
        setReconcileError(err.error || '核销失败');
      }
    } catch (err) {
      console.error('Failed to submit reconcile operation from pivot:', err);
    }
  };

  const handleOpenViewContract = async (c: Contract) => {
    setViewingContract(c);
    setViewingMilestones([]);
    setLoadingViewingMilestones(true);
    setIsAddingViewingMilestone(false);
    setPartialReconciliationMilestoneId(null);
    setPartialReceiveInput(0);
    setViewingMilestoneToDeleteId(null);

    // Set edit contract details
    setIsEditingContractInfo(false);
    setEditContractName(c.name);
    setEditContractNumber(c.number);
    setEditContractAmount(c.amount);
    setEditContractCurrency(c.currency || 'CNY');
    setEditContractSignDate(c.signDate || '');
    setEditContractStartDate(c.startDate || '');
    setEditContractEndDate(c.endDate || '');
    setEditContractStatus(c.status);

    try {
      const res = await fetch(`/api/contracts/${c.id}/milestones`);
      if (res.ok) {
        const data = await res.json();
        setViewingMilestones(data);
      }
    } catch (e) {
      console.error('Failed to load contract milestones:', e);
    } finally {
      setLoadingViewingMilestones(false);
    }
  };

  const refreshViewingMilestones = async (contractId: string) => {
    try {
      const res = await fetch(`/api/contracts/${contractId}/milestones`);
      if (res.ok) {
        const data = await res.json();
        setViewingMilestones(data);
      }
    } catch (e) {
      console.error('Failed to reload contract milestones:', e);
    }
  };

  const handleUpdateMilestoneAmount = async (milestoneId: string, newAmount: number) => {
    if (!viewingContract) return;
    try {
      const res = await fetch(`/api/milestones/${milestoneId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedAmount: newAmount })
      });
      if (res.ok) {
        await refreshViewingMilestones(viewingContract.id);
        if (selectedMerchantId) {
          await fetchCustomerData(selectedMerchantId); // Sync main screen stats
        }
      } else {
        const err = await res.json();
        alert(`调整金额失败: ${err.error}`);
      }
    } catch (err) {
      console.error('Failed to update milestone amount:', err);
    }
  };

  const handleAddViewingMilestone = async () => {
    if (!viewingContract || !newViewingMilestoneName || !newViewingMilestoneAmount || !newViewingMilestoneDate) return;
    try {
      const response = await fetch('/api/milestones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contractId: viewingContract.id,
          name: newViewingMilestoneName,
          expectedAmount: Number(newViewingMilestoneAmount),
          expectedDate: newViewingMilestoneDate,
          receivedAmount: 0,
          status: 'PENDING'
        })
      });
      if (response.ok) {
        await refreshViewingMilestones(viewingContract.id);
        setIsAddingViewingMilestone(false);
        setNewViewingMilestoneName('');
        setNewViewingMilestoneAmount(0);
        setNewViewingMilestoneDate(new Date().toISOString().split('T')[0]);
        if (selectedMerchantId) {
          await fetchCustomerData(selectedMerchantId); // Sync main screen stats
        }
      } else {
        const err = await response.json();
        alert(`添加节点失败: ${err.error || '未知的网络错误'}`);
      }
    } catch (err) {
      console.error('Failed to add viewing milestone:', err);
    }
  };

  const handleConfirmFullPayment = async (milestone: any) => {
    if (!viewingContract) return;
    const remaining = milestone.expectedAmount - (milestone.receivedAmount || 0);
    if (remaining <= 0) return;
    try {
      const res = await fetch(`/api/milestones/${milestone.id}/reconcile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receivedAmount: remaining,
          actualReceiveDate: new Date().toISOString().split('T')[0],
          toleranceReason: '',
          isIncremental: true
        })
      });
      if (res.ok) {
        await refreshViewingMilestones(viewingContract.id);
        if (selectedMerchantId) {
          await fetchCustomerData(selectedMerchantId); // Sync main screen stats
        }
      } else {
        const err = await res.json();
        alert(`确认核销失败: ${err.error || '未知的网络错误'}`);
      }
    } catch (err) {
      console.error('Failed to confirm full payment:', err);
    }
  };

  const handleRecordPartialPayment = async (milestone: any) => {
    if (!viewingContract || !partialReceiveInput || partialReceiveInput <= 0) return;
    const remaining = milestone.expectedAmount - (milestone.receivedAmount || 0);
    if (Number(partialReceiveInput) > remaining) {
      alert(`【业务逻辑错误】录入的收款金额 (${Number(partialReceiveInput).toFixed(2)}) 不能大于当前阶段的剩余未收款金额 (${remaining.toFixed(2)})！`);
      return;
    }
    try {
      const res = await fetch(`/api/milestones/${milestone.id}/reconcile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receivedAmount: Number(partialReceiveInput),
          actualReceiveDate: new Date().toISOString().split('T')[0],
          toleranceReason: '',
          isIncremental: true
        })
      });
      if (res.ok) {
        await refreshViewingMilestones(viewingContract.id);
        setPartialReconciliationMilestoneId(null);
        setPartialReceiveInput(0);
        if (selectedMerchantId) {
          await fetchCustomerData(selectedMerchantId); // Sync main screen stats
        }
      } else {
        const err = await res.json();
        alert(`录入部分收款失败: ${err.error || '未知的网络错误'}`);
      }
    } catch (err) {
      console.error('Failed to record partial payment:', err);
    }
  };

  const handleDeleteViewingMilestone = async (milestoneId: string) => {
    if (!viewingContract) return;
    try {
      const res = await fetch(`/api/milestones/${milestoneId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await refreshViewingMilestones(viewingContract.id);
        if (selectedMerchantId) {
          await fetchCustomerData(selectedMerchantId); // Sync main screen stats
        }
      } else {
        const err = await res.json();
        alert(`删除节点失败: ${err.error || '未知的网络错误'}`);
      }
    } catch (err) {
      console.error('Failed to delete milestone:', err);
    }
  };

  const handleUpdateContractInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingContract) return;

    if (!editContractName.trim()) {
      alert('合同名称不能为空！');
      return;
    }
    if (!editContractNumber.trim()) {
      alert('合同编号不能为空！');
      return;
    }
    if (editContractAmount <= 0) {
      alert('合同金额必须大于0！');
      return;
    }

    const payload = {
      name: editContractName,
      number: editContractNumber,
      merchantId: viewingContract.merchantId,
      amount: Number(editContractAmount),
      currency: editContractCurrency,
      signDate: editContractSignDate,
      startDate: editContractStartDate,
      endDate: editContractEndDate,
      status: editContractStatus,
      archivePath: viewingContract.archivePath,
      archiveFileName: viewingContract.archiveFileName
    };

    try {
      const res = await fetch(`/api/contracts/${viewingContract.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const updated = await res.json();
        setViewingContract(updated);
        setIsEditingContractInfo(false);
        if (selectedMerchantId) {
          await fetchCustomerData(selectedMerchantId); // Sync main screen stats
        }
      } else {
        const err = await res.json();
        alert(`修改合同信息失败: ${err.error || '未知的网络错误'}`);
      }
    } catch (err) {
      console.error('Failed to update contract info:', err);
    }
  };

  // Aggregated analytics specifically for the selected merchant
  const selectedMerchant = merchants.find(m => m.id === selectedMerchantId);
  
  const totalContractAmount = contracts.reduce((acc, c) => acc + (c.amount || 0), 0);
  const totalReceived = milestones.reduce((acc, m) => acc + (m.receivedAmount || 0), 0);
  const totalPending = Math.max(0, totalContractAmount - totalReceived);
  
  const totalOverdue = milestones.reduce((acc, m) => {
    const isOverdue = (m.status === MilestoneStatus.PENDING || m.status === MilestoneStatus.PARTIAL) && 
                      new Date(m.expectedDate) < new Date('2026-07-17');
    if (isOverdue) {
      const remainingForMilestone = m.expectedAmount - (m.receivedAmount || 0);
      return acc + remainingForMilestone;
    }
    return acc;
  }, 0);

  // Calculate salesperson monthly and weekly collection statistics for July 2026
  const monthlyExpected = milestones.reduce((acc, m) => {
    if (m.expectedDate && m.expectedDate.startsWith('2026-07') && !m.isDeleted) {
      return acc + (m.expectedAmount || 0);
    }
    return acc;
  }, 0);

  const monthlyReceived = milestones.reduce((acc, m) => {
    if (m.actualReceiveDate && m.actualReceiveDate.startsWith('2026-07') && !m.isDeleted) {
      return acc + (m.receivedAmount || 0);
    }
    return acc;
  }, 0);

  const weekRanges = [
    { name: '第一周 (7.1 - 7.7)', start: '2026-07-01', end: '2026-07-07' },
    { name: '第二周 (7.8 - 7.14)', start: '2026-07-08', end: '2026-07-14' },
    { name: '第三周 (7.15 - 7.21)', start: '2026-07-15', end: '2026-07-21' },
    { name: '第四周 (7.22 - 7.31)', start: '2026-07-22', end: '2026-07-31' },
  ];

  const weeklyStats = weekRanges.map(range => {
    const expected = milestones.reduce((acc, m) => {
      if (m.expectedDate && m.expectedDate >= range.start && m.expectedDate <= range.end && !m.isDeleted) {
        return acc + (m.expectedAmount || 0);
      }
      return acc;
    }, 0);

    const received = milestones.reduce((acc, m) => {
      if (m.actualReceiveDate && m.actualReceiveDate >= range.start && m.actualReceiveDate <= range.end && !m.isDeleted) {
        return acc + (m.receivedAmount || 0);
      }
      return acc;
    }, 0);

    return {
      name: range.name,
      expected,
      received,
    };
  });

  const formatAmount = (num: number, currency: string = 'CNY') => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2
    }).format(num);
  };

  const getDueInfo = (expectedDateStr: string) => {
    const today = new Date('2026-07-19');
    const expectedDate = new Date(expectedDateStr);
    today.setHours(0, 0, 0, 0);
    expectedDate.setHours(0, 0, 0, 0);
    const diffTime = expectedDate.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 0) {
      return {
        type: 'future',
        text: `还剩 ${diffDays} 天到期`,
        className: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20 px-2 py-0.5 rounded-md font-bold text-[10px]'
      };
    } else if (diffDays === 0) {
      return {
        type: 'today',
        text: '今天到期',
        className: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-2 py-0.5 rounded-md font-bold text-[10px] animate-pulse'
      };
    } else {
      return {
        type: 'overdue',
        text: `已逾期 ${Math.abs(diffDays)} 天`,
        className: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 px-2 py-0.5 rounded-md font-bold text-[10px]'
      };
    }
  };

  // Filter merchants in dropdown list
  const filteredMerchantOptions = merchants.filter(m => 
    matchFields([m.name, m.code], merchantSearchQuery)
  );

  return (
    <div id="customer-pivot-viewport" className="flex-1 overflow-y-auto p-8 bg-gray-50 dark:bg-[#121215] flex flex-col select-none">
      
      {/* Top Pivot Header Panel */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 shrink-0 gap-4 border-b border-gray-200 dark:border-[#2E2E35] pb-5">
        <div>
          <h2 className="text-xl font-display font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            {pivotDimension === 'customer' ? (
              <Building2 size={22} className="text-brand-primary" />
            ) : (
              <Users size={22} className="text-brand-primary" />
            )}
            <span>{t('customerPivot')}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary font-bold">
              {pivotDimension === 'customer' ? '客商主体穿透' : '销售主管透视'}
            </span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {pivotDimension === 'customer'
              ? '快速穿透指定往来客户的全景维度，一站式统揽该客户下辖的全部合同台账、应收应付结算节点及动态差额核销轧账。'
              : '从销售人员维度，纵览其负责的业务项目，穿透名下全部项目合同、实收应收台账节点及催收状态分析。'}
          </p>
        </div>

        {/* Pivot Controls Selector & Tabs */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Dimension Switcher */}
          <div className="flex items-center bg-gray-100 dark:bg-[#1C1C21] p-1 rounded-xl border border-gray-200/80 dark:border-[#2E2E35]">
            <button
              onClick={() => {
                setPivotDimension('customer');
                trackEvent('change_pivot_dimension', 'interaction', '切换到「客商主体透视」', 'CustomerPivot');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                pivotDimension === 'customer'
                  ? 'bg-white dark:bg-[#2A2A32] text-brand-primary shadow-xs'
                  : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <Building2 size={13} />
              <span>客商主体</span>
            </button>
            <button
              onClick={() => {
                setPivotDimension('salesperson');
                trackEvent('change_pivot_dimension', 'interaction', '切换到「销售主管透视」', 'CustomerPivot');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                pivotDimension === 'salesperson'
                  ? 'bg-white dark:bg-[#2A2A32] text-brand-primary shadow-xs'
                  : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <Users size={13} />
              <span>销售主管</span>
            </button>
          </div>

          {/* Pivot Object Selector */}
          {pivotDimension === 'customer' ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-400 dark:text-gray-500 shrink-0">当前穿透客商:</span>
              <div className="relative">
                <select
                  id="pivot-merchant-selector"
                  value={selectedMerchantId}
                  onChange={(e) => setSelectedMerchantId(e.target.value)}
                  className="px-4 py-2 border border-brand-primary/30 dark:border-[#2E2E35] focus:border-brand-primary rounded-xl bg-white dark:bg-[#1C1C21] text-xs font-bold text-gray-800 dark:text-white focus:outline-none shadow-xs pr-8 cursor-pointer"
                >
                  <option value="">-- 选择往来客商 --</option>
                  {merchants.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-gray-400 dark:text-gray-500 shrink-0">当前穿透销售:</span>
              <div className="relative">
                <select
                  id="pivot-salesperson-selector"
                  value={selectedSalesperson}
                  onChange={(e) => setSelectedSalesperson(e.target.value)}
                  className="px-4 py-2 border border-brand-primary/30 dark:border-[#2E2E35] focus:border-brand-primary rounded-xl bg-white dark:bg-[#1C1C21] text-xs font-bold text-gray-800 dark:text-white focus:outline-none shadow-xs pr-8 cursor-pointer"
                >
                  <option value="">-- 选择销售主管 --</option>
                  {uniqueSalespersons.map(sp => (
                    <option key={sp} value={sp}>{sp}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Select Placeholder State */}
      {((pivotDimension === 'customer' && !selectedMerchantId) || (pivotDimension === 'salesperson' && !selectedSalesperson)) ? (
        <div id="pivot-empty-state" className="flex-1 flex flex-col items-center justify-center bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-3xl p-16 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-brand-primary/5 flex items-center justify-center text-brand-primary mb-6 animate-bounce">
            {pivotDimension === 'customer' ? <Building2 size={32} /> : <Users size={32} />}
          </div>
          <h3 className="font-display font-bold text-gray-800 dark:text-white text-base">
            {pivotDimension === 'customer' ? '请先指定穿透的客户主体' : '请先指定穿透的销售人员'}
          </h3>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 max-w-sm text-center">
            {pivotDimension === 'customer'
              ? '点击右上方选择器，指定一家合作客商。系统将立即重组大盘，展示其专项合同档案与回款核销明细。'
              : '点击右上方选择器，指定一位销售主管。系统将立即重组大盘，交叉展示其下负责的项目群、合同及款项节点明细。'}
          </p>
        </div>
      ) : (
        <div className="space-y-6 flex-1 flex flex-col">
          
          {/* Main Top Grid: Profile Card & Real-time aggregated statistics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 shrink-0">
            
            {/* 1. Profile Detail Column (Conditional based on active dimension) */}
            {pivotDimension === 'customer' ? (
              selectedMerchant && (
                <div id="pivot-profile-card" className="lg:col-span-1 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-5 flex flex-col justify-between shadow-xs">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-brand-primary uppercase tracking-wider">往来客户核心档案</span>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                        selectedMerchant.status === 'ACTIVE' 
                          ? 'bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400' 
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-800'
                      }`}>
                        {selectedMerchant.status === 'ACTIVE' ? '正常启用' : '禁用中'}
                      </span>
                    </div>
                    
                    <div className="space-y-1">
                      <h3 className="font-bold text-sm text-gray-900 dark:text-white">{selectedMerchant.name}</h3>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono block">
                        统一社会信用代码: {selectedMerchant.code}
                      </span>
                    </div>

                    <div className="border-t border-dashed border-gray-100 dark:border-[#2E2E35] pt-3.5 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-400">核心商务联系人:</span>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">{selectedMerchant.contactPerson}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">商务联系电话:</span>
                        <span className="font-mono text-gray-700 dark:text-gray-300">{selectedMerchant.phone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">电子邮箱地址:</span>
                        <span className="font-mono text-gray-500">{selectedMerchant.email}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">物理办公住址:</span>
                        <span className="text-gray-700 dark:text-gray-300 text-right truncate max-w-[150px]" title={selectedMerchant.address}>
                          {selectedMerchant.address}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-[#2E2E35] flex items-center justify-between text-[11px]">
                    <span className="text-gray-400">合作中合同总份数:</span>
                    <span className="font-bold text-brand-primary text-xs font-mono">{contracts.length} 份</span>
                  </div>
                </div>
              )
            ) : (
              <div id="pivot-salesperson-profile-card" className="lg:col-span-1 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-5 flex flex-col justify-between shadow-xs">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-brand-primary uppercase tracking-wider">商务销售人员档案</span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full font-bold bg-blue-50 text-brand-primary dark:bg-blue-950/30 dark:text-blue-400">
                      正常跟进中
                    </span>
                  </div>
                  
                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-1.5">
                      <Users size={16} className="text-brand-primary" />
                      <span>{selectedSalesperson}</span>
                    </h3>
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 block">
                      岗位归属: 销售拓展部 / 商务大客户主管
                    </span>
                  </div>

                  <div className="border-t border-dashed border-gray-100 dark:border-[#2E2E35] pt-3.5 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-400">主责项目数:</span>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">
                        {Array.from(new Set(contracts.map(c => c.projectName).filter(Boolean))).length} 个项目
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">对接客商数:</span>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">
                        {new Set(contracts.map(c => c.merchantId)).size} 家往来客商
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">合同覆盖币种:</span>
                      <span className="font-mono text-gray-700 dark:text-gray-300">
                        {Array.from(new Set(contracts.map(c => c.currency).filter(Boolean))).join(', ') || 'CNY'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">首付垫资比率:</span>
                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                        {contracts.filter(c => c.hasAdvanceFunding).length > 0 
                          ? `${Math.round((contracts.filter(c => c.hasAdvanceFunding).length / contracts.length) * 100)}% 经手垫资合同` 
                          : '不含垫资条款'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-[#2E2E35] flex items-center justify-between text-[11px]">
                  <span className="text-gray-400">旗下经管合同总数:</span>
                  <span className="font-bold text-brand-primary text-xs font-mono">{contracts.length} 份</span>
                </div>
              </div>
            )}

            {/* 2. Customer / Salesperson Aggregated Statistics Column (Bento Cards) */}
            <div className="lg:col-span-2 grid grid-cols-2 gap-4">
              
              <div className="p-5 bg-gradient-to-br from-brand-primary/5 to-transparent border border-brand-primary/10 rounded-2xl flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">合同总额</span>
                  <div className="p-1.5 rounded-lg bg-brand-primary/10 text-brand-primary">
                    <TrendingUp size={14} />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-lg font-mono font-bold text-gray-950 dark:text-white block">
                    {formatAmount(totalContractAmount)}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-1">折算人民币 (CNY)</span>
                </div>
              </div>

              <div className="p-5 bg-gradient-to-br from-green-500/5 to-transparent border border-green-500/10 rounded-2xl flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">已收金额</span>
                  <div className="p-1.5 rounded-lg bg-green-500/10 text-green-500">
                    <CheckCircle2 size={14} />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-lg font-mono font-bold text-green-600 dark:text-green-400 block">
                    {formatAmount(totalReceived)}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-1">
                    已收比例: {totalContractAmount > 0 ? Math.round((totalReceived / totalContractAmount) * 100) : 0}%
                  </span>
                </div>
              </div>

              <div className="p-5 bg-gradient-to-br from-amber-500/5 to-transparent border border-amber-500/10 rounded-2xl flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">待收金额</span>
                  <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
                    <DollarSign size={14} />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-lg font-mono font-bold text-amber-500 block">
                    {formatAmount(totalPending)}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-1">正常待结算款项</span>
                </div>
              </div>

              <div className="p-5 bg-gradient-to-br from-red-500/5 to-transparent border border-red-500/10 rounded-2xl flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">逾期金额</span>
                  <div className="p-1.5 rounded-lg bg-red-500/10 text-red-500">
                    <AlertTriangle size={14} />
                  </div>
                </div>
                <div className="mt-4">
                  <span className={`text-lg font-mono font-bold block ${totalOverdue > 0 ? 'text-red-500 animate-pulse' : 'text-gray-400'}`}>
                    {formatAmount(totalOverdue)}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-1">已超出账期应收款项</span>
                </div>
              </div>

            </div>
          </div>

          {/* Salesperson Monthly & Weekly Collection Analytics Card */}
          {pivotDimension === 'salesperson' && selectedSalesperson && (
            <div id="salesperson-monthly-weekly-analytics" className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs flex flex-col gap-5 animate-fade-in shrink-0">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-[#2E2E35]">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-brand-primary/10 text-brand-primary">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                      <span>{selectedSalesperson} · 2026年7月回款绩效大盘</span>
                      <span className="text-[9px] bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400 px-2 py-0.5 rounded-md font-bold">
                        当前统计月
                      </span>
                    </h3>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                      全景穿透本月计划应收回款额、实际已核收款项，以及分周（Week 1 - Week 4）精细解剖。
                    </p>
                  </div>
                </div>

                {/* Monthly Collection Progress Metric */}
                <div className="flex items-center gap-4 bg-gray-50 dark:bg-[#232329] px-4 py-2.5 rounded-xl border border-gray-100 dark:border-[#2E2E35] shrink-0">
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-gray-400 dark:text-gray-500 block font-bold uppercase">7月整体回款率</span>
                    <span className="text-sm font-mono font-bold text-brand-primary">
                      {monthlyExpected > 0 ? Math.round((monthlyReceived / monthlyExpected) * 100) : 0}%
                    </span>
                  </div>
                  <div className="h-8 w-[1px] bg-gray-200 dark:bg-[#2E2E35]" />
                  <div className="space-y-0.5">
                    <span className="text-[9px] text-gray-400 dark:text-gray-500 block font-bold">已收 / 计划应收</span>
                    <span className="text-xs font-mono font-bold text-gray-800 dark:text-gray-200">
                      {formatAmount(monthlyReceived)} / {formatAmount(monthlyExpected)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Monthly Progress Bar Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="text-gray-400 dark:text-gray-500">7月整体回款进度</span>
                  <span className="text-brand-primary">{formatAmount(monthlyReceived)} 已回款</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-[#232329] h-2.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-brand-primary h-full rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, monthlyExpected > 0 ? (monthlyReceived / monthlyExpected) * 100 : 0)}%` }}
                  />
                </div>
              </div>

              {/* 4 Weeks Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {weeklyStats.map((wk, idx) => {
                  const percent = wk.expected > 0 ? Math.round((wk.received / wk.expected) * 100) : 0;
                  
                  return (
                    <div 
                      key={wk.name}
                      className="p-4 bg-gray-50/50 dark:bg-[#1C1C21]/60 border border-gray-150 dark:border-[#2E2E35] rounded-xl flex flex-col justify-between hover:border-brand-primary/30 transition shadow-3xs relative overflow-hidden"
                    >
                      {/* Subtle Week Indicator Background Shape */}
                      <div className="absolute top-0 right-0 w-16 h-16 bg-brand-primary/3 dark:bg-brand-primary/5 rounded-full -mr-6 -mt-6 pointer-events-none" />
                      
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-brand-primary rounded-full" />
                            第 {idx + 1} 周
                          </span>
                          <span className="text-[9px] text-gray-400 dark:text-gray-500 font-mono bg-gray-100 dark:bg-[#2E2E35] px-1.5 py-0.5 rounded-md font-bold">
                            {idx === 0 ? '7.1 - 7.7' : idx === 1 ? '7.8 - 7.14' : idx === 2 ? '7.15 - 7.21' : '7.22 - 7.31'}
                          </span>
                        </div>

                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-gray-400 dark:text-gray-500">计划应收:</span>
                            <span className="font-mono font-bold text-gray-700 dark:text-gray-300">
                              {formatAmount(wk.expected)}
                            </span>
                          </div>
                          <div className="flex justify-between text-[11px]">
                            <span className="text-gray-400 dark:text-gray-500">实际已收:</span>
                            <span className="font-mono font-bold text-green-600 dark:text-green-400">
                              {formatAmount(wk.received)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Mini Week Progress bar */}
                      <div className="mt-4 pt-2 border-t border-dashed border-gray-200 dark:border-[#2E2E35] flex items-center justify-between text-[10px]">
                        <span className="text-gray-400 dark:text-gray-500">周回款进度:</span>
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-gray-200/60 dark:bg-[#2E2E35] h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="bg-green-500 h-full rounded-full transition-all" 
                              style={{ width: `${Math.min(100, percent)}%` }}
                            />
                          </div>
                          <span className={`font-mono font-bold ${percent >= 100 ? 'text-green-600 dark:text-green-400' : percent > 0 ? 'text-blue-500' : 'text-gray-400'}`}>
                            {percent}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Split Layout: Contracts (Left 40%) & Milestones Reconcile Workbench (Right 60%) */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-6 min-h-0">
            
            {/* Left Portion: Contract List (Normal flat list for customer, Grouped by project for Salesperson) */}
            <div className="lg:col-span-2 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-5 flex flex-col min-h-[300px]">
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100 dark:border-[#2E2E35]">
                <h4 className="text-xs font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                  <FileText size={14} className="text-brand-primary" />
                  <span>旗下签订合同列表 ({contracts.length})</span>
                </h4>
                <span className="text-[10px] text-gray-400">点击合同切换收款节点</span>
              </div>

              {loading ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
                </div>
              ) : contracts.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-400">
                  <span className="text-xs">
                    {pivotDimension === 'customer' ? '该合作商暂未签署任何实体合同' : '该销售主管暂无经手项目或合同'}
                  </span>
                </div>
              ) : pivotDimension === 'customer' ? (
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[500px]">
                  {contracts.map(c => {
                    const isSelected = selectedContractId === c.id;
                    return (
                      <div 
                        key={c.id} 
                        onClick={() => setSelectedContractId(c.id)}
                        className={`p-3 border rounded-xl transition cursor-pointer relative group ${
                          isSelected 
                            ? 'border-brand-primary bg-brand-primary/5 dark:bg-brand-primary/10 shadow-xs' 
                            : 'border-gray-100 dark:border-[#2E2E35] hover:border-brand-primary/40 bg-gray-50/20 dark:bg-[#232329]/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <span className={`font-bold text-xs block truncate ${isSelected ? 'text-brand-primary' : 'text-gray-800 dark:text-gray-200'}`} title={c.name}>
                              {c.name}
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono block">
                              No: {c.number}
                            </span>
                          </div>
                          
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold shrink-0 ${
                            c.status === ContractStatus.ACTIVE ? 'bg-blue-50 text-brand-primary dark:bg-blue-950/20 dark:text-blue-400' :
                            c.status === ContractStatus.FINISHED ? 'bg-green-50 text-green-600 dark:bg-green-950/20 dark:text-green-400' :
                            'bg-gray-100 text-gray-500'
                          }`}>
                            {t(c.status)}
                          </span>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-dashed border-gray-150 dark:border-[#2E2E35] flex items-center justify-between text-[11px]">
                          <span className="font-mono font-bold text-gray-700 dark:text-gray-300">
                            {formatAmount(c.amount, c.currency)}
                          </span>
                          
                          <button
                            id={`pivot-view-contract-${c.id}`}
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent changing selection
                              handleOpenViewContract(c);
                            }}
                            className="text-brand-primary hover:underline font-bold text-[10px] flex items-center gap-0.5 cursor-pointer"
                          >
                            <Eye size={10} />
                            <span>合同底账</span>
                          </button>
                        </div>
                        {isSelected && (
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 w-1 h-6 bg-brand-primary rounded-full hidden group-hover:block lg:block" />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-4 pr-1 max-h-[500px]">
                  {(() => {
                    // Group salesperson contracts by project
                    const grouped: Record<string, Contract[]> = {};
                    contracts.forEach(c => {
                      const pName = c.projectName || '独立 / 暂无归宿项目';
                      if (!grouped[pName]) {
                        grouped[pName] = [];
                      }
                      grouped[pName].push(c);
                    });

                    return Object.entries(grouped).map(([projName, projContracts]) => (
                      <div key={projName} className="space-y-2">
                        {/* Project Header card */}
                        <div className="bg-gray-50/80 dark:bg-[#232329]/85 px-3 py-2 rounded-xl border border-gray-150 dark:border-[#2E2E35] flex items-center justify-between text-xs font-bold text-gray-800 dark:text-gray-200 shadow-3xs">
                          <span className="truncate max-w-[200px]" title={projName}>🏢 {projName}</span>
                          <span className="text-[10px] text-gray-400 font-mono shrink-0 ml-1">({projContracts.length}份合同)</span>
                        </div>

                        {/* Contracts list inside this Project */}
                        <div className="space-y-2 pl-2 border-l-2 border-brand-primary/20 dark:border-[#2E2E35]">
                          {projContracts.map(c => {
                            const isSelected = selectedContractId === c.id;
                            return (
                              <div 
                                key={c.id} 
                                onClick={() => setSelectedContractId(c.id)}
                                className={`p-3 border rounded-xl transition cursor-pointer relative group ${
                                  isSelected 
                                    ? 'border-brand-primary bg-brand-primary/5 dark:bg-brand-primary/10 shadow-xs' 
                                    : 'border-gray-100 dark:border-[#2E2E35]/70 hover:border-brand-primary/40 bg-gray-50/20 dark:bg-[#232329]/5'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-1.5">
                                  <div className="space-y-0.5 min-w-0">
                                    <span className={`font-bold text-xs block truncate ${isSelected ? 'text-brand-primary' : 'text-gray-800 dark:text-gray-200'}`} title={c.name}>
                                      {c.name}
                                    </span>
                                    <span className="text-[9px] text-gray-400 block truncate font-mono">
                                      客商: {c.merchantName}
                                    </span>
                                    <span className="text-[9px] text-gray-400 font-mono block">
                                      No: {c.number}
                                    </span>
                                  </div>
                                  
                                  <span className={`text-[8px] px-1.5 py-0.2 rounded-full font-bold shrink-0 ${
                                    c.status === ContractStatus.ACTIVE ? 'bg-blue-50 text-brand-primary dark:bg-blue-950/20 dark:text-blue-400' :
                                    c.status === ContractStatus.FINISHED ? 'bg-green-50 text-green-600 dark:bg-green-950/20 dark:text-green-400' :
                                    'bg-gray-100 text-gray-500'
                                  }`}>
                                    {t(c.status)}
                                  </span>
                                </div>

                                <div className="mt-2 pt-2 border-t border-dashed border-gray-150/60 dark:border-[#2E2E35]/40 flex items-center justify-between text-[10px]">
                                  <span className="font-mono font-bold text-gray-700 dark:text-gray-300">
                                    {formatAmount(c.amount, c.currency)}
                                  </span>
                                  
                                  <button
                                    id={`pivot-view-contract-${c.id}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenViewContract(c);
                                    }}
                                    className="text-brand-primary hover:underline font-bold text-[9px] flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <Eye size={9} />
                                    <span>合同底账</span>
                                  </button>
                                </div>
                                {isSelected && (
                                  <div className="absolute right-2 top-1/2 -translate-y-1/2 w-1 h-5 bg-brand-primary rounded-full hidden group-hover:block lg:block" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>

            {/* Right Portion: Payment Milestones Reconciliation Terminal */}
            <div className="lg:col-span-3 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-5 flex flex-col min-h-[300px]">
              {(() => {
                const activeContract = contracts.find(c => c.id === selectedContractId);
                const displayedMilestones = milestones.filter(m => m.contractId === selectedContractId);

                return (
                  <>
                    <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100 dark:border-[#2E2E35]">
                      <h4 className="text-xs font-bold text-gray-800 dark:text-white flex items-center gap-1.5 min-w-0">
                        <Landmark size={14} className="text-brand-primary shrink-0" />
                        <span className="truncate">
                          {activeContract ? `【${activeContract.name}】收款节点计划` : '收款节点计划与到期催收'}
                        </span>
                      </h4>
                      <span className="text-[10px] text-gray-400 shrink-0 ml-2">选择左侧合同自动展示</span>
                    </div>

                    {!selectedContractId ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-400 dark:text-gray-500">
                        <div className="w-10 h-10 rounded-full bg-brand-primary/5 flex items-center justify-center text-brand-primary mb-3">
                          <Landmark size={18} />
                        </div>
                        <span className="text-xs font-bold block">请选择左侧合同以展示对应的收款计划与催收节点</span>
                        <p className="text-[10px] text-gray-400 mt-1 max-w-[240px]">
                          点击左侧的合同卡片，系统将即时联动筛选并展示该份合同底下的应收账单、实收进度、未收敞口及倒计时到期提醒。
                        </p>
                      </div>
                    ) : loading ? (
                      <div className="flex-1 flex items-center justify-center">
                        <div className="w-5 h-5 border-2 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
                      </div>
                    ) : (
                      <>
                        {/* Summary of current contract's collection progress */}
                        {activeContract && (() => {
                          const contractExpected = activeContract.amount || displayedMilestones.reduce((sum, m) => sum + m.expectedAmount, 0);
                          const contractReceived = displayedMilestones.reduce((sum, m) => sum + (m.receivedAmount || 0), 0);
                          const contractRemaining = Math.max(0, contractExpected - contractReceived);
                          const collectionRatio = contractExpected > 0 ? (contractReceived / contractExpected) * 100 : 0;

                          return (
                            <div className="mb-4 p-3.5 bg-brand-primary/5 dark:bg-brand-primary/10 border border-brand-primary/10 dark:border-brand-primary/20 rounded-xl space-y-2.5 shrink-0">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1">
                                  📊 合同收款比例与回款分析
                                </span>
                                <span className="font-bold text-brand-primary font-mono text-xs">
                                  已收比例: {collectionRatio.toFixed(1)}%
                                </span>
                              </div>
                              
                              {/* Progress bar */}
                              <div className="w-full bg-gray-150 dark:bg-[#2E2E35] h-2 rounded-full overflow-hidden flex">
                                <div 
                                  className="h-full bg-gradient-to-r from-emerald-500 to-brand-primary rounded-full transition-all duration-500"
                                  style={{ width: `${Math.min(100, collectionRatio)}%` }}
                                />
                              </div>

                              <div className="grid grid-cols-3 gap-2.5 text-center text-[11px] pt-1 font-medium">
                                <div className="p-2 bg-white dark:bg-[#232329]/40 rounded-lg border border-gray-100 dark:border-[#2E2E35]">
                                  <span className="text-[10px] text-gray-400 block">合同总金额</span>
                                  <span className="font-mono font-bold text-gray-700 dark:text-gray-300">
                                    {formatAmount(contractExpected, activeContract.currency)}
                                  </span>
                                </div>
                                <div className="p-2 bg-white dark:bg-[#232329]/40 rounded-lg border border-gray-100 dark:border-[#2E2E35]">
                                  <span className="text-[10px] text-emerald-500 block">已到账金额</span>
                                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                    {formatAmount(contractReceived, activeContract.currency)}
                                  </span>
                                </div>
                                <div className="p-2 bg-white dark:bg-[#232329]/40 rounded-lg border border-gray-100 dark:border-[#2E2E35]">
                                  <span className="text-[10px] text-amber-500 block">待回款敞口</span>
                                  <span className="font-mono font-bold text-amber-600 dark:text-amber-500">
                                    {contractRemaining > 0 ? formatAmount(contractRemaining, activeContract.currency) : '已结清'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {displayedMilestones.length === 0 ? (
                          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-400">
                            <span className="text-xs">该合同当前未录入任何应收回款节点</span>
                          </div>
                        ) : (
                          <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[400px]">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-gray-100 dark:border-[#2E2E35] text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                                  <th className="pb-2">账单节点</th>
                                  <th className="pb-2 text-right">应收金额</th>
                                  <th className="pb-2 text-right text-emerald-600">已收金额</th>
                                  <th className="pb-2 text-right text-amber-600">未收差额</th>
                                  <th className="pb-2 text-center">截止日期 / 到期情况</th>
                                  <th className="pb-2 text-center">状态</th>
                                  <th className="pb-2 text-center">核销</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100 dark:divide-[#2E2E35] text-xs">
                                {displayedMilestones.map((m) => {
                                  const con = contracts.find(c => c.id === m.contractId);
                                  const remaining = Math.max(0, m.expectedAmount - (m.receivedAmount || 0));
                                  const isSettled = m.status === MilestoneStatus.COMPLETED || m.status === MilestoneStatus.TOLERATED;
                                  const dueInfo = getDueInfo(m.expectedDate);

                                  return (
                                    <tr key={m.id} className="hover:bg-gray-50/50 dark:hover:bg-[#232329]/20 transition-colors">
                                      <td className="py-3 pr-2">
                                        <div className="space-y-0.5">
                                          <span className="font-bold text-gray-800 dark:text-gray-200 block truncate max-w-[130px]" title={m.name}>
                                            {m.name}
                                          </span>
                                          <span className="text-[9px] text-gray-400 block truncate max-w-[130px]" title={activeContract?.name || ''}>
                                            {activeContract?.name}
                                          </span>
                                          {m.payments && m.payments.length > 0 && (
                                            <div className="text-[8px] text-gray-400 font-mono space-y-0.5 mt-1 border-t border-dashed border-gray-100 dark:border-gray-800 pt-1">
                                              <span className="text-gray-400 block font-bold text-[8px]">回款历史 ({m.payments.length}次):</span>
                                              {m.payments.map((p: any, pIdx: number) => (
                                                <div key={p.id || pIdx} className="flex justify-between gap-2 max-w-[150px]">
                                                  <span>{p.date}:</span>
                                                  <span className="font-bold text-emerald-600 dark:text-emerald-400">+{formatAmount(p.amount, con?.currency)}</span>
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      </td>
                                      <td className="py-3 text-right font-mono font-bold text-gray-700 dark:text-gray-300">
                                        {formatAmount(m.expectedAmount, con?.currency)}
                                      </td>
                                      <td className="py-3 text-right font-mono font-bold text-green-600 dark:text-green-400">
                                        {m.receivedAmount ? formatAmount(m.receivedAmount, con?.currency) : '-'}
                                      </td>
                                      <td className="py-3 text-right font-mono font-bold text-amber-600 dark:text-amber-500">
                                        {remaining > 0 ? formatAmount(remaining, con?.currency) : '已结清'}
                                      </td>
                                      <td className="py-3 text-center">
                                        <div className="flex flex-col items-center justify-center gap-1">
                                          <span className="font-mono text-[10px] block text-gray-500">
                                            {m.expectedDate}
                                          </span>
                                          {isSettled ? (
                                            <span className="text-[9px] px-1.5 py-0.2 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 rounded-md font-bold">
                                              {m.actualReceiveDate ? `已于 ${m.actualReceiveDate} 核销` : '已结清'}
                                            </span>
                                          ) : (
                                            <span className={dueInfo.className}>
                                              {dueInfo.text}
                                            </span>
                                          )}
                                        </div>
                                      </td>
                                      <td className="py-3 text-center pr-1">
                                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold inline-block ${
                                          m.status === MilestoneStatus.COMPLETED ? 'bg-green-50 text-green-600 dark:bg-green-950/20 dark:text-green-400' :
                                          m.status === MilestoneStatus.TOLERATED ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' :
                                          m.status === MilestoneStatus.PARTIAL ? 'bg-orange-50 text-orange-600 dark:bg-orange-950/20 dark:text-orange-400' :
                                          m.status === MilestoneStatus.OVERPAID ? 'bg-purple-50 text-purple-600 dark:bg-purple-950/20' :
                                          'bg-gray-100 text-gray-500'
                                        }`}>
                                          {t(m.status)}
                                        </span>
                                      </td>
                                      <td className="py-3 text-center pl-1">
                                        <button
                                          onClick={() => handleOpenReconcile(m)}
                                          className="px-2 py-1 bg-brand-primary text-white text-[10px] font-bold rounded-lg hover:bg-brand-primary/90 shadow-xs transition cursor-pointer"
                                        >
                                          核销
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </>
                    )}
                  </>
                );
              })()}
            </div>

          </div>



        </div>
      )}

      {/* 1. Precision Reconciliation popup modal */}
      {isReconcileOpen && selectedMilestone && settings && (
        <div id="reconcile-modal-overlay" className="fixed inset-0 bg-black/40 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center z-50">
          <div className="w-[500px] bg-white dark:bg-[#1C1C21] rounded-2xl border border-gray-100 dark:border-[#2E2E35] p-6 shadow-2xl animate-fade-in-up">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#2E2E35] mb-4">
              <h3 className="font-display font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2">
                <Landmark size={18} className="text-brand-primary" />
                客户透视 · 收付款项核销终端
              </h3>
              <button 
                id="close-reconcile-modal-pivot"
                onClick={() => setIsReconcileOpen(false)} 
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveReconcile} className="space-y-4">
              {reconcileError && (
                <div id="reconcile-error-banner" className="p-3 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/40 rounded-xl text-xs flex gap-2 items-center animate-fade-in">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>核销发生错误: {reconcileError}</span>
                </div>
              )}

              {/* Summary details */}
              <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#232329] border border-gray-100 dark:border-[#2E2E35] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">账款节点名称</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{selectedMilestone.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">归属母体合同</span>
                  <span className="font-semibold text-gray-700 dark:text-gray-300 max-w-[240px] truncate">{selectedMilestone.contractName}</span>
                </div>
                <div className="flex justify-between border-t border-dashed border-gray-200 dark:border-[#2E2E35] pt-2 mt-1">
                  <span className="text-gray-500">账单计划应收 (Expected)</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">
                    {formatAmount(selectedMilestone.expectedAmount, contracts.find(c => c.id === selectedMilestone.contractId)?.currency)}
                  </span>
                </div>
              </div>

              {/* Financial Inputs */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">本次实际收款额 *</label>
                  <input
                    id="reconcile-received-input-pivot"
                    type="number"
                    step="0.01"
                    required
                    value={receivedAmount || ''}
                    onChange={(e) => setReceivedAmount(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono font-bold"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">实收进账核销日期 *</label>
                  <input
                    id="reconcile-date-input-pivot"
                    type="date"
                    required
                    value={actualReceiveDate}
                    onChange={(e) => setActualReceiveDate(e.target.value)}
                    className="w-full px-3 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono"
                  />
                </div>
              </div>

              {/* Real-time Dynamic discrepancy feedback */}
              {reconcileFeedback && (
                <div id="reconcile-feedback-box" className={`p-3 rounded-xl border text-[11px] leading-relaxed flex gap-2 ${
                  reconcileFeedback.type === 'ok' 
                    ? 'bg-green-50/50 text-green-700 border-green-200 dark:bg-green-950/10 dark:text-green-400' :
                  reconcileFeedback.type === 'tolerance'
                    ? 'bg-emerald-50/50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/10 dark:text-emerald-400' :
                  reconcileFeedback.type === 'over'
                    ? 'bg-purple-50/50 text-purple-700 border-purple-200 dark:bg-purple-950/10' :
                    'bg-orange-50/50 text-orange-700 border-orange-200 dark:bg-orange-950/10'
                }`}>
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block mb-0.5">账款比对反馈:</span>
                    <span>{reconcileFeedback.msg}</span>
                  </div>
                </div>
              )}

              {/* Dynamic Tolerance comment input */}
              {reconcileFeedback?.type === 'tolerance' && (
                <div id="tolerance-reason-container" className="animate-fade-in-down">
                  <label className="block text-[10px] font-bold text-red-500 uppercase mb-1">
                    系统已触发自动平账，请补充核销平账理由 *
                  </label>
                  <input
                    id="reconcile-tolerance-reason-input-pivot"
                    type="text"
                    required
                    value={toleranceReason}
                    onChange={(e) => setToleranceReason(e.target.value)}
                    className="w-full px-3 py-1.5 border border-red-200 dark:border-red-900/40 rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-red-500 font-medium"
                    placeholder="例如：少收手尾，做容差平账冲销"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-gray-100 dark:border-[#2E2E35] flex justify-end gap-3 mt-4 shrink-0">
                <button
                  id="cancel-reconcile-modal-btn-pivot"
                  type="button"
                  onClick={() => setIsReconcileOpen(false)}
                  className="px-4 py-1.5 border border-gray-200 dark:border-[#2E2E35] text-gray-600 dark:text-gray-300 text-xs font-bold rounded-xl hover:bg-gray-50 cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  id="confirm-reconcile-modal-btn-pivot"
                  type="submit"
                  disabled={reconcileFeedback?.type === 'tolerance' && !toleranceReason}
                  className="px-5 py-1.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50 transition"
                >
                  {t('confirm')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Contract ledger drawer viewer */}
      {viewingContract && (() => {
        const totalPlanned = viewingMilestones.reduce((acc, m) => acc + (m.expectedAmount || 0), 0);
        const remainingQuota = Math.max(0, viewingContract.amount - totalPlanned);
        const isQuotaExceeded = remainingQuota <= 0.01;

        const getDurationProgress = (start: string, end: string) => {
          try {
            const s = new Date(start).getTime();
            const e = new Date(end).getTime();
            const now = Date.now();
            if (isNaN(s) || isNaN(e) || e <= s) return 0;
            if (now < s) return 0;
            if (now > e) return 100;
            return Math.round(((now - s) / (e - s)) * 100);
          } catch (_) {
            return 0;
          }
        };

        return (
          <div id="contract-view-overlay-pivot" className="fixed inset-0 bg-black/30 dark:bg-black/60 backdrop-blur-xs flex justify-end z-50">
            <div className="w-[540px] bg-white dark:bg-[#1C1C21] h-full shadow-2xl flex flex-col justify-between p-6 drawer-slide-transition border-l border-gray-200 dark:border-[#2E2E35] overflow-y-auto animate-fade-in-right">
              <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-[#2E2E35]">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-brand-primary uppercase tracking-wider block">合同台账详细档案</span>
                    <h3 className="font-display font-bold text-gray-900 dark:text-white text-base">
                      {viewingContract.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingContractInfo(!isEditingContractInfo)}
                      className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-[#232329] border border-gray-150 dark:border-[#2E2E35] rounded-lg hover:bg-gray-100 dark:hover:bg-[#2E2E35] transition cursor-pointer"
                    >
                      <Edit size={12} />
                      <span>{isEditingContractInfo ? '查看档案' : '编辑合同'}</span>
                    </button>
                    <button 
                      id="close-contract-view-drawer-pivot"
                      onClick={() => setViewingContract(null)} 
                      className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-white transition cursor-pointer"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* Contract Details Form/View Section */}
                {isEditingContractInfo ? (
                  <form onSubmit={handleUpdateContractInfo} className="space-y-4 bg-gray-50/50 dark:bg-[#232329]/20 p-4 rounded-xl border border-gray-100 dark:border-[#2E2E35] animate-fade-in">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase">合同名称</label>
                      <input
                        type="text"
                        value={editContractName}
                        onChange={(e) => setEditContractName(e.target.value)}
                        className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-semibold"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase">合同编号</label>
                        <input
                          type="text"
                          value={editContractNumber}
                          onChange={(e) => setEditContractNumber(e.target.value)}
                          className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase">执行状态</label>
                        <select
                          value={editContractStatus}
                          onChange={(e) => setEditContractStatus(e.target.value as ContractStatus)}
                          className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-semibold"
                        >
                          <option value={ContractStatus.ACTIVE}>执行中</option>
                          <option value={ContractStatus.FINISHED}>已结清</option>
                          <option value={ContractStatus.SUSPENDED}>已中止</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase">合同标的金额</label>
                        <input
                          type="number"
                          value={editContractAmount}
                          onChange={(e) => setEditContractAmount(Number(e.target.value))}
                          className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase">合同币种</label>
                        <select
                          value={editContractCurrency}
                          onChange={(e) => setEditContractCurrency(e.target.value)}
                          className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-bold"
                        >
                          <option value="CNY">CNY (人民币)</option>
                          <option value="USD">USD (美元)</option>
                          <option value="EUR">EUR (欧元)</option>
                          <option value="HKD">HKD (港币)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase">签署日期</label>
                        <input
                          type="date"
                          value={editContractSignDate}
                          onChange={(e) => setEditContractSignDate(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase">生效日期</label>
                        <input
                          type="date"
                          value={editContractStartDate}
                          onChange={(e) => setEditContractStartDate(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-gray-400 uppercase">截止日期</label>
                        <input
                          type="date"
                          value={editContractEndDate}
                          onChange={(e) => setEditContractEndDate(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsEditingContractInfo(false)}
                        className="px-3 py-1.5 text-xs font-bold border border-gray-200 dark:border-gray-800 rounded-xl text-gray-500 cursor-pointer"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-bold bg-brand-primary text-white rounded-xl shadow-sm hover:bg-brand-primary-hover transition cursor-pointer flex items-center gap-1"
                      >
                        <Save size={12} />
                        <span>保存基本信息</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {/* Status Row */}
                    <div className="flex items-center p-3 bg-gray-50/50 dark:bg-[#232329]/50 border border-gray-150/60 dark:border-[#2E2E35]/60 rounded-xl">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-gray-400">履约执行状态:</span>
                        <span className={`px-2.5 py-0.5 rounded-full font-bold ${
                          viewingContract.status === ContractStatus.ACTIVE ? 'bg-blue-50 text-brand-primary dark:bg-blue-950/30 dark:text-blue-400' :
                          viewingContract.status === ContractStatus.FINISHED ? 'bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400' :
                          viewingContract.status === ContractStatus.SUSPENDED ? 'bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400' :
                          'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                        }`}>
                          {t(viewingContract.status)}
                        </span>
                      </div>
                    </div>

                    {/* Amount card */}
                    <div className="p-4 bg-gradient-to-br from-brand-primary/5 to-transparent border border-brand-primary/10 rounded-2xl relative overflow-hidden space-y-2">
                      <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider block">合同标的财务总金额 (Contract Amount)</span>
                      <div className="flex items-baseline gap-1.5 text-brand-primary">
                        <span className="text-2xl font-mono font-bold">
                          {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: viewingContract.currency }).format(viewingContract.amount)}
                        </span>
                        <span className="text-xs font-bold font-mono opacity-80">{viewingContract.currency}</span>
                      </div>

                      {/* Visual Progress of Milestones paid inside */}
                      {viewingMilestones.length > 0 && (
                        <div className="pt-3 border-t border-gray-100 dark:border-[#2E2E35] grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="text-gray-400 dark:text-gray-500 block text-[10px]">累计已核销收齐金额</span>
                            <span className="font-mono font-bold text-green-600 dark:text-green-400 block mt-0.5">
                              {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: viewingContract.currency }).format(
                                viewingMilestones.reduce((acc, m) => acc + (m.receivedAmount || 0), 0)
                              )}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 dark:text-gray-500 block text-[10px]">待结算未收尾款</span>
                            <span className="font-mono font-bold text-amber-500 block mt-0.5">
                              {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: viewingContract.currency }).format(
                                Math.max(0, viewingContract.amount - viewingMilestones.reduce((acc, m) => acc + (m.receivedAmount || 0), 0))
                              )}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Date Metadata */}
                    <div className="p-4 bg-gray-50/30 dark:bg-[#232329]/20 border border-gray-100 dark:border-[#2E2E35] rounded-xl space-y-3">
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase block">合同签署及履约生效周期</span>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-[10px] text-gray-400 dark:text-gray-500 block">签署日期</span>
                          <span className="font-mono text-gray-600 dark:text-gray-400 font-bold">{viewingContract.signDate || '-'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 dark:text-gray-500 block">生效日期</span>
                          <span className="font-mono text-gray-600 dark:text-gray-400 font-bold">{viewingContract.startDate || '-'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-gray-400 dark:text-gray-500 block">截止日期</span>
                          <span className="font-mono text-gray-600 dark:text-gray-400 font-bold">{viewingContract.endDate || '-'}</span>
                        </div>
                      </div>

                      {viewingContract.startDate && viewingContract.endDate && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-gray-400 dark:text-gray-500">
                            <span>合同时间履约进度</span>
                            <span className="font-mono font-semibold">
                              {getDurationProgress(viewingContract.startDate, viewingContract.endDate)}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-100 dark:bg-[#2E2E35] rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-brand-primary transition-all duration-500" 
                              style={{ width: `${getDurationProgress(viewingContract.startDate, viewingContract.endDate)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Payment Milestones (收款阶段节点计划) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase block">
                      履约收款节点计划 & 快捷收款登记
                    </span>
                    
                    <button
                      type="button"
                      onClick={() => {
                        if (!isAddingViewingMilestone) {
                          setIsAddingViewingMilestone(true);
                          setNewViewingMilestoneName(`第${viewingMilestones.length + 1}笔阶段款`);
                          setNewViewingMilestoneAmount(Math.max(0, viewingContract.amount - totalPlanned));
                          setNewViewingMilestoneDate(new Date().toISOString().split('T')[0]);
                        } else {
                          setIsAddingViewingMilestone(false);
                        }
                      }}
                      className="text-[10px] font-bold flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all text-brand-primary hover:text-brand-primary-hover bg-blue-50 dark:bg-blue-950/20 cursor-pointer"
                    >
                      <Plus size={10} />
                      <span>增加收款节点</span>
                    </button>
                  </div>

                  {isQuotaExceeded && (
                    <div className="text-[10px] text-blue-600 dark:text-blue-400 font-medium leading-normal bg-blue-500/10 border border-blue-500/20 p-2.5 rounded-xl flex items-start gap-1.5 animate-fade-in shadow-xs">
                      <AlertCircle size={13} className="shrink-0 mt-0.5" />
                      <span>
                        温馨提示：当前规划金额已满额，系统已支持非刚性超额规划，新增收款节点默认金额为 0。
                      </span>
                    </div>
                  )}

                  {/* Inline form to add a viewing milestone */}
                  {isAddingViewingMilestone && (
                    <div className="p-3 bg-gray-50 dark:bg-[#232329]/60 border border-gray-150 dark:border-[#2E2E35] rounded-xl space-y-2.5 animate-fade-in">
                      <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300 block">🆕 新增收款节点</span>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[8px] font-bold text-gray-400 mb-0.5">节点名称</label>
                          <input
                            type="text"
                            value={newViewingMilestoneName}
                            onChange={(e) => setNewViewingMilestoneName(e.target.value)}
                            className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-semibold text-gray-800 dark:text-gray-200"
                            placeholder="例如: 尾款"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-bold text-gray-400 mb-0.5">应收金额 ({viewingContract.currency})</label>
                          <input
                            type="number"
                            value={newViewingMilestoneAmount || ''}
                            onChange={(e) => setNewViewingMilestoneAmount(Number(e.target.value))}
                            className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono font-bold text-gray-800 dark:text-gray-200"
                            placeholder="0.00"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[8px] font-bold text-gray-400 mb-0.5">预计收款日期</label>
                        <input
                          type="date"
                          value={newViewingMilestoneDate}
                          onChange={(e) => setNewViewingMilestoneDate(e.target.value)}
                          className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono text-gray-800 dark:text-gray-200"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsAddingViewingMilestone(false)}
                          className="px-2.5 py-1 text-[10px] border border-gray-200 dark:border-gray-800 rounded-lg text-gray-500 cursor-pointer"
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          onClick={handleAddViewingMilestone}
                          className="px-2.5 py-1 text-[10px] bg-brand-primary text-white rounded-lg font-bold cursor-pointer"
                        >
                          确认添加
                        </button>
                      </div>
                    </div>
                  )}

                  {loadingViewingMilestones ? (
                    <div className="py-8 flex justify-center">
                      <div className="w-5 h-5 border-2 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
                    </div>
                  ) : viewingMilestones.length === 0 ? (
                    <span className="text-gray-400 dark:text-gray-600 text-xs block py-2 text-center bg-gray-50/10 border border-dashed border-gray-200 dark:border-[#2E2E35] rounded-xl">
                      当前合同尚未规划或识别任何首尾款收款阶段节点
                    </span>
                  ) : (
                    <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                      {viewingMilestones.map((m, idx) => {
                        const remaining = m.expectedAmount - (m.receivedAmount || 0);
                        const isFullyPaid = m.status === 'COMPLETED' || m.status === 'TOLERATED';

                        return (
                          <div 
                            key={m.id || idx}
                            className="p-3 bg-white dark:bg-[#232329] border border-gray-150 dark:border-[#2E2E35] rounded-xl space-y-2 hover:border-brand-primary/30 transition-all duration-200"
                          >
                            <div className="flex items-center justify-between gap-4">
                              <div className="space-y-1 min-w-0">
                                <span className="font-bold text-xs text-gray-800 dark:text-gray-200 block truncate">
                                  {idx + 1}. {m.name}
                                </span>
                                <div className="flex items-center gap-3 text-[10px] text-gray-400">
                                  <span className="font-mono">计划时间: {m.expectedDate}</span>
                                  {m.actualReceiveDate && (
                                    <span className="font-mono text-green-500">实核时间: {m.actualReceiveDate}</span>
                                  )}
                                </div>
                              </div>
                              
                              <div className="text-right shrink-0 space-y-1">
                                <span className="font-mono font-bold text-xs text-gray-800 dark:text-gray-100 block">
                                  {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: viewingContract.currency }).format(m.expectedAmount)}
                                </span>
                                <div className="flex items-center gap-1.5 justify-end">
                                  <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold block ${
                                    m.status === 'COMPLETED' || m.status === 'TOLERATED' ? 'bg-green-50 text-green-600 dark:bg-green-950/20 dark:text-green-400' :
                                    m.status === 'PARTIAL' ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400' :
                                    m.status === 'PENDING' ? 'bg-blue-50 text-brand-primary dark:bg-blue-950/20 dark:text-blue-400' :
                                    'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                                  }`}>
                                    {m.status === 'COMPLETED' ? '已收齐' :
                                     m.status === 'PARTIAL' ? '部分回款' :
                                     m.status === 'TOLERATED' ? '容差结清' : '待回款'}
                                  </span>
                                  
                                  {/* Trash button to delete node */}
                                  <button
                                    type="button"
                                    onClick={() => setViewingMilestoneToDeleteId(m.id)}
                                    className="text-gray-400 hover:text-red-500 p-0.5 transition cursor-pointer"
                                    title="删除节点"
                                  >
                                    {viewingMilestoneToDeleteId === m.id ? (
                                      <div className="flex items-center gap-1 animate-fade-in" onClick={(e) => e.stopPropagation()}>
                                        <button
                                          type="button"
                                          onClick={async (e) => {
                                            e.stopPropagation();
                                            await handleDeleteViewingMilestone(m.id);
                                            setViewingMilestoneToDeleteId(null);
                                          }}
                                          className="text-white bg-red-500 hover:bg-red-600 px-1 py-0.5 rounded text-[8px] font-bold cursor-pointer shrink-0"
                                        >
                                          确定
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setViewingMilestoneToDeleteId(null);
                                          }}
                                          className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white px-1 py-0.5 border border-gray-200 dark:border-gray-800 rounded text-[8px] font-bold cursor-pointer shrink-0"
                                        >
                                          取消
                                        </button>
                                      </div>
                                    ) : (
                                      <Trash2 size={11} />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Realized payment detail line if any */}
                            {(m.receivedAmount || 0) > 0 && (
                              <div className="space-y-1">
                                <div className="text-[10px] text-gray-500 bg-gray-50 dark:bg-gray-900/40 p-1.5 rounded-lg flex justify-between">
                                  <span>实收累积: <strong className="text-gray-700 dark:text-gray-300 font-mono">{m.receivedAmount}</strong> {viewingContract.currency}</span>
                                  {!isFullyPaid && (
                                    <span className="text-amber-600 dark:text-amber-400">尚缺: <strong className="font-mono">{remaining.toFixed(2)}</strong> {viewingContract.currency}</span>
                                  )}
                                </div>
                                {m.payments && m.payments.length > 0 && (
                                  <div className="text-[8px] text-gray-400 bg-gray-50/30 dark:bg-[#1c1c21]/30 p-1.5 rounded-lg space-y-0.5 border border-dashed border-gray-150 dark:border-gray-800">
                                    <div className="font-bold text-[8px] text-gray-500">已收流水明细 (共 {m.payments.length} 次):</div>
                                    {m.payments.map((p: any, pIdx: number) => (
                                      <div key={p.id || pIdx} className="flex justify-between font-mono text-[9px]">
                                        <span>{pIdx + 1}. {p.date} ({p.operator || '系统'}):</span>
                                        <span className="font-bold text-emerald-600 dark:text-emerald-400">+{new Intl.NumberFormat('zh-CN', { style: 'currency', currency: viewingContract.currency }).format(p.amount)}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Range slider to adjust milestone planned amount quickly */}
                            <div className="pt-2 border-t border-gray-150 dark:border-[#2E2E35] space-y-1.5 bg-gray-50/40 dark:bg-[#232329]/40 p-2.5 rounded-xl">
                              <div className="flex justify-between items-center text-[9px]">
                                <span className="text-gray-500 dark:text-gray-400 font-bold flex items-center gap-1">
                                  <Sliders size={10} className="text-brand-primary" />
                                  <span>拉动滑杆快速调整节点应收计划</span>
                                </span>
                                <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                                  {viewingContract.amount > 0 ? ((m.expectedAmount / viewingContract.amount) * 100).toFixed(0) : 0}%
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="range"
                                  min={m.receivedAmount || 0}
                                  max={Math.max(m.receivedAmount || 0, viewingContract.amount - viewingMilestones.filter(x => x.id !== m.id).reduce((sum, x) => sum + (x.expectedAmount || 0), 0))}
                                  step="1"
                                  value={m.expectedAmount || 0}
                                  disabled={isFullyPaid}
                                  onChange={(e) => {
                                    const newVal = Number(e.target.value);
                                    // Update local UI immediately so it slides smoothly
                                    const updated = viewingMilestones.map(x => x.id === m.id ? { ...x, expectedAmount: newVal } : x);
                                    setViewingMilestones(updated);
                                  }}
                                  onMouseUp={(e) => handleUpdateMilestoneAmount(m.id, Number((e.target as HTMLInputElement).value))}
                                  onTouchEnd={(e) => handleUpdateMilestoneAmount(m.id, Number((e.target as HTMLInputElement).value))}
                                  className={`flex-1 h-1.5 bg-gray-200 dark:bg-gray-800 rounded-lg appearance-none cursor-ew-resize accent-brand-primary ${isFullyPaid ? 'opacity-40 cursor-not-allowed' : ''}`}
                                />
                                <span className="text-[10px] font-mono font-bold text-gray-800 dark:text-gray-200 w-24 text-right">
                                  {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: viewingContract.currency, maximumFractionDigits: 0 }).format(m.expectedAmount)}
                                </span>
                              </div>
                              <div className="flex justify-between text-[8px] text-gray-400 font-mono">
                                <span>已收下限: {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: viewingContract.currency, maximumFractionDigits: 0 }).format(m.receivedAmount || 0)}</span>
                                {isFullyPaid ? (
                                  <span className="text-green-600 dark:text-green-400 font-bold">已全额收齐（不可调）</span>
                                ) : (
                                  <span>当前上限: {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: viewingContract.currency, maximumFractionDigits: 0 }).format(Math.max(m.receivedAmount || 0, viewingContract.amount - viewingMilestones.filter(x => x.id !== m.id).reduce((sum, x) => sum + (x.expectedAmount || 0), 0)))}</span>
                                )}
                              </div>
                            </div>

                            {/* Quick collection buttons if not fully paid */}
                            {!isFullyPaid && (
                              <div className="flex gap-2 pt-1 border-t border-dashed border-gray-100 dark:border-gray-800">
                                {/* 1-Click Fully Paid */}
                                <button
                                  type="button"
                                  onClick={() => handleConfirmFullPayment(m)}
                                  className="flex-1 py-1 bg-green-500/10 hover:bg-green-500 text-green-600 hover:text-white text-[10px] font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer shadow-xs border border-green-500/20 animate-fade-in"
                                >
                                  <CheckCircle2 size={10} />
                                  <span>⚡ 确认收齐 ({remaining.toFixed(1)})</span>
                                </button>

                                {/* Partial Collection Trigger */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (partialReconciliationMilestoneId === m.id) {
                                      setPartialReconciliationMilestoneId(null);
                                    } else {
                                      setPartialReconciliationMilestoneId(m.id);
                                      setPartialReceiveInput(remaining);
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold rounded-lg transition-all border border-amber-500/20 flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit size={10} />
                                  <span>部分录入</span>
                                </button>
                              </div>
                            )}

                            {/* Expanding partial collection drawer/input */}
                            {partialReconciliationMilestoneId === m.id && !isFullyPaid && (
                              <div className="p-2 bg-amber-50/30 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/30 rounded-lg space-y-1.5 animate-fade-in">
                                <span className="text-[9px] font-bold text-amber-700 dark:text-amber-300 block">输入实收金额 ({viewingContract.currency})</span>
                                <div className="flex gap-2">
                                  <input
                                    type="number"
                                    min="0.01"
                                    max={remaining}
                                    step="0.01"
                                    value={partialReceiveInput || ''}
                                    onChange={(e) => setPartialReceiveInput(Number(e.target.value))}
                                    className="flex-1 px-2 py-0.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-[11px] font-mono font-bold text-gray-800 dark:text-gray-200"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleRecordPartialPayment(m)}
                                    className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                                  >
                                    确认
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPartialReconciliationMilestoneId(null)}
                                    className="px-2 py-0.5 bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-[10px] rounded-lg cursor-pointer"
                                  >
                                    取消
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-gray-150 dark:border-[#2E2E35] flex justify-end shrink-0 mt-8">
                <button
                  id="close-view-drawer-btn-pivot"
                  onClick={() => setViewingContract(null)}
                  className="px-5 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-[#232329] dark:hover:bg-[#2E2E35] text-gray-700 dark:text-gray-200 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  关闭档案
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
};
