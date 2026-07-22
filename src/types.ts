/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum MerchantStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE'
}

export interface Merchant {
  id: string;
  name: string;
  code: string; // 统一社会信用代码/组织机构代码
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  status: MerchantStatus;
  createTime: string; // ISO 8601 UTC
  updateTime: string; // ISO 8601 UTC
  isDeleted: boolean;
}

export enum ContractStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  FINISHED = 'FINISHED',
  SUSPENDED = 'SUSPENDED'
}

export interface Contract {
  id: string;
  name: string;
  number: string; // 合同编号
  merchantId: string;
  merchantName?: string; // Denormalized for quick frontend render
  amount: number; // 合同总金额
  currency: string; // CNY, USD, EUR, JPY, KRW
  signDate: string; // YYYY-MM-DD
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: ContractStatus;
  archivePath: string | null; // 本地附件智能镜像归档路径
  archiveFileName: string | null;
  // 新增台账字段
  salesperson?: string; // 销售人员姓名
  projectName?: string; // 项目名称
  hasAdvanceFunding?: boolean; // 是否存在垫资
  advanceAmount?: number; // 垫资金额
  advanceRatio?: number; // 垫资比例 (%)
  createTime: string; // ISO 8601 UTC
  updateTime: string; // ISO 8601 UTC
  isDeleted: boolean;
}

export enum MilestoneStatus {
  PENDING = 'PENDING', // 待收款
  PARTIAL = 'PARTIAL', // 部分收款
  COMPLETED = 'COMPLETED', // 已收齐
  OVERPAID = 'OVERPAID', // 超额收款
  TOLERATED = 'TOLERATED' // 容差自动平账
}

export interface PaymentHistoryItem {
  id: string;
  amount: number;
  date: string;
  note?: string | null;
  operator?: string;
  timestamp: string;
}

export interface Milestone {
  id: string;
  contractId: string;
  contractName?: string; // Denormalized
  contractNumber?: string; // Denormalized
  name: string; // 阶段名称 (如：首付款、阶段款、尾款)
  expectedAmount: number; // 应收金额
  expectedDate: string; // 应收日期 YYYY-MM-DD
  receivedAmount: number; // 已收金额
  actualReceiveDate: string | null; // 实际收款日期 YYYY-MM-DD
  status: MilestoneStatus;
  toleranceReason: string | null; // 容差平账原因 (如：抹零、手续费扣除)
  createTime: string; // ISO 8601 UTC
  updateTime: string; // ISO 8601 UTC
  isDeleted: boolean;
  payments?: PaymentHistoryItem[];
}

export enum UserRole {
  ADMIN = 'ADMIN', // 超级管理员
  OPERATOR = 'OPERATOR' // 业务操作员
}

export interface UserSession {
  username: string;
  role: UserRole;
  lastLogin: string;
}

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  RESTORE = 'RESTORE',
  RECONCILE = 'RECONCILE',
  BACKUP = 'BACKUP',
  RESTORE_DB = 'RESTORE_DB',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT'
}

export interface AuditLog {
  id: string;
  operator: string;
  role: UserRole;
  action: AuditAction;
  module: string; // e.g., 'Merchants', 'Contracts', 'Milestones', 'Auth', 'Backup'
  description: string;
  timestamp: string; // ISO 8601 UTC
}

export interface SystemSettings {
  toleranceLimit: number; // 动态容差阈值 (默认 5 元)
  language: 'zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko';
  theme: 'light' | 'dark';
  autoBackup: boolean;
  archiveRule: string; // 归档规则配置 (如：按年份/客户分类)
  companyName?: string; // 公司/组织名称
  currentIndustry?: 'medical' | 'cyber' | 'general' | 'medicalAgent'; // 模拟行业数据
  systemCleared?: boolean; // 是否已被一键清空
}

export interface DashboardStats {
  totalContracts: number;
  activeContracts: number;
  totalContractAmount: number; // CNY equivalent or individual sum
  totalReceived: number;
  totalPending: number;
  totalOverdue: number;
  milestonesTrend: { month: string; expected: number; received: number; signed: number }[];
  statusDistribution: { name: string; value: number }[];
  overdueMilestones: Milestone[];
  upcomingMilestones: Milestone[];
}

export interface TelemetryEvent {
  id: string;
  name: string;
  category: string;
  description: string;
  timestamp: string;
  operator: string;
  page: string;
  metadata?: string;
}

export interface DatabaseSchema {
  merchants: Merchant[];
  contracts: Contract[];
  milestones: Milestone[];
  logs: AuditLog[];
  settings: SystemSettings;
  users: { username: string; passwordHash: string; role: UserRole; password?: string; createTime?: string }[];
  events: TelemetryEvent[];
}
