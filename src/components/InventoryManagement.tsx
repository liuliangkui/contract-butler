/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { 
  Boxes, Search, ArrowUpRight, ArrowDownLeft, AlertTriangle, 
  CheckCircle2, Filter, DollarSign, Plus, RotateCcw, AlertCircle, Sparkles, Package,
  Trash2, Edit3, PlusCircle, Check, Info
} from 'lucide-react';

interface InventoryItem {
  id: string;
  name: string;          // 产品名称
  model: string;         // 规格型号
  unit: string;          // 单位
  category: string;      // 所属品类 (WAF, 堡垒机, etc.)
  serialNumber: string;  // 条码标识 / SN号
  stockIn: number;       // 入库总数
  stockOut: number;      // 出库总数
  actualCost: number;    // 实际进货价
  agentPrice: number;    // 总代单价
  warehouse: string;     // 存放备件物理仓
  threshold: number;     // 安全水位阀值
}

const DEFAULT_CYBER_INVENTORY: InventoryItem[] = [
  {
    id: 'inv_1',
    name: '明御 Web 应用防火墙',
    model: 'WAF-5000 信创增强版',
    unit: '台',
    category: 'WAF',
    serialNumber: 'AH-WAF-2026-0481',
    stockIn: 32,
    stockOut: 8,
    actualCost: 55000,
    agentPrice: 85000,
    warehouse: '杭州一号信创备件仓',
    threshold: 8
  },
  {
    id: 'inv_2',
    name: '明御运维审计与风险控制系统',
    model: 'DAS-A200 堡垒机旗舰版',
    unit: '台',
    category: '堡垒机',
    serialNumber: 'AH-DAS-2026-1029',
    stockIn: 18,
    stockOut: 6,
    actualCost: 28000,
    agentPrice: 45000,
    warehouse: '杭州一号信创备件仓',
    threshold: 5
  },
  {
    id: 'inv_3',
    name: '明御综合日志审计与分析系统',
    model: 'LAS-3000 高性能版',
    unit: '台',
    category: '日志审计',
    serialNumber: 'AH-LAS-2026-9812',
    stockIn: 10,
    stockOut: 6,
    actualCost: 20000,
    agentPrice: 32000,
    warehouse: '杭州一号信创备件仓',
    threshold: 6
  },
  {
    id: 'inv_4',
    name: 'AiLPHA 大数据安全分析平台',
    model: 'SOC-Engine V5.0',
    unit: '套',
    category: '态势感知',
    serialNumber: 'AH-ALP-2026-8841',
    stockIn: 5,
    stockOut: 2,
    actualCost: 95000,
    agentPrice: 150000,
    warehouse: '上海安全服务中心仓',
    threshold: 3
  },
  {
    id: 'inv_5',
    name: '玄武盾云安全网关硬件',
    model: 'XWD-3020 物理清洗机',
    unit: '台',
    category: '云安全网关',
    serialNumber: 'AH-XWD-2026-3021',
    stockIn: 60,
    stockOut: 15,
    actualCost: 9000,
    agentPrice: 15000,
    warehouse: '杭州二号高抗托管仓',
    threshold: 15
  },
  {
    id: 'inv_6',
    name: '明御数据脱敏与隐私保护系统',
    model: 'DMP-S100 敏感审计板卡',
    unit: '台',
    category: '数据安全',
    serialNumber: 'AH-DMP-2026-7029',
    stockIn: 5,
    stockOut: 5,
    actualCost: 42000,
    agentPrice: 68000,
    warehouse: '北京等保交付示范中心',
    threshold: 5
  }
];

const MEDICAL_AGENT_INVENTORY: InventoryItem[] = [
  {
    id: 'inv_med_1',
    name: '希森美康五分类血细胞分析仪',
    model: 'XN-3000 高端机型',
    unit: '台',
    category: '血细胞分析',
    serialNumber: 'SY-XN-2026-0529',
    stockIn: 15,
    stockOut: 4,
    actualCost: 280000,
    agentPrice: 380000,
    warehouse: '广州一号高精度医疗仓',
    threshold: 3
  },
  {
    id: 'inv_med_2',
    name: '希森美康全自动凝血分析仪',
    model: 'CS-5100 自动版',
    unit: '台',
    category: '凝血分析',
    serialNumber: 'SY-CS-2026-1182',
    stockIn: 10,
    stockOut: 3,
    actualCost: 180000,
    agentPrice: 250000,
    warehouse: '广州一号高精度医疗仓',
    threshold: 2
  },
  {
    id: 'inv_med_3',
    name: '全自动尿液有形成分分析仪',
    model: 'UC-3500 精密型',
    unit: '台',
    category: '尿液分析',
    serialNumber: 'SY-UC-2026-4491',
    stockIn: 8,
    stockOut: 2,
    actualCost: 120000,
    agentPrice: 170000,
    warehouse: '广州一号高精度医疗仓',
    threshold: 2
  },
  {
    id: 'inv_med_4',
    name: '希森美康全自动免疫分析仪',
    model: 'HISCL-5000 全速型',
    unit: '台',
    category: '免疫分析',
    serialNumber: 'SY-HIS-2026-8801',
    stockIn: 6,
    stockOut: 1,
    actualCost: 350000,
    agentPrice: 480000,
    warehouse: '深圳生物科技保税仓',
    threshold: 1
  },
  {
    id: 'inv_med_5',
    name: '血液及体液分析流水线组件',
    model: 'XN-9000 智能模块级',
    unit: '套',
    category: '流水线',
    serialNumber: 'SY-XN9-2026-0032',
    stockIn: 3,
    stockOut: 1,
    actualCost: 950000,
    agentPrice: 1280000,
    warehouse: '上海医疗器械联运仓',
    threshold: 1
  },
  {
    id: 'inv_med_6',
    name: '希森美康凝血测试配套试剂耗材',
    model: 'D-Dimer 测定试剂盒 (100人份)',
    unit: '盒',
    category: '试剂耗材',
    serialNumber: 'SY-RE-2026-9932',
    stockIn: 500,
    stockOut: 120,
    actualCost: 350,
    agentPrice: 580,
    warehouse: '广州冷链生化仓',
    threshold: 100
  },
  {
    id: 'inv_med_7',
    name: '生化免疫流水线综合配套耗材',
    model: '清洗液/稀释液标准大包装',
    unit: '箱',
    category: '试剂耗材',
    serialNumber: 'SY-CONS-2026-7721',
    stockIn: 300,
    stockOut: 80,
    actualCost: 120,
    agentPrice: 220,
    warehouse: '广州冷链生化仓',
    threshold: 50
  }
];

