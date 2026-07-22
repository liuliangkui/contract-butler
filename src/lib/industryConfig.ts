/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Boxes, LayoutDashboard, Landmark, FileText, Building2, Trash2, ShieldAlert, User, ShieldCheck,
  Activity, Shield, Cpu, BookOpen, Hammer
} from 'lucide-react';

export type IndustryType = 'general' | 'medical' | 'cyber' | 'education' | 'construction' | 'medicalAgent';

export interface NavigationItem {
  id: string;
  label: string;
  icon: any;
  roleRequired?: string;
}

export interface IndustryConfig {
  id: IndustryType;
  name: string; // 行业名称
  brandName: string; // 专属品牌名称
  subTitle: string; // 副标题
  description: string; // 行业特点描述
  themeColor: string; // 主题色调预设 (Tailwind class)
  
  // 功能特性开关
  features: {
    hasInventory: boolean; // 是否包含硬件实体库存管理
    hasAdvanceFunding: boolean; // 是否包含垫资与资金链分析
    hasEquipmentTracking: boolean; // 是否包含设备维保与生命周期追溯
    hasMilestonePercentage: boolean; // 是否强制校验节点百分比
  };
  
  // 自定义术语词典 (数据映射)
  terminology: {
    merchantLabel: string; // "商户/客户" 术语名称 (如：医院, 采购单位, 业主)
    contractLabel: string; // "合同" 术语名称 (如：采购合同, 维保协议, 工程总包)
    salespersonLabel: string; // "业务员" 术语名称 (如：客户经理, 项目负责人)
    milestoneLabel: string; // "收款节点" 术语名称 (如：阶段款, 进度款, 预付款)
    projectNameLabel: string; // "项目名称" 术语名称
  };
  
  // 行业专属快捷命令 / 快捷方式建议
  suggestedCommands: {
    text: string;
    action: string;
    category: string;
  }[];
}

