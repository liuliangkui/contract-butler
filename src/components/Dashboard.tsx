/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, memo } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { 
  TrendingUp, Landmark, ShieldAlert, BadgeAlert, 
  Search, ArrowRight, Bell, FileText, CheckCircle2,
  CalendarRange, CalendarDays, PlusCircle, PiggyBank, Coins,
  Activity, Award, Building2, Users, ShieldCheck, Sparkles,
  Layers, Check, RefreshCw, AlertTriangle, Play, HelpCircle,
  ArrowUpRight, CheckSquare, Clock, ArrowDown, ChevronRight, MessageSquare
} from 'lucide-react';
import { DashboardStats, Milestone, Contract, MilestoneStatus } from '../types.js';
import { trackEvent } from '../lib/telemetry.js';
import { matchFields } from '../lib/search.js';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, 
  Tooltip, Legend, PieChart, Pie, Cell,
  AreaChart, Area, CartesianGrid, LineChart, Line
} from 'recharts';

interface DashboardProps {
  onNavigateToTab: (tab: string) => void;
  onOpenReconcileModal: (milestone: Milestone) => void;
}

export const Dashboard: React.FC<DashboardProps> = memo(({
  onNavigateToTab,
  onOpenReconcileModal
}) => {
  const { t } = useLanguage();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentContracts, setRecentContracts] = useState<Contract[]>([]);
  const [allContracts, setAllContracts] = useState<Contract[]>([]);
  const [allMilestones, setAllMilestones] = useState<Milestone[]>([]);
  const [allMerchants, setAllMerchants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAnalyticTab, setActiveAnalyticTab] = useState<'rate' | 'status'>('rate');
  const [showReminderSummaries, setShowReminderSummaries] = useState(false);

  // --- Sysmex Medical Channel Agency (medicalAgent) Custom States ---
  const [currentIndustry, setCurrentIndustry] = useState<string>('general');
  const [activeAgentTab, setActiveAgentTab] = useState<'overview' | 'opportunities' | 'products' | 'approvals'>('overview');
  const [watchlist, setWatchlist] = useState<string[]>(['opp_1', 'opp_3']);
  const [newOppModalOpen, setNewOppModalOpen] = useState(false);
  const [newFollowUpModalOpen, setNewFollowUpModalOpen] = useState(false);
  const [selectedOppId, setSelectedOppId] = useState<string | null>(null);

  // New follow up inputs
  const [followUpLogText, setFollowUpLogText] = useState('');
  const [relationStrengthInput, setRelationStrengthInput] = useState<'Strong' | 'Medium' | 'Weak'>('Strong');

  // New Opportunity Form State
  const [formHospital, setFormHospital] = useState('');
  const [formDept, setFormDept] = useState('');
  const [formModel, setFormModel] = useState('XN-3000');
  const [formBudget, setFormBudget] = useState('1200000');
  const [formAgent, setFormAgent] = useState('云南盟瑞医疗器械有限公司 (云南省代)');
  const [formCompetitors, setFormCompetitors] = useState('Beckman Coulter');
  const [formRelations, setFormRelations] = useState('陈主任 - 关系稳定');

  // Products Library
  const [productsList, setProductsList] = useState([
    { id: 'p_1', model: 'XN-3000', name: '全自动血液细胞分析仪流水线', category: '五分类血球', guidancePrice: 1200000, minDiscount: 0.65, regionalProtection: true },
    { id: 'p_2', model: 'CS-5100', name: '全自动凝血分析仪', category: '凝血分析', guidancePrice: 850000, minDiscount: 0.60, regionalProtection: true },
    { id: 'p_3', model: 'UC-3500', name: '全自动尿液有形成分分析仪', category: '尿液流水线', guidancePrice: 450000, minDiscount: 0.70, regionalProtection: false },
    { id: 'p_4', model: 'HISCL-5000', name: '全自动免疫分析仪', category: '发光免疫', guidancePrice: 1500000, minDiscount: 0.55, regionalProtection: true },
    { id: 'p_5', model: 'XN-1000', name: '全自动血细胞分析仪', category: '基础五分类', guidancePrice: 350000, minDiscount: 0.75, regionalProtection: false },
  ]);

  // Opportunities State
  const [opportunities, setOpportunities] = useState([
    {
      id: 'opp_1',
      agentName: '贵州科达康医疗设备商贸',
      hospitalName: '云南省第一人民医院',
      department: '血液科临检室',
      equipmentModel: 'XN-3000',
      budget: 1300000,
      expectedDate: '2026-09-15',
      biddingCompany: '云南盟瑞医疗器械有限公司',
      competitors: 'Beckman Coulter, Mindray',
      relationStrength: 'Strong' as 'Strong' | 'Medium' | 'Weak',
      protectionPeriodEnd: '2026-08-30',
      lastFollowUpDate: '2026-07-15',
      status: 'CollisionWarning',
      hospitalApproval: '已过院会',
      budgetStatus: '已批复财政拨款',
      cooperationMode: '设备直销',
      supportRequested: '需要厂家工程师协助科室测试标本两周',
      keyContacts: '张主任 (科室负责人) - 关系紧密',
      warnMsg: '⚠️ 跨省报备冲突：贵州省代报备了云南辖区商机！需由云南省代大区经理联签授权。'
    },
    {
      id: 'opp_2',
      agentName: '广州华鑫科技-广东代理商',
      hospitalName: '中山大学附属第一医院',
      department: '检验科大楼',
      equipmentModel: 'CS-5100',
      budget: 900000,
      expectedDate: '2026-10-10',
      biddingCompany: '广州华鑫科技',
      competitors: 'Stago, Werfen',
      relationStrength: 'Medium' as 'Strong' | 'Medium' | 'Weak',
      protectionPeriodEnd: '2026-07-16', // Expired
      lastFollowUpDate: '2026-07-10',
      status: 'ExpiredProtection',
      hospitalApproval: '科室意向呈报中',
      budgetStatus: '科室自筹/待批',
      cooperationMode: '试剂采购年限绑定',
      supportRequested: '需要华南大区经理级专家站台宣讲',
      keyContacts: '朱院长 - 正在建立互信',
      warnMsg: '⚠️ 商机保护期于 2026-07-16 届满！跟进已冻结，请提交保护延期申请。'
    },
    {
      id: 'opp_3',
      agentName: '四川宏瑞泰健康科技有限公司',
      hospitalName: '四川大学华西医院',
      department: '体检中心检验科',
      equipmentModel: 'UC-3500',
      budget: 480000,
      expectedDate: '2026-08-20',
      biddingCompany: '四川宏瑞泰',
      competitors: 'Roche, Urit',
      relationStrength: 'Strong' as 'Strong' | 'Medium' | 'Weak',
      protectionPeriodEnd: '2026-09-30',
      lastFollowUpDate: '2026-06-25', // Over 15 days ago (Base: 2026-07-17)
      status: 'FollowUpOverdue',
      hospitalApproval: '招标公示中',
      budgetStatus: '财政资金已就位',
      cooperationMode: '设备直销',
      supportRequested: '要求提供特殊尿液形态图谱中文对比讲解课件',
      keyContacts: '李主管 - 连续跟进4年关系深厚',
      warnMsg: '🔴 预警：已连续 22 天未提交跟进汇报(超过15天周限)！独占权可能被释放。'
    },
    {
      id: 'opp_4',
      agentName: '湖南楚天联众医疗设备',
      hospitalName: '中南大学湘雅医院',
      department: '临检科急诊室',
      equipmentModel: 'HISCL-5000',
      budget: 1600000,
      expectedDate: '2026-11-05',
      biddingCompany: '湖南楚天联众',
      competitors: 'Abbott, Roche',
      relationStrength: 'Strong' as 'Strong' | 'Medium' | 'Weak',
      protectionPeriodEnd: '2026-12-31',
      lastFollowUpDate: '2026-07-16',
      status: 'Approved',
      hospitalApproval: '已过院会',
      budgetStatus: '资金自筹',
      cooperationMode: '直销+配套试剂',
      supportRequested: '厂家支持配套大型学术沙龙一次',
      keyContacts: '陈主任 - 信任感极强',
      warnMsg: ''
    }
  ]);

  // Pricing Approval flows
  const [priceApprovals, setPriceApprovals] = useState([
    {
      id: 'app_1',
      oppId: 'opp_4',
      agentName: '湖南楚天联众医疗设备',
      hospitalName: '中南大学湘雅医院',
      equipmentModel: 'HISCL-5000',
      guidancePrice: 1500000,
      requestedPrice: 850000,
      discountRatio: 0.56,
      reason: '由于湘雅急诊大型公开竞标，罗氏给出了极为激进的试剂投放绑定模式，为固守希森美康血球免疫占有率，请求以出厂特价85万元出货。',
      status: 'Pending',
      submitter: '省代账号-湖南楚天',
      warnings: ['申请价低于大区指导限制 (60%)', '底线阀值为 (55%)，建议强制追加3年试剂绑约。']
    },
    {
      id: 'app_2',
      oppId: 'opp_3',
      agentName: '四川宏瑞泰健康科技有限公司',
      hospitalName: '四川大学华西医院',
      equipmentModel: 'UC-3500',
      guidancePrice: 450000,
      requestedPrice: 280000,
      discountRatio: 0.62,
      reason: '华西多院区尿液流水线采购谈判，竞品价格压力极高，需要大区与国代协同支持。',
      status: 'Approved',
      submitter: '省代账号-四川宏瑞泰',
      warnings: ['系统提示：该型号在西南区已有出货出厂价保护承诺。']
    }
  ]);

  useEffect(() => {
    fetchStats();
    
    // Fetch settings to identify current selected industry
    fetch('/api/settings')
      .then(r => r.json())
      .then(data => {
        if (data && data.currentIndustry) {
          setCurrentIndustry(data.currentIndustry);
        }
      })
      .catch(err => console.error('Failed to load current industry preset on dashboard:', err));

    trackEvent('view_dashboard', 'navigation', '查看仪表盘看板', 'Dashboard');
  }, []);

  // --- Sysmex Agency Interactive Actions ---
  const handleApprovePrice = (appId: string) => {
    setPriceApprovals(prev => prev.map(a => a.id === appId ? { ...a, status: 'Approved' } : a));
    trackEvent('approve_price', 'interaction', `批准特价申请 ${appId}`, 'Dashboard');
  };

  const handleRejectPrice = (appId: string) => {
    setPriceApprovals(prev => prev.map(a => a.id === appId ? { ...a, status: 'Rejected' } : a));
    trackEvent('reject_price', 'interaction', `拒绝特价申请 ${appId}`, 'Dashboard');
  };

  const handleAuthorizeProvince = (oppId: string) => {
    setOpportunities(prev => prev.map(o => {
      if (o.id === oppId) {
        return { 
          ...o, 
          status: 'Approved', 
          warnMsg: '✅ 跨省辖区联签已过！该商机意向已成功审核授权并进入独占期。' 
        };
      }
      return o;
    }));
    trackEvent('authorize_province', 'interaction', `跨省审核授权 ${oppId}`, 'Dashboard');
  };

  const handleRequestExtension = (oppId: string) => {
    setOpportunities(prev => prev.map(o => {
      if (o.id === oppId) {
        return { 
          ...o, 
          status: 'Approved', 
          protectionPeriodEnd: '2026-08-16', 
          warnMsg: '✅ 保护延期申请已通过！保护期成功顺延30天。' 
        };
      }
      return o;
    }));
    trackEvent('request_extension', 'interaction', `申请延期保护 ${oppId}`, 'Dashboard');
  };

  const handleToggleWatch = (oppId: string) => {
    setWatchlist(prev => 
      prev.includes(oppId) ? prev.filter(id => id !== oppId) : [...prev, oppId]
    );
    trackEvent('toggle_watchlist', 'interaction', `关注/取消关注项目 ${oppId}`, 'Dashboard');
  };

  const handleAddFollowUp = (oppId: string, text: string, strength: 'Strong' | 'Medium' | 'Weak') => {
    setOpportunities(prev => prev.map(o => {
      if (o.id === oppId) {
        return { 
          ...o, 
          lastFollowUpDate: '2026-07-17', // Today (Base date)
          relationStrength: strength,
          status: o.status === 'FollowUpOverdue' ? 'Approved' : o.status,
          warnMsg: o.status === 'FollowUpOverdue' ? '' : o.warnMsg
        };
      }
      return o;
    }));
    setNewFollowUpModalOpen(false);
    setFollowUpLogText('');
    trackEvent('add_followup', 'interaction', `添加商机跟进记录 ${oppId}`, 'Dashboard');
  };

  const handleCreateOpportunity = () => {
    if (!formHospital.trim() || !formDept.trim()) return;
    
    const id = `opp_${Date.now()}`;
    const isYunnan = formHospital.includes('云南') || formHospital.includes('昆明');
    const isGuizhouAgent = formAgent.includes('贵州');
    const hasCollision = isYunnan && isGuizhouAgent;

    const newOpp = {
      id,
      agentName: formAgent,
      hospitalName: formHospital,
      department: formDept,
      equipmentModel: formModel,
      budget: Number(formBudget),
      expectedDate: '2026-11-20',
      biddingCompany: formAgent.substring(0, 8),
      competitors: formCompetitors,
      relationStrength: relationStrengthInput,
      protectionPeriodEnd: '2026-10-17',
      lastFollowUpDate: '2026-07-17',
      status: hasCollision ? 'CollisionWarning' : 'Approved',
      hospitalApproval: '科室意向立项中',
      budgetStatus: '待财政批复',
      cooperationMode: '设备直销',
      supportRequested: '请求总部产品经理协同拜访',
      keyContacts: formRelations,
      warnMsg: hasCollision 
        ? '⚠️ 跨省报备冲突：贵州省代报备了云南辖区商机！需由云南省代大区经理联签授权。' 
        : '✅ 报备检测通过：项目无报备撞单重叠，独占权保护已锁存。'
    };

    setOpportunities(prev => [newOpp, ...prev]);
    setNewOppModalOpen(false);
    
    // Clear form
    setFormHospital('');
    setFormDept('');
    setFormBudget('1200000');
    setFormCompetitors('Beckman Coulter');
    setFormRelations('陈主任 - 关系稳定');

    trackEvent('create_opportunity', 'interaction', `报备新商机 ${formHospital}`, 'Dashboard');
  };

  const fetchStats = async () => {
    try {
      setLoading(true);
      const resStats = await fetch('/api/dashboard/stats');
      const dataStats = await resStats.json();
      setStats(dataStats);

      const resContracts = await fetch('/api/contracts');
      const dataContracts = await resContracts.json();
      setAllContracts(dataContracts);
      // Keep top 5 latest
      setRecentContracts(dataContracts.slice(0, 5));

      const resMilestones = await fetch('/api/milestones');
      const dataMilestones = await resMilestones.json();
      setAllMilestones(dataMilestones);

      const resMerchants = await fetch('/api/merchants');
      const dataMerchants = await resMerchants.json();
      setAllMerchants(dataMerchants);
    } catch (e) {
      console.error('Failed to load dashboard metrics:', e);
    } finally {
      setLoading(false);
    }
  };

  // Format currency helpers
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

    const absNum = Math.abs(num);
    const sign = num < 0 ? '-' : '';

    if (absNum >= 10000) { // 1万
      return `${sign}${symbol}${Math.round(absNum / 10000)}万`;
    } else {
      const formatted = new Intl.NumberFormat('zh-CN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(Math.round(absNum));
      return `${sign}${symbol}${formatted}`;
    }
  };

  if (loading || !stats) {
    return (
      <div id="loading-spinner" className="flex items-center justify-center h-full grow bg-gray-50 dark:bg-[#121215]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">正在拼命加载智能看板数据...</span>
        </div>
      </div>
    );
  }

  // Filter overdue based on search
  const filteredOverdue = stats.overdueMilestones.filter(m => 
    matchFields([m.name, m.contractName, m.contractNumber], searchQuery)
  );

  // Filter upcoming based on search
  const filteredUpcoming = (stats.upcomingMilestones || []).filter(m => 
    matchFields([m.name, m.contractName, m.contractNumber], searchQuery)
  );

  // Reference date: 2026-07-17
  const baseDateStr = '2026-07-17';

  // Helper exchange rate
  const getExchangeRate = (currency: string = 'CNY') => {
    switch (currency.toUpperCase()) {
      case 'USD': return 7.0;
      case 'EUR': return 7.6;
      case 'JPY': return 0.045;
      case 'KRW': return 0.0053;
      default: return 1.0;
    }
  };

  // 1. This week pending collections (本周待收款计划)
  // 2026-07-17 is Friday. This week's window is 2026-07-13 (Monday) to 2026-07-19 (Sunday).
  const startThisWeek = '2026-07-13';
  const endThisWeek = '2026-07-19';
  const thisWeekMilestones = allMilestones.filter(m => {
    return m.expectedDate >= startThisWeek && 
           m.expectedDate <= endThisWeek && 
           !m.isDeleted && 
           m.status !== MilestoneStatus.COMPLETED &&
           m.status !== MilestoneStatus.TOLERATED;
  });

  // 2. This month pending collections (本月待收款计划)
  // This month is July 2026: 2026-07-01 to 2026-07-31
  const thisMonthMilestones = allMilestones.filter(m => {
    return m.expectedDate.startsWith('2026-07') && 
           !m.isDeleted && 
           m.status !== MilestoneStatus.COMPLETED &&
           m.status !== MilestoneStatus.TOLERATED;
  });

  // 3. Overdue milestones (逾期合同提醒)
  // expectedDate is strictly before 2026-07-17
  const overdueMilestones = allMilestones.filter(m => {
    return m.expectedDate < '2026-07-17' && 
           !m.isDeleted && 
           m.status !== MilestoneStatus.COMPLETED &&
           m.status !== MilestoneStatus.TOLERATED;
  });

  // Calculate total amounts in CNY for this week and this month
  const thisWeekTotalCNY = thisWeekMilestones.reduce((sum, m) => {
    const con = allContracts.find(c => c.id === m.contractId);
    return sum + (m.expectedAmount - m.receivedAmount) * getExchangeRate(con?.currency);
  }, 0);

  const thisMonthTotalCNY = thisMonthMilestones.reduce((sum, m) => {
    const con = allContracts.find(c => c.id === m.contractId);
    return sum + (m.expectedAmount - m.receivedAmount) * getExchangeRate(con?.currency);
  }, 0);

  // This week detailed summary
  const thisWeekSummaryDetails = (() => {
    if (thisWeekMilestones.length === 0) return { count: 0, contractsCount: 0, maxAmount: 0, maxNodeName: '', maxNodeCurrency: 'CNY' };
    let maxAmount = 0;
    let maxNodeName = '';
    let maxNodeCurrency = 'CNY';
    const contractsSet = new Set<string>();
    
    thisWeekMilestones.forEach(m => {
      const con = allContracts.find(c => c.id === m.contractId);
      const remaining = m.expectedAmount - m.receivedAmount;
      const rate = getExchangeRate(con?.currency);
      const valCNY = remaining * rate;
      if (valCNY > maxAmount) {
        maxAmount = valCNY;
        maxNodeName = m.name;
        maxNodeCurrency = con?.currency || 'CNY';
      }
      if (m.contractId) {
        contractsSet.add(m.contractId);
      }
    });

    return {
      count: thisWeekMilestones.length,
      contractsCount: contractsSet.size,
      maxAmount: maxAmount,
      maxNodeName: maxNodeName,
      maxNodeCurrency: maxNodeCurrency
    };
  })();

  // This month detailed summary
  const thisMonthSummaryDetails = (() => {
    if (thisMonthMilestones.length === 0) return { count: 0, contractsCount: 0, maxAmount: 0, maxNodeName: '', maxNodeCurrency: 'CNY' };
    let maxAmount = 0;
    let maxNodeName = '';
    let maxNodeCurrency = 'CNY';
    const contractsSet = new Set<string>();
    
    thisMonthMilestones.forEach(m => {
      const con = allContracts.find(c => c.id === m.contractId);
      const remaining = m.expectedAmount - m.receivedAmount;
      const rate = getExchangeRate(con?.currency);
      const valCNY = remaining * rate;
      if (valCNY > maxAmount) {
        maxAmount = valCNY;
        maxNodeName = m.name;
        maxNodeCurrency = con?.currency || 'CNY';
      }
      if (m.contractId) {
        contractsSet.add(m.contractId);
      }
    });

    return {
      count: thisMonthMilestones.length,
      contractsCount: contractsSet.size,
      maxAmount: maxAmount,
      maxNodeName: maxNodeName,
      maxNodeCurrency: maxNodeCurrency
    };
  })();

  // Overdue milestones detailed summary (已超期未清结)
  const overdueTotalCNY = overdueMilestones.reduce((sum, m) => {
    const con = allContracts.find(c => c.id === m.contractId);
    return sum + (m.expectedAmount - m.receivedAmount) * getExchangeRate(con?.currency);
  }, 0);

  const overdueSummaryDetails = (() => {
    if (overdueMilestones.length === 0) {
      return { 
        count: 0, 
        contractsCount: 0, 
        maxAmount: 0, 
        maxNodeName: '', 
        maxNodeCurrency: 'CNY',
        longestOverdueDays: 0,
        longestOverdueNodeName: ''
      };
    }
    let maxAmount = 0;
    let maxNodeName = '';
    let maxNodeCurrency = 'CNY';
    let longestOverdueDays = 0;
    let longestOverdueNodeName = '';
    const contractsSet = new Set<string>();
    
    overdueMilestones.forEach(m => {
      const con = allContracts.find(c => c.id === m.contractId);
      const remaining = m.expectedAmount - m.receivedAmount;
      const rate = getExchangeRate(con?.currency);
      const valCNY = remaining * rate;
      if (valCNY > maxAmount) {
        maxAmount = valCNY;
        maxNodeName = m.name;
        maxNodeCurrency = con?.currency || 'CNY';
      }
      if (m.contractId) {
        contractsSet.add(m.contractId);
      }

      // Overdue days calculation
      const d1 = new Date(m.expectedDate);
      const d2 = new Date(baseDateStr);
      const diffTime = d2.getTime() - d1.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const days = diffDays > 0 ? diffDays : 0;
      if (days > longestOverdueDays) {
        longestOverdueDays = days;
        longestOverdueNodeName = m.name;
      }
    });

    return {
      count: overdueMilestones.length,
      contractsCount: contractsSet.size,
      maxAmount,
      maxNodeName,
      maxNodeCurrency,
      longestOverdueDays,
      longestOverdueNodeName
    };
  })();

  // 3. This month signed contract total amount (当月新签合同金额)
  const getThisMonthSigned = () => {
    let totalCNY = 0;
    let count = 0;
    allContracts.forEach(c => {
      if (c.signDate.startsWith('2026-07') && !c.isDeleted) {
        totalCNY += c.amount * getExchangeRate(c.currency);
        count++;
      }
    });
    return { amount: totalCNY, count };
  };
  const thisMonthSigned = getThisMonthSigned();

  // 4. This month collected total amount (当月回款金额)
  const getThisMonthCollected = () => {
    let totalCNY = 0;
    let count = 0;
    allMilestones.forEach(m => {
      if (m.actualReceiveDate && m.actualReceiveDate.startsWith('2026-07') && !m.isDeleted) {
        const con = allContracts.find(c => c.id === m.contractId);
        const rate = getExchangeRate(con?.currency);
        totalCNY += m.receivedAmount * rate;
        count++;
      }
    });
    return { amount: totalCNY, count };
  };
  const thisMonthCollected = getThisMonthCollected();

  // Calculate collection rates dynamically
  const ratesData = (() => {
    let total2026Expected = 0;
    let total2026Received = 0;

    // Quarters
    let qExpected = [0, 0, 0, 0]; // Q1, Q2, Q3, Q4
    let qReceived = [0, 0, 0, 0];

    allMilestones.forEach(m => {
      if (m.isDeleted) return;
      const contract = allContracts.find(c => c.id === m.contractId);
      const rate = getExchangeRate(contract?.currency);
      const expectedInCNY = m.expectedAmount * rate;
      const receivedInCNY = m.receivedAmount * rate;

      if (m.expectedDate.startsWith('2026')) {
        total2026Expected += expectedInCNY;
        total2026Received += receivedInCNY;

        const monthStr = m.expectedDate.substring(5, 7);
        const monthNum = parseInt(monthStr, 10);
        if (monthNum >= 1 && monthNum <= 3) {
          qExpected[0] += expectedInCNY;
          qReceived[0] += receivedInCNY;
        } else if (monthNum >= 4 && monthNum <= 6) {
          qExpected[1] += expectedInCNY;
          qReceived[1] += receivedInCNY;
        } else if (monthNum >= 7 && monthNum <= 9) {
          qExpected[2] += expectedInCNY;
          qReceived[2] += receivedInCNY;
        } else if (monthNum >= 10 && monthNum <= 12) {
          qExpected[3] += expectedInCNY;
          qReceived[3] += receivedInCNY;
        }
      }
    });

    const annualRate = total2026Expected > 0 ? (total2026Received / total2026Expected) * 100 : 0;
    const qRates = qExpected.map((exp, idx) => {
      const rec = qReceived[idx];
      return {
        label: `Q${idx + 1} 季度`,
        expected: exp,
        received: rec,
        rate: exp > 0 ? Math.round((rec / exp) * 100) : 0
      };
    });

    return {
      annualExpected: total2026Expected,
      annualReceived: total2026Received,
      annualRate: Math.round(annualRate),
      quarters: qRates
    };
  })();

  const COLORS = ['#3370FF', '#00B42A', '#F7BA1E', '#F53F3F'];

  // --- Sysmex Medical Channel Agency Dashboard Rendering ---
  const renderMedicalAgentDashboard = () => {
    const activeWatchlistOpps = opportunities.filter(o => watchlist.includes(o.id));
    const pendingApprovalsCount = priceApprovals.filter(a => a.status === 'Pending').length;
    const collisionCount = opportunities.filter(o => o.status === 'CollisionWarning').length;
    const redAlertsCount = opportunities.filter(o => o.status === 'FollowUpOverdue').length;

    // Chart data: Quarterly tasks (target vs actual in thousand CNY)
    const quarterlyChartData = [
      { name: 'Q1 季度', '任务指标(万)': 1000, '实际装机(万)': 950 },
      { name: 'Q2 季度', '任务指标(万)': 1500, '实际装机(万)': 1230 },
      { name: 'Q3 季度', '任务指标(万)': 1500, '实际装机(万)': 675 },
      { name: 'Q4 季度', '任务指标(万)': 1000, '实际装机(万)': 0 }
    ];

    return (
      <div id="medical-agent-dashboard" className="flex-1 overflow-y-auto p-8 bg-gray-50 dark:bg-[#121215] space-y-8 select-none">
        
        {/* Top Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl shadow-md text-white">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs bg-emerald-500/30 px-2.5 py-1 rounded-full font-mono font-bold tracking-wider text-emerald-100 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                SYS-PROTECTION ACTIVE
              </span>
              <span className="text-xs bg-white/10 px-2.5 py-1 rounded-full font-bold">
                日本【希森美康 Sysmex】专属国代系统
              </span>
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight mt-1">
              广州华鑫科技 · 渠道商机报备与分销控制中心
            </h1>
            <p className="text-xs text-emerald-100/90 leading-relaxed">
              核心经营：全国50+省份核心代理商管理、项目排备独占期锁定、跨省撞单 collision 审核、总经理出厂指导底价特批、及15天周报强制催跟机制。
            </p>
          </div>

          <div className="flex gap-4 shrink-0 bg-white/10 p-4 rounded-2xl border border-white/10 text-center font-bold">
            <div className="px-3 border-r border-white/10">
              <span className="text-[10px] text-emerald-100 block">全国总省代</span>
              <span className="text-xl font-mono">54 家</span>
            </div>
            <div className="px-3 border-r border-white/10">
              <span className="text-[10px] text-emerald-100 block">二级渠道商</span>
              <span className="text-xl font-mono">1,240+</span>
            </div>
            <div className="px-3">
              <span className="text-[10px] text-emerald-100 block">追踪中商机</span>
              <span className="text-xl font-mono">{opportunities.length} 个</span>
            </div>
          </div>
        </div>

        {/* Dynamic Navigation Subtabs */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-[#2E2E35] pb-px">
          <div className="flex gap-1">
            <button
              onClick={() => setActiveAgentTab('overview')}
              className={`px-5 py-3 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
                activeAgentTab === 'overview'
                  ? 'border-brand-primary text-brand-primary'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Layers size={14} />
              KPI 任务大盘与预警
            </button>
            <button
              onClick={() => setActiveAgentTab('opportunities')}
              className={`px-5 py-3 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
                activeAgentTab === 'opportunities'
                  ? 'border-brand-primary text-brand-primary'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Search size={14} />
              渠道商机跟进 (防撞单)
              {collisionCount > 0 && (
                <span className="bg-amber-500 text-white text-[9px] px-1.5 py-0.5 rounded-full animate-bounce">
                  {collisionCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveAgentTab('products')}
              className={`px-5 py-3 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
                activeAgentTab === 'products'
                  ? 'border-brand-primary text-brand-primary'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Activity size={14} />
              希森美康产品库
            </button>
            <button
              onClick={() => setActiveAgentTab('approvals')}
              className={`px-5 py-3 text-xs font-bold border-b-2 transition cursor-pointer flex items-center gap-2 ${
                activeAgentTab === 'approvals'
                  ? 'border-brand-primary text-brand-primary'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              <Award size={14} />
              特价审批与跨省授权
              {pendingApprovalsCount > 0 && (
                <span className="bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded-full">
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
          </div>

          <div className="text-[11px] text-gray-400 font-mono font-bold bg-white dark:bg-[#1C1C21] px-3 py-1.5 rounded-xl border border-gray-150/60 dark:border-[#2E2E35]">
            模拟身份: 广州华鑫科技 · 总经理 
          </div>
        </div>

        {/* 1. Overview Tab content */}
        {activeAgentTab === 'overview' && (
          <div className="space-y-8 animate-fadeIn">
            
            {/* Top Cards KPI */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              
              {/* Annual Quota Card */}
              <div className="p-6 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-400">年度销售出货指标</span>
                  <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 dark:bg-blue-500/20">
                    <TrendingUp size={16} />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
                    5,000万 <span className="text-xs text-gray-400">CNY</span>
                  </h3>
                  <div className="flex justify-between items-center text-[10px] text-gray-500 mt-2">
                    <span>已装机发货: 3,420万</span>
                    <span className="font-bold text-blue-500">68.4%</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
                    <div className="bg-blue-500 h-full rounded-full transition-all duration-500" style={{ width: '68.4%' }} />
                  </div>
                </div>
              </div>

              {/* Monthly installations */}
              <div className="p-6 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-400">月度装机 KPI (设备台数)</span>
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20">
                    <Activity size={16} />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
                    14 / 20 <span className="text-xs text-gray-400">台</span>
                  </h3>
                  <div className="flex justify-between items-center text-[10px] text-gray-500 mt-2">
                    <span>在途运输: 4台 | 待调试: 2台</span>
                    <span className="font-bold text-emerald-500">70.0%</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: '70%' }} />
                  </div>
                </div>
              </div>

              {/* Opportunity coverage ratio */}
              <div className="p-6 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-400">有效商机覆盖比率</span>
                  <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500 dark:bg-purple-500/20">
                    <Layers size={16} />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
                    8,240万 <span className="text-xs text-gray-400">CNY</span>
                  </h3>
                  <div className="flex justify-between items-center text-[10px] text-gray-500 mt-2">
                    <span>意向目标覆盖率: 164.8%</span>
                    <span className="font-bold text-purple-500">72% 漏斗转化</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
                    <div className="bg-purple-500 h-full rounded-full transition-all duration-500" style={{ width: '72%' }} />
                  </div>
                </div>
              </div>

              {/* Warning Count Card */}
              <div className="p-6 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-400">红牌逾期 / 跨区撞单预警</span>
                  <div className="p-2 rounded-xl bg-red-500/10 text-red-500 dark:bg-red-500/20 animate-pulse">
                    <AlertTriangle size={16} />
                  </div>
                </div>
                <div>
                  <h3 className="text-2xl font-bold font-mono text-red-600 dark:text-red-400">
                    {redAlertsCount + collisionCount} <span className="text-xs text-gray-400">起待处理</span>
                  </h3>
                  <div className="flex justify-between items-center text-[10px] text-gray-500 mt-2">
                    <span>撞单冲突: {collisionCount} 笔 | 跟进逾期: {redAlertsCount} 笔</span>
                    <span className="font-bold text-red-500">红色高危</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full mt-1.5">
                    <div className="bg-red-500 h-full rounded-full" style={{ width: '100%' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Middle Section: Chart and Emergency Watchlist & Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Quarterly Quotas Chart */}
              <div className="lg:col-span-2 p-6 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl shadow-2xs space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-gray-800 dark:text-white">📊 2026年度 希森美康任务指标对比大盘</h2>
                  <p className="text-[10px] text-gray-400">统计全国50+省份代理商本年度分季度任务指标完成度(实际发货装机额 VS 指标 quota)</p>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={quarterlyChartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} tickLine={false} />
                      <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="任务指标(万)" fill="#E5E7EB" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="实际装机(万)" fill="#00B42A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Emergency Alert & Watchlist Panel */}
              <div className="p-6 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-[#2E2E35]">
                  <div className="flex items-center gap-1.5">
                    <Bell size={15} className="text-red-500 animate-bounce" />
                    <h2 className="text-sm font-bold text-gray-800 dark:text-white">🔔 总经理重点关注及催跟看板</h2>
                  </div>
                  <span className="text-[9px] bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400 px-2 py-0.5 rounded-full font-bold">
                    15天强监管
                  </span>
                </div>

                <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                  {opportunities.filter(o => o.status !== 'Approved' || watchlist.includes(o.id)).map(opp => {
                    const isWatch = watchlist.includes(opp.id);
                    return (
                      <div key={opp.id} className="p-3 bg-gray-50/50 dark:bg-[#232329]/40 border border-gray-100 dark:border-[#2E2E35] rounded-xl space-y-2 hover:border-gray-200 transition">
                        <div className="flex items-start justify-between gap-1">
                          <div>
                            <span className="text-[10px] text-gray-400 block font-mono font-bold">{opp.agentName}</span>
                            <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{opp.hospitalName}</span>
                          </div>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            opp.status === 'CollisionWarning' 
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400' 
                              : opp.status === 'FollowUpOverdue'
                              ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400 animate-pulse'
                              : opp.status === 'ExpiredProtection'
                              ? 'bg-gray-150 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                          }`}>
                            {opp.status === 'CollisionWarning' ? '跨省撞单冲突' : opp.status === 'FollowUpOverdue' ? '红色未跟进' : opp.status === 'ExpiredProtection' ? '独占锁过期' : '已保护独占'}
                          </span>
                        </div>

                        {opp.warnMsg && (
                          <p className="text-[10px] text-red-500 dark:text-red-400 bg-red-500/5 p-2 rounded-lg leading-normal font-bold">
                            {opp.warnMsg}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-1 text-[10px] text-gray-500">
                          <span>上次跟进: <strong className="font-mono">{opp.lastFollowUpDate}</strong></span>
                          
                          <div className="flex gap-2">
                            {opp.status === 'CollisionWarning' && (
                              <button
                                onClick={() => setActiveAgentTab('approvals')}
                                className="text-blue-500 font-bold hover:underline"
                              >
                                跨省联签
                              </button>
                            )}
                            {opp.status === 'ExpiredProtection' && (
                              <button
                                onClick={() => handleRequestExtension(opp.id)}
                                className="text-emerald-500 font-bold hover:underline"
                              >
                                顺延30天
                              </button>
                            )}
                            {opp.status === 'FollowUpOverdue' && (
                              <button
                                onClick={() => {
                                  setSelectedOppId(opp.id);
                                  setNewFollowUpModalOpen(true);
                                }}
                                className="text-red-500 font-bold hover:underline"
                              >
                                提报周报补录
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. Opportunities Tab content */}
        {activeAgentTab === 'opportunities' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-gray-800 dark:text-white">🔍 省级代理商商机独占报备名录</h2>
                <p className="text-xs text-gray-400 mt-0.5">希森美康严格执行一项目一授权保护期规则，防止渠道间恶意倾销与自相撞单。</p>
              </div>

              <button
                onClick={() => setNewOppModalOpen(true)}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition flex items-center gap-1.5 self-start cursor-pointer shadow-sm"
              >
                <PlusCircle size={15} />
                录入新商机/意向报备
              </button>
            </div>

            {/* Opportunities List Container */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {opportunities.map(opp => {
                const isWatch = watchlist.includes(opp.id);
                return (
                  <div key={opp.id} className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-6 space-y-4 hover:shadow-xs transition flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 px-2 py-0.5 rounded font-mono font-bold">
                              {opp.agentName}
                            </span>
                            {isWatch && (
                              <span className="text-[9px] bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400 px-1.5 py-0.5 rounded font-bold">
                                领导已关注
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-gray-800 dark:text-white mt-1.5">
                            {opp.hospitalName} ({opp.department})
                          </h3>
                        </div>

                        <button
                          onClick={() => handleToggleWatch(opp.id)}
                          className={`p-2 rounded-xl border transition ${
                            isWatch 
                              ? 'bg-blue-500/10 border-blue-500/30 text-blue-500' 
                              : 'border-gray-200 text-gray-400 hover:text-gray-600 dark:border-gray-700'
                          }`}
                          title={isWatch ? '取消关注' : '关注该核心项目'}
                        >
                          <Sparkles size={14} />
                        </button>
                      </div>

                      {opp.warnMsg && (
                        <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-2xl text-[11px] text-red-500 dark:text-red-400 font-bold leading-normal">
                          {opp.warnMsg}
                        </div>
                      )}

                      {/* Detail Parameters */}
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] bg-gray-50/50 dark:bg-[#232329]/30 p-4 rounded-2xl border border-gray-100 dark:border-[#2E2E35]">
                        <div>
                          <span className="text-gray-400 block">报备出货型号</span>
                          <strong className="text-gray-700 dark:text-gray-200 font-mono text-xs">{opp.equipmentModel}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block">预计设备预算</span>
                          <strong className="text-emerald-600 dark:text-emerald-400 font-mono text-xs">¥{formatAmount(opp.budget)}</strong>
                        </div>
                        <div>
                          <span className="text-gray-400 block">医院立项状态</span>
                          <span className="text-gray-700 dark:text-gray-200 font-bold">{opp.hospitalApproval}</span>
                        </div>
                        <div>
                          <span className="text-gray-400 block">财政拨款批复</span>
                          <span className="text-gray-700 dark:text-gray-200 font-bold">{opp.budgetStatus}</span>
                        </div>
                        <div className="col-span-2 pt-1.5 border-t border-dashed border-gray-200 dark:border-[#2E2E35] mt-1">
                          <span className="text-gray-400 block">核心人脉关系与反馈</span>
                          <span className="text-gray-700 dark:text-gray-200 font-bold text-[10px]">{opp.keyContacts}</span>
                        </div>
                        <div className="col-span-2 mt-1">
                          <span className="text-gray-400 block">配合申请厂家支持</span>
                          <span className="text-gray-700 dark:text-gray-200 text-[10px]">{opp.supportRequested}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-dashed border-gray-100 dark:border-[#2E2E35] flex items-center justify-between text-[11px] text-gray-500 mt-4">
                      <div className="flex flex-col gap-0.5">
                        <span>独占期截至: <strong className="font-mono text-gray-700 dark:text-gray-300">{opp.protectionPeriodEnd}</strong></span>
                        <span>上次周报汇报: <strong className="font-mono text-gray-700 dark:text-gray-300">{opp.lastFollowUpDate}</strong></span>
                      </div>

                      <div className="flex gap-2">
                        {opp.status === 'CollisionWarning' && (
                          <button
                            onClick={() => setActiveAgentTab('approvals')}
                            className="px-3 py-1.5 bg-amber-500 text-white rounded-lg font-bold text-[10px] hover:bg-amber-600 transition"
                          >
                            解决跨区撞单
                          </button>
                        )}
                        {opp.status === 'ExpiredProtection' && (
                          <button
                            onClick={() => handleRequestExtension(opp.id)}
                            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-bold text-[10px] hover:bg-blue-700 transition"
                          >
                            延长保护期
                          </button>
                        )}
                        {opp.status !== 'CollisionWarning' && opp.status !== 'ExpiredProtection' && (
                          <button
                            onClick={() => {
                              setSelectedOppId(opp.id);
                              setRelationStrengthInput(opp.relationStrength);
                              setNewFollowUpModalOpen(true);
                            }}
                            className="px-3 py-1.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg font-bold text-[10px] hover:bg-gray-200 transition border border-gray-200 dark:border-gray-700"
                          >
                            新增跟进周报
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Products Tab content */}
        {activeAgentTab === 'products' && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h2 className="text-sm font-bold text-gray-800 dark:text-white">📦 Sysmex 检验检测设备国家出厂指导价名录 (厂家维护)</h2>
              <p className="text-xs text-gray-400 mt-0.5">日本本部及国代华鑫科技统一定价，特价折让不得低于出厂下限红线，否则无法发货，且针对高端型号执行省份独占保护。</p>
            </div>

            <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl overflow-hidden shadow-2xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/50 dark:bg-[#232329]/40 border-b border-gray-100 dark:border-[#2E2E35] text-xs text-gray-400 font-bold">
                    <th className="p-4 pl-6">出货型号</th>
                    <th className="p-4">系统分类</th>
                    <th className="p-4">设备正式名称</th>
                    <th className="p-4 text-right">出厂指导价 (CNY)</th>
                    <th className="p-4 text-center">总经理限价指导折让</th>
                    <th className="p-4 text-center">大区出货保护政策</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#2E2E35] text-xs">
                  {productsList.map(prod => (
                    <tr key={prod.id} className="hover:bg-gray-50/20 dark:hover:bg-[#1F1F24]/30 text-gray-700 dark:text-gray-300">
                      <td className="p-4 pl-6 font-mono font-bold text-gray-900 dark:text-white">{prod.model}</td>
                      <td className="p-4">{prod.category}</td>
                      <td className="p-4 font-bold">{prod.name}</td>
                      <td className="p-4 text-right font-mono font-bold">¥{prod.guidancePrice.toLocaleString()}</td>
                      <td className="p-4 text-center font-mono font-bold text-red-500">{(prod.minDiscount * 10).toFixed(1)} 折以下需特批</td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-1 rounded font-bold text-[10px] ${
                          prod.regionalProtection 
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400' 
                            : 'bg-gray-100 text-gray-500 dark:bg-gray-800'
                        }`}>
                          {prod.regionalProtection ? '省区出货型号双向保护' : '常规通用出货'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl flex items-start gap-3">
              <Sparkles className="text-blue-500 shrink-0 mt-0.5" size={16} />
              <div className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                <strong>💡 华鑫国代品牌保护提醒：</strong>
                对于首发装机的血细胞分析流水线等超大型三甲科室项目，平台拥有出厂底线(如6.5折)的防漏网机制。特批审批申请由省大区经理提出，提交给总经理账号进行特批批准，避免渠道间价格战恶性循环。
              </div>
            </div>
          </div>
        )}

        {/* 4. Approvals Tab content */}
        {activeAgentTab === 'approvals' && (
          <div className="space-y-8 animate-fadeIn">
            
            {/* Part A: Special discount pricing approvals */}
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-bold text-gray-800 dark:text-white">⚖️ 广州华鑫科技 · 总经理特价折让审批流 (Sysmex Pricings)</h2>
                <p className="text-xs text-gray-400 mt-0.5">当省大区提报的设备销售价低于厂家限价底线时，系统自动锁定订货状态。须总经理特批后才能下达发货单。</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {priceApprovals.map(app => (
                  <div key={app.id} className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-6 space-y-4 hover:shadow-xs transition">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] text-gray-400 font-mono font-bold block">{app.agentName}</span>
                        <h3 className="text-sm font-bold text-gray-800 dark:text-white mt-1">
                          {app.hospitalName} ({app.equipmentModel})
                        </h3>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                        app.status === 'Pending' 
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 animate-pulse'
                          : app.status === 'Approved'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                          : 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400'
                      }`}>
                        {app.status === 'Pending' ? '待总经理审批' : app.status === 'Approved' ? '特价已核准批复' : '申请已驳回'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-[10px] bg-gray-50/50 dark:bg-[#232329]/40 p-3 rounded-2xl border border-gray-100 dark:border-[#2E2E35]">
                      <div>
                        <span className="text-gray-400 block">标准指导出厂价</span>
                        <strong className="text-gray-700 dark:text-gray-300 font-mono text-xs">¥{app.guidancePrice.toLocaleString()}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400 block">代理申报特出价</span>
                        <strong className="text-red-500 font-mono text-xs">¥{app.requestedPrice.toLocaleString()}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400 block">申请折扣比例</span>
                        <strong className="text-red-600 font-mono text-xs">{(app.discountRatio * 10).toFixed(1)} 折</strong>
                      </div>
                    </div>

                    <div className="text-[11px] bg-gray-50 dark:bg-[#1F1F24] p-3 rounded-xl border border-gray-150/60 dark:border-gray-700 leading-relaxed text-gray-600 dark:text-gray-300">
                      <strong>提报理由: </strong>{app.reason}
                    </div>

                    {app.warnings && app.warnings.length > 0 && (
                      <div className="space-y-1.5 p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl">
                        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 block">⚠️ 智能底限红线强提醒:</span>
                        {app.warnings.map((w, idx) => (
                          <p key={idx} className="text-[10px] text-gray-500 leading-tight">
                            • {w}
                          </p>
                        ))}
                      </div>
                    )}

                    {app.status === 'Pending' && (
                      <div className="flex gap-3 justify-end pt-2 border-t border-dashed border-gray-100 dark:border-[#2E2E35]">
                        <button
                          onClick={() => handleRejectPrice(app.id)}
                          className="px-4 py-1.5 border border-gray-200 dark:border-[#2E2E35] text-gray-700 dark:text-gray-300 rounded-lg text-xs font-bold hover:bg-gray-50 hover:text-red-500 dark:hover:bg-red-500/10 cursor-pointer"
                        >
                          驳回折扣
                        </button>
                        <button
                          onClick={() => handleApprovePrice(app.id)}
                          className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition cursor-pointer"
                        >
                          核准特价
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Part B: Cross-provincial authorization collision resolver */}
            <div className="space-y-4 pt-6 border-t border-gray-200 dark:border-[#2E2E35]">
              <div>
                <h2 className="text-sm font-bold text-gray-800 dark:text-white">🤝 跨省防撞单 (Collision Center) 大区联签授权</h2>
                <p className="text-xs text-gray-400 mt-0.5">当A省份代理提报了B省辖区内的医院招标商机时，系统执行自动挂起。只有经由B省所有代理负责人和辖区大区经理联签同意后，方可授予独占跟进保护期。</p>
              </div>

              <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-6">
                {opportunities.filter(o => o.status === 'CollisionWarning').length === 0 ? (
                  <div className="py-8 text-center text-gray-400 text-xs">
                    ✅ 暂无未处理的跨省商机报备冲突（撞单检测全部绿牌通过）
                  </div>
                ) : (
                  opportunities.filter(o => o.status === 'CollisionWarning').map(opp => (
                    <div key={opp.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 bg-amber-500/5 border border-amber-500/10 rounded-2xl">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400 px-1.5 py-0.5 rounded font-bold font-mono">
                            CROSS-PROVINCE COLLISION WARNING
                          </span>
                          <span className="text-xs text-gray-400 font-bold">
                            申报单位: {opp.agentName}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-gray-800 dark:text-white">
                          医院：{opp.hospitalName} ({opp.department}) · 配套设备: {opp.equipmentModel}
                        </h4>
                        <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                          {opp.warnMsg} (该云南医院商机，在云南当地归属于 {opp.biddingCompany} 核心经营区)
                        </p>
                      </div>

                      <button
                        onClick={() => handleAuthorizeProvince(opp.id)}
                        className="px-4 py-2 bg-amber-500 text-white font-bold rounded-xl text-xs hover:bg-amber-600 transition self-start md:self-auto cursor-pointer"
                      >
                        授权同意并联签盖章
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- MODAL DIALOG A: Report New Opportunity --- */}
        {newOppModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#1C1C21] border border-gray-200 dark:border-gray-800 rounded-3xl w-full max-w-lg p-6 space-y-4 animate-scaleUp">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#2E2E35]">
                <h3 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                  <PlusCircle className="text-emerald-500" size={16} />
                  渠道商机独占报备 (New Opportunity Register)
                </h3>
                <button
                  onClick={() => setNewOppModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-gray-400 block mb-1">报备代理商名称</label>
                    <select
                      value={formAgent}
                      onChange={(e) => setFormAgent(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-gray-50/50 dark:bg-black/20 text-gray-700 dark:text-gray-300"
                    >
                      <option value="贵州科达康医疗设备商贸 (贵州省代)">贵州科达康医疗设备商贸</option>
                      <option value="云南盟瑞医疗器械有限公司 (云南省代)">云南盟瑞医疗器械有限公司</option>
                      <option value="广州华鑫科技-广东代理商 (粤东分部)">广州华鑫科技-广东代理商</option>
                      <option value="四川宏瑞泰健康科技有限公司 (四川省代)">四川宏瑞泰健康科技有限公司</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-gray-400 block mb-1">配合发货产品型号</label>
                    <select
                      value={formModel}
                      onChange={(e) => setFormModel(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-gray-50/50 dark:bg-black/20 text-gray-700 dark:text-gray-300"
                    >
                      <option value="XN-3000">XN-3000 (血液分析流水线)</option>
                      <option value="CS-5100">CS-5100 (全自动凝血仪)</option>
                      <option value="UC-3500">UC-3500 (尿液形态分析仪)</option>
                      <option value="HISCL-5000">HISCL-5000 (化学发光免疫)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-gray-400 block mb-1">三甲医院/招标单位正式全称</label>
                  <input
                    type="text"
                    placeholder="输入医院及特定科室名称 (如：昆明医科大学第一附属医院)"
                    value={formHospital}
                    onChange={(e) => setFormHospital(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-gray-50/50 dark:bg-black/20 text-gray-700 dark:text-gray-300 font-bold focus:border-brand-primary"
                  />
                  <span className="text-[10px] text-gray-400 leading-normal block mt-1">
                    提示：如果申报单位选择“贵州省代”，而申报医院包含“云南/昆明”，系统在保存时将自动识别跨省跨区冲突并触发 Collision 警告挂起。
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-gray-400 block mb-1">具体关联科室名称</label>
                    <input
                      type="text"
                      placeholder="如：检验科急诊室"
                      value={formDept}
                      onChange={(e) => setFormDept(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-gray-50/50 dark:bg-black/20 text-gray-700 dark:text-gray-300"
                    />
                  </div>

                  <div>
                    <label className="text-gray-400 block mb-1">预估招标采购预算 (CNY)</label>
                    <input
                      type="number"
                      value={formBudget}
                      onChange={(e) => setFormBudget(e.target.value)}
                      className="w-full p-2.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-gray-50/50 dark:bg-black/20 text-gray-700 dark:text-gray-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-gray-400 block mb-1">关键人脉突破与关系人</label>
                  <input
                    type="text"
                    placeholder="例如：陈主任 - 目前关系稳定已推荐型号"
                    value={formRelations}
                    onChange={(e) => setFormRelations(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-gray-50/50 dark:bg-black/20 text-gray-700 dark:text-gray-300"
                  />
                </div>

                <div>
                  <label className="text-gray-400 block mb-1">主要竞品品牌及模式</label>
                  <input
                    type="text"
                    placeholder="如：贝克曼库尔特、迈瑞医疗（低价竞标模式）"
                    value={formCompetitors}
                    onChange={(e) => setFormCompetitors(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-gray-50/50 dark:bg-black/20 text-gray-700 dark:text-gray-300"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-3 border-t border-gray-100 dark:border-[#2E2E35]">
                <button
                  onClick={() => setNewOppModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-[#2E2E35] text-gray-600 dark:text-gray-400 rounded-lg text-xs"
                >
                  取消
                </button>
                <button
                  onClick={handleCreateOpportunity}
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg text-xs hover:bg-emerald-700 transition"
                >
                  检测撞单并提交
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- MODAL DIALOG B: New Weekly Follow-up Report --- */}
        {newFollowUpModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-[#1C1C21] border border-gray-200 dark:border-gray-800 rounded-3xl w-full max-w-md p-6 space-y-4 animate-scaleUp">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#2E2E35]">
                <h3 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-1.5">
                  <MessageSquare className="text-emerald-500" size={16} />
                  上报本周销售跟进周报
                </h3>
                <button
                  onClick={() => setNewFollowUpModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <p className="text-[11px] text-gray-400">
                  提示：录入后，商机意向跟进计时器将归零重置，排除15天预警红牌终止危机。
                </p>

                <div>
                  <label className="text-gray-400 block mb-1">本周具体跟进情况记录</label>
                  <textarea
                    placeholder="输入与医院主任、院会谈判的具体商机进展（最少10字）..."
                    value={followUpLogText}
                    onChange={(e) => setFollowUpLogText(e.target.value)}
                    rows={4}
                    className="w-full p-2.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-gray-50/50 dark:bg-black/20 text-gray-700 dark:text-gray-300"
                  />
                </div>

                <div>
                  <label className="text-gray-400 block mb-1">项目客情关系综合研判</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="strength"
                        checked={relationStrengthInput === 'Strong'}
                        onChange={() => setRelationStrengthInput('Strong')}
                      />
                      <span className="text-emerald-600 font-bold">强客情 (Strong)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="strength"
                        checked={relationStrengthInput === 'Medium'}
                        onChange={() => setRelationStrengthInput('Medium')}
                      />
                      <span className="text-amber-500 font-bold">中等公关 (Medium)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="strength"
                        checked={relationStrengthInput === 'Weak'}
                        onChange={() => setRelationStrengthInput('Weak')}
                      />
                      <span className="text-red-500 font-bold">弱预警 (Weak)</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-3 border-t border-gray-100 dark:border-[#2E2E35]">
                <button
                  onClick={() => setNewFollowUpModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-[#2E2E35] text-gray-600 dark:text-gray-400 rounded-lg text-xs"
                >
                  取消
                </button>
                <button
                  onClick={() => handleAddFollowUp(selectedOppId || '', followUpLogText, relationStrengthInput)}
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg text-xs hover:bg-emerald-700 transition cursor-pointer"
                >
                  提交周报数据
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (currentIndustry === 'medicalAgent') {
    return renderMedicalAgentDashboard();
  }

  return (
    <div id="dashboard-tab-view" className="flex-1 overflow-y-auto p-8 bg-gray-50 dark:bg-[#121215] space-y-8 select-none">
      {/* Header section with keyboard shortcut reminder */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white tracking-tight">
            {t('dashboard')}
          </h1>
        </div>

        {/* Global Search bar */}
        <div className="relative w-80">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            <Search size={16} />
          </span>
          <input
            id="dashboard-search-input"
            type="text"
            placeholder="在到期核销节点中快速搜索..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#1C1C21] text-sm text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
          />
        </div>
      </div>

      {/* 🔔 智能收回款日历与滚动提醒中心 (满足：首页直观收款提醒需求) */}
      <div id="smart-reminders-dashboard" className="bg-white dark:bg-[#1C1C21] border border-blue-150/40 dark:border-blue-900/30 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-blue-950/20">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-brand-primary flex items-center justify-center animate-pulse">
              <Bell size={18} />
            </div>
            <div>
              <h2 className="font-display font-bold text-gray-900 dark:text-gray-100 text-sm">🔔 提醒</h2>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">本周、本月份待回款阶段及逾期未结款合同节点汇总提醒</p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-[#232329] p-1 rounded-xl border border-gray-150/60 dark:border-[#2E2E35]">
              <button
                type="button"
                onClick={() => {
                  setShowReminderSummaries(false);
                  trackEvent('toggle_reminder_summaries', 'interaction', '关闭提醒摘要显示', 'Dashboard');
                }}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  !showReminderSummaries
                    ? 'bg-white dark:bg-[#1C1C21] text-brand-primary shadow-xs'
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                }`}
              >
                精简视图
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowReminderSummaries(true);
                  trackEvent('toggle_reminder_summaries', 'interaction', '开启提醒摘要显示', 'Dashboard');
                }}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  showReminderSummaries
                    ? 'bg-white dark:bg-[#1C1C21] text-brand-primary shadow-xs'
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                }`}
              >
                显示摘要
              </button>
            </div>
            <span className="text-[11px] font-mono font-bold px-2 py-1.5 rounded-xl bg-gray-50 dark:bg-[#232329] text-gray-500 dark:text-gray-400 border border-gray-150/60 dark:border-[#2E2E35]">
              基准日期: {baseDateStr} (2026年7月)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 1. 本周回款提醒 */}
          <div className="p-4 bg-blue-50/20 dark:bg-[#15151a] border border-blue-100/30 dark:border-blue-900/20 rounded-xl space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                  <CalendarRange size={13} />
                  本周回款提醒 (07/13 - 07/19)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400">
                  {thisWeekMilestones.length} 笔待收
                </span>
              </div>

              {showReminderSummaries && thisWeekMilestones.length > 0 && (
                <div className="mb-3 p-3 bg-blue-50/50 dark:bg-blue-950/20 text-[11px] text-blue-950 dark:text-blue-300 rounded-xl leading-relaxed border border-blue-100 dark:border-blue-900/30 space-y-1.5 shadow-2xs">
                  <div className="font-bold flex items-center gap-1 text-blue-800 dark:text-blue-200">
                    <span>💡 本周计划执行摘要</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] bg-white/40 dark:bg-black/20 p-2 rounded-lg border border-blue-100/50 dark:border-blue-900/10">
                    <div>
                      <span className="text-gray-400 dark:text-gray-400 block">待收总额</span>
                      <strong className="text-blue-700 dark:text-blue-400 font-mono text-xs">{formatAmount(thisWeekTotalCNY)}</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 dark:text-gray-400 block">涉及合同</span>
                      <strong className="text-gray-700 dark:text-gray-300 font-mono text-xs">{thisWeekSummaryDetails.contractsCount} 份</strong>
                    </div>
                  </div>
                  {thisWeekSummaryDetails.maxAmount > 0 && (
                    <div className="text-[10px] text-gray-500 dark:text-gray-400 leading-normal">
                      📌 重点跟进大额：<strong>{thisWeekSummaryDetails.maxNodeName}</strong> ({formatAmount(thisWeekSummaryDetails.maxAmount)})
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {thisWeekMilestones.length === 0 ? (
                  <div className="py-8 text-center text-gray-400 dark:text-gray-500 text-[11px]">
                    本周暂无计划内的待收款合同阶段
                  </div>
                ) : (
                  thisWeekMilestones.map(m => {
                    const con = allContracts.find(c => c.id === m.contractId);
                    const mer = allMerchants.find(me => me.id === con?.merchantId);
                    return (
                      <div key={m.id} className="p-3 bg-white dark:bg-[#1F1F24] border border-blue-50/30 dark:border-[#2C2C32] rounded-lg space-y-2 hover:shadow-xs transition">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">{m.name}</span>
                              <span className="text-[9px] px-1 rounded bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400 font-bold">本周到期</span>
                            </div>
                            <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                              合同: <span className="font-semibold text-gray-600 dark:text-gray-400">{m.contractName || con?.name}</span>
                            </p>
                            <p className="text-[10px] text-blue-600 dark:text-blue-400 font-mono mt-0.5">
                              应收日期: {m.expectedDate}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400 block">
                              {formatAmount(m.expectedAmount - m.receivedAmount, con?.currency)}
                            </span>
                            <button
                              onClick={() => {
                                trackEvent('click_reconcile_milestone', 'interaction', `点击仪表盘本周节点「快速核销」: ${m.name}`, 'Dashboard', { milestoneId: m.id });
                                onOpenReconcileModal(m);
                              }}
                              className="mt-1 px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white text-[9px] font-bold rounded-md transition shadow-xs cursor-pointer"
                            >
                              快速核销
                            </button>
                          </div>
                        </div>
                        {/* 智能业务对接卡片 */}
                        {showReminderSummaries && mer && (
                          <div className="p-2 bg-gray-50 dark:bg-[#25252b] rounded text-[10px] text-gray-500 dark:text-gray-400 leading-normal border-l-2 border-blue-500 flex justify-between items-center gap-2">
                            <div className="min-w-0">
                              <span className="font-bold text-blue-700 dark:text-blue-400 block text-[9px]">🏥 合作商对接人</span>
                              <span className="truncate block font-semibold text-gray-700 dark:text-gray-300">{mer.name} · {mer.contactPerson}</span>
                            </div>
                            <a 
                              href={`tel:${mer.phone}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                trackEvent('click_call_merchant', 'interaction', `快速拨号联系人: ${mer.contactPerson}`, 'Dashboard');
                              }}
                              className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 font-bold rounded text-[9px] transition shrink-0 whitespace-nowrap border border-blue-150/30"
                            >
                              📞 {mer.phone}
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* 2. 本月回款提醒 */}
          <div className="p-4 bg-emerald-50/10 dark:bg-[#121217] border border-emerald-100/10 dark:border-emerald-900/10 rounded-xl space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CalendarDays size={13} />
                  本月回款提醒 (07/01 - 07/31)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                  {thisMonthMilestones.length} 笔待收
                </span>
              </div>

              {showReminderSummaries && thisMonthMilestones.length > 0 && (
                <div className="mb-3 p-3 bg-emerald-50/50 dark:bg-emerald-950/20 text-[11px] text-emerald-950 dark:text-emerald-300 rounded-xl leading-relaxed border border-emerald-100 dark:border-emerald-900/30 space-y-1.5 shadow-2xs">
                  <div className="font-bold flex items-center gap-1 text-emerald-800 dark:text-emerald-200">
                    <span>💡 本月计划执行摘要</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] bg-white/40 dark:bg-black/20 p-2 rounded-lg border border-emerald-100/50 dark:border-emerald-900/10">
                    <div>
                      <span className="text-gray-400 dark:text-gray-400 block">待收总额</span>
                      <strong className="text-emerald-700 dark:text-emerald-400 font-mono text-xs">{formatAmount(thisMonthTotalCNY)}</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 dark:text-gray-400 block">涉及合同</span>
                      <strong className="text-gray-700 dark:text-gray-300 font-mono text-xs">{thisMonthSummaryDetails.contractsCount} 份</strong>
                    </div>
                  </div>
                  {thisMonthSummaryDetails.maxAmount > 0 && (
                    <div className="text-[10px] text-gray-500 dark:text-gray-400 leading-normal">
                      📌 本月核心回款：<strong>{thisMonthSummaryDetails.maxNodeName}</strong> ({formatAmount(thisMonthSummaryDetails.maxAmount)})
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {thisMonthMilestones.length === 0 ? (
                  <div className="py-8 text-center text-gray-400 dark:text-gray-500 text-[11px]">
                    本月暂无计划内的待收款合同阶段
                  </div>
                ) : (
                  thisMonthMilestones.map(m => {
                    const con = allContracts.find(c => c.id === m.contractId);
                    const mer = allMerchants.find(me => me.id === con?.merchantId);
                    return (
                      <div key={m.id} className="p-3 bg-white dark:bg-[#1F1F24] border border-emerald-50/30 dark:border-[#2C2C32] rounded-lg space-y-2 hover:shadow-xs transition">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">{m.name}</span>
                              <span className="text-[9px] px-1 rounded bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 font-bold">本月到期</span>
                            </div>
                            <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                              合同: <span className="font-semibold text-gray-600 dark:text-gray-400">{m.contractName || con?.name}</span>
                            </p>
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                              应收日期: {m.expectedDate}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 block">
                              {formatAmount(m.expectedAmount - m.receivedAmount, con?.currency)}
                            </span>
                            <button
                              onClick={() => {
                                trackEvent('click_reconcile_milestone', 'interaction', `点击仪表盘本月节点「快速核销」: ${m.name}`, 'Dashboard', { milestoneId: m.id });
                                onOpenReconcileModal(m);
                              }}
                              className="mt-1 px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-bold rounded-md transition shadow-xs cursor-pointer"
                            >
                              快速核销
                            </button>
                          </div>
                        </div>
                        {/* 智能业务对接卡片 */}
                        {showReminderSummaries && mer && (
                          <div className="p-2 bg-gray-50 dark:bg-[#25252b] rounded text-[10px] text-gray-500 dark:text-gray-400 leading-normal border-l-2 border-emerald-500 flex justify-between items-center gap-2">
                            <div className="min-w-0">
                              <span className="font-bold text-emerald-700 dark:text-emerald-400 block text-[9px]">🏥 合作商对接人</span>
                              <span className="truncate block font-semibold text-gray-700 dark:text-gray-300">{mer.name} · {mer.contactPerson}</span>
                            </div>
                            <a 
                              href={`tel:${mer.phone}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                trackEvent('click_call_merchant', 'interaction', `快速拨号联系人: ${mer.contactPerson}`, 'Dashboard');
                              }}
                              className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold rounded text-[9px] transition shrink-0 whitespace-nowrap border border-emerald-150/30"
                            >
                              📞 {mer.phone}
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* 3. 逾期合同提醒 */}
          <div className="p-4 bg-red-50/10 dark:bg-[#1a1212] border border-red-100/10 dark:border-red-900/10 rounded-xl space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-red-700 dark:text-red-400 flex items-center gap-1.5">
                  <ShieldAlert size={13} className="animate-pulse" />
                  逾期合同提醒 (已超期未清结)
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400">
                  {overdueMilestones.length} 笔逾期
                </span>
              </div>

              {showReminderSummaries && overdueMilestones.length > 0 && (
                <div className="mb-3 p-3 bg-red-50/50 dark:bg-red-950/20 text-[11px] text-red-950 dark:text-red-300 rounded-xl leading-relaxed border border-red-100 dark:border-red-900/30 space-y-1.5 shadow-2xs">
                  <div className="font-bold flex items-center gap-1 text-red-800 dark:text-red-200">
                    <span>⚠️ 逾期未收回汇总摘要</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] bg-white/40 dark:bg-black/20 p-2 rounded-lg border border-red-100/50 dark:border-red-900/10">
                    <div>
                      <span className="text-gray-400 dark:text-gray-400 block">逾期未收总额</span>
                      <strong className="text-red-700 dark:text-red-400 font-mono text-xs">{formatAmount(overdueTotalCNY)}</strong>
                    </div>
                    <div>
                      <span className="text-gray-400 dark:text-gray-400 block">涉及合同数</span>
                      <strong className="text-gray-700 dark:text-gray-300 font-mono text-xs">{overdueSummaryDetails.contractsCount} 份</strong>
                    </div>
                  </div>
                  {overdueSummaryDetails.longestOverdueDays > 0 && (
                    <div className="text-[10px] text-gray-500 dark:text-gray-400 leading-normal flex items-center gap-1">
                      <span className="shrink-0">📌 最长逾期节点:</span>
                      <span className="font-semibold text-red-700 dark:text-red-400 truncate max-w-[120px]">
                        {overdueSummaryDetails.longestOverdueNodeName}
                      </span>
                      <span className="text-gray-400 dark:text-gray-500">
                        (已逾期 <strong className="text-red-600 dark:text-red-400">{overdueSummaryDetails.longestOverdueDays}</strong> 天)
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {overdueMilestones.length === 0 ? (
                  <div className="py-8 text-center text-gray-400 dark:text-gray-500 text-[11px]">
                    目前无逾期未回款合同阶段
                  </div>
                ) : (
                  overdueMilestones.map(m => {
                    const con = allContracts.find(c => c.id === m.contractId);
                    const mer = allMerchants.find(me => me.id === con?.merchantId);
                    const overdueDays = (() => {
                      const d1 = new Date(m.expectedDate);
                      const d2 = new Date(baseDateStr);
                      const diffTime = d2.getTime() - d1.getTime();
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      return diffDays > 0 ? diffDays : 0;
                    })();
                    
                    return (
                      <div key={m.id} className="p-3 bg-white dark:bg-[#1F1F24] border border-red-50/30 dark:border-[#2C2C32] rounded-lg space-y-1.5 hover:shadow-xs transition">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-gray-800 dark:text-gray-200 truncate">{m.name}</span>
                              <span className="text-[9px] px-1 rounded bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400 font-bold">
                                逾期 {overdueDays} 天
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate mt-0.5">
                              合同: <span className="font-semibold text-gray-600 dark:text-gray-400">{m.contractName || con?.name}</span>
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400 block">
                              {formatAmount(m.expectedAmount - m.receivedAmount, con?.currency)}
                            </span>
                            <button
                              onClick={() => {
                                trackEvent('click_reconcile_milestone', 'interaction', `点击仪表盘逾期节点「快速核销」: ${m.name}`, 'Dashboard', { milestoneId: m.id });
                                onOpenReconcileModal(m);
                              }}
                              className="mt-1 px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white text-[9px] font-bold rounded-md transition shadow-xs cursor-pointer"
                            >
                              快速核销
                            </button>
                          </div>
                        </div>
                        {/* 智能业务对接卡片 */}
                        {showReminderSummaries && mer && (
                          <div className="p-2 bg-gray-50 dark:bg-[#25252b] rounded text-[10px] text-gray-500 dark:text-gray-400 leading-normal border-l-2 border-red-500 flex justify-between items-center gap-2">
                            <div className="min-w-0">
                              <span className="font-bold text-red-700 dark:text-red-400 block text-[9px]">🏥 合作商对接人</span>
                              <span className="truncate block font-semibold text-gray-700 dark:text-gray-300">{mer.name} · {mer.contactPerson}</span>
                            </div>
                            <a 
                              href={`tel:${mer.phone}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                trackEvent('click_call_merchant', 'interaction', `快速拨号联系人: ${mer.contactPerson}`, 'Dashboard');
                              }}
                              className="px-2 py-0.5 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 font-bold rounded text-[9px] transition shrink-0 whitespace-nowrap border border-red-150/30"
                            >
                              📞 {mer.phone}
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>



      {/* ✨ 本月度实时业绩与回款看板 (满足：当月新签合同金额与当月回款金额统计需求) */}
      <div id="monthly-performance-section" className="space-y-4">
        <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">✨ 本月度核心回款与业绩看板 (2026年07月实时统计)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 当月新签合同金额 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-blue-100/50 dark:border-[#2E2E35] rounded-2xl p-6 shadow-sm flex items-center justify-between transition-transform duration-200 hover:scale-[1.01]">
            <div className="space-y-2">
              <span className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <PlusCircle size={14} />
                当月新签合同金额
              </span>
              <div className="text-3xl font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                {formatAmount(thisMonthSigned.amount)}
              </div>
              <div className="text-xs text-gray-400 dark:text-gray-500">
                <span>本月共新签订 <strong className="text-gray-700 dark:text-gray-300">{thisMonthSigned.count}</strong> 份合同台账</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-600 flex items-center justify-center">
              <PlusCircle size={24} />
            </div>
          </div>

          {/* 当月回款金额 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-emerald-100/50 dark:border-[#2E2E35] rounded-2xl p-6 shadow-sm flex items-center justify-between transition-transform duration-200 hover:scale-[1.01]">
            <div className="space-y-2">
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <PiggyBank size={14} />
                当月实收回款金额
              </span>
              <div className="text-3xl font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatAmount(thisMonthCollected.amount)}
              </div>
              <div className="text-xs text-gray-400 dark:text-gray-500">
                <span>本月共核销完成 <strong className="text-gray-700 dark:text-gray-300">{thisMonthCollected.count}</strong> 笔收款履约阶段</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 flex items-center justify-center">
              <Coins size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Secondary Focus: Ledgers Statistics (合同与应收已付总账统计) */}
      <div id="ledger-stats-section" className="space-y-4">
        <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">📊 全局数据统计</h3>
        <div id="metrics-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: 合同数量 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-6 shadow-sm flex items-center justify-between transition-transform duration-200 hover:scale-[1.01]">
            <div className="space-y-2">
              <span className="text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">合同总数 (份)</span>
              <div className="text-3xl font-display font-bold text-gray-900 dark:text-white tabular-nums">{stats.totalContracts}</div>
              <div className="text-xs text-brand-primary flex items-center gap-1">
                <TrendingUp size={12} />
                <span>履行中合同: {stats.activeContracts} 份</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/20 text-brand-primary flex items-center justify-center">
              <FileText size={24} />
            </div>
          </div>

          {/* Card 2: 合同总金额 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-6 shadow-sm flex items-center justify-between transition-transform duration-200 hover:scale-[1.01]">
            <div className="space-y-2">
              <span className="text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">合同总金额</span>
              <div className="text-2xl font-mono font-bold text-gray-900 dark:text-white tabular-nums">
                {formatAmount(stats.totalContractAmount)}
              </div>
              <div className="text-xs text-gray-400 dark:text-gray-500">
                <span>含人民币与美元汇率换算</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-green-50 dark:bg-green-950/20 text-green-600 flex items-center justify-center">
              <Landmark size={24} />
            </div>
          </div>

          {/* Card 3: 已收账款 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-6 shadow-sm flex items-center justify-between transition-transform duration-200 hover:scale-[1.01]">
            <div className="space-y-2">
              <span className="text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">已收账款 (累计回款)</span>
              <div className="text-2xl font-mono font-bold text-green-600 dark:text-green-400 tabular-nums">
                {formatAmount(stats.totalReceived)}
              </div>
              <div className="text-xs text-green-600 flex items-center gap-1">
                <CheckCircle2 size={12} />
                <span>累计回款进度: {Math.round((stats.totalReceived / (stats.totalContractAmount || 1)) * 100)}%</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={24} />
            </div>
          </div>

          {/* Card 4: 应收账款 (待结算) */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-6 shadow-sm flex items-center justify-between transition-transform duration-200 hover:scale-[1.01]">
            <div className="space-y-2">
              <span className="text-xs text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">应收账款 (剩余敞口)</span>
              <div className="text-2xl font-mono font-bold text-amber-500 dark:text-amber-400 tabular-nums">
                {formatAmount(stats.totalPending)}
              </div>
              <div className="text-xs text-amber-500 flex items-center gap-1">
                <BadgeAlert size={12} />
                <span>其中逾期未回: {formatAmount(stats.totalOverdue)}</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/20 text-amber-500 flex items-center justify-center">
              <BadgeAlert size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Visual Analytics Charts Section (趋势大盘) */}
      <div id="analytics-charts-row" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Expected vs Received Chart */}
        <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-6 shadow-sm col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="font-display font-semibold text-gray-800 dark:text-gray-200 text-sm flex items-center gap-1.5">
                <TrendingUp size={16} className="text-indigo-500" />
                近6个月签单与回款趋势大盘
              </h3>
              <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                实时统计截止目前6个月内的签单总额与实收回款，直观评估销售扩张与现金流回笼
              </p>
            </div>
            <div className="flex items-center gap-3 text-[10px] sm:text-[11px] font-medium shrink-0 bg-gray-50 dark:bg-[#232329] px-2.5 py-1 rounded-lg border border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                <span className="text-gray-600 dark:text-gray-400">新增签单</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="text-gray-600 dark:text-gray-400">实收回款</span>
              </div>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.milestonesTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSigned" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorReceived" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" className="dark:stroke-gray-800/40" />
                <XAxis 
                  dataKey="month" 
                  stroke="#9CA3AF" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <YAxis 
                  stroke="#9CA3AF" 
                  fontSize={11} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(val) => formatAmount(Number(val))} 
                />
                <Tooltip 
                  formatter={(val, name) => [formatAmount(Number(val)), name]}
                  contentStyle={{ 
                    borderRadius: '12px', 
                    border: '1px solid #E5E7EB', 
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    color: '#374151'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="signed" 
                  name="新增签单" 
                  stroke="#6366F1" 
                  strokeWidth={2.5}
                  fillOpacity={1} 
                  fill="url(#colorSigned)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="received" 
                  name="实收回款" 
                  stroke="#10B981" 
                  strokeWidth={2.5}
                  fillOpacity={1} 
                  fill="url(#colorReceived)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Contract Status / Collection Rates Tabbed Panel */}
        <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-6 shadow-sm flex flex-col justify-between min-h-[380px]">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div className="flex bg-gray-100 dark:bg-[#232329] p-1 rounded-xl">
                <button
                  onClick={() => setActiveAnalyticTab('rate')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeAnalyticTab === 'rate'
                      ? 'bg-white dark:bg-[#1C1C21] text-brand-primary shadow-xs'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  📈 回款率分析
                </button>
                <button
                  onClick={() => setActiveAnalyticTab('status')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeAnalyticTab === 'status'
                      ? 'bg-white dark:bg-[#1C1C21] text-brand-primary shadow-xs'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  📊 合同状态
                </button>
              </div>
              <span className="text-[10px] font-mono font-bold text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-[#1e1e24] px-1.5 py-0.5 rounded-md">
                2026年度统计
              </span>
            </div>

            {activeAnalyticTab === 'rate' ? (
              <div className="mt-4 space-y-6">
                {/* 1. Annual Rate (circular progress) */}
                <div className="flex items-center gap-5 p-3 bg-indigo-50/20 dark:bg-indigo-950/10 rounded-xl border border-indigo-100/20 dark:border-indigo-900/10">
                  <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="32"
                        cy="32"
                        r="28"
                        className="stroke-gray-100 dark:stroke-gray-800 fill-none"
                        strokeWidth="5"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r="28"
                        className="stroke-indigo-600 dark:stroke-indigo-400 fill-none transition-all duration-1000"
                        strokeWidth="5"
                        strokeDasharray={175.9}
                        strokeDashoffset={175.9 - (175.9 * ratesData.annualRate) / 100}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-sm font-bold text-gray-800 dark:text-white font-mono">
                      {ratesData.annualRate}%
                    </span>
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">2026 全年度累计回款率</h4>
                    <p className="text-[11px] text-gray-400 dark:text-gray-500">
                      已回: <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatAmount(ratesData.annualReceived)}</span>
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500">
                      应收: <span className="font-mono">{formatAmount(ratesData.annualExpected)}</span>
                    </p>
                  </div>
                </div>

                {/* 2. Quarterly rates progress bars */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300">各季度实收回款达成率</h4>
                  <div className="space-y-2.5">
                    {ratesData.quarters.map((q) => (
                      <div key={q.label} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-gray-600 dark:text-gray-400">{q.label}</span>
                          <span className="font-mono font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-normal">
                              ({formatAmount(q.received)}/{formatAmount(q.expected)})
                            </span>
                            {q.rate}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              q.rate >= 90 
                                ? 'bg-emerald-500 dark:bg-emerald-400' 
                                : q.rate >= 50 
                                ? 'bg-indigo-500 dark:bg-indigo-400' 
                                : 'bg-amber-500 dark:bg-amber-400'
                            }`}
                            style={{ width: `${Math.min(q.rate, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-between mt-4">
                <div className="h-56 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.statusDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {stats.statusDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                  {stats.statusDistribution.map((item, idx) => (
                    <div key={item.name} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                      <span className="text-gray-600 dark:text-gray-400 truncate">{item.name}:</span>
                      <span className="font-bold text-gray-900 dark:text-white font-mono shrink-0">{item.value}份</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