const MEDICAL_HOSPITAL_INVENTORY: InventoryItem[] = [
  {
    id: 'inv_hosp_1',
    name: '多排螺旋 CT 影像系统',
    model: 'Optima CT660 64排',
    unit: '台',
    category: '影像诊断',
    serialNumber: 'GE-CT-2026-1029',
    stockIn: 5,
    stockOut: 1,
    actualCost: 3200000,
    agentPrice: 4500000,
    warehouse: '瑞金二号设备基建库',
    threshold: 1
  },
  {
    id: 'inv_hosp_2',
    name: '超导磁共振 MRI 设备',
    model: 'Signa Creator 1.5T',
    unit: '台',
    category: '磁共振',
    serialNumber: 'GE-MR-2026-3021',
    stockIn: 3,
    stockOut: 1,
    actualCost: 5500000,
    agentPrice: 7200000,
    warehouse: '瑞金二号设备基建库',
    threshold: 1
  },
  {
    id: 'inv_hosp_3',
    name: '全自动生化分析仪',
    model: 'Cobas c501 测速1000',
    unit: '台',
    category: '检验分析',
    serialNumber: 'RO-BI-2026-8841',
    stockIn: 12,
    stockOut: 4,
    actualCost: 450000,
    agentPrice: 650000,
    warehouse: '瑞金临检备用库',
    threshold: 2
  },
  {
    id: 'inv_hosp_4',
    name: '重症监护室 ICU 高精生命监护仪',
    model: 'BeneVision N17 旗舰款',
    unit: '台',
    category: '重症监护',
    serialNumber: 'MR-ICU-2026-7029',
    stockIn: 45,
    stockOut: 15,
    actualCost: 35000,
    agentPrice: 58000,
    warehouse: '科教综合大楼耗材库',
    threshold: 10
  }
];

const GENERAL_INVENTORY: InventoryItem[] = [
  {
    id: 'inv_gen_1',
    name: '云计算算力中心虚拟化授权',
    model: 'vSphere Enterprise Plus V8.0',
    unit: '套',
    category: '虚拟化软件',
    serialNumber: 'VM-VS-2026-0812',
    stockIn: 150,
    stockOut: 45,
    actualCost: 12000,
    agentPrice: 18500,
    warehouse: '云端许可密钥服务器',
    threshold: 20
  },
  {
    id: 'inv_gen_2',
    name: '企业级数据库集群服务器',
    model: 'PowerEdge R760 旗舰定制',
    unit: '台',
    category: '服务器',
    serialNumber: 'DE-PE-2026-9021',
    stockIn: 25,
    stockOut: 10,
    actualCost: 45000,
    agentPrice: 68000,
    warehouse: '北京亦庄二号保税仓',
    threshold: 5
  },
  {
    id: 'inv_gen_3',
    name: '企业级全闪存存储阵列',
    model: 'Unity XT 380F 100TB',
    unit: '台',
    category: '网络存储',
    serialNumber: 'EM-UN-2026-5541',
    stockIn: 8,
    stockOut: 3,
    actualCost: 150000,
    agentPrice: 220000,
    warehouse: '上海松江多联分拨仓',
    threshold: 2
  },
  {
    id: 'inv_gen_4',
    name: '内容分发网络 CDN 节点加速服务器',
    model: 'CDN-Edge-G3 深度定制板卡',
    unit: '台',
    category: '网络加速',
    serialNumber: 'CD-ED-2026-2245',
    stockIn: 80,
    stockOut: 35,
    actualCost: 4500,
    agentPrice: 7500,
    warehouse: '杭州下沙IDC备品室',
    threshold: 15
  }
];

const getStorageKey = (industry: string) => {
  switch (industry) {
    case 'medicalAgent':
      return 'medical_agent_inventory_data';
    case 'medical':
      return 'medical_hospital_inventory_data';
    case 'general':
      return 'general_inventory_data';
    case 'cyber':
    default:
      return 'cyber_inventory_data';
  }
};

const getDefaultInventory = (industry: string): InventoryItem[] => {
  switch (industry) {
    case 'medicalAgent':
      return MEDICAL_AGENT_INVENTORY;
    case 'medical':
      return MEDICAL_HOSPITAL_INVENTORY;
    case 'general':
      return GENERAL_INVENTORY;
    case 'cyber':
    default:
      return DEFAULT_CYBER_INVENTORY;
  }
};

interface InventoryManagementProps {
  currentIndustry?: 'medical' | 'cyber' | 'general' | 'medicalAgent';
}