export const INDUSTRY_REGISTRY: Record<IndustryType, IndustryConfig> = {
  general: {
    id: 'general',
    name: '通用科技云服务',
    brandName: '智能应收科技集团',
    subTitle: '通用科技与软件研发行业回款与台账系统',
    description: '围绕阿里云、腾讯云等头部云厂商，提供云计算算力、定制化软件开发与系统集成合同的回款核销和收尾账款跟踪。',
    themeColor: 'brand-primary',
    features: {
      hasInventory: false,
      hasAdvanceFunding: true,
      hasEquipmentTracking: false,
      hasMilestonePercentage: false
    },
    terminology: {
      merchantLabel: '客户名称',
      contractLabel: '合同名称',
      salespersonLabel: '销售经理',
      milestoneLabel: '回款节点',
      projectNameLabel: '关联项目'
    },
    suggestedCommands: [
      { text: '查看收款透视大厅', action: 'navigate-pivot', category: 'navigation' },
      { text: '录入一笔回款账目', action: 'quick-book', category: 'action' },
      { text: '智能Gemini解析合同', action: 'trigger-ai', category: 'action' }
    ]
  },
  
  medical: {
    id: 'medical',
    name: '医疗设备与智慧医院',
    brandName: '爱康医疗装备科技集团',
    subTitle: '三甲医院与卫健委放射、检验及信息化回款台账系统',
    description: '专注于螺旋CT、核磁共振(MRI)医疗器械采购，HIS/PACS数字化系统集成与试剂耗材采购合同的动态回款管控与全流程管理。',
    themeColor: 'emerald-600',
    features: {
      hasInventory: false,
      hasAdvanceFunding: false,
      hasEquipmentTracking: true,
      hasMilestonePercentage: true
    },
    terminology: {
      merchantLabel: '采购医院/单位',
      contractLabel: '设备采购/维保协议',
      salespersonLabel: '学术推广经理',
      milestoneLabel: '设备交付节点',
      projectNameLabel: '科室建设项目'
    },
    suggestedCommands: [
      { text: '查看三甲客户透视', action: 'navigate-pivot', category: 'navigation' },
      { text: '设备调试交付尾款确认', action: 'quick-book', category: 'action' },
      { text: 'Gemini一键提取医院账单', action: 'trigger-ai', category: 'action' }
    ]
  },
  
  cyber: {
    id: 'cyber',
    name: '网络安全信创设备',
    brandName: '安恒信创安全科技集团',
    subTitle: '等保合规安全、WAF、态势感知及软硬一体回款系统',
    description: '以等保2.0合规为主线，整合综合审计日志系统、明御WAF硬件库房存货以及APT威胁防御巡检合同的精细化财务核销与实体物资出入库看板。',
    themeColor: 'blue-600',
    features: {
      hasInventory: true,
      hasAdvanceFunding: true,
      hasEquipmentTracking: false,
      hasMilestonePercentage: false
    },
    terminology: {
      merchantLabel: '政企客户/单位',
      contractLabel: '网络安全服务合同',
      salespersonLabel: '大客户销售(安全)',
      milestoneLabel: '过检/安全巡检阶段',
      projectNameLabel: '等保建设项目'
    },
    suggestedCommands: [
      { text: '查看WAF防火墙硬件库房', action: 'navigate-inventory', category: 'navigation' },
      { text: '过检交付尾款快速销账', action: 'quick-book', category: 'action' },
      { text: '审计日志不可篡改记录追溯', action: 'navigate-logs', category: 'navigation' }
    ]
  },

  education: {
    id: 'education',
    name: '基础教育与高校科研 (规划中)',
    brandName: '学致科研教学科技公司',
    subTitle: '大专院校实训室设备与教育信息化回款台账系统',
    description: '适用于高教/普教的物理实训室建设、智慧教室改造及大型科研仪器采购项目的回款跟踪，支持校方多部门联合验收节点。',
    themeColor: 'indigo-600',
    features: {
      hasInventory: true,
      hasAdvanceFunding: false,
      hasEquipmentTracking: true,
      hasMilestonePercentage: true
    },
    terminology: {
      merchantLabel: '大专院校/教育局',
      contractLabel: '科研/实训采购合同',
      salespersonLabel: '高校大客户经理',
      milestoneLabel: '校方联合验收节点',
      projectNameLabel: '学科重点建设项目'
    },
    suggestedCommands: [
      { text: '查看实训室存货', action: 'navigate-inventory', category: 'navigation' },
      { text: '一键提取科研合同细节', action: 'trigger-ai', category: 'action' }
    ]
  },

  construction: {
    id: 'construction',
    name: '建筑与路桥工程 (规划中)',
    brandName: '中交路桥基础工程局',
    subTitle: '大型路桥基础建设与机械设备租赁工程回款系统',
    description: '专门针对总包/分包模式下的工程进度款（按计量确认支付）、预付款返还、劳务分包以及质量保证金（质保期结清）的精细化账期看板。',
    themeColor: 'amber-600',
    features: {
      hasInventory: false,
      hasAdvanceFunding: true,
      hasEquipmentTracking: true,
      hasMilestonePercentage: true
    },
    terminology: {
      merchantLabel: '业主/发包单位',
      contractLabel: '工程施工分包合同',
      salespersonLabel: '工程项目经理',
      milestoneLabel: '形象进度计量款',
      projectNameLabel: '标段建设项目'
    },
    suggestedCommands: [
      { text: '查看项目形象进度款', action: 'navigate-pivot', category: 'navigation' },
      { text: '进度款计量快速入账', action: 'quick-book', category: 'action' }
    ]
  },

  medicalAgent: {
    id: 'medicalAgent',
    name: '医疗渠道代理业务 (希森美康)',
    brandName: '广州华鑫科技',
    subTitle: '日本希森美康设备国代渠道商及商机报备系统',
    description: '核心代理商模式：管理全国50+省份代理商、每家省代管理10-20家渠道商。以商机意向保护、首尾款到账、跨区报备 collision 审核、出货保护、特价折扣申请及15天周报跟进为核心。',
    themeColor: 'emerald-700',
    features: {
      hasInventory: true,
      hasAdvanceFunding: true,
      hasEquipmentTracking: true,
      hasMilestonePercentage: true
    },
    terminology: {
      merchantLabel: '代理商/渠道伙伴',
      contractLabel: '设备销售合同',
      salespersonLabel: '省区大区经理',
      milestoneLabel: '收款返利节点',
      projectNameLabel: '招标商机意向'
    },
    suggestedCommands: [
      { text: '查看省代及渠道商名录', action: 'navigate-panorama', category: 'navigation' },
      { text: '提交跨省报备 collision 审查', action: 'quick-book', category: 'action' },
      { text: '录入季度出货保护指标', action: 'navigate-inventory', category: 'navigation' }
    ]
  }
};

/**
 * 依据当前选定行业获取其配置信息
 */
export function getIndustryConfig(industryId?: 'medical' | 'cyber' | 'general' | string): IndustryConfig {
  const matched = (industryId || 'general') as IndustryType;
  return INDUSTRY_REGISTRY[matched] || INDUSTRY_REGISTRY['general'];
}

/**
 * 动态根据行业配置翻译特定的菜单和字段
 */
export function getLocalizedField(key: string, industryConfig: IndustryConfig, defaultVal: string): string {
  const terminology = industryConfig.terminology as any;
  if (terminology[key]) {
    return terminology[key];
  }
  return defaultVal;
}
