/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * JSON File-backed Local Contract Database
 * Zero native dependencies — works everywhere (Node.js, Electron, any platform).
 * Public API identical to the original SQLite version.
 */

import path from 'path';
import fs from 'fs';
import os from 'os';
import {
  Merchant, MerchantStatus,
  Contract, ContractStatus,
  Milestone, MilestoneStatus,
  AuditLog, AuditAction, UserRole, SystemSettings, DashboardStats,
  TelemetryEvent, DatabaseSchema
} from '../types.js';
import { generateId } from '../lib/utils.js';
import { generateMockDatabase } from './mockData.js';

// ─── Storage paths ────────────────────────────────────────────────────────
function resolveDataDir(): string {
  const configured = process.env.DATABASE_DIR;
  if (configured) return configured;

  const cwdPath = path.join(process.cwd(), 'data');
  try {
    if (!fs.existsSync(cwdPath)) fs.mkdirSync(cwdPath, { recursive: true });
    return cwdPath;
  } catch {
    // cwd not writable (e.g. inside .app bundle) → use system temp
    const tmpPath = path.join(os.tmpdir(), 'ai-butler-data');
    if (!fs.existsSync(tmpPath)) fs.mkdirSync(tmpPath, { recursive: true });
    return tmpPath;
  }
}

const DATA_DIR = resolveDataDir();
const DB_FILE_PATH = path.join(DATA_DIR, 'contract_manager_db.json');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
const ARCHIVES_DIR = path.join(DATA_DIR, 'archives');