export const InventoryManagement: React.FC<InventoryManagementProps> = ({ currentIndustry: propIndustry }) => {
  const { t, language } = useLanguage();
  const [currentIndustry, setCurrentIndustry] = useState<'medical' | 'cyber' | 'general' | 'medicalAgent'>('cyber');
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error' | ''; msg: string }>({ type: '', msg: '' });

  // Sync industry state
  useEffect(() => {
    if (propIndustry) {
      setCurrentIndustry(propIndustry);
    } else {
      fetch('/api/settings')
        .then(res => res.json())
        .then(data => {
          if (data && data.currentIndustry) {
            setCurrentIndustry(data.currentIndustry);
          }
        })
        .catch(err => console.error('Failed to fetch settings in Inventory:', err));
    }
  }, [propIndustry]);

  // Add / Edit Modal states
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields State
  const [formName, setFormName] = useState('');
  const [formModel, setFormModel] = useState('');
  const [formUnit, setFormUnit] = useState('台');
  const [formCategory, setFormCategory] = useState('WAF');
  const [formSerialNumber, setFormSerialNumber] = useState('');
  const [formStockIn, setFormStockIn] = useState<number>(0);
  const [formStockOut, setFormStockOut] = useState<number>(0);
  const [formActualCost, setFormActualCost] = useState<number>(0);
  const [formAgentPrice, setFormAgentPrice] = useState<number>(0);
  const [formWarehouse, setFormWarehouse] = useState('杭州一号信创备件仓');
  const [formThreshold, setFormThreshold] = useState<number>(5);

  // Stock Transaction Modal State
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txType, setTxType] = useState<'in' | 'out'>('in');
  const [txItem, setTxItem] = useState<InventoryItem | null>(null);
  const [txQuantity, setTxQuantity] = useState<number>(1);
  const [txOperator, setTxOperator] = useState('邓正春');
  const [txReason, setTxReason] = useState('');

  // Load items from local storage or default depending on currentIndustry
  useEffect(() => {
    const storageKey = getStorageKey(currentIndustry);
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const converted = parsed.map((item: any) => {
          const defaultCat = currentIndustry === 'medicalAgent' ? '血细胞分析' : currentIndustry === 'medical' ? '影像诊断' : currentIndustry === 'general' ? '虚拟化软件' : 'WAF';
          return {
            id: item.id || `inv_${Math.random().toString(36).substr(2, 9)}`,
            name: item.name || '',
            model: item.model || '',
            unit: item.unit || '台',
            category: item.category || defaultCat,
            serialNumber: item.serialNumber || `SN-${Math.floor(100000 + Math.random() * 900000)}`,
            stockIn: item.stockIn !== undefined ? item.stockIn : (item.quantity !== undefined ? item.quantity : 0),
            stockOut: item.stockOut !== undefined ? item.stockOut : 0,
            actualCost: item.actualCost !== undefined ? item.actualCost : (item.price ? Math.round(item.price * 0.6) : 10000),
            agentPrice: item.agentPrice !== undefined ? item.agentPrice : (item.price || 15000),
            warehouse: item.warehouse || (currentIndustry === 'medicalAgent' ? '广州一号高精度医疗仓' : '杭州一号信创备件仓'),
            threshold: item.threshold !== undefined ? item.threshold : 5
          };
        });
        setItems(converted);
      } catch (e) {
        setItems(getDefaultInventory(currentIndustry));
      }
    } else {
      const defaults = getDefaultInventory(currentIndustry);
      setItems(defaults);
      localStorage.setItem(storageKey, JSON.stringify(defaults));
    }
  }, [currentIndustry]);

  const saveItems = (updated: InventoryItem[]) => {
    setItems(updated);
    localStorage.setItem(getStorageKey(currentIndustry), JSON.stringify(updated));
  };

  const triggerFeedback = (type: 'success' | 'error', msg: string) => {
    setFeedbackMsg({ type, msg });
    setTimeout(() => {
      setFeedbackMsg({ type: '', msg: '' });
    }, 4000);
  };

  // Dynamic industry text dictionary helper
  const getIndustryText = () => {
    switch (currentIndustry) {
      case 'medicalAgent':
        return {
          title: '医疗设备渠道代理库存大厅',
          badge: '希森美康渠道分销版',
          subtitle: '广州华鑫科技希森美康代理分销。实时比对“实际进货价”与“总代单价”财务差值，高标准核算血细胞、凝血、免疫等检验设备及试剂耗材。',
          addBtn: '新增代理设备/耗材',
          resetBtn: '重置默认代理备件',
          resetConfirm: '确认要恢复初始默认医疗设备渠道代理库存列表吗？当前所有手动修改及新增的数据都将被重置。',
          resetSuccess: '已重置回厂配置希森美康渠道代理设备库存默认数据。',
          tableTitle: '希森美康核心检验设备渠道调拨总表 (实时账簿)',
          createLog: '管理员手动录入了新医疗检验设备',
          createSuccess: '新录入医疗检验设备/试剂',
          stockInSuccess: '调配入库/上架成功',
          stockOutSuccess: '渠道出库/分销核销成功'
        };
      case 'medical':
        return {
          title: '智慧医院医疗设备资产大厅',
          badge: '临床科室资产监控版',
          subtitle: '爱康医疗装备科技集团资产中心。实时比对“实际采购价”与“预算指导价”财务差值，登记瑞金等三甲医院高精医学设备在库状态。',
          addBtn: '新增医疗设备/资产',
          resetBtn: '重置默认资产',
          resetConfirm: '确认要恢复初始默认智慧医院医疗设备资产列表吗？当前所有手动修改及新增的数据都将被重置。',
          resetSuccess: '已重置默认智慧医院医学设备资产默认数据。',
          tableTitle: '智慧医院高精医学设备资产调拨总表 (临床实时账簿)',
          createLog: '管理员手动录入了新医院医疗设备资产',
          createSuccess: '新录入医疗设备资产',
          stockInSuccess: '资产登记入库成功',
          stockOutSuccess: '科室领用出库成功'
        };
      case 'general':
        return {
          title: '通用IT软硬件设备库存大厅',
          badge: '云端软硬件采购核算版',
          subtitle: '通用云科技与软件研发集团。实时比对“实际采购价”与“总代售价”财务差值，管理虚拟化软件密钥、高性能服务器及企业存储。',
          addBtn: '新增IT设备/许可',
          resetBtn: '重置默认许可/备件',
          resetConfirm: '确认要恢复初始默认通用软硬件设备列表吗？当前所有手动修改及新增的数据都将被重置。',
          resetSuccess: '已重置通用 IT 软硬件设备及授权许可总表。',
          tableTitle: '通用云科技IT软硬件及授权许可总表 (实时账簿)',
          createLog: '管理员手动录入了新通用 IT 软硬件许可设备',
          createSuccess: '新录入IT设备/授权许可',
          stockInSuccess: '系统调配入库成功',
          stockOutSuccess: '项目核销领用成功'
        };
      case 'cyber':
      default:
        return {
          title: '信创硬核设备库存大厅',
          badge: '多维复合报价核算版',
          subtitle: '协同安恒信创安全科技集团。实时比对“实际进货价”与“总代单价”财务差值，高标准审计等保三级整机及智能备件。',
          addBtn: '新增信创整机/配件',
          resetBtn: '重置默认备件',
          resetConfirm: '确认要恢复初始默认信创库存列表吗？当前所有手动修改及新增的数据都将被重置。',
          resetSuccess: '已重置回厂配置信创安全设备库存默认数据。',
          tableTitle: '安恒核心信创硬件调拨总表 (实时账簿)',
          createLog: '管理员手动录入了新信创安全设备',
          createSuccess: '新录入信创安全产品',
          stockInSuccess: '合格备件增加入库成功',
          stockOutSuccess: '项目整机出库核销成功'
        };
    }
  };

  // Dynamic Categories
  const getCategories = (industry: string) => {
    switch (industry) {
      case 'medicalAgent':
        return ['All', '血细胞分析', '凝血分析', '尿液分析', '免疫分析', '流水线', '试剂耗材'];
      case 'medical':
        return ['All', '影像诊断', '磁共振', '检验分析', '重症监护'];
      case 'general':
        return ['All', '虚拟化软件', '服务器', '网络存储', '网络加速'];
      case 'cyber':
      default:
        return ['All', 'WAF', '堡垒机', '日志审计', '态势感知', '云安全网关', '数据安全'];
    }
  };

  const categories = getCategories(currentIndustry);

  // Global calculations
  const totalActualCost = items.reduce((acc, item) => {
    const qty = Math.max(0, item.stockIn - item.stockOut);
    return acc + (qty * item.actualCost);
  }, 0);

  const totalAgentValue = items.reduce((acc, item) => {
    const qty = Math.max(0, item.stockIn - item.stockOut);
    return acc + (qty * item.agentPrice);
  }, 0);

  const totalStockInSum = items.reduce((acc, item) => acc + item.stockIn, 0);
  const totalStockOutSum = items.reduce((acc, item) => acc + item.stockOut, 0);
  const totalInventoryUnits = items.reduce((acc, item) => acc + Math.max(0, item.stockIn - item.stockOut), 0);
  const markupProfit = totalAgentValue - totalActualCost;

  // Filter products
  const filteredItems = items.filter(item => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.serialNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleResetInventory = () => {
    const txtDict = getIndustryText();
    if (window.confirm(txtDict.resetConfirm)) {
      saveItems(getDefaultInventory(currentIndustry));
      triggerFeedback('success', txtDict.resetSuccess);
    }
  };

  // Open Add Form Modal
  const handleOpenCreateModal = () => {
    setFormMode('create');
    setEditingId(null);
    setFormName('');
    setFormModel('');
    setFormUnit(currentIndustry === 'medicalAgent' ? '盒' : '台');
    // Default to first category (index 1)
    const firstCat = categories[1] || 'WAF';
    setFormCategory(firstCat);
    
    const prefix = currentIndustry === 'cyber' ? 'AH' : currentIndustry === 'medicalAgent' ? 'SY' : 'SN';
    setFormSerialNumber(`${prefix}-${firstCat.toUpperCase()}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    
    setFormStockIn(currentIndustry === 'medicalAgent' ? 100 : 10);
    setFormStockOut(0);
    setFormActualCost(currentIndustry === 'medicalAgent' ? 350 : 30000);
    setFormAgentPrice(currentIndustry === 'medicalAgent' ? 580 : 50000);
    setFormWarehouse(currentIndustry === 'medicalAgent' ? '广州一号高精度医疗仓' : '杭州一号信创备件仓');
    setFormThreshold(currentIndustry === 'medicalAgent' ? 50 : 5);
    setIsFormModalOpen(true);
  };

  // Auto-generate SN when changing category in creation form
  useEffect(() => {
    if (formMode === 'create' && isFormModalOpen) {
      const prefix = currentIndustry === 'cyber' ? 'AH' : currentIndustry === 'medicalAgent' ? 'SY' : 'SN';
      setFormSerialNumber(`${prefix}-${formCategory.toUpperCase()}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    }
  }, [formCategory, formMode, isFormModalOpen, currentIndustry]);

  // Open Edit Form Modal
  const handleOpenEditModal = (item: InventoryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setFormMode('edit');
    setEditingId(item.id);
    setFormName(item.name);
    setFormModel(item.model);
    setFormUnit(item.unit);
    setFormCategory(item.category);
    setFormSerialNumber(item.serialNumber);
    setFormStockIn(item.stockIn);
    setFormStockOut(item.stockOut);
    setFormActualCost(item.actualCost);
    setFormAgentPrice(item.agentPrice);
    setFormWarehouse(item.warehouse);
    setFormThreshold(item.threshold);
    setIsFormModalOpen(true);
  };

  // Delete product
  const handleDeleteItem = (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`确认要从系统删除产品 [${name}] 吗？对应的库存记录都将被清除。`)) {
      const updated = items.filter(item => item.id !== id);
      saveItems(updated);
      triggerFeedback('success', `产品 [${name}] 已成功从系统移除。`);
    }
  };

  // Save the Add/Edit form
  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formModel.trim()) {
      triggerFeedback('error', '请输入完整的产品名称及规格型号！');
      return;
    }

    if (formStockIn < formStockOut) {
      triggerFeedback('error', '入库总数不能低于已发生的出库总数！');
      return;
    }

    let updatedList: InventoryItem[] = [];
    const txtDict = getIndustryText();

    if (formMode === 'create') {
      const prefix = currentIndustry === 'cyber' ? 'AH' : currentIndustry === 'medicalAgent' ? 'SY' : 'SN';
      const newItem: InventoryItem = {
        id: `inv_${Date.now()}`,
        name: formName,
        model: formModel,
        unit: formUnit,
        category: formCategory,
        serialNumber: formSerialNumber || `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`,
        stockIn: Number(formStockIn),
        stockOut: Number(formStockOut),
        actualCost: Number(formActualCost),
        agentPrice: Number(formAgentPrice),
        warehouse: formWarehouse,
        threshold: Number(formThreshold)
      };
      updatedList = [newItem, ...items];
      triggerFeedback('success', `${txtDict.createSuccess} [${formName}]。`);

      // Telemetry log for new creation
      try {
        await fetch('/api/telemetry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'INVENTORY_CREATE',
            category: 'Inventory',
            description: `${txtDict.createLog}: ${formName} (${formModel})，初始入库: ${formStockIn}${formUnit}`,
            page: 'InventoryManagement',
            metadata: JSON.stringify(newItem)
          })
        });
      } catch (err) {
        console.error(err);
      }
    } else {
      updatedList = items.map(curr => {
        if (curr.id === editingId) {
          return {
            ...curr,
            name: formName,
            model: formModel,
            unit: formUnit,
            category: formCategory,
            serialNumber: formSerialNumber,
            stockIn: Number(formStockIn),
            stockOut: Number(formStockOut),
            actualCost: Number(formActualCost),
            agentPrice: Number(formAgentPrice),
            warehouse: formWarehouse,
            threshold: Number(formThreshold)
          };
        }
        return curr;
      });
      triggerFeedback('success', `产品规格及价格公式已成功变更。`);
    }

    saveItems(updatedList);
    setIsFormModalOpen(false);
  };

  // Open Quick Stock in / out adjustment
  const handleOpenTxModal = (type: 'in' | 'out', item: InventoryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setTxType(type);
    setTxItem(item);
    setTxQuantity(1);
    
    let defaultReason = '';
    if (currentIndustry === 'medicalAgent') {
      defaultReason = type === 'in' ? '希森美康国代调配渠道合格品' : '省区二级代理商渠道提货出库';
    } else if (currentIndustry === 'medical') {
      defaultReason = type === 'in' ? '厂家大型设备报关入库' : '临床科室安装部署领用';
    } else if (currentIndustry === 'general') {
      defaultReason = type === 'in' ? '软件授权许可密钥中心同步' : '企业客户项目采购核销下发';
    } else {
      defaultReason = type === 'in' ? '安恒原厂调配信创合格品' : '大中型政企客户等保三级整机交付';
    }
    
    setTxReason(defaultReason);
    setIsTxModalOpen(true);
  };

  // Process Stock Transaction
  const handleConfirmTx = async () => {
    if (!txItem) return;
    if (txQuantity <= 0) {
      triggerFeedback('error', '请输入合法的调配数量！');
      return;
    }

    const currentQty = Math.max(0, txItem.stockIn - txItem.stockOut);

    if (txType === 'out' && currentQty < txQuantity) {
      triggerFeedback('error', `库存不足！当前最大可支配库存仅为: ${currentQty} ${txItem.unit}`);
      return;
    }

    const updated = items.map(curr => {
      if (curr.id === txItem.id) {
        return {
          ...curr,
          stockIn: txType === 'in' ? curr.stockIn + txQuantity : curr.stockIn,
          stockOut: txType === 'out' ? curr.stockOut + txQuantity : curr.stockOut
        };
      }
      return curr;
    });

    saveItems(updated);

    // Write telemetry log
    try {
      const actText = txType === 'in' ? '增加入库' : '核销出库';
      await fetch('/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: txType === 'in' ? 'INVENTORY_STOCK_IN' : 'INVENTORY_STOCK_OUT',
          category: 'Inventory',
          description: `备件 [${txItem.name}] 规格 ${txItem.model} 执行 ${actText} 操作: ${txQuantity} ${txItem.unit}，责任人: ${txOperator}，备注: ${txReason}`,
          page: 'InventoryManagement',
          metadata: JSON.stringify({
            itemId: txItem.id,
            name: txItem.name,
            model: txItem.model,
            quantity: txQuantity,
            operator: txOperator,
            reason: txReason
          })
        })
      });
    } catch (e) {
      console.error(e);
    }

    triggerFeedback('success', `[${txItem.name}] 成功${txType === 'in' ? '入库' : '出库'} ${txQuantity} ${txItem.unit}，库存已重构并归档。`);
    setIsTxModalOpen(false);
  };

  const txt = getIndustryText();

  return (
    <div id="inventory-management-module" className="flex-1 flex flex-col bg-gray-50 dark:bg-[#121215] min-h-0 select-none overflow-hidden">
      
      {/* 1. Module Header */}
      <div className="px-8 pt-6 pb-4 bg-white dark:bg-[#1C1C21] border-b border-gray-150 dark:border-[#2E2E35] shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-brand-primary/10 rounded-xl text-brand-primary">
              <Boxes size={22} className="text-brand-primary" />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-gray-950 dark:text-white tracking-tight flex items-center gap-2">
                {txt.title}
                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full">
                  {txt.badge}
                </span>
              </h1>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {txt.subtitle}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              id="add-inventory-btn"
              onClick={handleOpenCreateModal}
              className="flex items-center gap-1.5 px-4 py-1.8 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-sm hover:opacity-90 active:scale-95 transition cursor-pointer"
            >
              <PlusCircle size={14} />
              <span>{txt.addBtn}</span>
            </button>

            <button
              id="reset-inventory-btn"
              onClick={handleResetInventory}
              className="flex items-center gap-1.5 px-3 py-1.8 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <RotateCcw size={13} />
              <span>{txt.resetBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Scrollable Body Content */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        
        {/* Toast Notification Alert */}
        {feedbackMsg.msg && (
          <div className={`p-4 rounded-xl border flex items-center gap-2.5 text-xs font-bold animate-fade-in ${
            feedbackMsg.type === 'success' 
              ? 'bg-green-50 text-green-800 border-green-200 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/30' 
              : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30'
          }`}>
            {feedbackMsg.type === 'success' ? <CheckCircle2 size={16} className="text-green-500 shrink-0" /> : <AlertCircle size={16} className="text-red-500 shrink-0" />}
            <span>{feedbackMsg.msg}</span>
          </div>
        )}

        {/* 4 Beautiful ERP KPI Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Card 1: 进货总货值 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150/80 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-cyan-600 dark:text-cyan-400 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                实际进货总货值 (CNY)
              </span>
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
                <DollarSign size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-display font-extrabold text-cyan-700 dark:text-cyan-400 tracking-tight">
                ¥{totalActualCost.toLocaleString()}
              </span>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">按进货基准单价 × 库存计算</p>
            </div>
            <div className="absolute bottom-0 inset-x-0 h-1 bg-cyan-500 opacity-60"></div>
          </div>

          {/* Card 2: 总代总货值 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150/80 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                总代出厂总货值 (CNY)
              </span>
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
                <Sparkles size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-display font-extrabold text-rose-700 dark:text-rose-400 tracking-tight">
                ¥{totalAgentValue.toLocaleString()}
              </span>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">按出厂代理基准单价 × 库存计算</p>
            </div>
            <div className="absolute bottom-0 inset-x-0 h-1 bg-rose-500 opacity-60"></div>
          </div>

          {/* Card 1: 进货总货值 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150/80 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-cyan-600 dark:text-cyan-400 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                {currentIndustry === 'medicalAgent' ? '代理商采购进货总货值 (CNY)' : '实际进货总货值 (CNY)'}
              </span>
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
                <DollarSign size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-display font-extrabold text-cyan-700 dark:text-cyan-400 tracking-tight">
                ¥{totalActualCost.toLocaleString()}
              </span>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">按进货基准单价 × 在库数量计算</p>
            </div>
            <div className="absolute bottom-0 inset-x-0 h-1 bg-cyan-500 opacity-60"></div>
          </div>

          {/* Card 2: 总代总货值 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150/80 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                {currentIndustry === 'medicalAgent' ? '希森美康基准出厂总值 (CNY)' : '总代出厂总货值 (CNY)'}
              </span>
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
                <Sparkles size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-display font-extrabold text-rose-700 dark:text-rose-400 tracking-tight">
                ¥{totalAgentValue.toLocaleString()}
              </span>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">按标准代理单价 × 在库数量计算</p>
            </div>
            <div className="absolute bottom-0 inset-x-0 h-1 bg-rose-500 opacity-60"></div>
          </div>

          {/* Card 3: 渠道利润总盈余 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150/80 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                {currentIndustry === 'medicalAgent' ? '国代渠道毛利差额估算' : '代理渠道毛利空间'}
              </span>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                <ArrowUpRight size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-display font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight">
                +¥{markupProfit.toLocaleString()}
              </span>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                预估进销价差率: <strong className="text-emerald-500">{totalActualCost > 0 ? ((markupProfit / totalActualCost) * 100).toFixed(1) : 0}%</strong>
              </p>
            </div>
            <div className="absolute bottom-0 inset-x-0 h-1 bg-emerald-500 opacity-60"></div>
          </div>

          {/* Card 4: 在库实体总台套 */}
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150/80 dark:border-[#2E2E35] rounded-2xl p-5 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400 dark:text-gray-500 font-bold">
                {currentIndustry === 'medicalAgent' ? '代理商在库耗材/设备总计' : currentIndustry === 'medical' ? '在库医疗设备及备件总计' : '在库安全备件总计'}
              </span>
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                <Package size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-display font-extrabold text-gray-900 dark:text-white tracking-tight">
                {totalInventoryUnits} <span className="text-xs font-normal text-gray-400">{currentIndustry === 'medicalAgent' ? '盒/台' : '台/套'}</span>
              </span>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                入库: {totalStockInSum} | 出库: {totalStockOutSum}
              </p>
            </div>
            <div className="absolute bottom-0 inset-x-0 h-1 bg-blue-500 opacity-60"></div>
          </div>
        </div>

        {/* 3. Filter and Search Inputs */}
        <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
              <Search size={14} />
            </span>
            <input
              id="inventory-search-input"
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="搜索产品名称、规格型号、条码SN条条码..."
              className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#232329] rounded-xl text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-medium"
            />
          </div>
          
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            <span className="text-xs text-gray-400 dark:text-gray-500 font-bold flex items-center gap-1 shrink-0 mr-1.5">
              <Filter size={12} />
              {currentIndustry === 'cyber' ? '安全过滤:' : '品类过滤:'}
            </span>
            {categories.map(cat => (
              <button
                id={`cat-filter-${cat}`}
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-brand-primary text-white shadow-xs'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {cat === 'All' ? '全部品类' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* 4. REDESIGNED SPREADSHEET TABLE CARD */}
        <div className="bg-white dark:bg-[#1C1C21] border border-gray-200 dark:border-[#2E2E35] rounded-3xl shadow-sm overflow-hidden">
          
          <div className="p-4 bg-gray-50/50 dark:bg-[#232329]/20 border-b border-gray-200 dark:border-[#2E2E35] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-primary animate-ping"></span>
              <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                {txt.tableTitle}
              </span>
            </div>
            <div className="text-[10px] text-gray-400 dark:text-gray-500 flex items-center gap-2">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2 bg-cyan-100 dark:bg-cyan-950 border border-cyan-300"></span>实际进价区</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2 bg-rose-100 dark:bg-rose-950 border border-rose-300"></span>总代售价区</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left border-t border-gray-200 dark:border-[#2E2E35]">
              <thead>
                {/* Visual Header Matching User Image - Row 1 */}
                <tr className="bg-gray-50 dark:bg-[#232329]/60 text-gray-600 dark:text-gray-300 text-xs font-bold divide-x divide-gray-200 dark:divide-[#2E2E35] border-b border-gray-200 dark:border-[#2E2E35]">
                  <th rowSpan={2} className="px-3 py-2 text-center w-12 font-bold bg-gray-100/50 dark:bg-gray-800/20 align-middle">序号</th>
                  <th rowSpan={2} className="px-4 py-2 min-w-[160px] text-left align-middle">产品名称</th>
                  <th rowSpan={2} className="px-4 py-2 min-w-[150px] text-left align-middle">规格型号</th>
                  <th rowSpan={2} className="px-3 py-2 text-center w-14 align-middle">单位</th>
                  <th rowSpan={2} className="px-3 py-2 text-center w-20 align-middle">入库总数</th>
                  <th rowSpan={2} className="px-3 py-2 text-center w-20 align-middle">出库总数</th>
                  <th rowSpan={2} className="px-3 py-2 text-center w-20 bg-amber-50/20 dark:bg-amber-950/10 align-middle">库存</th>
                  
                  {/* Cyan Spanned Header Column */}
                  <th colSpan={2} className="px-4 py-1 text-center bg-cyan-100/60 dark:bg-[#122b31] text-cyan-800 dark:text-cyan-300 font-extrabold uppercase tracking-wider text-[10px]">
                    实际进货
                  </th>
                  
                  {/* Pink Spanned Header Column */}
                  <th colSpan={2} className="px-4 py-1 text-center bg-rose-100/60 dark:bg-[#2d1a1d] text-rose-800 dark:text-rose-300 font-extrabold uppercase tracking-wider text-[10px]">
                    总代销售
                  </th>
                  
                  <th rowSpan={2} className="px-4 py-2 text-center w-28 bg-gray-100/30 dark:bg-gray-800/10 align-middle">业务调拨</th>
                </tr>
                {/* Visual Header Matching User Image - Row 2 */}
                <tr className="bg-gray-50 dark:bg-[#232329]/60 text-gray-600 dark:text-gray-300 text-xs font-bold divide-x divide-gray-200 dark:divide-[#2E2E35] border-b border-gray-200 dark:border-[#2E2E35]">
                  {/* Cyan actualCost pricing columns */}
                  <th className="px-4 py-1.5 text-right bg-cyan-50/40 dark:bg-[#122b31]/40 text-cyan-800 dark:text-cyan-300 font-bold min-w-[110px]">
                    实际进货价
                  </th>
                  <th className="px-4 py-1.5 text-right bg-cyan-100/20 dark:bg-[#15343c]/20 text-cyan-900 dark:text-cyan-200 font-bold min-w-[120px]">
                    实际金额
                  </th>
                  
                  {/* Pink agentPrice pricing columns */}
                  <th className="px-4 py-1.5 text-right bg-rose-50/40 dark:bg-[#2d1a1d]/40 text-rose-800 dark:text-rose-300 font-bold min-w-[110px]">
                    总代单价
                  </th>
                  <th className="px-4 py-1.5 text-right bg-rose-100/20 dark:bg-[#341e21]/20 text-rose-900 dark:text-rose-200 font-bold min-w-[120px]">
                    总代金额
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200 dark:divide-[#2E2E35] text-xs font-medium">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="text-center py-16 text-gray-400 dark:text-gray-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Boxes size={36} className="text-gray-300 dark:text-gray-600 animate-pulse" />
                        <span className="font-bold text-sm">无匹配的产品及库存记录</span>
                        <span className="text-[10px]">请调整搜索关键词或重置列表</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item, index) => {
                    const currentStock = Math.max(0, item.stockIn - item.stockOut);
                    const actualAmount = currentStock * item.actualCost;
                    const agentAmount = currentStock * item.agentPrice;
                    const isLow = currentStock <= item.threshold;
                    const isOut = currentStock === 0;
                    
                    return (
                      <tr 
                        id={`inv-row-${item.id}`}
                        key={item.id} 
                        className="hover:bg-gray-50/50 dark:hover:bg-[#232329]/10 transition duration-150 divide-x divide-gray-200 dark:divide-[#2E2E35] border-b border-gray-200 dark:border-[#2E2E35]"
                      >
                        {/* 序号 */}
                        <td className="px-3 py-3.5 text-center text-gray-400 dark:text-gray-500 font-mono font-bold bg-gray-50/30 dark:bg-gray-850/10">
                          {index + 1}
                        </td>

                        {/* 产品名称 */}
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col">
                            <span className="font-bold text-gray-950 dark:text-white flex items-center gap-1.5">
                              {item.name}
                              {isOut && (
                                <span className="inline-block text-[8px] bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400 px-1 py-0.2 rounded font-bold">
                                  缺货
                                </span>
                              )}
                            </span>
                            <span className="text-[9px] font-mono text-gray-400 dark:text-gray-500 mt-0.5 flex items-center gap-1">
                              SN: {item.serialNumber}
                              <span className="text-gray-300 dark:text-gray-700">|</span>
                              {item.warehouse.split('')[0] + item.warehouse.split('')[1] + '仓'}
                            </span>
                          </div>
                        </td>

                        {/* 规格型号 */}
                        <td className="px-4 py-3.5 font-mono text-gray-700 dark:text-gray-300 text-[11px] truncate max-w-[150px]" title={item.model}>
                          {item.model}
                        </td>

                        {/* 单位 */}
                        <td className="px-3 py-3.5 text-center text-gray-500 dark:text-gray-400 font-bold">
                          {item.unit}
                        </td>

                        {/* 入库总数 */}
                        <td className="px-3 py-3.5 text-center font-mono font-bold text-gray-900 dark:text-white text-sm">
                          {item.stockIn}
                        </td>

                        {/* 出库总数 */}
                        <td className="px-3 py-3.5 text-center font-mono text-gray-500 dark:text-gray-400 text-sm">
                          {item.stockOut}
                        </td>

                        {/* 库存 */}
                        <td className={`px-3 py-3.5 text-center font-mono text-sm font-extrabold bg-amber-50/5 dark:bg-amber-950/5 ${
                          isOut ? 'text-red-500 bg-red-50/10' : isLow ? 'text-amber-500 bg-amber-50/10' : 'text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {currentStock}
                        </td>

                        {/* 实际进货价 (Cyan Column matching image) */}
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-cyan-800 dark:text-cyan-300 bg-cyan-50/20 dark:bg-[#122b31]/30">
                          ¥{item.actualCost.toLocaleString()}
                        </td>

                        {/* 实际金额 (Cyan Column matching image) */}
                        <td className="px-4 py-3.5 text-right font-mono font-extrabold text-cyan-950 dark:text-cyan-200 bg-cyan-100/10 dark:bg-[#15343c]/20">
                          ¥{actualAmount.toLocaleString()}
                        </td>

                        {/* 总代单价 (Pink Column matching image) */}
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-rose-800 dark:text-rose-300 bg-rose-50/20 dark:bg-[#2d1a1d]/30">
                          ¥{item.agentPrice.toLocaleString()}
                        </td>

                        {/* 总代金额 (Pink Column matching image) */}
                        <td className="px-4 py-3.5 text-right font-mono font-extrabold text-rose-950 dark:text-rose-200 bg-rose-100/10 dark:bg-[#341e21]/20">
                          ¥{agentAmount.toLocaleString()}
                        </td>

                        {/* Quick Actions (业务出入库 / 编辑产品) */}
                        <td className="px-3 py-3.5 bg-gray-50/10 dark:bg-gray-850/5">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Stock In */}
                            <button
                              id={`stock-in-${item.id}`}
                              onClick={(e) => handleOpenTxModal('in', item, e)}
                              className="p-1 rounded bg-cyan-50 hover:bg-cyan-100 text-cyan-600 dark:bg-[#132c32] dark:hover:bg-[#173e47] dark:text-cyan-300 border border-cyan-150 dark:border-cyan-800 cursor-pointer hover:scale-105 transition"
                              title="登记入库 / 增加库存"
                            >
                              <Plus size={12} />
                            </button>

                            {/* Stock Out */}
                            <button
                              id={`stock-out-${item.id}`}
                              onClick={(e) => handleOpenTxModal('out', item, e)}
                              disabled={isOut}
                              className={`p-1 rounded border transition ${
                                isOut 
                                  ? 'opacity-30 cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600 border-gray-200' 
                                  : 'bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-[#2f1b1f] dark:hover:bg-[#3f2429] dark:text-rose-300 border-rose-150 dark:border-rose-800 cursor-pointer hover:scale-105'
                              }`}
                              title={isOut ? "无在库设备可出库" : "登记出库 / 调拨扣减"}
                            >
                              <ArrowDownLeft size={12} />
                            </button>

                            {/* Edit Core Details */}
                            <button
                              id={`edit-item-${item.id}`}
                              onClick={(e) => handleOpenEditModal(item, e)}
                              className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-600 dark:bg-[#1c223a] dark:hover:bg-[#242c4c] dark:text-blue-300 border border-blue-150 dark:border-blue-800 cursor-pointer hover:scale-105 transition"
                              title="编辑产品资料及单价"
                            >
                              <Edit3 size={12} />
                            </button>

                            {/* Delete Product */}
                            <button
                              id={`delete-item-${item.id}`}
                              onClick={(e) => handleDeleteItem(item.id, item.name, e)}
                              className="p-1 rounded bg-gray-50 hover:bg-red-50 text-gray-500 hover:text-red-600 dark:bg-[#1b1c21] dark:hover:bg-[#2d1b1f] border border-gray-200 dark:border-gray-800 cursor-pointer hover:scale-105 transition"
                              title="彻底移除该信创品类"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-[#1c1c21] border-t border-gray-200 dark:border-[#2E2E35] text-[11px] text-gray-400 dark:text-gray-500 flex flex-col sm:flex-row justify-between items-center gap-2">
            <span>
              双向校验数据中。当前在库在保信创防线设备共有 <strong className="text-gray-700 dark:text-gray-300">{filteredItems.length}</strong> 种，总实体数为 <strong className="text-gray-700 dark:text-gray-300">{totalInventoryUnits}</strong> 台。
            </span>
            <span className="flex items-center gap-1 text-[10px] text-brand-primary">
              <Info size={11} /> 实际金额与总代金额自动随“入库/出库”动作联动计算更新
            </span>
          </div>
        </div>
      </div>

      {/* 5. ADD / EDIT PRODUCT FORM MODAL */}
      {isFormModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 select-none animate-fade-in">
          <form onSubmit={handleSaveForm} className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4 animate-fade-in-up overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#2E2E35] pb-3.5">
              <div className="flex items-center gap-2">
                <Boxes size={18} className="text-brand-primary" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  {formMode === 'create' ? '新增信创安全整机规格' : '编辑信创整机账簿及计算基准'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Product Name */}
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  产品名称 *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="如：明御 Web 应用防火墙"
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-xl text-xs text-gray-900 dark:text-white font-bold focus:outline-none focus:border-brand-primary"
                />
              </div>

              {/* Specification Model */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  规格型号 *
                </label>
                <input
                  type="text"
                  required
                  value={formModel}
                  onChange={e => setFormModel(e.target.value)}
                  placeholder="如：WAF-5000 信创增强版"
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-xl text-xs text-gray-900 dark:text-white font-bold focus:outline-none focus:border-brand-primary"
                />
              </div>

              {/* Unit */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  单位 *
                </label>
                <select
                  value={formUnit}
                  onChange={e => setFormUnit(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-xl text-xs text-gray-900 dark:text-white font-bold focus:outline-none focus:border-brand-primary"
                >
                  <option value="台">台</option>
                  <option value="套">套</option>
                  <option value="个">个</option>
                  <option value="批">批</option>
                </select>
              </div>

              {/* Category */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  所属品类
                </label>
                <select
                  value={formCategory}
                  onChange={e => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-xl text-xs text-gray-900 dark:text-white font-bold focus:outline-none focus:border-brand-primary"
                >
                  {categories.filter(c => c !== 'All').map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {/* Serial Number */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  物理条码 SN 号
                </label>
                <input
                  type="text"
                  value={formSerialNumber}
                  onChange={e => setFormSerialNumber(e.target.value)}
                  placeholder="AH-WAF-2026-XXXX"
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-xl text-xs text-gray-900 dark:text-white font-mono focus:outline-none focus:border-brand-primary"
                />
              </div>

              {/* Stock In */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  累计入库总数 (台/套)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formStockIn}
                  onChange={e => setFormStockIn(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-xl text-xs font-mono font-bold text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              {/* Stock Out */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  累计出库总数 (台/套)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formStockOut}
                  onChange={e => setFormStockOut(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-xl text-xs font-mono font-bold text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                />
              </div>

              {/* Actual Cost Price (Cyan Indicator) */}
              <div className="bg-cyan-50/20 dark:bg-cyan-950/20 p-3 rounded-xl border border-cyan-200/50 dark:border-cyan-900/30">
                <label className="block text-[11px] font-bold text-cyan-700 dark:text-cyan-400 uppercase mb-1">
                  实际进货单价 (RMB) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formActualCost}
                  onChange={e => setFormActualCost(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-1.5 border border-cyan-200 dark:border-cyan-800 bg-white dark:bg-[#1C1C21] rounded-lg text-xs font-mono font-extrabold text-cyan-800 dark:text-cyan-300 focus:outline-none"
                />
                <span className="text-[9px] text-cyan-600/80 mt-1 block">将用来多维联动核算“实际金额”</span>
              </div>

              {/* Agent Sales Price (Pink Indicator) */}
              <div className="bg-rose-50/20 dark:bg-rose-950/20 p-3 rounded-xl border border-rose-200/50 dark:border-rose-900/30">
                <label className="block text-[11px] font-bold text-rose-700 dark:text-rose-400 uppercase mb-1">
                  总代销售单价 (RMB) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formAgentPrice}
                  onChange={e => setFormAgentPrice(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-1.5 border border-rose-200 dark:border-rose-800 bg-white dark:bg-[#1C1C21] rounded-lg text-xs font-mono font-extrabold text-rose-800 dark:text-rose-300 focus:outline-none"
                />
                <span className="text-[9px] text-rose-600/80 mt-1 block">出厂代理报价，核算“总代金额”</span>
              </div>

              {/* Warehouse Location */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  存放物理仓库
                </label>
                <select
                  value={formWarehouse}
                  onChange={e => setFormWarehouse(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-xl text-xs text-gray-900 dark:text-white font-bold focus:outline-none focus:border-brand-primary"
                >
                  <option value="杭州一号信创备件仓">杭州一号信创备件仓</option>
                  <option value="上海安全服务中心仓">上海安全服务中心仓</option>
                  <option value="杭州二号高抗托管仓">杭州二号高抗托管仓</option>
                  <option value="北京等保交付示范中心">北京等保交付示范中心</option>
                </select>
              </div>

              {/* Low stock threshold */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  安全库存预警低位
                </label>
                <input
                  type="number"
                  min="0"
                  value={formThreshold}
                  onChange={e => setFormThreshold(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-xl text-xs font-mono font-bold text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            {/* Modal actions footer */}
            <div className="flex gap-3 pt-4 border-t border-gray-150 dark:border-[#2E2E35]">
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                className="flex-1 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-50 transition cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-brand-primary text-white text-xs font-bold rounded-xl shadow-md hover:opacity-90 active:scale-95 transition cursor-pointer"
              >
                确认保存规格
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 6. STOCK IN/OUT TRANSACTION MODAL */}
      {isTxModalOpen && txItem && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 select-none animate-fade-in">
          <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-5 animate-fade-in-up">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#2E2E35] pb-3.5">
              <div className="flex items-center gap-2">
                <Boxes size={18} className="text-brand-primary" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  信创安全物理流调拨 - {txType === 'in' ? '登记入库' : '核销出库'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTxModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition"
              >
                ✕
              </button>
            </div>

            {/* Target Item Details */}
            <div className="p-3 bg-gray-50 dark:bg-[#232329]/40 border border-gray-150/40 dark:border-gray-700/20 rounded-xl space-y-1 text-xs">
              <div className="flex justify-between font-bold text-gray-900 dark:text-white">
                <span>{txItem.name}</span>
                <span className="font-mono text-gray-500">{txItem.serialNumber}</span>
              </div>
              <p className="text-gray-400 dark:text-gray-500 text-[11px]">{txItem.model}</p>
              
              <div className="flex justify-between pt-1.5 border-t border-dashed border-gray-200/50 dark:border-gray-700/20 text-[11px] mt-1.5">
                <span className="text-gray-400">入库总数: <strong className="text-gray-700 dark:text-gray-300 font-mono">{txItem.stockIn} {txItem.unit}</strong></span>
                <span className="text-gray-400">出库总数: <strong className="text-gray-700 dark:text-gray-300 font-mono">{txItem.stockOut} {txItem.unit}</strong></span>
                <span className="text-brand-primary">当前库存: <strong className="font-mono font-extrabold">{Math.max(0, txItem.stockIn - txItem.stockOut)} {txItem.unit}</strong></span>
              </div>
            </div>

            {/* Inputs */}
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  变更数量 ({txItem.unit}) *
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTxQuantity(q => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300 transition"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={txType === 'out' ? Math.max(0, txItem.stockIn - txItem.stockOut) : undefined}
                    value={txQuantity}
                    onChange={e => setTxQuantity(Math.max(1, Number(e.target.value)))}
                    className="flex-1 text-center py-1 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-lg text-xs font-mono font-bold text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setTxQuantity(q => q + 1)}
                    className="w-8 h-8 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300 transition"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  责任调配核销人 (Operator) *
                </label>
                <select
                  value={txOperator}
                  onChange={e => setTxOperator(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-lg text-xs text-gray-900 dark:text-white font-bold focus:outline-none"
                >
                  <option value="邓正春">邓正春 (业务销售部经理)</option>
                  <option value="段振华">段振华 (售前交付部负责人)</option>
                  <option value="钱丽云">钱丽云 (商务主管)</option>
                  <option value="admin">admin (超级系统管理员)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">
                  备注事由 / 关联合同号
                </label>
                <textarea
                  rows={2}
                  value={txReason}
                  onChange={e => setTxReason(e.target.value)}
                  placeholder="如：对接吉利控股集团信创交付合同 AH-CON-2026"
                  className="w-full p-2.5 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#232329] rounded-lg text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-medium"
                />
              </div>
            </div>

            {/* Actions footer */}
            <div className="flex gap-3 pt-3.5 border-t border-gray-150 dark:border-[#2E2E35]">
              <button
                type="button"
                onClick={() => setIsTxModalOpen(false)}
                className="flex-1 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-50 transition cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmTx}
                className={`flex-1 py-2 text-white text-xs font-bold rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  txType === 'in' 
                    ? 'bg-cyan-600 hover:bg-cyan-700 shadow-cyan-500/10' 
                    : 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/10'
                }`}
              >
                {txType === 'in' ? <Plus size={13} /> : <ArrowDownLeft size={13} />}
                <span>确认{txType === 'in' ? '登记入库' : '核销出库'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
