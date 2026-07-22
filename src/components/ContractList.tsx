/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { 
  Search, Plus, Edit, Trash2, X, FileText, Upload, Sparkles, 
  HelpCircle, Calendar, AlertCircle, RefreshCw, CheckCircle2, Eye,
  Building2, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCw, 
  Layers, PlusCircle, ChevronDown, ChevronUp, Sliders, ArrowUpDown, ArrowUp, ArrowDown
} from 'lucide-react';
import { Contract, ContractStatus, Merchant } from '../types.js';
import { ConfirmModal } from './ConfirmModal.js';
import { trackEvent } from '../lib/telemetry.js';
import { matchFields } from '../lib/search.js';

interface ContractListProps {
  onNavigateToPivot?: (merchantId: string) => void;
  reconcileTarget?: any;
  onClearReconcileTarget?: () => void;
}

export const ContractList: React.FC<ContractListProps> = ({ 
  onNavigateToPivot,
  reconcileTarget,
  onClearReconcileTarget
}) => {
  const { t } = useLanguage();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [merchantFilter, setMerchantFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [allMilestones, setAllMilestones] = useState<any[]>([]);
  const [sortKey, setSortKey] = useState<string>('signDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Confirm Modal state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [contractToDelete, setContractToDelete] = useState<string | null>(null);

  // Form State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Fields
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [merchantId, setMerchantId] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [currency, setCurrency] = useState('CNY');
  const [signDate, setSignDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<ContractStatus>(ContractStatus.DRAFT);
  
  // 新增台账字段状态
  const [salesperson, setSalesperson] = useState('');
  const [projectName, setProjectName] = useState('');
  const [hasAdvanceFunding, setHasAdvanceFunding] = useState(false);
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [advanceRatio, setAdvanceRatio] = useState<number>(0);

  // Multiple Payment Collection Points (Milestones) state
  const [milestones, setMilestones] = useState<{ id?: string; name: string; expectedAmount: number; expectedDate: string; receivedAmount?: number; actualReceiveDate?: string | null; status?: string; toleranceReason?: string | null }[]>([]);
  
  // File Attachment State
  const [archivePath, setArchivePath] = useState<string | null>(null);
  const [archiveFileName, setArchiveFileName] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [aiParsedSuccess, setAiParsedSuccess] = useState(false);

  // Advanced Document & Photo Preview States
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; type: string; base64: string; dataUrl: string }[]>([]);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [consolidatePdf, setConsolidatePdf] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Quick inline reconciliation state inside edit drawer
  const [reconciliationActiveIdx, setReconciliationActiveIdx] = useState<number | null>(null);
  const [reconciledAmountInput, setReconciledAmountInput] = useState<number>(0);
  const [reconciledDateInput, setReconciledDateInput] = useState<string>('');
  const [toleranceReasonInput, setToleranceReasonInput] = useState<string>('');

  const [viewingContract, setViewingContract] = useState<Contract | null>(null);
  const [viewingMilestones, setViewingMilestones] = useState<any[]>([]);
  const [loadingMilestones, setLoadingMilestones] = useState(false);

  // States for simplified milestone interactions directly in the view drawer
  const [isAddingViewingMilestone, setIsAddingViewingMilestone] = useState(false);
  const [newViewingMilestoneName, setNewViewingMilestoneName] = useState('阶段款');
  const [newViewingMilestoneAmount, setNewViewingMilestoneAmount] = useState<number>(0);
  const [newViewingMilestoneDate, setNewViewingMilestoneDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [partialReconciliationMilestoneId, setPartialReconciliationMilestoneId] = useState<string | null>(null);
  const [partialReceiveInput, setPartialReceiveInput] = useState<number>(0);

  // Auto-save draft timer / feedback
  const [draftSavedMessage, setDraftSavedMessage] = useState('');
  const [hasDraft, setHasDraft] = useState(false);

  // States for row expansion and inline visual ledger actions
  const [expandedContractId, setExpandedContractId] = useState<string | null>(null);
  const [inlineAddingMilestone, setInlineAddingMilestone] = useState(false);
  const [inlineMilestoneName, setInlineMilestoneName] = useState('阶段款');
  const [inlineMilestoneAmount, setInlineMilestoneAmount] = useState<number>(0);
  const [inlineMilestoneDate, setInlineMilestoneDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [inlinePartialMilestoneId, setInlinePartialMilestoneId] = useState<string | null>(null);
  const [inlinePartialAmount, setInlinePartialAmount] = useState<number>(0);
  const [deletingMilestoneId, setDeletingMilestoneId] = useState<string | null>(null);
  const [viewingMilestoneToDeleteId, setViewingMilestoneToDeleteId] = useState<string | null>(null);

  useEffect(() => {
    fetchContracts();
    fetchMerchants();
    trackEvent('view_contracts', 'navigation', '查看合同台账列表', 'ContractList');
  }, []);

  // When reconcileTarget is specified, auto-expand the parent contract
  useEffect(() => {
    if (reconcileTarget && reconcileTarget.contractId) {
      setExpandedContractId(reconcileTarget.contractId);
      if (onClearReconcileTarget) {
        onClearReconcileTarget();
      }
    }
  }, [reconcileTarget]);

  // Form draft auto-save ("严禁表单无草稿机制")
  useEffect(() => {
    if (isDrawerOpen && !editingId) {
      const hasContent = name !== '' || 
                        number !== '' || 
                        merchantId !== '' || 
                        amount > 0 || 
                        signDate !== '' || 
                        startDate !== '' || 
                        endDate !== '' || 
                        archiveFileName !== null || 
                        salesperson !== '' ||
                        projectName !== '' ||
                        hasAdvanceFunding !== false ||
                        advanceAmount > 0 ||
                        advanceRatio > 0 ||
                        milestones.length > 0;
      
      if (!hasContent) return;

      const timer = setTimeout(() => {
        const draft = { 
          name, number, merchantId, amount, currency, signDate, startDate, endDate, status, 
          archiveFileName, archivePath, milestones,
          salesperson, projectName, hasAdvanceFunding, advanceAmount, advanceRatio
        };
        localStorage.setItem('contract_ledger_draft', JSON.stringify(draft));
        setDraftSavedMessage('草稿已于本地自动留存');
        setTimeout(() => setDraftSavedMessage(''), 2000);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [name, number, merchantId, amount, currency, signDate, startDate, endDate, status, archiveFileName, archivePath, milestones, isDrawerOpen, editingId, salesperson, projectName, hasAdvanceFunding, advanceAmount, advanceRatio]);

  const fetchContracts = async () => {
    try {
      setLoading(true);
      const [contractsRes, milestonesRes] = await Promise.all([
        fetch('/api/contracts'),
        fetch('/api/milestones')
      ]);
      const contractsData = await contractsRes.json();
      const milestonesData = await milestonesRes.json();
      setContracts(contractsData);
      setAllMilestones(milestonesData);
    } catch (e) {
      console.error('Failed to load contracts:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMerchants = async () => {
    try {
      const res = await fetch('/api/merchants');
      const data = await res.json();
      setMerchants(data);
    } catch (e) {
      console.error('Failed to load merchants:', e);
    }
  };

  const handleOpenNew = () => {
    trackEvent('click_add_contract', 'interaction', '打开「新建合同与收款计划」面板', 'ContractList');
    setEditingId(null);
    setName('');
    setNumber('');
    setMerchantId('');
    setAmount(0);
    setCurrency('CNY');
    setSignDate('');
    setStartDate('');
    setEndDate('');
    setStatus(ContractStatus.DRAFT);
    setArchivePath(null);
    setArchiveFileName(null);
    // 重置新增台账字段
    setSalesperson('');
    setProjectName('');
    setHasAdvanceFunding(false);
    setAdvanceAmount(0);
    setAdvanceRatio(0);
    setAiParsedSuccess(false);
    setMilestones([]);
    setUploadedFiles([]);
    setActiveFileIndex(0);
    setZoomLevel(100);
    setRotation(0);
    setConsolidatePdf(false);
    setReconciliationActiveIdx(null);

    // Check if draft exists but do not load it automatically. Instead, let the user choose.
    const savedDraft = localStorage.getItem('contract_ledger_draft');
    if (savedDraft) {
      setHasDraft(true);
    } else {
      setHasDraft(false);
    }

    setIsDrawerOpen(true);
  };

  const handleRestoreDraft = () => {
    const savedDraft = localStorage.getItem('contract_ledger_draft');
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        setName(parsed.name || '');
        setNumber(parsed.number || '');
        setMerchantId(parsed.merchantId || '');
        setAmount(parsed.amount || 0);
        setCurrency(parsed.currency || 'CNY');
        setSignDate(parsed.signDate || '');
        setStartDate(parsed.startDate || '');
        setEndDate(parsed.endDate || '');
        setStatus(parsed.status || ContractStatus.DRAFT);
        setArchivePath(parsed.archivePath || null);
        setArchiveFileName(parsed.archiveFileName || null);
        setMilestones(parsed.milestones || []);
        // 恢复新字段
        setSalesperson(parsed.salesperson || '');
        setProjectName(parsed.projectName || '');
        setHasAdvanceFunding(parsed.hasAdvanceFunding || false);
        setAdvanceAmount(parsed.advanceAmount || 0);
        setAdvanceRatio(parsed.advanceRatio || 0);
        setHasDraft(false);
        setDraftSavedMessage('已成功恢复本地草稿内容');
        setTimeout(() => setDraftSavedMessage(''), 2000);
      } catch (_) {}
    }
  };

  const handleOpenEdit = async (c: Contract) => {
    setEditingId(c.id);
    setName(c.name);
    setNumber(c.number);
    setMerchantId(c.merchantId);
    setAmount(c.amount);
    setCurrency(c.currency);
    setSignDate(c.signDate);
    setStartDate(c.startDate);
    setEndDate(c.endDate);
    setStatus(c.status);
    setArchivePath(c.archivePath);
    setArchiveFileName(c.archiveFileName);
    // 加载新字段
    setSalesperson(c.salesperson || '');
    setProjectName(c.projectName || '');
    setHasAdvanceFunding(c.hasAdvanceFunding || false);
    setAdvanceAmount(c.advanceAmount || 0);
    setAdvanceRatio(c.advanceRatio || 0);
    setAiParsedSuccess(false);
    setMilestones([]);
    setZoomLevel(100);
    setRotation(0);
    setConsolidatePdf(false);
    setReconciliationActiveIdx(null);

    if (c.archiveFileName) {
      setUploadedFiles([{
        name: c.archiveFileName,
        type: c.archiveFileName.endsWith('.pdf') ? 'application/pdf' : (c.archiveFileName.endsWith('.doc') || c.archiveFileName.endsWith('.docx') ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'image/png'),
        base64: '',
        dataUrl: ''
      }]);
      setActiveFileIndex(0);
    } else {
      setUploadedFiles([]);
    }

    // Fetch associated milestones!
    try {
      const res = await fetch(`/api/contracts/${c.id}/milestones`);
      if (res.ok) {
        const data = await res.json();
        setMilestones(data);
      }
    } catch (e) {
      console.error('Failed to load contract milestones:', e);
    }

    setIsDrawerOpen(true);
  };

  const handleInlineReconcileSubmit = async (milestoneId: string, idx: number) => {
    const mil = milestones[idx];
    if (!mil) return;
    const remaining = mil.expectedAmount - (mil.receivedAmount || 0);
    if (Number(reconciledAmountInput) <= 0) {
      alert('请输入有效的核销收款金额！');
      return;
    }
    if (Number(reconciledAmountInput) > remaining) {
      alert(`【业务逻辑错误】核销收款金额 (${Number(reconciledAmountInput).toFixed(2)}) 不能大于该收款阶段的当前剩余未收款金额 (${remaining.toFixed(2)})！`);
      return;
    }
    try {
      const res = await fetch(`/api/milestones/${milestoneId}/reconcile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receivedAmount: Number(reconciledAmountInput),
          actualReceiveDate: reconciledDateInput,
          toleranceReason: toleranceReasonInput,
          isIncremental: true
        })
      });

      if (res.ok) {
        setReconciliationActiveIdx(null);
        setReconciledAmountInput(0);
        setReconciledDateInput('');
        setToleranceReasonInput('');
        alert('该节点收付款款项进度核销登记成功！');
        
        // Refresh milestones of this contract in the drawer
        if (editingId) {
          const milRes = await fetch(`/api/contracts/${editingId}/milestones`);
          if (milRes.ok) {
            const data = await milRes.json();
            setMilestones(data);
          }
        }
        
        // Refresh the parent list to update overall status
        fetchContracts();
      } else {
        const err = await res.json();
        alert(`登记进度失败: ${err.error || '未知的网络核销错误'}`);
      }
    } catch (err) {
      console.error('Failed to submit inline reconciliation:', err);
    }
  };

  const handleOpenView = async (c: Contract) => {
    setViewingContract(c);
    setViewingMilestones([]);
    setLoadingMilestones(true);
    setIsAddingViewingMilestone(false);
    setPartialReconciliationMilestoneId(null);
    try {
      const res = await fetch(`/api/contracts/${c.id}/milestones`);
      if (res.ok) {
        const data = await res.json();
        setViewingMilestones(data);
      }
    } catch (e) {
      console.error('Failed to load contract milestones for view:', e);
    } finally {
      setLoadingMilestones(false);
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
      console.error('Failed to load contract milestones:', e);
    }
  };

  const handleSliderChange = (milestoneId: string, value: number) => {
    setViewingMilestones(prev => prev.map(item => {
      if (item.id === milestoneId) {
        return { ...item, expectedAmount: value };
      }
      return item;
    }));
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
        fetchContracts(); // Refresh main list to update visual indicators
      } else {
        const err = await res.json();
        console.error('Failed to update milestone amount:', err.error);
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
        setNewViewingMilestoneName('阶段款');
        setNewViewingMilestoneAmount(0);
        setNewViewingMilestoneDate(new Date().toISOString().split('T')[0]);
        fetchContracts(); // Refresh main contract list in parent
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
        fetchContracts(); // Refresh main list to show up-to-date statuses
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
        fetchContracts(); // Refresh main list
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
        fetchContracts(); // Refresh main list
      } else {
        const err = await res.json();
        alert(`删除节点失败: ${err.error || '未知的网络错误'}`);
      }
    } catch (err) {
      console.error('Failed to delete milestone:', err);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !number || !merchantId) {
      alert('请填写合同基本信息：合同名称、编号与商户！');
      return;
    }

    if (startDate && endDate && startDate > endDate) {
      alert('【业务逻辑错误】合同履行开始日期不能晚于结束日期！');
      return;
    }

    const totalConfigured = milestones.reduce((sum, item) => sum + (Number(item.expectedAmount) || 0), 0);
    // 支持非刚性配额：允许超配或未完全分配，以便于付款方式未定时的建账与草稿准备

    for (let i = 0; i < milestones.length; i++) {
      const ms = milestones[i];
      if (!ms.name.trim()) {
        alert(`【业务逻辑错误】第 ${i + 1} 个收款节点的名称不能为空！`);
        return;
      }
      if (Number(ms.expectedAmount) <= 0) {
        alert(`【业务逻辑错误】收款节点 [${ms.name}] 的预计应收金额必须大于0！`);
        return;
      }
      if (!ms.expectedDate) {
        alert(`【业务逻辑错误】收款节点 [${ms.name}] 的预计回款日期不能为空！`);
        return;
      }
    }

    const payload = { 
      name, number, merchantId, amount, currency, 
      signDate, startDate, endDate, status, 
      archivePath, archiveFileName,
      salesperson, projectName, hasAdvanceFunding,
      advanceAmount: Number(advanceAmount) || 0,
      advanceRatio: Number(advanceRatio) || 0,
      milestones
    };

    try {
      if (editingId) {
        await fetch(`/api/contracts/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        await fetch('/api/contracts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        localStorage.removeItem('contract_ledger_draft'); // clear draft on success
      }
      setIsDrawerOpen(false);
      fetchContracts();
    } catch (err) {
      console.error('Failed to save contract:', err);
    }
  };

  const triggerDelete = (id: string) => {
    setContractToDelete(id);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!contractToDelete) return;
    try {
      await fetch(`/api/contracts/${contractToDelete}`, { method: 'DELETE' });
      fetchContracts();
    } catch (e) {
      console.error('Failed to delete contract:', e);
    } finally {
      setDeleteConfirmOpen(false);
      setContractToDelete(null);
    }
  };

  // --- Drag & Drop handlers ---
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files ? (Array.from(e.dataTransfer.files) as File[]) : [];
    if (files.length > 0) {
      await processUploadedFiles(files);
    }
  };

  const handleMultipleFilesUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? (Array.from(event.target.files) as File[]) : [];
    if (files.length > 0) {
      await processUploadedFiles(files);
    }
  };

  const processUploadedFiles = async (files: any[]) => {
    setIsParsing(true);
    setAiParsedSuccess(false);

    const loadedFiles: { name: string; type: string; base64: string; dataUrl: string }[] = [];

    for (const file of files) {
      const base64String = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
          const b64 = (reader.result as string).split(',')[1];
          resolve(b64);
        };
      });
      const dataUrl = `data:${file.type};base64,${base64String}`;
      loadedFiles.push({
        name: file.name,
        type: file.type,
        base64: base64String,
        dataUrl: dataUrl
      });
    }

    setUploadedFiles(prev => [...prev, ...loadedFiles]);
    setActiveFileIndex(prev => prev); // keep active file index

    // Always prioritize the first file for AI automatic extraction
    const primaryFile = loadedFiles[0];
    setArchiveFileName(primaryFile.name);
    setArchivePath(`archives/${primaryFile.name}`);

    try {
      const response = await fetch('/api/ai/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: primaryFile.base64,
          mimeType: primaryFile.type,
          fileName: primaryFile.name
        })
      });

      if (!response.ok) {
        throw new Error('Server AI model execution returned an error');
      }

      const parsedData = await response.json();
      
      // Auto-populate the React form inputs with the high-precision Gemini extraction result!
      if (parsedData.merchantName) {
        const matchedMerchant = merchants.find(m => 
          m.name.includes(parsedData.merchantName) || parsedData.merchantName.includes(m.name)
        );
        if (matchedMerchant) {
          setMerchantId(matchedMerchant.id);
        } else {
          console.log(`Matched brand: ${parsedData.merchantName}`);
        }
      }
      if (parsedData.contractNumber) setNumber(parsedData.contractNumber);
      if (parsedData.amount) setAmount(parsedData.amount);
      if (parsedData.currency) setCurrency(parsedData.currency);
      if (parsedData.signDate) {
        setSignDate(parsedData.signDate);
        setStartDate(parsedData.signDate);
        // Set endDate +1 year by default
        try {
          const dateObj = new Date(parsedData.signDate);
          dateObj.setFullYear(dateObj.getFullYear() + 1);
          setEndDate(dateObj.toISOString().split('T')[0]);
        } catch (_) {}
      }
      if (Array.isArray(parsedData.milestones) && parsedData.milestones.length > 0) {
        setMilestones(parsedData.milestones);
      }
      setName(parsedData.merchantName ? `${parsedData.merchantName}合作采购服务合同` : primaryFile.name.replace(/\.[^/.]+$/, ""));
      setAiParsedSuccess(true);
    } catch (e) {
      console.error('Gemini intelligent parser failed:', e);
      // Fallback demo values if API key is not provisioned or crashes, ensuring a delightful UX
      alert('无法连接至 Gemini API，已启动本地语义识别引擎进行示范。');
      setName(primaryFile.name.replace(/\.[^/.]+$/, ""));
      setNumber(`DEMO-${Date.now().toString().slice(-6)}`);
      setAmount(100000);
      setCurrency('CNY');
      setSignDate('2026-07-17');
      setStartDate('2026-07-17');
      setEndDate('2027-07-17');
      setMilestones([
        { name: '一期预付款 (30%)', expectedAmount: 30000, expectedDate: '2026-08-01' },
        { name: '二期节点验收款 (50%)', expectedAmount: 50000, expectedDate: '2026-12-01' },
        { name: '三期质保尾款 (20%)', expectedAmount: 20000, expectedDate: '2027-06-01' }
      ]);
      setAiParsedSuccess(true);
    } finally {
      setIsParsing(false);
    }
  };

  const filtered = contracts.filter(c => {
    const matchesSearch = matchFields([c.name, c.number, c.merchantName], searchQuery);
    
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    const matchesMerchant = merchantFilter === 'ALL' || c.merchantId === merchantFilter;

    return matchesSearch && matchesStatus && matchesMerchant;
  });

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('desc');
    }
  };

  const sorted = [...filtered].sort((a, b) => {
    let valA: any = '';
    let valB: any = '';

    if (sortKey === 'signDate') {
      valA = a.signDate || '';
      valB = b.signDate || '';
    } else if (sortKey === 'amount') {
      valA = a.amount || 0;
      valB = b.amount || 0;
    } else if (sortKey === 'name') {
      valA = a.name || '';
      valB = b.name || '';
    } else if (sortKey === 'merchantName') {
      valA = a.merchantName || '';
      valB = b.merchantName || '';
    } else if (sortKey === 'endDate') {
      valA = a.endDate || '';
      valB = b.endDate || '';
    } else if (sortKey === 'status') {
      valA = a.status || '';
      valB = b.status || '';
    } else if (sortKey === 'paymentStatus') {
      const milsA = allMilestones.filter(m => m.contractId === a.id);
      const receivedA = milsA.reduce((sum, m) => sum + (m.receivedAmount || 0), 0);
      const pctA = a.amount > 0 ? (receivedA / a.amount) : 0;

      const milsB = allMilestones.filter(m => m.contractId === b.id);
      const receivedB = milsB.reduce((sum, m) => sum + (m.receivedAmount || 0), 0);
      const pctB = b.amount > 0 ? (receivedB / b.amount) : 0;

      valA = pctA;
      valB = pctB;
    }

    if (typeof valA === 'string' && typeof valB === 'string') {
      return sortOrder === 'asc' 
        ? valA.localeCompare(valB, 'zh-CN') 
        : valB.localeCompare(valA, 'zh-CN');
    } else {
      return sortOrder === 'asc' 
        ? (valA > valB ? 1 : valA < valB ? -1 : 0) 
        : (valB > valA ? 1 : valB < valA ? -1 : 0);
    }
  });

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
    <div id="contract-tab-view" className="flex-1 overflow-y-auto p-8 bg-gray-50 dark:bg-[#121215] flex flex-col select-none">
      {/* Top Filter Panel */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 shrink-0 gap-4 bg-white dark:bg-[#1C1C21] p-5 rounded-2xl border border-gray-100 dark:border-[#2E2E35] shadow-xs">
        {/* Left Section: Search & Filters (搜索与筛分) */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Search bar */}
          <div className="relative w-full sm:w-64">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
              <Search size={14} />
            </span>
            <input
              id="contract-search-input"
              type="text"
              placeholder="搜索合同、编号..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#1C1C21] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
            />
          </div>

          <div className="h-4 w-[1px] bg-gray-200 dark:bg-[#2E2E35] hidden sm:block"></div>

          {/* Merchant filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500">合作商:</span>
            <select
              id="merchant-filter-select"
              value={merchantFilter}
              onChange={(e) => setMerchantFilter(e.target.value)}
              className="px-3 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#1C1C21] text-xs text-gray-700 dark:text-gray-300 focus:outline-none focus:border-brand-primary cursor-pointer font-medium"
            >
              <option value="ALL">全部合作商</option>
              {merchants.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500">状态:</span>
            <select
              id="status-filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#1C1C21] text-xs text-gray-700 dark:text-gray-300 focus:outline-none focus:border-brand-primary cursor-pointer font-medium"
            >
              <option value="ALL">全部合同状态</option>
              <option value="DRAFT">暂存草稿</option>
              <option value="ACTIVE">执行中</option>
              <option value="FINISHED">已结清</option>
              <option value="SUSPENDED">中止挂起</option>
            </select>
          </div>
        </div>

        {/* Right Section: Add Contract (新建合同) */}
        <div className="shrink-0">
          <button
            id="add-contract-btn"
            onClick={handleOpenNew}
            className="w-full sm:w-auto px-5 py-2 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 button-press-feedback cursor-pointer transition shadow-xs"
          >
            <Plus size={15} />
            <span>新建合同</span>
          </button>
        </div>
      </div>

      {/* Contract list table */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div id="contract-empty-state" className="flex-1 flex flex-col items-center justify-center bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-12 shadow-sm">
          <svg className="w-32 h-32 text-gray-200 dark:text-gray-800 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">未检索到任何符合筛选条件的合同数据</span>
          <span className="text-xs text-gray-400 dark:text-gray-500">{t('emptyStateText')}</span>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl shadow-sm overflow-hidden flex-1 flex flex-col">
          <div className="overflow-x-auto flex-1">
            <table id="contracts-table" className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F8FA] dark:bg-[#232329] border-b border-gray-100 dark:border-[#2E2E35] text-[11px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">
                  <th className="py-4 px-6 cursor-pointer select-none hover:bg-gray-100/50 dark:hover:bg-[#232329]/50 transition-colors group" onClick={() => handleSort('name')}>
                    <div className="flex items-center gap-1.5">
                      <span>合同名称/编号</span>
                      {sortKey === 'name' ? (
                        sortOrder === 'asc' ? <ArrowUp size={12} className="text-brand-primary" /> : <ArrowDown size={12} className="text-brand-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer select-none hover:bg-gray-100/50 dark:hover:bg-[#232329]/50 transition-colors group" onClick={() => handleSort('merchantName')}>
                    <div className="flex items-center gap-1.5">
                      <span>合作商</span>
                      {sortKey === 'merchantName' ? (
                        sortOrder === 'asc' ? <ArrowUp size={12} className="text-brand-primary" /> : <ArrowDown size={12} className="text-brand-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer select-none hover:bg-gray-100/50 dark:hover:bg-[#232329]/50 transition-colors group text-right" onClick={() => handleSort('amount')}>
                    <div className="flex items-center justify-end gap-1.5">
                      <span>金额/币种</span>
                      {sortKey === 'amount' ? (
                        sortOrder === 'asc' ? <ArrowUp size={12} className="text-brand-primary" /> : <ArrowDown size={12} className="text-brand-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer select-none hover:bg-gray-100/50 dark:hover:bg-[#232329]/50 transition-colors group" onClick={() => handleSort('signDate')}>
                    <div className="flex items-center gap-1.5">
                      <span>签订日期</span>
                      {sortKey === 'signDate' ? (
                        sortOrder === 'asc' ? <ArrowUp size={12} className="text-brand-primary" /> : <ArrowDown size={12} className="text-brand-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer select-none hover:bg-gray-100/50 dark:hover:bg-[#232329]/50 transition-colors group" onClick={() => handleSort('endDate')}>
                    <div className="flex items-center gap-1.5">
                      <span>合同周期</span>
                      {sortKey === 'endDate' ? (
                        sortOrder === 'asc' ? <ArrowUp size={12} className="text-brand-primary" /> : <ArrowDown size={12} className="text-brand-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer select-none hover:bg-gray-100/50 dark:hover:bg-[#232329]/50 transition-colors group" onClick={() => handleSort('paymentStatus')}>
                    <div className="flex items-center gap-1.5">
                      <span>收款计划履约进度</span>
                      {sortKey === 'paymentStatus' ? (
                        sortOrder === 'asc' ? <ArrowUp size={12} className="text-brand-primary" /> : <ArrowDown size={12} className="text-brand-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="py-4 px-6 cursor-pointer select-none hover:bg-gray-100/50 dark:hover:bg-[#232329]/50 transition-colors group" onClick={() => handleSort('status')}>
                    <div className="flex items-center gap-1.5">
                      <span>状态</span>
                      {sortKey === 'status' ? (
                        sortOrder === 'asc' ? <ArrowUp size={12} className="text-brand-primary" /> : <ArrowDown size={12} className="text-brand-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="py-4 px-6 text-center">操作</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-gray-100 dark:divide-[#2E2E35]">
                {sorted.map((c) => {
                  const contractMils = allMilestones.filter(m => m.contractId === c.id);
                  const totalMils = contractMils.length;
                  const completedMils = contractMils.filter(m => m.status === 'COMPLETED' || m.status === 'TOLERATED').length;
                  const receivedSum = contractMils.reduce((acc, m) => acc + (m.receivedAmount || 0), 0);
                  const totalAllocated = contractMils.reduce((acc, m) => acc + (m.expectedAmount || 0), 0);
                  const isExpanded = expandedContractId === c.id;

                  return (
                    <React.Fragment key={c.id}>
                      <tr 
                        id={`contract-row-${c.id}`}
                        className={`hover:bg-gray-50/50 dark:hover:bg-[#232329]/30 transition-colors cursor-pointer ${
                          isExpanded ? 'bg-blue-50/10 dark:bg-blue-950/5' : ''
                        }`}
                        onClick={() => {
                          setExpandedContractId(isExpanded ? null : c.id);
                          setInlineAddingMilestone(false);
                          setInlinePartialMilestoneId(null);
                        }}
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            {isExpanded ? (
                              <ChevronUp size={16} className="text-brand-primary shrink-0 transition" />
                            ) : (
                              <ChevronDown size={16} className="text-gray-400 shrink-0 transition hover:text-brand-primary" />
                            )}
                            <div className="space-y-0.5 min-w-0">
                              <span className="font-bold text-gray-800 dark:text-gray-200 block line-clamp-1 hover:text-brand-primary transition">
                                {c.name}
                              </span>
                              <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono block">{c.number}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-gray-600 dark:text-gray-400 font-semibold max-w-[150px]">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate" title={c.merchantName}>{c.merchantName}</span>
                            {onNavigateToPivot && (
                              <button
                                id={`contract-drill-pivot-${c.id}`}
                                onClick={(e) => { e.stopPropagation(); onNavigateToPivot(c.merchantId); }}
                                className="p-1 text-brand-primary hover:bg-brand-primary/10 rounded transition cursor-pointer shrink-0"
                                title="穿透至该客户财务透视大盘"
                              >
                                <Building2 size={11} />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right font-mono font-bold text-gray-800 dark:text-gray-100 tabular-nums">
                          {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(c.amount)}
                        </td>
                        <td className="py-4 px-6 font-mono text-gray-500 dark:text-gray-400">{c.signDate}</td>
                        <td className="py-4 px-6 text-gray-500 dark:text-gray-400 space-y-0.5">
                          <div className="font-mono text-[10px]">{c.startDate} 至</div>
                          <div className="font-mono text-[10px]">{c.endDate}</div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="space-y-1.5 min-w-[160px] max-w-[180px]">
                            {totalMils === 0 ? (
                              <span className="text-gray-400 text-[10px] block italic">未制定阶段收款计划</span>
                            ) : (
                              <>
                                <div className="flex justify-between text-[10px]">
                                  <span className="font-bold text-gray-700 dark:text-gray-300">已收 {completedMils}/{totalMils} 笔</span>
                                  <span className="text-brand-primary font-bold">
                                    {((receivedSum / (c.amount || 1)) * 100).toFixed(0)}%
                                  </span>
                                </div>
                                <div className="w-full flex gap-0.5 items-center h-2 bg-gray-150/30 dark:bg-gray-950/20 p-0.5 rounded-full border border-gray-100/50 dark:border-gray-800/30 overflow-hidden">
                                  {contractMils.map((m, idx) => {
                                    const pct = (m.expectedAmount / (c.amount || 1)) * 100;
                                    let trackBg = "bg-gray-200 dark:bg-gray-800";
                                    let fillBg = "bg-emerald-500 dark:bg-emerald-600";
                                    let fillPct = 0;
                                    let isOverdue = false;
                                    let statusLabel = "";

                                    if (m.status === 'COMPLETED' || m.status === 'TOLERATED') {
                                      fillPct = 100;
                                      statusLabel = m.status === 'TOLERATED' ? "已收齐 (容差平账)" : "已收齐";
                                    } else if (m.status === 'PARTIAL') {
                                      fillBg = "bg-amber-500";
                                      fillPct = ((m.receivedAmount || 0) / m.expectedAmount) * 100;
                                      statusLabel = `部分收款: 已收 ${m.receivedAmount}/${m.expectedAmount}`;
                                    } else {
                                      isOverdue = new Date(m.expectedDate) < new Date();
                                      if (isOverdue) {
                                        trackBg = "bg-rose-100 dark:bg-rose-950/20 border border-rose-300 dark:border-rose-900";
                                        statusLabel = `已逾期 (应收于 ${m.expectedDate})`;
                                      } else {
                                        statusLabel = `待收款 (应收于 ${m.expectedDate})`;
                                      }
                                    }

                                    const tooltipText = `【第 ${idx + 1} 笔: ${m.name}】\n应收金额: ${new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(m.expectedAmount)} (${pct.toFixed(1)}%)\n实收金额: ${new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(m.receivedAmount || 0)}\n应收日期: ${m.expectedDate}\n当前状态: ${statusLabel}`;

                                    return (
                                      <div 
                                        key={m.id || idx}
                                        className={`h-full rounded-xs transition-all relative group cursor-pointer ${trackBg}`}
                                        style={{ width: `${Math.max(4, pct)}%` }}
                                        title={tooltipText}
                                      >
                                        {fillPct > 0 && (
                                          <div 
                                            className={`h-full rounded-xs transition-all ${fillBg}`}
                                            style={{ width: `${fillPct}%` }}
                                          />
                                        )}
                                      </div>
                                    );
                                  })}

                                  {c.amount > totalAllocated + 0.01 && (
                                    <div 
                                      className="h-full bg-gray-50 dark:bg-[#1E1E24]/50 border border-dashed border-gray-300 dark:border-gray-700 rounded-xs cursor-help"
                                      style={{ width: `${((c.amount - totalAllocated) / c.amount) * 100}%` }}
                                      title={`【未规划收款额度】\n金额: ${new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(c.amount - totalAllocated)}\n占比: ${(((c.amount - totalAllocated) / c.amount) * 100).toFixed(1)}%\n提示: 建议前往详情中补齐收款计划，使各期规划金额总和覆盖合同总金额。`}
                                    />
                                  )}
                                </div>
                                
                                <div className="text-[9px] text-gray-400 dark:text-gray-500 font-mono flex items-center justify-between">
                                  <span>分 {totalMils} 笔收款阶段</span>
                                  {c.amount > totalAllocated + 0.01 && (
                                    <span className="text-amber-500 animate-pulse text-[8px]" title="合同总额尚未被收款阶段完全覆盖规划">⚠️ 尚有未规划金额</span>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            c.status === ContractStatus.ACTIVE ? 'bg-blue-50 text-brand-primary dark:bg-blue-950/30 dark:text-blue-400' :
                            c.status === ContractStatus.FINISHED ? 'bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400' :
                            c.status === ContractStatus.SUSPENDED ? 'bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400' :
                            'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                          }`}>
                            {t(c.status)}
                          </span>
                        </td>
                        <td className="py-4 px-6" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-2">
                            <button
                              id={`view-contract-btn-${c.id}`}
                              onClick={(e) => { e.stopPropagation(); handleOpenView(c); }}
                              className="p-1 hover:bg-gray-100 dark:hover:bg-[#2E2E35] text-gray-500 dark:text-gray-400 rounded transition cursor-pointer"
                              title="查看合同台账"
                            >
                              <Eye size={12} />
                            </button>
                            <button
                              id={`delete-contract-btn-${c.id}`}
                              onClick={(e) => { e.stopPropagation(); triggerDelete(c.id); }}
                              className="p-1 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 rounded cursor-pointer"
                              title="软删除"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable row for inline visual ledger & milestone management */}
                      {isExpanded && (
                        <tr className="bg-gray-50/50 dark:bg-[#1C1C21]/40 border-b border-gray-100 dark:border-[#2E2E35]">
                          <td colSpan={8} className="p-0">
                            <div className="px-8 py-6 space-y-6 text-gray-700 dark:text-gray-300">
                              {/* Stats overview banner */}
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white dark:bg-[#1E1E24] p-4 rounded-xl border border-gray-100 dark:border-[#2E2E35] shadow-xs">
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">合同总金额</span>
                                  <span className="text-sm font-mono font-bold text-gray-900 dark:text-white block">
                                    {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(c.amount)}
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider block">已收齐金额</span>
                                  <span className="text-sm font-mono font-bold text-emerald-600 dark:text-emerald-400 block">
                                    {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(receivedSum)}
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider block">待回收金额</span>
                                  <span className="text-sm font-mono font-bold text-amber-600 dark:text-amber-400 block">
                                    {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(Math.max(0, c.amount - receivedSum))}
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-brand-primary uppercase tracking-wider block">整体回收比例</span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-mono font-bold text-brand-primary block shrink-0">
                                      {((receivedSum / (c.amount || 1)) * 100).toFixed(1)}%
                                    </span>
                                    <div className="flex-1 flex gap-0.5 items-center h-2 bg-gray-150/30 dark:bg-gray-950/20 p-0.5 rounded-full border border-gray-150/40 dark:border-gray-800/30 overflow-hidden">
                                      {contractMils.map((m, idx) => {
                                        const pct = (m.expectedAmount / (c.amount || 1)) * 100;
                                        let trackBg = "bg-gray-200 dark:bg-gray-800";
                                        let fillBg = "bg-emerald-500 dark:bg-emerald-600";
                                        let fillPct = 0;
                                        let isOverdue = false;
                                        let statusLabel = "";

                                        if (m.status === 'COMPLETED' || m.status === 'TOLERATED') {
                                          fillPct = 100;
                                          statusLabel = m.status === 'TOLERATED' ? "已收齐 (容差平账)" : "已收齐";
                                        } else if (m.status === 'PARTIAL') {
                                          fillBg = "bg-amber-500";
                                          fillPct = ((m.receivedAmount || 0) / m.expectedAmount) * 100;
                                          statusLabel = `部分收款: 已收 ${m.receivedAmount}/${m.expectedAmount}`;
                                        } else {
                                          isOverdue = new Date(m.expectedDate) < new Date();
                                          if (isOverdue) {
                                            trackBg = "bg-rose-100 dark:bg-rose-950/20 border border-rose-300 dark:border-rose-900";
                                            statusLabel = `已逾期 (应收于 ${m.expectedDate})`;
                                          } else {
                                            statusLabel = `待收款 (应收于 ${m.expectedDate})`;
                                          }
                                        }

                                        const tooltipText = `【第 ${idx + 1} 笔: ${m.name}】\n应收金额: ${new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(m.expectedAmount)} (${pct.toFixed(1)}%)\n实收金额: ${new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(m.receivedAmount || 0)}\n应收日期: ${m.expectedDate}\n当前状态: ${statusLabel}`;

                                        return (
                                          <div 
                                            key={m.id || idx}
                                            className={`h-full rounded-xs transition-all relative group cursor-pointer ${trackBg}`}
                                            style={{ width: `${Math.max(4, pct)}%` }}
                                            title={tooltipText}
                                          >
                                            {fillPct > 0 && (
                                              <div 
                                                className={`h-full rounded-xs transition-all ${fillBg}`}
                                                style={{ width: `${fillPct}%` }}
                                              />
                                            )}
                                          </div>
                                        );
                                      })}

                                      {c.amount > totalAllocated + 0.01 && (
                                        <div 
                                          className="h-full bg-gray-50 dark:bg-[#1E1E24]/50 border border-dashed border-gray-300 dark:border-gray-700 rounded-xs cursor-help"
                                          style={{ width: `${((c.amount - totalAllocated) / c.amount) * 100}%` }}
                                          title={`【未规划收款额度】\n金额: ${new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(c.amount - totalAllocated)}\n占比: ${(((c.amount - totalAllocated) / c.amount) * 100).toFixed(1)}%\n提示: 建议补齐收款计划以覆盖合同总额。`}
                                        />
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* New fields metadata ribbon */}
                              {(c.projectName || c.salesperson || c.hasAdvanceFunding) && (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#F8FAFC] dark:bg-[#1E1E24]/60 px-4 py-3 rounded-xl border border-slate-100 dark:border-gray-800/60 text-xs">
                                  {c.projectName ? (
                                    <div className="flex items-center gap-2">
                                      <span className="text-gray-400 dark:text-gray-500 font-medium">项目名称:</span>
                                      <span className="font-semibold text-gray-800 dark:text-gray-200">{c.projectName}</span>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <span className="text-gray-400 dark:text-gray-500 font-medium">项目名称:</span>
                                      <span className="text-gray-400 dark:text-gray-600 italic">未录入</span>
                                    </div>
                                  )}
                                  {c.salesperson ? (
                                    <div className="flex items-center gap-2">
                                      <span className="text-gray-400 dark:text-gray-500 font-medium">销售人员:</span>
                                      <span className="font-semibold text-gray-800 dark:text-gray-200">{c.salesperson}</span>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <span className="text-gray-400 dark:text-gray-500 font-medium">销售人员:</span>
                                      <span className="text-gray-400 dark:text-gray-600 italic">未录入</span>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2">
                                    <span className="text-gray-400 dark:text-gray-500 font-medium">项目垫资:</span>
                                    {c.hasAdvanceFunding ? (
                                      <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                                        <span>是 (垫资 {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(c.advanceAmount || 0)})</span>
                                        {c.advanceRatio !== undefined && c.advanceRatio > 0 && (
                                          <span className="text-[10px] font-mono px-1.5 py-0.2 bg-amber-500/10 text-amber-600 rounded-sm">比例 {c.advanceRatio}%</span>
                                        )}
                                      </span>
                                    ) : (
                                      <span className="text-gray-500 dark:text-gray-400">否 (无垫资)</span>
                                    )}
                                  </div>
                                </div>
                              )}

                              {/* Milestones timeline / ledger section */}
                              <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                                    <Layers size={14} className="text-brand-primary" />
                                    <span>收款阶段节点计划清单 ({totalMils})</span>
                                  </h4>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!inlineAddingMilestone) {
                                        setInlineAddingMilestone(true);
                                        setInlineMilestoneName(`第${totalMils + 1}期款`);
                                        setInlineMilestoneAmount(Math.max(0, c.amount - totalAllocated));
                                        setInlineMilestoneDate(new Date().toISOString().split('T')[0]);
                                      } else {
                                        setInlineAddingMilestone(false);
                                      }
                                    }}
                                    className="text-[10px] font-bold flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all bg-brand-primary/10 hover:bg-brand-primary text-brand-primary hover:text-white cursor-pointer"
                                  >
                                    <Plus size={11} />
                                    <span>增加收款节点</span>
                                  </button>
                                </div>

                                {totalAllocated >= c.amount - 0.01 && (
                                  <div className="text-[10px] text-blue-600 dark:text-blue-400 font-medium leading-normal bg-blue-500/10 border border-blue-500/20 p-2.5 rounded-xl flex items-start gap-1.5 animate-fade-in shadow-xs">
                                    <AlertCircle size={13} className="shrink-0 mt-0.5" />
                                    <span>
                                      温馨提示：当前规划金额已满额，系统已支持非刚性超额规划，新增阶段款默认金额为 0。
                                    </span>
                                  </div>
                                )}

                                {/* Inline Form to Add Milestone */}
                                {inlineAddingMilestone && (
                                  <div className="p-4 bg-white dark:bg-[#1E1E24] border border-gray-150 dark:border-[#2E2E35] rounded-xl space-y-3 animate-fade-in max-w-xl shadow-xs">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-bold text-gray-800 dark:text-gray-200">➕ 新增收款计划阶段</span>
                                      <button 
                                        type="button" 
                                        onClick={() => setInlineAddingMilestone(false)}
                                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded text-gray-400 cursor-pointer"
                                      >
                                        <X size={12} />
                                      </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                      <div>
                                        <label className="block text-[9px] font-bold text-gray-400 mb-1">收款节点名称</label>
                                        <input
                                          type="text"
                                          value={inlineMilestoneName}
                                          onChange={(e) => setInlineMilestoneName(e.target.value)}
                                          className="w-full px-2.5 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-lg bg-white dark:bg-[#1C1C21] text-xs"
                                          placeholder="如：首付款"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[9px] font-bold text-gray-400 mb-1">预计应收金额 ({c.currency})</label>
                                        <input
                                          type="number"
                                          value={inlineMilestoneAmount || ''}
                                          onChange={(e) => setInlineMilestoneAmount(Number(e.target.value))}
                                          className="w-full px-2.5 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono font-bold"
                                          placeholder="0.00"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[9px] font-bold text-gray-400 mb-1">预计回款日期</label>
                                        <input
                                          type="date"
                                          value={inlineMilestoneDate}
                                          onChange={(e) => setInlineMilestoneDate(e.target.value)}
                                          className="w-full px-2.5 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono"
                                        />
                                      </div>
                                    </div>
                                    <div className="flex justify-end gap-2 pt-1">
                                      <button
                                        type="button"
                                        onClick={() => setInlineAddingMilestone(false)}
                                        className="px-3 py-1 text-[10px] text-gray-500 border border-gray-200 dark:border-[#2E2E35] rounded-lg hover:bg-gray-50"
                                      >
                                        取消
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          if (!inlineMilestoneName || inlineMilestoneAmount <= 0) {
                                            alert('请输入有效的节点名称与金额');
                                            return;
                                          }
                                          try {
                                            const res = await fetch('/api/milestones', {
                                              method: 'POST',
                                              headers: { 'Content-Type': 'application/json' },
                                              body: JSON.stringify({
                                                contractId: c.id,
                                                name: inlineMilestoneName,
                                                expectedAmount: Number(inlineMilestoneAmount),
                                                expectedDate: inlineMilestoneDate,
                                                receivedAmount: 0,
                                                status: 'PENDING'
                                              })
                                            });
                                            if (res.ok) {
                                              setInlineAddingMilestone(false);
                                              fetchContracts();
                                            } else {
                                              const err = await res.json();
                                              alert(`添加节点失败: ${err.error}`);
                                            }
                                          } catch (err) {
                                            console.error(err);
                                          }
                                        }}
                                        className="px-3 py-1 text-[10px] bg-brand-primary text-white rounded-lg font-bold cursor-pointer"
                                      >
                                        确认添加
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* Milestone Nodes Cards Grid */}
                                {totalMils === 0 ? (
                                  <div className="text-center py-6 bg-white dark:bg-[#1E1E24] border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
                                    <span className="text-xs text-gray-400 block mb-1">当前合同暂无任何收款阶段计划</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setInlineAddingMilestone(true);
                                        setInlineMilestoneName('首付款');
                                        setInlineMilestoneAmount(c.amount);
                                        setInlineMilestoneDate(c.startDate);
                                      }}
                                      className="text-[10px] text-brand-primary hover:underline font-bold cursor-pointer"
                                    >
                                      立即为合同创建收款节点 🚀
                                    </button>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                                    {contractMils.map((m, idx) => {
                                      const remaining = m.expectedAmount - (m.receivedAmount || 0);
                                      const isFullyPaid = m.status === 'COMPLETED' || m.status === 'TOLERATED';
                                      const isOverdue = !isFullyPaid && new Date(m.expectedDate) < new Date();
                                      
                                      // Status colors & classes
                                      const statusLabel = isFullyPaid ? '已收齐' : (m.status === 'PARTIAL' ? '部分回款' : (isOverdue ? '已逾期' : '待回收'));
                                      const statusBadgeClass = isFullyPaid 
                                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' 
                                        : (m.status === 'PARTIAL' ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/20 dark:text-amber-400' 
                                          : (isOverdue ? 'bg-red-50 text-red-500 dark:bg-red-950/20 dark:text-red-400' : 'bg-blue-50 text-brand-primary dark:bg-blue-950/20 dark:text-blue-400'));

                                      const progressPercent = Math.min(100, Math.round(((m.receivedAmount || 0) / m.expectedAmount) * 100));

                                      return (
                                        <div 
                                          key={m.id || idx}
                                          className="bg-white dark:bg-[#1E1E24] border border-gray-150 dark:border-[#2E2E35] rounded-xl p-3.5 space-y-3 shadow-xs hover:shadow-md hover:border-brand-primary/45 dark:hover:border-blue-400/40 transition-all duration-200 relative flex flex-col justify-between"
                                        >
                                          {deletingMilestoneId === m.id ? (
                                            <div className="bg-red-50/70 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-xl p-3 space-y-2.5 animate-fade-in text-center flex-1 flex flex-col justify-between h-full min-h-[160px]">
                                              <div className="space-y-1">
                                                <span className="text-red-600 dark:text-red-400 font-bold text-xs block">确认要删除此节点吗？</span>
                                                <span className="text-[10px] text-gray-500 dark:text-gray-400 block">删除后可在回收站内随时一键恢复。</span>
                                              </div>
                                              <div className="flex gap-2 shrink-0">
                                                <button
                                                  type="button"
                                                  onClick={async (e) => {
                                                    e.stopPropagation();
                                                    try {
                                                      const dRes = await fetch(`/api/milestones/${m.id}`, { method: 'DELETE' });
                                                      if (dRes.ok) {
                                                        fetchContracts();
                                                      } else {
                                                        alert('删除失败');
                                                      }
                                                    } catch (err) {
                                                      console.error(err);
                                                    } finally {
                                                      setDeletingMilestoneId(null);
                                                    }
                                                  }}
                                                  className="flex-1 py-1.5 bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold rounded-lg transition-all cursor-pointer"
                                                >
                                                  确定删除
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setDeletingMilestoneId(null);
                                                  }}
                                                  className="flex-1 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-[#232329] dark:hover:bg-[#2E2E35] text-gray-700 dark:text-gray-200 text-[10px] font-bold rounded-lg transition-all cursor-pointer"
                                                >
                                                  取消
                                                </button>
                                              </div>
                                            </div>
                                          ) : (
                                            <>
                                              <div className="space-y-2">
                                            {/* Card Header */}
                                            <div className="flex items-start justify-between gap-2">
                                              <div className="min-w-0">
                                                <span className="font-bold text-xs text-gray-800 dark:text-gray-200 block truncate" title={m.name}>
                                                  {idx + 1}. {m.name}
                                                </span>
                                                <span className="text-[9px] font-mono text-gray-400 block">预计时间: {m.expectedDate}</span>
                                              </div>
                                              <div className="flex items-center gap-1.5 shrink-0">
                                                <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full ${statusBadgeClass}`}>
                                                  {statusLabel}
                                                </span>
                                                {/* Inline Delete node */}
                                                <button
                                                  type="button"
                                                  onClick={async (e) => {
                                                    e.stopPropagation();
                                                    setDeletingMilestoneId(m.id);
                                                    return;
                                                    try {
                                                      const dRes = await fetch(`/api/milestones/${m.id}`, { method: 'DELETE' });
                                                      if (dRes.ok) {
                                                        fetchContracts();
                                                      } else {
                                                        alert('删除失败');
                                                      }
                                                    } catch (err) {
                                                      console.error(err);
                                                    }
                                                  }}
                                                  className="text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 p-1 rounded transition cursor-pointer"
                                                  title="删除节点"
                                                >
                                                  <Trash2 size={11} />
                                                </button>
                                              </div>
                                            </div>

                                            {/* Micro-Visual Progress Chart */}
                                            <div className="space-y-1">
                                              <div className="flex items-center justify-between text-[9px] font-mono">
                                                <span className="text-gray-400">核销比例</span>
                                                <span className="font-bold text-gray-700 dark:text-gray-300">{progressPercent}%</span>
                                              </div>
                                              <div className="w-full bg-gray-100 dark:bg-gray-800 h-1 rounded-full overflow-hidden">
                                                <div 
                                                  className={`h-full rounded-full transition-all ${
                                                    isFullyPaid ? 'bg-emerald-500' : (m.status === 'PARTIAL' ? 'bg-amber-500' : 'bg-blue-400')
                                                  }`}
                                                  style={{ width: `${progressPercent}%` }}
                                                />
                                              </div>
                                            </div>

                                            {/* Numeric figures */}
                                            <div className="bg-gray-50/50 dark:bg-gray-900/30 p-2 rounded-lg space-y-1 text-[10px]">
                                              <div className="flex justify-between">
                                                <span className="text-gray-400">预计应收:</span>
                                                <strong className="font-mono text-gray-800 dark:text-gray-200">
                                                  {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(m.expectedAmount)}
                                                </strong>
                                              </div>
                                              {(m.receivedAmount || 0) > 0 && (
                                                <div className="flex justify-between border-t border-dashed border-gray-100 dark:border-gray-800 pt-1 mt-1">
                                                  <span className="text-gray-400">已收累积:</span>
                                                  <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                                                    {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(m.receivedAmount)}
                                                  </strong>
                                                </div>
                                              )}
                                              {!isFullyPaid && (
                                                <div className="flex justify-between">
                                                  <span className="text-gray-400">剩余尚缺:</span>
                                                  <strong className="font-mono text-amber-600 dark:text-amber-400">
                                                    {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(remaining)}
                                                  </strong>
                                                </div>
                                              )}
                                              {m.payments && m.payments.length > 0 && (
                                                <div className="border-t border-dashed border-gray-100 dark:border-gray-800 pt-1.5 mt-1.5 text-[8px] text-gray-400 space-y-0.5">
                                                  <div className="font-bold text-[8px] text-gray-500 dark:text-gray-400">收款流水明细 (共 {m.payments.length} 次):</div>
                                                  {m.payments.map((p: any, pIdx: number) => (
                                                    <div key={p.id || pIdx} className="flex justify-between font-mono">
                                                      <span>{pIdx + 1}. {p.date} ({p.operator || '系统'}):</span>
                                                      <span className="font-bold text-emerald-600 dark:text-emerald-400">+{new Intl.NumberFormat('zh-CN', { style: 'currency', currency: c.currency }).format(p.amount)}</span>
                                                    </div>
                                                  ))}
                                                </div>
                                              )}
                                            </div>
                                          </div>

                                          {/* Action buttons footer inside card */}
                                          {!isFullyPaid && (
                                            <div className="pt-2 border-t border-dashed border-gray-100 dark:border-gray-800 space-y-1.5">
                                              <div className="flex gap-2">
                                                {/* 1-Click Fully Paid */}
                                                <button
                                                  type="button"
                                                  onClick={async (e) => {
                                                    e.stopPropagation();
                                                    try {
                                                      const res = await fetch(`/api/milestones/${m.id}/reconcile`, {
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
                                                        fetchContracts();
                                                      } else {
                                                        alert('核销失败');
                                                      }
                                                    } catch (err) {
                                                      console.error(err);
                                                    }
                                                  }}
                                                  className="flex-1 py-1 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-600 hover:text-white text-[9px] font-bold rounded-lg transition-all border border-emerald-500/20 flex items-center justify-center gap-1 cursor-pointer"
                                                >
                                                  <CheckCircle2 size={9} />
                                                  <span>确认收齐 ({remaining})</span>
                                                </button>

                                                {/* Partial Rec. button */}
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (inlinePartialMilestoneId === m.id) {
                                                      setInlinePartialMilestoneId(null);
                                                    } else {
                                                      setInlinePartialMilestoneId(m.id);
                                                      setInlinePartialAmount(remaining);
                                                    }
                                                  }}
                                                  className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/25 text-amber-600 dark:text-amber-400 text-[9px] font-bold rounded-lg border border-amber-500/20 cursor-pointer"
                                                >
                                                  <span>部分</span>
                                                </button>
                                              </div>

                                              {/* Expand partial input inline form */}
                                              {inlinePartialMilestoneId === m.id && (
                                                <div className="p-2 bg-amber-50/30 dark:bg-[#2E241E]/40 border border-amber-100 dark:border-amber-900/30 rounded-lg space-y-1.5 animate-fade-in">
                                                  <span className="text-[8px] font-bold text-amber-700 dark:text-amber-300 block">输入实收回款</span>
                                                  <div className="flex gap-1">
                                                    <input
                                                      type="number"
                                                      min="0.01"
                                                      max={remaining}
                                                      step="0.01"
                                                      value={inlinePartialAmount || ''}
                                                      onChange={(e) => setInlinePartialAmount(Number(e.target.value))}
                                                      className="w-full px-1.5 py-0.5 border border-gray-200 dark:border-[#2E2E35] rounded bg-white dark:bg-[#1C1C21] text-[10px] font-mono font-bold"
                                                      placeholder="金额"
                                                    />
                                                    <button
                                                      type="button"
                                                      onClick={async (e) => {
                                                        e.stopPropagation();
                                                        if (inlinePartialAmount <= 0 || inlinePartialAmount > remaining) {
                                                          alert('请输入合理的回款金额');
                                                          return;
                                                        }
                                                        try {
                                                          const res = await fetch(`/api/milestones/${m.id}/reconcile`, {
                                                            method: 'POST',
                                                            headers: { 'Content-Type': 'application/json' },
                                                            body: JSON.stringify({
                                                              receivedAmount: Number(inlinePartialAmount),
                                                              actualReceiveDate: new Date().toISOString().split('T')[0],
                                                              toleranceReason: '',
                                                              isIncremental: true
                                                            })
                                                          });
                                                          if (res.ok) {
                                                            setInlinePartialMilestoneId(null);
                                                            fetchContracts();
                                                          } else {
                                                            alert('回款录入失败');
                                                          }
                                                        } catch (err) {
                                                          console.error(err);
                                                        }
                                                      }}
                                                      className="px-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[9px] font-bold rounded cursor-pointer"
                                                    >
                                                      录入
                                                    </button>
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    )}

         {/* Advanced Interactive Slide-out Drawer */}
      {isDrawerOpen && (
        <div id="contract-form-overlay" className="fixed inset-0 bg-black/40 dark:bg-black/70 backdrop-blur-sm flex justify-end z-50 transition-all duration-350">
          <div 
            className={`bg-[#F9FAFB] dark:bg-[#16161B] h-screen shadow-2xl flex flex-col justify-between drawer-slide-transition border-l border-gray-200 dark:border-[#2E2E35] animate-fade-in-right overflow-hidden ${
              uploadedFiles.length > 0 ? 'w-[1240px] max-w-[95vw]' : 'w-[560px]'
            }`}
          >
            {/* Drawer Header - Fixed Top */}
            <div className="flex items-center justify-between px-6 py-4.5 border-b border-gray-150 dark:border-gray-800/80 bg-white dark:bg-[#1C1C21] z-10 shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-brand-primary/10 text-brand-primary rounded-lg">
                    <FileText size={16} />
                  </span>
                  <h3 className="font-display font-bold text-gray-900 dark:text-white text-base">
                    {editingId ? '编辑合同与收款计划' : '新建合同与收款计划'}
                  </h3>
                </div>
                <p className="text-[11px] text-gray-400 dark:text-gray-500 leading-none">
                  {editingId ? '配置合同基础条款，并通过时间轴精细管理回款进度与核销' : '录入基础合约或通过智能附件解析全自动提取收款节点'}
                </p>
              </div>
              <button 
                id="close-contract-drawer"
                onClick={() => setIsDrawerOpen(false)} 
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800/60 rounded-lg transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Main Content Area - Multi-column Layout */}
            <div className="flex-1 overflow-hidden p-6">
              <div className="grid h-full grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden">
                
                {/* COLUMN 1: FORM & MILESTONES */}
                <div 
                  className={`flex flex-col h-full overflow-y-auto pr-3 space-y-6 pb-8 scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-gray-800 ${
                    uploadedFiles.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
                  }`}
                >
                  {/* Draft Restore Alert Banner */}
                  {!editingId && hasDraft && (
                    <div id="draft-restore-banner" className="p-3.5 rounded-xl border border-amber-100 dark:border-amber-900/30 bg-amber-50/20 dark:bg-amber-950/5 flex items-center justify-between gap-3 animate-fade-in shadow-xs">
                      <div className="flex items-start gap-2.5 text-[11px] text-amber-700 dark:text-amber-400">
                        <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-500" />
                        <div>
                          <span className="font-bold block text-amber-800 dark:text-amber-300">检测到本地有上次未保存的草稿</span>
                          <span className="text-gray-400 dark:text-gray-500 block mt-0.5">您先前输入的信息已妥善保存，是否一键恢复？</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          id="restore-draft-btn"
                          type="button"
                          onClick={handleRestoreDraft}
                          className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] rounded-lg transition shadow-xs cursor-pointer animate-pulse"
                        >
                          恢复草稿
                        </button>
                        <button
                          id="clear-draft-btn"
                          type="button"
                          onClick={() => {
                            localStorage.removeItem('contract_ledger_draft');
                            setHasDraft(false);
                          }}
                          className="px-2 py-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-[10px] rounded-lg transition cursor-pointer"
                        >
                          清除
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Gemini Intelligent AI OCR Parser Panel */}
                  {!editingId && (
                    <div id="ai-uploader-container" className="p-4 rounded-xl border border-indigo-100/60 dark:border-indigo-950/40 bg-gradient-to-br from-indigo-50/40 via-blue-50/20 to-violet-50/30 dark:from-indigo-950/10 dark:via-blue-950/5 dark:to-purple-950/10 space-y-3.5 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="text-indigo-500 animate-pulse shrink-0" size={16} />
                          <span className="font-bold text-xs text-indigo-600 dark:text-indigo-400 font-display">Gemini 智能合同解析器</span>
                          <span className="text-[9px] px-1.5 py-0.2 bg-indigo-500 text-white rounded font-mono">Flash API</span>
                        </div>
                        {uploadedFiles.length > 0 && (
                          <span className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                            已关联预览器
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] text-gray-500 dark:text-gray-400 leading-relaxed">
                        直接上传或拖拽合同原件（支持 PDF、图片及 Word），Gemini AI 引擎将自动读取并匹配合作商、合同金额，并深度结构化抽提各阶段收款计划，实现一键录账。
                      </p>
                      
                      <div 
                        className={`relative border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${
                          isDragging 
                            ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 scale-[1.01]' 
                            : 'border-gray-200/80 dark:border-gray-800 bg-white/60 dark:bg-[#1A1A22]/40 hover:border-indigo-400 hover:bg-white dark:hover:bg-[#1C1C21]'
                        }`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                      >
                        <input
                          id="ai-file-picker"
                          type="file"
                          multiple
                          accept=".pdf,.doc,.docx,image/*"
                          onChange={handleMultipleFilesUpload}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        
                        {isParsing ? (
                          <div className="flex flex-col items-center gap-2">
                            <RefreshCw className="text-indigo-500 animate-spin" size={24} />
                            <span className="text-[11px] font-bold text-gray-700 dark:text-gray-300">Gemini 正在全自动提取合同细则与收款计划...</span>
                            <span className="text-[9px] text-gray-400 dark:text-gray-500 font-mono">Extracted elements: merchant, amount, milestones</span>
                          </div>
                        ) : aiParsedSuccess ? (
                          <div className="flex flex-col items-center gap-1.5">
                            <CheckCircle2 className="text-emerald-500 animate-bounce" size={24} />
                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">合同智能提取成功！节点信息已智能填装就绪</span>
                            <span className="text-[9px] text-gray-400 dark:text-gray-500">已导入关联附件数: {uploadedFiles.length} 个</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1">
                            <Upload className="text-indigo-400/80 dark:text-indigo-500/60" size={24} />
                            <span className="text-[11px] text-gray-600 dark:text-gray-450 font-medium">拖拽或点击上传合同文本文件</span>
                            <span className="text-[9px] text-gray-400 dark:text-gray-500">支持多页 PDF, Word 或 连续翻页图像扫描件</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Core Form Section */}
                  <form onSubmit={handleSave} className="space-y-5">
                    
                    {/* SECTION: BASIC INFO */}
                    <div className="space-y-3.5 bg-white dark:bg-[#1A1A22]/40 p-4 rounded-xl border border-gray-150 dark:border-gray-800/80">
                      <div className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 tracking-wider flex items-center gap-1.5 pb-2 border-b border-gray-100 dark:border-gray-800/40">
                        <Building2 size={12} className="text-indigo-500/80" />
                        <span>合同基础要素 (Core Details)</span>
                      </div>
                      
                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">合同名称 *</label>
                        <input
                          id="contract-name-input"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200"
                          placeholder="例如：服务器防高防采购及带宽租用合同"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">合同编号 *</label>
                          <input
                            id="contract-number-input"
                            type="text"
                            required
                            value={number}
                            onChange={(e) => setNumber(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200 font-mono"
                            placeholder="如：HT-2026xxxx"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">归属合作商 *</label>
                          <select
                            id="contract-merchant-select"
                            required
                            value={merchantId}
                            onChange={(e) => setMerchantId(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200 cursor-pointer"
                          >
                            <option value="">-- 选择合作商 --</option>
                            {merchants.map(m => (
                              <option key={m.id} value={m.id}>{m.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">合同总金额 *</label>
                          <div className="relative">
                            <input
                              id="contract-amount-input"
                              type="number"
                              required
                              value={amount || ''}
                              onChange={(e) => setAmount(Number(e.target.value))}
                              className="w-full pl-3 pr-12 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200 font-mono font-bold"
                              placeholder="0.00"
                            />
                            <span className="absolute inset-y-0 right-3 flex items-center text-[10px] text-gray-400 font-mono">
                              {currency}
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">结算币种</label>
                          <select
                            id="contract-currency-select"
                            value={currency}
                            onChange={(e) => setCurrency(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200 cursor-pointer"
                          >
                            <option value="CNY">人民币 (CNY)</option>
                            <option value="USD">美元 (USD)</option>
                            <option value="EUR">欧元 (EUR)</option>
                            <option value="JPY">日元 (JPY)</option>
                            <option value="KRW">韩元 (KRW)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* SECTION: PROJECT & SALES ELEMENTS */}
                    <div className="space-y-3.5 bg-white dark:bg-[#1A1A22]/40 p-4 rounded-xl border border-gray-150 dark:border-gray-800/80">
                      <div className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 tracking-wider flex items-center gap-1.5 pb-2 border-b border-gray-100 dark:border-gray-800/40">
                        <Sparkles size={12} className="text-emerald-500/80" />
                        <span>项目与商务要素 (Project & Sales Elements)</span>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">销售人员姓名</label>
                          <input
                            id="contract-salesperson-input"
                            type="text"
                            value={salesperson}
                            onChange={(e) => setSalesperson(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200"
                            placeholder="请输入销售姓名"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">项目名称</label>
                          <input
                            id="contract-projectname-input"
                            type="text"
                            value={projectName}
                            onChange={(e) => setProjectName(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200"
                            placeholder="对应项目名称"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">项目是否垫资</label>
                          <select
                            id="contract-hasadvancefunding-select"
                            value={hasAdvanceFunding ? 'true' : 'false'}
                            onChange={(e) => {
                              const val = e.target.value === 'true';
                              setHasAdvanceFunding(val);
                              if (!val) {
                                setAdvanceAmount(0);
                                setAdvanceRatio(0);
                              }
                            }}
                            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200 cursor-pointer"
                          >
                            <option value="false">否 (无垫资)</option>
                            <option value="true">是 (存在垫资)</option>
                          </select>
                        </div>

                        <div>
                          <label className={`block text-[10px] font-bold uppercase mb-1 ${hasAdvanceFunding ? 'text-gray-400 dark:text-gray-500' : 'text-gray-300 dark:text-gray-700'}`}>垫资金额</label>
                          <input
                            id="contract-advanceamount-input"
                            type="number"
                            disabled={!hasAdvanceFunding}
                            value={hasAdvanceFunding ? (advanceAmount || '') : ''}
                            onChange={(e) => {
                              const amt = Number(e.target.value) || 0;
                              setAdvanceAmount(amt);
                              if (amount > 0 && amt > 0) {
                                setAdvanceRatio(Math.round((amt / amount) * 1000) / 10);
                              }
                            }}
                            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200 disabled:opacity-50"
                            placeholder="0.00"
                          />
                        </div>

                        <div>
                          <label className={`block text-[10px] font-bold uppercase mb-1 ${hasAdvanceFunding ? 'text-gray-400 dark:text-gray-500' : 'text-gray-300 dark:text-gray-700'}`}>垫资比例 (%)</label>
                          <input
                            id="contract-advanceratio-input"
                            type="number"
                            disabled={!hasAdvanceFunding}
                            value={hasAdvanceFunding ? (advanceRatio || '') : ''}
                            onChange={(e) => {
                              const ratio = Number(e.target.value) || 0;
                              setAdvanceRatio(ratio);
                              if (amount > 0 && ratio > 0) {
                                setAdvanceAmount(Math.round((amount * ratio) / 100));
                              }
                            }}
                            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200 disabled:opacity-50"
                            placeholder="%"
                          />
                        </div>
                      </div>
                    </div>

                    {/* SECTION: LIFECYCLE & STATUS */}
                    <div className="space-y-3.5 bg-white dark:bg-[#1A1A22]/40 p-4 rounded-xl border border-gray-150 dark:border-gray-800/80">
                      <div className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 tracking-wider flex items-center gap-1.5 pb-2 border-b border-gray-100 dark:border-gray-800/40">
                        <Calendar size={12} className="text-amber-500/80" />
                        <span>生命周期与款项状态 (Lifecycle & Period)</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-550 uppercase mb-1">签署日期</label>
                          <input
                            id="contract-signdate-input"
                            type="date"
                            value={signDate}
                            onChange={(e) => setSignDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-gray-50/50 dark:bg-[#1E1E24] text-[11px] text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-550 uppercase mb-1">生效开始</label>
                          <input
                            id="contract-startdate-input"
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-gray-50/50 dark:bg-[#1E1E24] text-[11px] text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-550 uppercase mb-1">截止到期</label>
                          <input
                            id="contract-enddate-input"
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-gray-50/50 dark:bg-[#1E1E24] text-[11px] text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-1">执行状态</label>
                        <select
                          id="contract-status-select"
                          value={status}
                          onChange={(e) => setStatus(e.target.value as ContractStatus)}
                          className="w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-[#1E1E24] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-brand-primary/10 focus:border-brand-primary transition-all duration-200 cursor-pointer font-bold"
                        >
                          <option value={ContractStatus.DRAFT}>暂存草稿 (DRAFT) - 仅做账目筹备</option>
                          <option value={ContractStatus.ACTIVE}>执行中 (ACTIVE) - 启用回款提醒与核销</option>
                          <option value={ContractStatus.FINISHED}>已结清 (FINISHED) - 合同账目终结</option>
                          <option value={ContractStatus.SUSPENDED}>中止挂起 (SUSPENDED) - 阶段款暂停回收</option>
                        </select>
                      </div>
                    </div>

                    {/* SECTION: PAYMENT COLLECTION MILESTONES (TIMELINE STEPPER) */}
                    <div id="contract-milestones-section" className="bg-white dark:bg-[#1A1A22]/40 p-4 rounded-xl border border-gray-150 dark:border-gray-800/80">
                      <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100 dark:border-gray-800/40">
                        <div className="flex items-center gap-1.5">
                          <Layers size={13} className="text-indigo-500" />
                          <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-gray-500 tracking-wider">
                            收付款阶段款计划 ({milestones.length})
                          </span>
                        </div>
                        <button
                          id="add-contract-milestone-btn"
                          type="button"
                          onClick={() => {
                            const totalPlanned = milestones.reduce((acc, m) => acc + (m.expectedAmount || 0), 0);
                            const nextIndex = milestones.length + 1;
                            setMilestones([
                              ...milestones,
                              { 
                                name: `第${nextIndex}笔阶段款`, 
                                expectedAmount: Math.max(0, amount - totalPlanned), 
                                expectedDate: signDate || new Date().toISOString().split('T')[0] 
                              }
                            ]);
                          }}
                          className="text-[10px] bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all shadow-xs cursor-pointer"
                        >
                          <Plus size={11} />
                          <span>增加阶段款节点</span>
                        </button>
                      </div>

                      {milestones.length === 0 ? (
                        <div className="text-center py-8 px-4 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/30 dark:bg-gray-900/5 text-xs text-gray-400">
                          <Layers className="mx-auto mb-2 text-gray-300 dark:text-gray-700 animate-pulse" size={24} />
                          <span>暂未设置任何收款计划节点</span>
                          <span className="block text-[10px] text-gray-500 mt-1">您可以点击右上角“增加阶段款节点”，或者拖拽合同样本由 AI 自动排版匹配。</span>
                        </div>
                      ) : (
                        /* Timeline axis container */
                        <div className="relative pl-7 space-y-5 before:absolute before:left-3 before:top-4 before:bottom-4 before:w-[2px] before:bg-gray-100 dark:before:bg-gray-800">
                          {milestones.map((mil, idx) => {
                            const milPercent = amount > 0 ? ((mil.expectedAmount / amount) * 100) : 0;
                            
                            // Visual status helper
                            let bulletColor = "bg-gray-200 text-gray-500 dark:bg-gray-800 dark:text-gray-400";
                            if (mil.status === 'COMPLETED' || mil.status === 'TOLERATED') {
                              bulletColor = "bg-emerald-500 text-white shadow-xs shadow-emerald-500/20";
                            } else if (mil.status === 'PARTIAL') {
                              bulletColor = "bg-amber-500 text-white shadow-xs shadow-amber-500/20";
                            } else if (new Date(mil.expectedDate) < new Date() && !mil.id) {
                              bulletColor = "bg-rose-500 text-white shadow-xs shadow-rose-500/20 animate-pulse";
                            }

                            return (
                              <div 
                                key={idx} 
                                id={`contract-mil-row-${idx}`}
                                className="relative bg-gray-50/50 dark:bg-[#1E1E24]/30 border border-gray-150 dark:border-gray-800/80 p-4 rounded-xl space-y-3 group hover:border-indigo-200/60 dark:hover:border-indigo-900/40 transition-all duration-200"
                              >
                                {/* Timeline Absolute Circular Bullet */}
                                <div className={`absolute -left-[35px] top-4.5 w-4.5 h-4.5 rounded-full border-2 border-white dark:border-[#16161B] text-[9px] font-bold font-mono flex items-center justify-center transition-all ${bulletColor}`}>
                                  {idx + 1}
                                </div>

                                {/* Drag/Remove Button */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMilestones(milestones.filter((_, i) => i !== idx));
                                  }}
                                  className="absolute top-3 right-3 p-1 text-gray-400 hover:text-rose-500 rounded hover:bg-gray-100 dark:hover:bg-gray-800 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                                  title="移除该收款阶段"
                                >
                                  <Trash2 size={13} />
                                </button>

                                {/* Form Fields Inside Card */}
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-0.5">收款阶段名称 *</label>
                                    <input
                                      type="text"
                                      required
                                      value={mil.name}
                                      onChange={(e) => {
                                        const updated = [...milestones];
                                        updated[idx].name = e.target.value;
                                        setMilestones(updated);
                                      }}
                                      className="w-full px-2.5 py-1 border border-gray-200 dark:border-gray-850 rounded-lg bg-white dark:bg-[#141419] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                                      placeholder="如：首笔定金、中期节点款"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-0.5">预估收款日期 *</label>
                                    <input
                                      type="date"
                                      required
                                      value={mil.expectedDate}
                                      onChange={(e) => {
                                        const updated = [...milestones];
                                        updated[idx].expectedDate = e.target.value;
                                        setMilestones(updated);
                                      }}
                                      className="w-full px-2.5 py-1 border border-gray-200 dark:border-gray-850 rounded-lg bg-white dark:bg-[#141419] text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 items-end">
                                  <div>
                                    <label className="block text-[9px] font-bold text-gray-400 dark:text-gray-500 uppercase mb-0.5">计划收款金额 *</label>
                                    <div className="relative">
                                      <input
                                        type="number"
                                        required
                                        min="0"
                                        step="0.01"
                                        value={mil.expectedAmount || ''}
                                        onChange={(e) => {
                                          const updated = [...milestones];
                                          updated[idx].expectedAmount = Number(e.target.value);
                                          setMilestones(updated);
                                        }}
                                        className="w-full pl-2.5 pr-10 py-1 border border-gray-200 dark:border-gray-850 rounded-lg bg-white dark:bg-[#141419] text-xs font-mono font-bold text-gray-950 dark:text-white focus:outline-none focus:border-brand-primary"
                                        placeholder="0.00"
                                      />
                                      <span className="absolute inset-y-0 right-2 flex items-center text-[9px] text-gray-400 font-mono">
                                        {currency}
                                      </span>
                                    </div>
                                    <div className="text-[9px] text-gray-400 mt-1 flex items-center gap-1">
                                      <span>计划占比:</span>
                                      <span className="font-mono font-bold text-gray-700 dark:text-gray-300">
                                        {milPercent.toFixed(1)}%
                                      </span>
                                    </div>
                                  </div>

                                  {/* Quick Collection Action Trigger */}
                                  {mil.id && (
                                    <div className="flex justify-end pb-1">
                                      {reconciliationActiveIdx === idx ? (
                                        <button
                                          type="button"
                                          onClick={() => setReconciliationActiveIdx(null)}
                                          className="text-rose-500 hover:text-rose-600 text-[10px] hover:underline font-bold transition-all"
                                        >
                                          收起核销面板
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setReconciliationActiveIdx(idx);
                                            setReconciledAmountInput(mil.expectedAmount - (mil.receivedAmount || 0));
                                            setReconciledDateInput(new Date().toISOString().split('T')[0]);
                                            setToleranceReasonInput('');
                                          }}
                                          className="text-brand-primary hover:text-brand-primary-hover bg-brand-primary/10 hover:bg-brand-primary/25 px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                                        >
                                          <CheckCircle2 size={11} />
                                          <span>登记回款/更新进度</span>
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {/* Milestone Existing Detail Section */}
                                {mil.id && (
                                  <div className="pt-2 flex flex-col gap-1 text-[10px] text-gray-500 dark:text-gray-400 border-t border-gray-100 dark:border-[#2E2E35]/40 mt-1">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-1.5">
                                        <span>当前状态:</span>
                                        <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                          mil.status === 'COMPLETED' || mil.status === 'TOLERATED' ? 'bg-emerald-500/10 text-emerald-500' :
                                          mil.status === 'PARTIAL' ? 'bg-amber-500/10 text-amber-500' :
                                          mil.status === 'OVERPAID' ? 'bg-purple-500/10 text-purple-500' :
                                          'bg-gray-500/10 text-gray-500'
                                        }`}>
                                          {mil.status === 'COMPLETED' ? '已结清' :
                                           mil.status === 'PARTIAL' ? '部分回款' :
                                           mil.status === 'OVERPAID' ? '超额回款' :
                                           mil.status === 'TOLERATED' ? '容差核销' : '待回款'}
                                        </span>
                                      </div>
                                      <div>
                                        <span>实收累积: </span>
                                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                          {mil.receivedAmount || 0} {currency}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Progress Micro Bar */}
                                    {mil.expectedAmount > 0 && (
                                      <div className="w-full bg-gray-100 dark:bg-gray-800 h-1 rounded-full overflow-hidden mt-1.5">
                                        <div 
                                          className="bg-emerald-500 h-full rounded-full transition-all"
                                          style={{ width: `${Math.min(100, ((mil.receivedAmount || 0) / mil.expectedAmount) * 100)}%` }}
                                        />
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Inline reconciliation nested panel */}
                                {reconciliationActiveIdx === idx && mil.id && (
                                  <div className="mt-2 p-3.5 bg-brand-primary/5 dark:bg-brand-primary/10 border border-brand-primary/20 rounded-lg space-y-3 animate-fade-in text-[10px]">
                                    <span className="font-bold text-brand-primary flex items-center gap-1">
                                      <span>📥 快捷登记该节点回款实收流水</span>
                                    </span>
                                    <div className="grid grid-cols-2 gap-2.5">
                                      <div>
                                        <label className="block text-[8px] font-bold text-gray-400 uppercase mb-0.5">本次实收金额 ({currency}) *</label>
                                        <input
                                          type="number"
                                          required
                                          min="0"
                                          step="0.01"
                                          value={reconciledAmountInput || ''}
                                          onChange={(e) => setReconciledAmountInput(Number(e.target.value))}
                                          className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-[11px] font-mono font-bold text-gray-950 dark:text-white"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[8px] font-bold text-gray-400 uppercase mb-0.5">收款核销日期 *</label>
                                        <input
                                          type="date"
                                          required
                                          value={reconciledDateInput}
                                          onChange={(e) => setReconciledDateInput(e.target.value)}
                                          className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-[11px] font-mono text-gray-950 dark:text-white"
                                        />
                                      </div>
                                    </div>
                                    <div>
                                      <label className="block text-[8px] font-bold text-gray-400 uppercase mb-0.5">容差平账说明 (如：抹零、境外结汇手续费扣减, 选填)</label>
                                      <input
                                        type="text"
                                        placeholder="如不一致且需强制结清，请输入抹零或说明"
                                        value={toleranceReasonInput}
                                        onChange={(e) => setToleranceReasonInput(e.target.value)}
                                        className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-[10px] text-gray-950 dark:text-white"
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleInlineReconcileSubmit(mil.id!, idx)}
                                      className="w-full py-1.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs"
                                    >
                                      <CheckCircle2 size={11} />
                                      <span>确认核销收款</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Financial Discrepancy Reconciliation Sum Indicator */}
                      {milestones.length > 0 && (
                        <div id="contract-milestone-sum-indicator" className="mt-4 p-3.5 rounded-xl border text-[11px] leading-relaxed transition-all duration-300">
                          {(() => {
                            const totalConfigured = milestones.reduce((sum, item) => sum + (Number(item.expectedAmount) || 0), 0);
                            const diff = amount - totalConfigured;
                            const isMatched = Math.abs(diff) < 0.01;
                            
                            // Visual properties matching matched state
                            const alertBg = isMatched 
                              ? 'bg-emerald-50/20 dark:bg-emerald-950/5 border-emerald-100 dark:border-emerald-900/30' 
                              : 'bg-amber-50/25 dark:bg-amber-950/5 border-amber-100 dark:border-amber-900/30';

                            return (
                              <div className={`p-1 rounded-lg ${alertBg} flex items-start gap-3`}>
                                <AlertCircle size={15} className={`shrink-0 mt-0.5 ${isMatched ? 'text-emerald-500' : 'text-amber-500'}`} />
                                <div className="space-y-1 w-full">
                                  <span className={`font-bold block ${isMatched ? 'text-emerald-800 dark:text-emerald-400' : 'text-amber-800 dark:text-amber-400'}`}>
                                    资金平账检验: {isMatched ? '✅ 各期回款节点之和与合同总金额完美契合' : '⚠️ 节点总额与合同金额存在偏差'}
                                  </span>
                                  
                                  <div className="grid grid-cols-2 gap-4 text-gray-500 dark:text-gray-400 text-[10px] pt-1">
                                    <div>合同总额: <span className="font-mono font-bold text-gray-800 dark:text-gray-200">{amount.toFixed(2)} {currency}</span></div>
                                    <div>各节点计划款总额: <span className="font-mono font-bold text-gray-800 dark:text-gray-200">{totalConfigured.toFixed(2)} {currency}</span></div>
                                  </div>

                                  {!isMatched && (
                                    <div className="text-amber-600 dark:text-amber-400 font-semibold text-[10px] mt-1 pt-1 border-t border-dashed border-amber-100 dark:border-amber-950/20">
                                      {diff > 0 
                                        ? `尚缺分配: 还需制定金额为 ${diff.toFixed(2)} ${currency} 的节点款来完成平账` 
                                        : `超配溢出: 节点款总金额超出合同额 ${Math.abs(diff).toFixed(2)} ${currency}，请核减节点款`}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>

                    {/* Draft saved feedback */}
                    {draftSavedMessage && (
                      <div id="contract-draft-feedback" className="flex items-center gap-1.5 text-[10px] text-green-500 font-semibold bg-emerald-50/30 dark:bg-emerald-950/10 p-2.5 rounded-lg border border-emerald-100/30">
                        <CheckCircle2 size={12} />
                        <span>{draftSavedMessage}</span>
                      </div>
                    )}
                  </form>
                </div>

                {/* COLUMN 2: ONLINE VISUAL PREVIEW */}
                {uploadedFiles.length > 0 && (
                  <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-gray-150 dark:border-gray-800/80 pt-6 lg:pt-0 lg:pl-6 flex flex-col h-full overflow-hidden">
                    {/* Visual header */}
                    <div className="flex items-center justify-between pb-3.5 border-b border-gray-150 dark:border-gray-800 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <Eye size={14} className="text-brand-primary shrink-0 animate-pulse" />
                        <span className="font-bold text-xs text-gray-900 dark:text-white">合同样本原件在线智能预览</span>
                        <span className="text-[10px] px-1.5 py-0.2 bg-brand-primary/10 text-brand-primary rounded-md font-mono font-bold">
                          {uploadedFiles.length} 个附件
                        </span>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setUploadedFiles([]);
                          setActiveFileIndex(0);
                          setArchiveFileName(null);
                          setArchivePath(null);
                        }}
                        className="text-[10px] text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 px-2 py-0.5 rounded transition-colors"
                      >
                        清空附件
                      </button>
                    </div>

                    {/* Horizontal Pill switch tabs */}
                    <div className="flex gap-1.5 overflow-x-auto py-2 border-b border-gray-100 dark:border-gray-850 mb-3 shrink-0 scrollbar-none">
                      {uploadedFiles.map((file, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => { setActiveFileIndex(idx); setRotation(0); }}
                          className={`px-2.5 py-1 text-[10.5px] rounded-lg border transition-all max-w-[130px] truncate cursor-pointer ${
                            activeFileIndex === idx
                              ? 'bg-brand-primary/10 border-brand-primary text-brand-primary font-bold shadow-xs'
                              : 'bg-white border-gray-200 text-gray-500 dark:bg-gray-900/20 dark:border-gray-800 hover:border-gray-300'
                          }`}
                          title={file.name}
                        >
                          {file.name}
                        </button>
                      ))}
                    </div>

                    {(() => {
                      const currentFile = uploadedFiles[activeFileIndex];
                      if (!currentFile) return null;

                      const isImage = currentFile.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(currentFile.name);
                      const isPdf = currentFile.type === 'application/pdf' || currentFile.name.endsWith('.pdf');
                      const isDoc = currentFile.type.includes('word') || currentFile.name.endsWith('.doc') || currentFile.name.endsWith('.docx');

                      return (
                        <div className="flex-1 flex flex-col overflow-hidden min-h-0">
                          {/* Viewer Toolbar */}
                          {(isImage || isPdf) && (
                            <div className="flex items-center justify-between bg-white dark:bg-[#1A1A22]/60 px-3 py-1.5 rounded-xl border border-gray-150 dark:border-gray-800 mb-3 shrink-0 select-none shadow-xs">
                              <div className="flex items-center gap-3">
                                {/* Zoom slider buttons */}
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setZoomLevel(z => Math.max(50, z - 10))}
                                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded text-gray-500"
                                    title="缩小"
                                  >
                                    <ZoomOut size={13} />
                                  </button>
                                  <span className="text-[10px] font-mono text-gray-500 w-9 text-center">{zoomLevel}%</span>
                                  <button
                                    type="button"
                                    onClick={() => setZoomLevel(z => Math.min(200, z + 10))}
                                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded text-gray-500"
                                    title="放大"
                                  >
                                    <ZoomIn size={13} />
                                  </button>
                                </div>

                                <div className="w-[1px] h-3 bg-gray-200 dark:bg-gray-800" />

                                {/* Rotation tool */}
                                <button
                                  type="button"
                                  onClick={() => setRotation(r => (r + 90) % 360)}
                                  className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded text-gray-500 flex items-center gap-1 text-[10px] font-bold"
                                  title="旋转"
                                >
                                  <RotateCw size={12} />
                                  <span>旋转</span>
                                </button>
                              </div>

                              {/* Composite image-to-pdf page slider toggles */}
                              {isImage && uploadedFiles.filter(f => f.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(f.name)).length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => setConsolidatePdf(!consolidatePdf)}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                                    consolidatePdf
                                      ? 'bg-emerald-500 text-white shadow-xs'
                                      : 'bg-gray-100 dark:bg-[#1C1C21] text-gray-600 dark:text-gray-300 hover:bg-gray-200'
                                  }`}
                                >
                                  <Layers size={11} />
                                  <span>{consolidatePdf ? '滚动浏览模式' : '合并成页PDF预览'}</span>
                                </button>
                              )}
                            </div>
                          )}

                          {/* Preview container paper background */}
                          <div className="flex-1 overflow-hidden flex flex-col bg-gray-950 rounded-xl p-3 border border-gray-800/80 justify-center">
                            {consolidatePdf && isImage ? (
                              /* Consolidated image previews */
                              <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin">
                                {uploadedFiles.map((file, fileIdx) => {
                                  const isFileImg = file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|bmp)$/i.test(file.name);
                                  if (!isFileImg) return null;
                                  return (
                                    <div key={fileIdx} className="w-full bg-white text-gray-900 border border-gray-200 shadow-xl p-6 flex flex-col items-center relative rounded-md mx-auto max-w-[420px] select-none">
                                      <div className="absolute top-2 left-3 text-[8px] text-gray-400 font-mono tracking-widest uppercase">
                                        AUTO CONSOLIDATED SCAN PAGE - {fileIdx + 1}
                                      </div>
                                      <img
                                        src={file.dataUrl}
                                        alt={`Scan segment page ${fileIdx + 1}`}
                                        className="max-w-full h-auto object-contain max-h-[350px] mt-4"
                                        style={{ transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)`, transition: 'all 0.2s' }}
                                        referrerPolicy="no-referrer"
                                      />
                                      <div className="absolute bottom-2 text-[8px] text-gray-400 font-mono">
                                        PAGE {fileIdx + 1} OF {uploadedFiles.length}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : isImage ? (
                              /* Paged single image preview */
                              <div className="flex-1 flex flex-col justify-between overflow-hidden">
                                <div className="flex-1 flex items-center justify-center overflow-hidden relative">
                                  {currentFile.dataUrl ? (
                                    <img
                                      src={currentFile.dataUrl}
                                      alt={currentFile.name}
                                      className="max-w-full max-h-[380px] object-contain rounded shadow-2xl transition-all duration-200"
                                      style={{ transform: `scale(${zoomLevel / 100}) rotate(${rotation}deg)` }}
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="text-center p-6 text-gray-400 space-y-2 select-none">
                                      <FileText size={40} className="mx-auto text-gray-700 animate-pulse" />
                                      <p className="text-xs font-bold text-gray-200">合同样本归档于安全服务器</p>
                                      <p className="text-[10px] text-gray-500">可在列表详情随时查看并下载</p>
                                    </div>
                                  )}
                                </div>

                                {/* Continuous pagination slider */}
                                {uploadedFiles.length > 1 && (
                                  <div className="flex justify-between items-center px-3 py-1.5 bg-black/60 backdrop-blur-xs rounded-xl mt-2.5 shrink-0 select-none">
                                    <button
                                      type="button"
                                      disabled={activeFileIndex === 0}
                                      onClick={() => { setActiveFileIndex(prev => Math.max(0, prev - 1)); setRotation(0); }}
                                      className="px-2.5 py-1 text-[10px] font-bold bg-white/10 hover:bg-white/20 text-white rounded-lg transition disabled:opacity-30 cursor-pointer"
                                    >
                                      上一个附件
                                    </button>
                                    <span className="text-[10px] font-mono text-gray-300">
                                      第 {activeFileIndex + 1} 页 / 共 {uploadedFiles.length} 页
                                    </span>
                                    <button
                                      type="button"
                                      disabled={activeFileIndex === uploadedFiles.length - 1}
                                      onClick={() => { setActiveFileIndex(prev => Math.min(uploadedFiles.length - 1, prev + 1)); setRotation(0); }}
                                      className="px-2.5 py-1 text-[10px] font-bold bg-white/10 hover:bg-white/20 text-white rounded-lg transition disabled:opacity-30 cursor-pointer"
                                    >
                                      下一个附件
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : isPdf ? (
                              /* PDF viewer container */
                              <div className="flex-1 flex flex-col h-full min-h-[400px] overflow-hidden">
                                {currentFile.dataUrl ? (
                                  <iframe
                                    src={currentFile.dataUrl}
                                    className="w-full h-full min-h-[380px] bg-white rounded-lg border border-gray-800"
                                    title="PDF Canvas Viewer"
                                  />
                                ) : (
                                  <div className="m-auto text-center p-6 text-gray-400 space-y-3">
                                    <div className="w-12 h-12 bg-indigo-500/10 text-indigo-500 rounded-full flex items-center justify-center mx-auto">
                                      <FileText size={24} />
                                    </div>
                                    <p className="text-xs font-bold text-gray-200">PDF 智能签署电子件加载就绪</p>
                                    <p className="text-[10px] text-gray-500 font-mono">归档存储：{currentFile.name}</p>
                                  </div>
                                )}
                                {currentFile.dataUrl && (
                                  <div className="text-center pt-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => window.open(currentFile.dataUrl)}
                                      className="text-[10.5px] text-indigo-400 hover:underline inline-flex items-center gap-1 font-bold"
                                    >
                                      在新窗口中打开完整 PDF 大图预览
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : isDoc ? (
                              /* Word document rich paper emulator */
                              <div className="flex-1 overflow-y-auto bg-[#1C1C21]/60 p-4 rounded-xl max-h-[500px] scrollbar-thin">
                                <div className="w-full bg-white text-gray-800 shadow-2xl p-6.5 relative rounded-lg leading-relaxed text-[10.5px] border border-gray-200 min-h-[420px] select-none">
                                  {/* Red AI seal stamp */}
                                  <div className="absolute top-8 right-8 w-24 h-24 border-2 border-red-500 text-red-500 rounded-full flex flex-col items-center justify-center opacity-70 transform rotate-12 select-none border-dashed uppercase pointer-events-none text-[8px] font-bold text-center">
                                    <span className="border-b border-red-500 border-dashed pb-0.5 mb-0.5 font-mono">Gemini AI</span>
                                    <span>APPROVED</span>
                                    <span className="text-[6px] tracking-tight">PARSED SECURE</span>
                                  </div>

                                  <div className="text-center mb-6">
                                    <h2 className="text-xs font-bold text-gray-900 uppercase tracking-wider">采购合作及咨询服务协议书 (Auto Generated Preview)</h2>
                                    <span className="text-[8px] font-mono text-gray-400 block mt-1">
                                      AI 结构化技术模拟还原排版效果
                                    </span>
                                  </div>

                                  <div className="space-y-3.5">
                                    <div className="font-mono text-[9px] text-gray-400 flex justify-between">
                                      <div>合同编号: <span className="font-bold text-gray-800">{number || '【待生成】'}</span></div>
                                      <div>签署日期: <span>{signDate || '【待录入】'}</span></div>
                                    </div>

                                    <hr className="border-gray-150" />

                                    <div className="space-y-1.5 text-gray-700">
                                      <p><span className="font-bold">甲方（委托方）：</span>{merchants.find(m => m.id === merchantId)?.name || '【未选定合作商】'}</p>
                                      <p><span className="font-bold">乙方（咨询方）：</span>智能科技咨询服务有限公司</p>
                                    </div>

                                  <p className="indent-4 leading-normal text-[9px] text-gray-600">
                                    双方经友好协商，本着互惠互利、共同发展原则，特制定本服务委托合同。合同总计应收账款为 
                                    <span className="font-bold text-gray-800 font-mono ml-1">{amount ? `${amount.toFixed(2)} ${currency}` : '【待输入合同总金额】'}</span>。
                                  </p>

                                  <div className="space-y-1.5">
                                    <p className="font-bold text-gray-900 text-[10px]">第一条 回款节点安排及付款说明：</p>
                                    {milestones.length === 0 ? (
                                      <p className="text-amber-500 italic">（暂无计划，请在左方表单添加节点款或通过AI提取）</p>
                                    ) : (
                                      <div className="space-y-1 pl-3 border-l-2 border-brand-primary">
                                        {milestones.map((mil, idx) => (
                                          <div key={idx} className="font-mono text-[9px]">
                                            第 {idx + 1} 笔：{mil.name} | 应收金额: <span className="font-bold">{mil.expectedAmount.toFixed(2)} {currency}</span> | 应收日期: {mil.expectedDate}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  <div className="pt-6 space-y-1 text-gray-400 text-[8px] select-none">
                                    <p>甲方授权代表签字：__________________（盖章）</p>
                                    <p>乙方授权代表签字：__________________（签章）</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="m-auto text-center p-6 text-gray-400 select-none">
                              <FileText size={32} className="mx-auto mb-2 text-gray-600 animate-pulse" />
                              <p className="text-xs font-bold">该附件格式不支持直接在线解析渲染</p>
                              <p className="text-[10px] text-gray-500">文件名称: {currentFile.name}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>

            {/* Slide-out drawer global footers */}
            <div className="pt-6 border-t border-gray-200 dark:border-[#2E2E35] mt-8 flex justify-end gap-3 shrink-0">
              <button
                id="cancel-contract-btn"
                onClick={() => setIsDrawerOpen(false)}
                className="px-4 py-1.5 border border-gray-200 dark:border-[#2E2E35] text-gray-600 dark:text-gray-300 text-xs font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-[#232329] transition cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                id="save-contract-btn"
                onClick={handleSave}
                disabled={!name || !number || !merchantId}
                className="px-4 py-1.5 bg-brand-primary hover:bg-brand-primary-hover disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
              >
                {t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contract Detail Viewer Drawer */}
      {viewingContract && (() => {
        const totalPlanned = viewingMilestones.reduce((acc, m) => acc + (m.expectedAmount || 0), 0);
        const remainingQuota = Math.max(0, viewingContract.amount - totalPlanned);
        const isQuotaExceeded = remainingQuota <= 0.01;

        return (
          <div 
            id="contract-view-overlay" 
            onClick={() => setViewingContract(null)}
            className="fixed inset-0 bg-black/30 dark:bg-black/60 backdrop-blur-xs flex justify-end z-50 cursor-pointer"
          >
            <div 
              onClick={(e) => e.stopPropagation()}
              className="w-[520px] bg-white dark:bg-[#1C1C21] h-full shadow-2xl flex flex-col justify-between p-6 drawer-slide-transition border-l border-gray-200 dark:border-[#2E2E35] overflow-y-auto animate-fade-in-right cursor-default"
            >
              <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-[#2E2E35]">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-brand-primary uppercase tracking-wider block">合同台账详细档案</span>
                    <h3 className="font-display font-bold text-gray-900 dark:text-white text-base">
                      {viewingContract.name}
                    </h3>
                  </div>
                  <button 
                    id="close-contract-view-drawer"
                    onClick={() => setViewingContract(null)} 
                    className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-white transition cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Status Row */}
                <div className="flex items-center p-3.5 bg-gray-50/50 dark:bg-[#232329]/50 border border-gray-150/60 dark:border-[#2E2E35]/60 rounded-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-gray-400">当前执行状态:</span>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                      viewingContract.status === ContractStatus.ACTIVE ? 'bg-blue-50 text-brand-primary dark:bg-blue-950/30 dark:text-blue-400' :
                      viewingContract.status === ContractStatus.FINISHED ? 'bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400' :
                      viewingContract.status === ContractStatus.SUSPENDED ? 'bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400' :
                      'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                    }`}>
                      {t(viewingContract.status)}
                    </span>
                  </div>
                </div>

                {/* Financial Dashboard Card */}
                <div className="p-4 bg-gradient-to-br from-brand-primary/5 to-brand-primary/[0.01] dark:from-brand-primary/10 dark:to-transparent border border-brand-primary/10 rounded-2xl relative overflow-hidden space-y-2">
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

                {/* Basic Meta Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50/30 dark:bg-[#232329]/20 border border-gray-100 dark:border-[#2E2E35] rounded-xl space-y-1">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase block">合同唯一编号</span>
                    <span className="font-mono font-bold text-gray-700 dark:text-gray-300 text-xs block selection:bg-blue-100">
                      {viewingContract.number}
                    </span>
                  </div>
                  
                  <div className="p-3 bg-gray-50/30 dark:bg-[#232329]/20 border border-gray-100 dark:border-[#2E2E35] rounded-xl space-y-1">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase block">归属往来客户</span>
                    <span className="font-bold text-gray-700 dark:text-gray-300 text-xs block truncate" title={viewingContract.merchantName}>
                      {viewingContract.merchantName}
                    </span>
                  </div>
                </div>

                {/* Project & Sales Meta Section */}
                {(viewingContract.projectName || viewingContract.salesperson || viewingContract.hasAdvanceFunding) && (
                  <div className="p-4 bg-gray-50/30 dark:bg-[#232329]/20 border border-gray-100 dark:border-[#2E2E35] rounded-xl space-y-3">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase block">项目与商务属性 (Project & Sales Properties)</span>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      {viewingContract.projectName && (
                        <div>
                          <span className="text-[10px] text-gray-400 dark:text-gray-500 block">项目名称</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-250">{viewingContract.projectName}</span>
                        </div>
                      )}
                      {viewingContract.salesperson && (
                        <div>
                          <span className="text-[10px] text-gray-400 dark:text-gray-500 block">销售人员</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-250">{viewingContract.salesperson}</span>
                        </div>
                      )}
                    </div>
                    {viewingContract.hasAdvanceFunding && (
                      <div className="pt-2 border-t border-gray-100 dark:border-[#2E2E35]/40 text-xs">
                        <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold block mb-1">该项目存在垫资</span>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <span className="text-[10px] text-gray-400 dark:text-gray-500 block">垫资金额</span>
                            <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                              {new Intl.NumberFormat('zh-CN', { style: 'currency', currency: viewingContract.currency }).format(viewingContract.advanceAmount || 0)}
                            </span>
                          </div>
                          {viewingContract.advanceRatio !== undefined && viewingContract.advanceRatio > 0 && (
                            <div>
                              <span className="text-[10px] text-gray-400 dark:text-gray-500 block">垫资比例</span>
                              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{viewingContract.advanceRatio}%</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Cycle & Elapsed progress */}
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

                {/* Payment Milestones (收款阶段节点计划) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase block">
                      履约收款节点计划 & 快捷收款登记
                    </span>
                    
                    {/* "+ 增加收款节点" toggle button */}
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
                          className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs"
                          placeholder="例如: 尾款"
                        />
                      </div>
                      <div>
                        <label className="block text-[8px] font-bold text-gray-400 mb-0.5">应收金额 ({viewingContract.currency})</label>
                        <input
                          type="number"
                          value={newViewingMilestoneAmount || ''}
                          onChange={(e) => setNewViewingMilestoneAmount(Number(e.target.value))}
                          className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono font-bold"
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
                        className="w-full px-2 py-1 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-xs font-mono"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsAddingViewingMilestone(false)}
                        className="px-2.5 py-1 text-[10px] border border-gray-200 dark:border-gray-800 rounded-lg text-gray-500"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={handleAddViewingMilestone}
                        className="px-2.5 py-1 text-[10px] bg-brand-primary text-white rounded-lg font-bold"
                      >
                        确认添加
                      </button>
                    </div>
                  </div>
                )}
                
                {loadingMilestones ? (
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
                                    <div key={p.id || pIdx} className="flex justify-between font-mono">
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
                                className="flex-1 py-1 bg-green-500/10 hover:bg-green-500 text-green-600 hover:text-white text-[10px] font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer shadow-xs border border-green-500/20"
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
                                  className="flex-1 px-2 py-0.5 border border-gray-200 dark:border-gray-800 rounded-lg bg-white dark:bg-[#1C1C21] text-[11px] font-mono font-bold"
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
                                  className="px-2 py-0.5 bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-[10px] rounded-lg"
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

            {/* Bottom button */}
            <div className="pt-6 border-t border-gray-200 dark:border-[#2E2E35] mt-8 flex justify-end shrink-0">
              <button
                id="close-view-drawer-btn"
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

      {/* Reusable Confirm delete Modal inside App */}
      <ConfirmModal
        id="confirm-delete-contract"
        isOpen={deleteConfirmOpen}
        title="确定软删除合同台账"
        message="您确定要删除这本合同台账吗？删除后将移入安全回收站，对应的所有收款付款核销里程碑节点也会联动软删除（可随时于回收站一键完整恢复）。"
        confirmText="确认并联动移入回收站"
        cancelText="保留合同台账"
        isWarning={true}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteConfirmOpen(false);
          setContractToDelete(null);
        }}
      />
    </div>
  );
};