[BACKUPS_DIR, ARCHIVES_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ─── Defaults ──────────────────────────────────────────────────────────────
const DEFAULT_SETTINGS: SystemSettings = {
  toleranceLimit: 5,
  language: 'zh-CN',
  theme: 'light',
  autoBackup: true,
  archiveRule: '{merchant}/{year}',
  companyName: '智能应收科技集团'
};

// ─── Helpers ──────────────────────────────────────────────────────────────
function nowISO(): string {
  return new Date().toISOString();
}

function safeWriteFile(filePath: string, dataString: string): void {
  const tmpPath = `${filePath}.tmp`;
  try {
    fs.writeFileSync(tmpPath, dataString, 'utf8');
    fs.renameSync(tmpPath, filePath);
  } catch (error) {
    if (fs.existsSync(tmpPath)) { try { fs.unlinkSync(tmpPath); } catch {} }
    throw new Error(`Database write failed: ${(error as Error).message}`);
  }
}

// ─── DB Class ──────────────────────────────────────────────────────────────
export class LocalContractDB {
  private static instance: LocalContractDB;
  private memoryCache: DatabaseSchema | null = null;
  private currentOperator: string = 'Admin';
  private currentRole: UserRole = UserRole.ADMIN;

  private constructor() {
    this.loadDatabase();
  }

  public static getInstance(): LocalContractDB {
    if (!LocalContractDB.instance) {
      LocalContractDB.instance = new LocalContractDB();
    }
    return LocalContractDB.instance;
  }

  public setOperator(username: string, role: UserRole) {
    this.currentOperator = username;
    this.currentRole = role;
  }

  private getTimestamp(): string {
    return new Date().toISOString();
  }

  // ─── Load / Save ─────────────────────────────────────────────────────────
  private loadDatabase(): void {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const raw = fs.readFileSync(DB_FILE_PATH, 'utf8');
        this.memoryCache = JSON.parse(raw) as DatabaseSchema;
        this.ensureDefaults();
      } else {
        this.initializeWithMockData();
      }
    } catch (error) {
      console.error('Failed to load database:', error);
      this.initializeWithMockData();
    }
  }

  private ensureDefaults(): void {
    if (!this.memoryCache) return;
    if (!this.memoryCache.users) this.memoryCache.users = [];
    if (!this.memoryCache.events) this.memoryCache.events = [];
    if (!this.memoryCache.settings) this.memoryCache.settings = { ...DEFAULT_SETTINGS };
    if (!this.memoryCache.settings.companyName) this.memoryCache.settings.companyName = '智能应收科技集团';

    // Ensure default users exist (don't overwrite existing passwords)
    const adminUser = this.memoryCache.users.find(u => u.username.toLowerCase() === 'admin');
    if (!adminUser) {
      this.memoryCache.users.push({ username: 'admin', passwordHash: 'admin', password: 'admin', role: UserRole.ADMIN });
    } else if (!adminUser.password && !adminUser.passwordHash) {
      adminUser.password = 'admin'; adminUser.passwordHash = 'admin';
    }
    const opUser = this.memoryCache.users.find(u => u.username.toLowerCase() === 'operator');
    if (!opUser) {
      this.memoryCache.users.push({ username: 'operator', passwordHash: 'operator', password: 'operator', role: UserRole.OPERATOR });
    } else if (!opUser.password && !opUser.passwordHash) {
      opUser.password = 'operator'; opUser.passwordHash = 'operator';
    }

    // Auto-upgrade small datasets to mock 100 contracts
    if ((!this.memoryCache.contracts || this.memoryCache.contracts.length < 20) && !this.memoryCache.settings.systemCleared) {
      console.log('Upgrading small dataset to 100 entries...');
      this.initializeWithMockData();
    } else {
      this.saveDatabase();
    }
  }

  public saveDatabase(): void {
    if (!this.memoryCache) return;
    try {
      const serialized = JSON.stringify(this.memoryCache, null, 2);
      safeWriteFile(DB_FILE_PATH, serialized);
    } catch (error) {
      console.error('Database write error:', error);
      throw error;
    }
  }

  // ─── Mock Data ───────────────────────────────────────────────────────────
  public initializeWithMockData(industry: 'medical' | 'cyber' | 'general' | 'medicalAgent' = 'general'): void {
    console.log(`Generating mock data for industry: ${industry}...`);
    this.memoryCache = generateMockDatabase(industry, this.memoryCache?.settings);
    console.log(`Database initialized: ${this.memoryCache.merchants.length} merchants, ${this.memoryCache.contracts.length} contracts`);
  }

  public switchIndustry(industry: 'medical' | 'cyber' | 'general' | 'medicalAgent'): void {
    const prevName = this.memoryCache?.settings?.companyName || '系统';
    this.initializeWithMockData(industry);
    const newName = this.memoryCache?.settings?.companyName || '系统';
    this.logAudit(AuditAction.RESTORE_DB, 'System',
      `切换演示行业数据至: ${industry === 'medical' ? '医疗' : industry === 'cyber' ? '网络安全' : '通用'}，组织更名为 [${newName}]`);
  }

  // ─── Audit Logging ──────────────────────────────────────────────────────
  public logAudit(action: AuditAction, module: string, description: string): void {
    if (!this.memoryCache) return;
    const log: AuditLog = {
      id: generateId('log'),
      operator: this.currentOperator,
      role: this.currentRole,
      action,
      module,
      description,
      timestamp: this.getTimestamp()
    };
    this.memoryCache.logs.unshift(log);
    if (this.memoryCache.logs.length > 1000) this.memoryCache.logs = this.memoryCache.logs.slice(0, 1000);
    this.saveDatabase();
  }

  // ─── Settings ───────────────────────────────────────────────────────────
  public getSettings(): SystemSettings {
    return this.memoryCache?.settings || { ...DEFAULT_SETTINGS };
  }

  public updateSettings(updates: Partial<SystemSettings>): SystemSettings {
    if (!this.memoryCache) throw new Error('Database not loaded');
    this.memoryCache.settings = { ...this.memoryCache.settings, ...updates };
    this.saveDatabase();
    this.logAudit(AuditAction.UPDATE, 'Settings', '更新系统设置项');
    return this.memoryCache.settings;
  }

  // ─── Merchants CRUD ─────────────────────────────────────────────────────
  public getMerchants(): Merchant[] {
    return (this.memoryCache?.merchants || []).filter(m => !m.isDeleted);
  }

  public createMerchant(merchant: Omit<Merchant, 'id' | 'createTime' | 'updateTime' | 'isDeleted'>): Merchant {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const newMerchant: Merchant = {
      ...merchant,
      id: generateId('mer'),
      createTime: this.getTimestamp(),
      updateTime: this.getTimestamp(),
      isDeleted: false
    };
    this.memoryCache.merchants.push(newMerchant);
    this.saveDatabase();
    this.logAudit(AuditAction.CREATE, 'Merchants', `创建客户: ${newMerchant.name}`);
    return newMerchant;
  }

  public updateMerchant(id: string, updates: Partial<Merchant>): Merchant {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const index = this.memoryCache.merchants.findIndex(m => m.id === id && !m.isDeleted);
    if (index === -1) throw new Error('Merchant not found');
    this.memoryCache.merchants[index] = {
      ...this.memoryCache.merchants[index],
      ...updates,
      updateTime: this.getTimestamp()
    };
    this.saveDatabase();
    this.logAudit(AuditAction.UPDATE, 'Merchants', `更新客户: ${this.memoryCache.merchants[index].name}`);
    return this.memoryCache.merchants[index];
  }

  public deleteMerchant(id: string): void {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const index = this.memoryCache.merchants.findIndex(m => m.id === id && !m.isDeleted);
    if (index === -1) throw new Error('Merchant not found');
    this.memoryCache.merchants[index].isDeleted = true;
    this.memoryCache.merchants[index].updateTime = this.getTimestamp();
    const contracts = this.memoryCache.contracts.filter(c => c.merchantId === id && !c.isDeleted);
    contracts.forEach(c => this.deleteContract(c.id));
    this.saveDatabase();
    this.logAudit(AuditAction.DELETE, 'Merchants', `软删除客户: ${this.memoryCache.merchants[index].name}，联动删除 ${contracts.length} 份合同`);
  }

  // ─── Contracts CRUD ─────────────────────────────────────────────────────
  public getContracts(): Contract[] {
    return (this.memoryCache?.contracts || []).filter(c => !c.isDeleted).map(c => {
      const merchant = this.memoryCache?.merchants.find(m => m.id === c.merchantId);
      return { ...c, merchantName: merchant?.name || '' };
    });
  }

  public getContractMilestones(contractId: string): Milestone[] {
    if (!this.memoryCache) return [];
    return this.memoryCache.milestones.filter(m => m.contractId === contractId && !m.isDeleted);
  }

  public createContract(contract: Omit<Contract, 'id' | 'createTime' | 'updateTime' | 'isDeleted'> & { milestones?: { name: string; expectedAmount: number; expectedDate: string }[] }): Contract {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const { milestones: incomingMilestones, ...contractData } = contract;
    const merchant = this.memoryCache.merchants.find(m => m.id === contractData.merchantId);
    const newContract: Contract = {
      ...contractData,
      merchantName: merchant?.name || '',
      id: generateId('con'),
      createTime: this.getTimestamp(),
      updateTime: this.getTimestamp(),
      isDeleted: false
    };
    this.memoryCache.contracts.push(newContract);
    if (Array.isArray(incomingMilestones)) {
      incomingMilestones.forEach(m => {
        this.memoryCache!.milestones.push({
          id: generateId('mil'),
          contractId: newContract.id,
          contractName: newContract.name,
          contractNumber: newContract.number,
          name: m.name,
          expectedAmount: Number(m.expectedAmount) || 0,
          expectedDate: m.expectedDate,
          receivedAmount: 0,
          actualReceiveDate: null,
          status: MilestoneStatus.PENDING,
          toleranceReason: null,
          createTime: this.getTimestamp(),
          updateTime: this.getTimestamp(),
          isDeleted: false
        });
      });
    }
    this.saveDatabase();
    this.logAudit(AuditAction.CREATE, 'Contracts',
      `新建合同: ${newContract.name} (编号: ${newContract.number}, 金额: ${newContract.amount})` +
      (Array.isArray(incomingMilestones) && incomingMilestones.length > 0 ? `，初始化 ${incomingMilestones.length} 个收款阶段` : ''));
    return newContract;
  }

  public updateContract(id: string, updates: Partial<Contract> & { milestones?: any[] }): Contract {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const index = this.memoryCache.contracts.findIndex(c => c.id === id && !c.isDeleted);
    if (index === -1) throw new Error('Contract not found');
    const { milestones: incomingMilestones, ...contractUpdates } = updates;
    const merchant = this.memoryCache.merchants.find(m => m.id === (contractUpdates.merchantId || this.memoryCache!.contracts[index].merchantId));
    const updated: Contract = {
      ...this.memoryCache.contracts[index],
      ...contractUpdates,
      merchantName: merchant?.name || this.memoryCache.contracts[index].merchantName,
      updateTime: this.getTimestamp()
    };
    this.memoryCache.contracts[index] = updated;

    // Sync denormalized milestone fields
    this.memoryCache.milestones.forEach((m, idx) => {
      if (m.contractId === id) {
        this.memoryCache!.milestones[idx] = { ...m, contractName: updated.name, contractNumber: updated.number };
      }
    });

    if (Array.isArray(incomingMilestones)) {
      const incomingIds = new Set(incomingMilestones.filter(m => m.id).map(m => m.id));
      this.memoryCache.milestones.forEach((m, idx) => {
        if (m.contractId === id && !m.isDeleted && m.id && !incomingIds.has(m.id)) {
          this.memoryCache!.milestones[idx].isDeleted = true;
          this.memoryCache!.milestones[idx].updateTime = this.getTimestamp();
        }
      });
      incomingMilestones.forEach(m => {
        if (m.id && m.id.startsWith('mil_')) {
          const mIdx = this.memoryCache!.milestones.findIndex(item => item.id === m.id);
          if (mIdx !== -1) {
            this.memoryCache!.milestones[mIdx] = {
              ...this.memoryCache!.milestones[mIdx],
              name: m.name, expectedAmount: Number(m.expectedAmount) || 0, expectedDate: m.expectedDate,
              updateTime: this.getTimestamp(), isDeleted: false
            };
          }
        } else {
          this.memoryCache!.milestones.push({
            id: generateId('mil'),
            contractId: id, contractName: updated.name, contractNumber: updated.number,
            name: m.name, expectedAmount: Number(m.expectedAmount) || 0, expectedDate: m.expectedDate,
            receivedAmount: m.receivedAmount || 0, actualReceiveDate: m.actualReceiveDate || null,
            status: m.status || MilestoneStatus.PENDING, toleranceReason: m.toleranceReason || null,
            createTime: this.getTimestamp(), updateTime: this.getTimestamp(), isDeleted: false
          });
        }
      });
    }
    this.saveDatabase();
    this.logAudit(AuditAction.UPDATE, 'Contracts', `修改合同 ${updated.name}`);
    return updated;
  }

  public deleteContract(id: string): void {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const index = this.memoryCache.contracts.findIndex(c => c.id === id && !c.isDeleted);
    if (index === -1) throw new Error('Contract not found');
    this.memoryCache.contracts[index].isDeleted = true;
    this.memoryCache.contracts[index].updateTime = this.getTimestamp();
    this.memoryCache.milestones.forEach(m => {
      if (m.contractId === id) { m.isDeleted = true; m.updateTime = this.getTimestamp(); }
    });
    this.saveDatabase();
    this.logAudit(AuditAction.DELETE, 'Contracts', `软删除合同: ${this.memoryCache.contracts[index].name}`);
  }

  // ─── Milestones CRUD ────────────────────────────────────────────────────
  public getMilestones(): Milestone[] {
    return (this.memoryCache?.milestones || []).filter(m => !m.isDeleted).map(m => {
      const contract = this.memoryCache?.contracts.find(c => c.id === m.contractId);
      return { ...m, contractName: contract?.name || '', contractNumber: contract?.number || '' };
    });
  }

  public createMilestone(milestone: Omit<Milestone, 'id' | 'createTime' | 'updateTime' | 'isDeleted'>): Milestone {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const newMilestone: Milestone = {
      ...milestone,
      id: generateId('mil'),
      createTime: this.getTimestamp(),
      updateTime: this.getTimestamp(),
      isDeleted: false
    };
    this.memoryCache.milestones.push(newMilestone);
    this.saveDatabase();
    this.logAudit(AuditAction.CREATE, 'Milestones', `为合同 ${newMilestone.contractId} 添加收款阶段: ${newMilestone.name}`);
    return newMilestone;
  }

  public reconcileMilestone(id: string, receivedAmount: number, actualReceiveDate: string, toleranceReason: string | null = null, isIncremental: boolean = false): Milestone {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const index = this.memoryCache.milestones.findIndex(m => m.id === id && !m.isDeleted);
    if (index === -1) throw new Error('Milestone not found');
    const m = this.memoryCache.milestones[index];
    const finalAmount = isIncremental ? (m.receivedAmount || 0) + receivedAmount : receivedAmount;
    const diff = m.expectedAmount - finalAmount;
    const tolLimit = this.memoryCache.settings.toleranceLimit;

    let status: MilestoneStatus = MilestoneStatus.PENDING;
    if (finalAmount === 0) status = MilestoneStatus.PENDING;
    else if (finalAmount === m.expectedAmount) status = MilestoneStatus.COMPLETED;
    else if (finalAmount > m.expectedAmount) status = MilestoneStatus.OVERPAID;
    else if (Math.abs(diff) <= tolLimit) status = MilestoneStatus.TOLERATED;
    else status = MilestoneStatus.PARTIAL;

    const payments = m.payments ? [...m.payments] : [];
    if (isIncremental && receivedAmount !== 0) {
      payments.push({ id: generateId('pay'), amount: receivedAmount, date: actualReceiveDate || new Date().toISOString().split('T')[0], note: toleranceReason || null, operator: this.currentOperator, timestamp: this.getTimestamp() });
    } else if (!isIncremental && finalAmount !== 0) {
      const diffAmt = finalAmount - (m.receivedAmount || 0);
      if (diffAmt !== 0) payments.push({ id: generateId('pay'), amount: diffAmt, date: actualReceiveDate || new Date().toISOString().split('T')[0], note: toleranceReason || (diffAmt > 0 ? '覆盖式收款核销' : '核销退款/调整'), operator: this.currentOperator, timestamp: this.getTimestamp() });
    }

    this.memoryCache.milestones[index] = {
      ...m,
      receivedAmount: finalAmount, actualReceiveDate, status,
      toleranceReason: status === MilestoneStatus.TOLERATED ? (toleranceReason || `容差自动平账 (尾差: ${diff.toFixed(2)})`) : (toleranceReason || null),
      payments, updateTime: this.getTimestamp()
    };
    this.saveDatabase();
    this.logAudit(AuditAction.RECONCILE, 'Milestones', `核销: [${m.name}] 应收: ${m.expectedAmount}, 实收: ${finalAmount}, 状态: ${status}`);
    return this.memoryCache.milestones[index];
  }

  public updateMilestone(id: string, updates: Partial<Milestone>): Milestone {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const index = this.memoryCache.milestones.findIndex(m => m.id === id && !m.isDeleted);
    if (index === -1) throw new Error('Milestone not found');
    this.memoryCache.milestones[index] = { ...this.memoryCache.milestones[index], ...updates, updateTime: this.getTimestamp() };
    this.saveDatabase();
    this.logAudit(AuditAction.UPDATE, 'Milestones', `修改收款阶段 [${this.memoryCache.milestones[index].name}]`);
    return this.memoryCache.milestones[index];
  }

  public deleteMilestone(id: string): void {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const index = this.memoryCache.milestones.findIndex(m => m.id === id && !m.isDeleted);
    if (index === -1) throw new Error('Milestone not found');
    this.memoryCache.milestones[index].isDeleted = true;
    this.memoryCache.milestones[index].updateTime = this.getTimestamp();
    this.saveDatabase();
    this.logAudit(AuditAction.DELETE, 'Milestones', `软删除收款阶段: ${this.memoryCache.milestones[index].name}`);
  }

  // ─── Recycle Bin ────────────────────────────────────────────────────────
  public getRecycleBin(): { merchants: Merchant[]; contracts: Contract[]; milestones: Milestone[] } {
    if (!this.memoryCache) return { merchants: [], contracts: [], milestones: [] };
    return {
      merchants: this.memoryCache.merchants.filter(m => m.isDeleted),
      contracts: this.memoryCache.contracts.filter(c => c.isDeleted),
      milestones: this.memoryCache.milestones.filter(m => m.isDeleted)
    };
  }

  public restoreRecord(type: 'merchant' | 'contract' | 'milestone', id: string): void {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const ts = this.getTimestamp();
    if (type === 'merchant') {
      const idx = this.memoryCache.merchants.findIndex(m => m.id === id && m.isDeleted);
      if (idx !== -1) { this.memoryCache.merchants[idx].isDeleted = false; this.memoryCache.merchants[idx].updateTime = ts; }
    } else if (type === 'contract') {
      const idx = this.memoryCache.contracts.findIndex(c => c.id === id && c.isDeleted);
      if (idx !== -1) { this.memoryCache.contracts[idx].isDeleted = false; this.memoryCache.contracts[idx].updateTime = ts; }
    } else if (type === 'milestone') {
      const idx = this.memoryCache.milestones.findIndex(m => m.id === id && m.isDeleted);
      if (idx !== -1) { this.memoryCache.milestones[idx].isDeleted = false; this.memoryCache.milestones[idx].updateTime = ts; }
    }
    this.saveDatabase();
    this.logAudit(AuditAction.RESTORE, type.charAt(0).toUpperCase() + type.slice(1) + 's', `恢复${type === 'merchant' ? '客户' : type === 'contract' ? '合同' : '收款节点'}`);
  }

  // ─── Users / Auth ──────────────────────────────────────────────────────
  public getUsers(): { username: string; role: UserRole; password?: string; createTime?: string }[] {
    if (!this.memoryCache) return [];
    return (this.memoryCache.users || []).map(u => ({
      username: u.username, role: u.role, password: u.password || u.passwordHash,
      createTime: u.createTime || '2026-07-17T01:25:00Z'
    }));
  }

  public createUser(user: { username: string; role: UserRole; password?: string }): any {
    if (!this.memoryCache) throw new Error('Database not loaded');
    if (this.memoryCache.users?.some(u => u.username.toLowerCase() === user.username.toLowerCase())) throw new Error('该用户名已存在');
    const pwd = user.password || '12345678';
    const newUser = { username: user.username.toLowerCase(), passwordHash: pwd, password: pwd, role: user.role, createTime: this.getTimestamp() };
    this.memoryCache.users.push(newUser);
    this.saveDatabase();
    this.logAudit(AuditAction.CREATE, 'Users', `创建新管理员账号: ${user.username}`);
    return newUser;
  }

  public updateUser(username: string, updates: { username?: string; role?: UserRole; password?: string }): any {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const index = this.memoryCache.users.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
    if (index === -1) throw new Error('未找到该用户');
    if (updates.username && updates.username.toLowerCase() !== username.toLowerCase()) {
      if (username.toLowerCase() === 'admin') throw new Error('admin 账号名称禁止修改');
      if (this.memoryCache.users.some(u => u.username.toLowerCase() === updates.username!.toLowerCase())) throw new Error('该用户名已存在');
    }
    this.memoryCache.users[index] = {
      ...this.memoryCache.users[index],
      username: updates.username || this.memoryCache.users[index].username,
      role: updates.role ?? this.memoryCache.users[index].role,
      password: updates.password || this.memoryCache.users[index].password,
      passwordHash: updates.password || this.memoryCache.users[index].passwordHash,
    };
    this.saveDatabase();
    this.logAudit(AuditAction.UPDATE, 'Users', `修改管理员账号 ${username}`);
    return this.memoryCache.users[index];
  }

  public deleteUser(username: string): void {
    if (!this.memoryCache) throw new Error('Database not loaded');
    if (username.toLowerCase() === 'admin') throw new Error('admin 账号禁止删除');
    const index = this.memoryCache.users.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
    if (index === -1) throw new Error('未找到该用户');
    this.memoryCache.users.splice(index, 1);
    this.saveDatabase();
    this.logAudit(AuditAction.DELETE, 'Users', `删除了管理员账号: ${username}`);
  }

  public authenticate(username: string, password?: string): { success: boolean; role?: UserRole; error?: string } {
    if (!this.memoryCache) return { success: false, error: '数据库未加载' };
    const user = this.memoryCache.users?.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (!user) return { success: false, error: '用户不存在' };
    const storedPwd = user.password || user.passwordHash;
    if (password && storedPwd === password) return { success: true, role: user.role };
    return { success: false, error: '密码错误' };
  }

  // ─── Dashboard Stats ────────────────────────────────────────────────────
  public getDashboardStats(): DashboardStats {
    const merchants = this.getMerchants();
    const contracts = this.getContracts();
    const milestones = this.getMilestones();
    const totalContracts = contracts.length;
    const activeContracts = contracts.filter(c => c.status === ContractStatus.ACTIVE).length;
    let totalContractAmount = 0, totalReceived = 0, totalPending = 0;
    contracts.forEach(c => { totalContractAmount += c.currency === 'USD' ? c.amount * 7 : c.amount; });
    milestones.forEach(m => {
      const con = contracts.find(c => c.id === m.contractId);
      const rate = con?.currency === 'USD' ? 7 : 1;
      totalReceived += m.receivedAmount * rate;
      totalPending += Math.max(0, m.expectedAmount - m.receivedAmount) * rate;
    });
    const localNow = new Date('2026-07-17T01:25:00-07:00');
    const overdueMilestones = milestones.filter(m => {
      const isUnpaid = m.status === MilestoneStatus.PENDING || m.status === MilestoneStatus.PARTIAL;
      return isUnpaid && new Date(m.expectedDate) < localNow;
    });
    const upcomingMilestones = milestones.filter(m => {
      const isUnpaid = m.status === MilestoneStatus.PENDING || m.status === MilestoneStatus.PARTIAL;
      const mDate = new Date(m.expectedDate);
      return isUnpaid && (mDate >= localNow || m.expectedDate === '2026-07-17') && Math.ceil((mDate.getTime() - localNow.getTime()) / (1000 * 60 * 60 * 24)) <= 30;
    });
    const totalOverdue = overdueMilestones.reduce((acc, m) => {
      const con = contracts.find(c => c.id === m.contractId);
      return acc + (m.expectedAmount - m.receivedAmount) * (con?.currency === 'USD' ? 7 : 1);
    }, 0);
    const statusDistribution = [
      { name: '执行中', value: contracts.filter(c => c.status === ContractStatus.ACTIVE).length },
      { name: '已结清', value: contracts.filter(c => c.status === ContractStatus.FINISHED).length },
      { name: '暂存草稿', value: contracts.filter(c => c.status === ContractStatus.DRAFT).length },
      { name: '中止/挂起', value: contracts.filter(c => c.status === ContractStatus.SUSPENDED).length },
    ];
    const getRate = (currency: string = 'CNY') => {
      switch (currency.toUpperCase()) { case 'USD': return 7.0; case 'EUR': return 7.6; case 'JPY': return 0.045; case 'KRW': return 0.0053; default: return 1.0; }
    };
    const monthsDef = [
      { key: '2026-02', label: '2月' }, { key: '2026-03', label: '3月' },
      { key: '2026-04', label: '4月' }, { key: '2026-05', label: '5月' },
      { key: '2026-06', label: '6月' }, { key: '2026-07', label: '7月' },
    ];
    const milestonesTrend = monthsDef.map(m => {
      let signed = 0, received = 0, expected = 0;
      contracts.forEach(c => { if (c.signDate.startsWith(m.key)) signed += c.amount * getRate(c.currency); });
      milestones.forEach(ms => {
        if (ms.actualReceiveDate?.startsWith(m.key)) { const con = contracts.find(c => c.id === ms.contractId); received += ms.receivedAmount * getRate(con?.currency); }
        if (ms.expectedDate.startsWith(m.key)) { const con = contracts.find(c => c.id === ms.contractId); expected += ms.expectedAmount * getRate(con?.currency); }
      });
      return { month: m.label, expected: Math.round(expected), received: Math.round(received), signed: Math.round(signed) };
    });
    return { totalContracts, activeContracts, totalContractAmount, totalReceived, totalPending, totalOverdue, milestonesTrend, statusDistribution, overdueMilestones, upcomingMilestones };
  }

  // ─── Backups ──────────────────────────────────────────────────────────────
  public exportBackup(): string {
    if (!this.memoryCache) throw new Error('Database not loaded');
    const fileName = `backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    const targetPath = path.join(BACKUPS_DIR, fileName);
    const serialized = JSON.stringify(this.memoryCache, null, 2);
    safeWriteFile(targetPath, serialized);
    this.logAudit(AuditAction.BACKUP, 'Database', `备份导出: ${fileName}`);
    return targetPath;
  }

  public getRawDatabase(): DatabaseSchema {
    if (!this.memoryCache) throw new Error('Database not loaded');
    return this.memoryCache;
  }

  public importBackupData(parsed: any): void {
    if (!this.memoryCache) throw new Error('Database not loaded');
    if (!parsed.merchants || !parsed.contracts || !parsed.milestones) throw new Error('无效的备份数据格式');
    this.memoryCache.merchants = Array.isArray(parsed.merchants) ? parsed.merchants : [];
    this.memoryCache.contracts = Array.isArray(parsed.contracts) ? parsed.contracts : [];
    this.memoryCache.milestones = Array.isArray(parsed.milestones) ? parsed.milestones : [];
    this.memoryCache.logs = Array.isArray(parsed.logs) ? parsed.logs : [];
    this.memoryCache.events = Array.isArray(parsed.events) ? parsed.events : [];
    if (parsed.settings) this.memoryCache.settings = parsed.settings;
    if (parsed.users && Array.isArray(parsed.users)) this.memoryCache.users = parsed.users;
    this.saveDatabase();
    this.logAudit(AuditAction.RESTORE_DB, 'Database', `导入备份: ${this.memoryCache.merchants.length} 商户, ${this.memoryCache.contracts.length} 合同`);
  }

  public getBackupsList(): string[] {
    if (!fs.existsSync(BACKUPS_DIR)) return [];
    return fs.readdirSync(BACKUPS_DIR).filter(f => f.endsWith('.json'));
  }

  public restoreBackup(fileName: string): void {
    const filePath = path.join(BACKUPS_DIR, fileName);
    if (!fs.existsSync(filePath)) throw new Error('Backup file does not exist');
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed.merchants || !parsed.contracts || !parsed.milestones) throw new Error('Invalid backup schema');
    this.importBackupData(parsed);
    this.logAudit(AuditAction.RESTORE_DB, 'Database', `一键恢复备份: ${fileName}`);
  }

  // ─── Clear ───────────────────────────────────────────────────────────────
  public clearAllData(): void {
    if (!this.memoryCache) return;
    this.memoryCache.merchants = [];
    this.memoryCache.contracts = [];
    this.memoryCache.milestones = [];
    this.memoryCache.events = [];
    this.memoryCache.logs = [];
    this.memoryCache.settings = { ...DEFAULT_SETTINGS, systemCleared: true };
    this.memoryCache.users = [
      { username: 'admin', passwordHash: 'admin', password: 'admin', role: UserRole.ADMIN },
      { username: 'operator', passwordHash: 'operator', password: 'operator', role: UserRole.OPERATOR }
    ];
    this.saveDatabase();
    this.logAudit(AuditAction.RESTORE_DB, 'Database', '系统已执行一键重置');
  }

  // ─── Telemetry ──────────────────────────────────────────────────────────
  public logEvent(name: string, category: string, description: string, page: string, metadata?: string): void {
    if (!this.memoryCache) return;
    const event: TelemetryEvent = {
      id: generateId('evt'), name, category, description,
      timestamp: this.getTimestamp(),
      operator: this.currentOperator, page, metadata
    };
    this.memoryCache.events.push(event);
    if (this.memoryCache.events.length > 1000) this.memoryCache.events.shift();
    this.saveDatabase();
  }

  public getEvents(): TelemetryEvent[] {
    return this.memoryCache?.events || [];
  }

  public clearEvents(): void {
    if (!this.memoryCache) return;
    this.memoryCache.events = [];
    this.saveDatabase();
  }

  // ─── Audit Logs ─────────────────────────────────────────────────────────
  public getAuditLogs(): AuditLog[] {
    return this.memoryCache?.logs || [];
  }
}
