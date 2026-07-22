/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { ShieldAlert, Trash2, ShieldCheck, Settings, BarChart2, Building2, Database, UploadCloud, DownloadCloud, RotateCcw, AlertTriangle, Activity, Cpu, Shield, Sparkles, Lock, CheckCircle2 } from 'lucide-react';
import { AuditLogs } from './AuditLogs.js';
import { RecycleBin } from './RecycleBin.js';
import { UserList } from './UserList.js';
import { TelemetryStats } from './TelemetryStats.js';
import { UserRole } from '../types.js';

interface SystemMaintenanceProps {
  currentUserRole: UserRole;
  initialSubTab?: 'logs' | 'configs' | 'users' | 'telemetry';
  configs: {
    cfgShowTheme: boolean;
    cfgShowLanguage: boolean;
    cfgShowAuthor: boolean;
    cfgRequirePassword: boolean;
    cfgEnforcePwdChange: boolean;
    cfgImmutableLogs: boolean;
    cfgAiParsing: boolean;
    cfgShowCompanyName: boolean;
  };
  onUpdateConfig: (key: string, value: boolean) => void;
  companyName: string;
  onUpdateCompanyName: (name: string) => Promise<void>;
}

export const SystemMaintenance: React.FC<SystemMaintenanceProps> = ({
  currentUserRole,
  initialSubTab = 'configs',
  configs,
  onUpdateConfig,
  companyName,
  onUpdateCompanyName
}) => {
  const { t } = useLanguage();
  const [activeSubTab, setActiveSubTab] = useState<'logs' | 'configs' | 'users' | 'telemetry' | 'industry'>(
    currentUserRole === UserRole.ADMIN ? (initialSubTab === 'recycle' ? 'configs' : initialSubTab) : 'logs'
  );

  const [tempCompanyName, setTempCompanyName] = useState(companyName);
  const [isSavingCompany, setIsSavingCompany] = useState(false);

  // Industry Demonstration Switcher States
  const [currentIndustry, setCurrentIndustry] = useState<'medical' | 'cyber' | 'general' | 'medicalAgent'>('general');
  const [isSwitchingIndustry, setIsSwitchingIndustry] = useState(false);

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(data => {
        if (data && data.currentIndustry) {
          setCurrentIndustry(data.currentIndustry);
        }
      })
      .catch(err => console.error('Failed to load current industry preset:', err));
  }, []);

  const handleSwitchIndustry = async (industry: 'medical' | 'cyber' | 'general' | 'medicalAgent') => {
    if (industry === currentIndustry || isSwitchingIndustry) return;
    setIsSwitchingIndustry(true);
    try {
      const res = await fetch('/api/db/switch-industry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ industry })
      });
      if (res.ok) {
        setCurrentIndustry(industry);
        showFeedback('success', `演示行业数据已切换至 [${
          industry === 'medical' ? '医疗器械设备/智慧医院' : industry === 'cyber' ? '安恒网络安全信创设备' : industry === 'medicalAgent' ? '希森美康医疗渠道代理' : '通用云科技软件'
        }]。系统自动完成主干台账重新更替，即将自动刷新。`);
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        const errData = await res.json();
        showFeedback('error', errData.error || '切换行业数据集失败');
      }
    } catch (e) {
      showFeedback('error', '无法连接至演示模拟数据中心接口，请检查网络');
    } finally {
      setIsSwitchingIndustry(false);
    }
  };

  // System Reset States
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  // Backup & Import States
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [localFeedback, setLocalFeedback] = useState<{ type: 'success' | 'error' | ''; msg: string }>({ type: '', msg: '' });

  const showFeedback = (type: 'success' | 'error', msg: string) => {
    setLocalFeedback({ type, msg });
    setTimeout(() => {
      setLocalFeedback({ type: '', msg: '' });
    }, 5000);
  };

  const handleSystemReset = async () => {
    if (resetConfirmText.trim().toUpperCase() !== 'RESET') {
      showFeedback('error', '请正确输入 "RESET" 确认字样');
      return;
    }
    setIsResetting(true);
    try {
      const res = await fetch('/api/db/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        showFeedback('success', '系统已成功一键重置！所有历史数据均已清空。即将自动刷新。');
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      } else {
        const errData = await res.json();
        showFeedback('error', errData.error || '重置失败，请重试');
      }
    } catch (e) {
      showFeedback('error', '连接系统重置服务失败，请检查网络');
    } finally {
      setIsResetting(false);
      setShowResetConfirmModal(false);
      setResetConfirmText('');
    }
  };

  const handleExportBackup = async () => {
    setIsExporting(true);
    try {
      window.location.href = '/api/backups/download';
      showFeedback('success', '数据备份文件生成并已开始下载');
    } catch (e) {
      showFeedback('error', '导出备份数据失败，请重试');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportFile = async (file: File) => {
    if (!file) return;
    if (!file.name.endsWith('.json')) {
      showFeedback('error', '不支持的文件格式。请选择有效的系统导出的 .json 备份数据包');
      return;
    }

    setIsImporting(true);
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);

        const res = await fetch('/api/backups/import-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ backupData: parsed })
        });

        if (res.ok) {
          showFeedback('success', '备份包导入校验成功，历史数据恢复就绪！即将自动重载看板。');
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        } else {
          const errData = await res.json();
          showFeedback('error', errData.error || '备份导入失败，格式可能不兼容');
        }
      } catch (err) {
        showFeedback('error', '解析备份 JSON 文件失败，请确保文件未损坏');
      } finally {
        setIsImporting(false);
      }
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImportFile(e.dataTransfer.files[0]);
    }
  };

  useEffect(() => {
    setTempCompanyName(companyName);
  }, [companyName]);

  const handleSaveCompanyName = async () => {
    if (!tempCompanyName.trim()) return;
    setIsSavingCompany(true);
    try {
      await onUpdateCompanyName(tempCompanyName.trim());
    } finally {
      setIsSavingCompany(false);
    }
  };

  return (
    <div id="system-maintenance-viewport" className="flex-1 flex flex-col bg-gray-50 dark:bg-[#121215] min-h-0 select-none">
      
      {/* Top Segment Header */}
      <div className="px-8 pt-6 pb-2 bg-white dark:bg-[#1C1C21] border-b border-gray-150 dark:border-[#2E2E35] shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-brand-primary/10 rounded-xl text-brand-primary">
              <Settings size={20} />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-gray-950 dark:text-white tracking-tight">
                {t('securityAndCompliance')}
              </h1>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                提供不可篡改的操作审计流水日志追溯、软删除敏感数据档案安全防护站，以及管理员组织架构赋权名册。
              </p>
            </div>
          </div>

          {/* Sub-tabs Selector */}
          <div className="flex bg-gray-100 dark:bg-[#232329] p-1 rounded-xl self-start sm:self-center border border-gray-200/50 dark:border-[#2E2E35]/40 shadow-xs">
            {currentUserRole === UserRole.ADMIN && (
              <button
                id="subtab-configs"
                onClick={() => setActiveSubTab('configs')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeSubTab === 'configs'
                    ? 'bg-white dark:bg-[#1C1C21] text-gray-900 dark:text-white shadow-xs'
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                <Settings size={13} />
                <span>配置管理</span>
              </button>
            )}
            <button
              id="subtab-audit-logs"
              onClick={() => setActiveSubTab('logs')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'logs'
                  ? 'bg-white dark:bg-[#1C1C21] text-gray-900 dark:text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              <ShieldAlert size={13} />
              <span>操作审计日志</span>
            </button>
            {currentUserRole === UserRole.ADMIN && (
              <button
                id="subtab-user-list"
                onClick={() => setActiveSubTab('users')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeSubTab === 'users'
                    ? 'bg-white dark:bg-[#1C1C21] text-gray-900 dark:text-white shadow-xs'
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                <ShieldCheck size={13} />
                <span>管理员账户中心</span>
              </button>
            )}
            {currentUserRole === UserRole.ADMIN && (
              <button
                id="subtab-telemetry"
                onClick={() => setActiveSubTab('telemetry')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeSubTab === 'telemetry'
                    ? 'bg-white dark:bg-[#1C1C21] text-gray-900 dark:text-white shadow-xs'
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                <BarChart2 size={13} />
                <span>埋点统计数据</span>
              </button>
            )}
            {currentUserRole === UserRole.ADMIN && (
              <button
                id="subtab-industry"
                onClick={() => setActiveSubTab('industry')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeSubTab === 'industry'
                    ? 'bg-white dark:bg-[#1C1C21] text-gray-900 dark:text-white shadow-xs'
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                <Sparkles size={13} className="text-amber-500" />
                <span>演示数据切换</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Dynamic Pane Router */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeSubTab === 'logs' && (
          <div className="flex-1 flex flex-col overflow-y-auto">
            <AuditLogs />
          </div>
        )}
        {activeSubTab === 'configs' && currentUserRole === UserRole.ADMIN && (
          <div className="flex-1 overflow-y-auto p-8 space-y-6">
            <div className="max-w-4xl bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Settings size={16} className="text-brand-primary" />
                  系统配置与开关控制中心
                </h2>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  管理员专用：定制系统全局显示偏好、登录防护策略与安全合规参数。
                </p>
              </div>

              <div className="divide-y divide-gray-100 dark:divide-[#2E2E35]">
                {/* 1. Theme switch */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">显示主题切换开关</span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">控制左侧导航栏底部的深浅色主题切换按钮（太阳/月亮图标）是否显示。</span>
                  </div>
                  <button
                    id="cfg-toggle-theme"
                    onClick={() => onUpdateConfig('cfgShowTheme', !configs.cfgShowTheme)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      configs.cfgShowTheme ? 'bg-brand-primary' : 'bg-gray-200 dark:bg-[#232329]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        configs.cfgShowTheme ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 2. Language switcher */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">显示多国语言切换</span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">控制左侧导航栏底部的多语言面板选择器（简/繁/EN/日/韩）是否显示。</span>
                  </div>
                  <button
                    id="cfg-toggle-language"
                    onClick={() => onUpdateConfig('cfgShowLanguage', !configs.cfgShowLanguage)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      configs.cfgShowLanguage ? 'bg-brand-primary' : 'bg-gray-200 dark:bg-[#232329]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        configs.cfgShowLanguage ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 3. Author homepage */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">显示联系作者链接</span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">开启后，将在左侧导航栏底部展示通往“联系作者”的快捷访问通道。</span>
                  </div>
                  <button
                    id="cfg-toggle-author"
                    onClick={() => onUpdateConfig('cfgShowAuthor', !configs.cfgShowAuthor)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      configs.cfgShowAuthor ? 'bg-brand-primary' : 'bg-gray-200 dark:bg-[#232329]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        configs.cfgShowAuthor ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 4. Login requires password */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">登录密码保护验证</span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500 flex items-center gap-1.5">
                      <span>决定登录系统是否需要强制输入密码。若关闭，用户登录无需校验密码口令，即可一键进入。</span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">管理员权限</span>
                    </span>
                  </div>
                  <button
                    id="cfg-toggle-password"
                    onClick={() => onUpdateConfig('cfgRequirePassword', !configs.cfgRequirePassword)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      configs.cfgRequirePassword ? 'bg-brand-primary' : 'bg-gray-200 dark:bg-[#232329]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        configs.cfgRequirePassword ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 5. Force password change */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">首次登录强制改密政策</span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">检测新管理员/操作员初次登入时，是否强制唤醒密码安全升级与改密表单。</span>
                  </div>
                  <button
                    id="cfg-toggle-force-pwd"
                    onClick={() => onUpdateConfig('cfgEnforcePwdChange', !configs.cfgEnforcePwdChange)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      configs.cfgEnforcePwdChange ? 'bg-brand-primary' : 'bg-gray-200 dark:bg-[#232329]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        configs.cfgEnforcePwdChange ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 6. Immutable logs */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">操作审计日志防篡改保护</span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">锁定全部审计流水数据库，任何用户均无权执行物理删除、一键擦除或篡改日志的行为。</span>
                  </div>
                  <button
                    id="cfg-toggle-immutable"
                    onClick={() => onUpdateConfig('cfgImmutableLogs', !configs.cfgImmutableLogs)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      configs.cfgImmutableLogs ? 'bg-brand-primary' : 'bg-gray-200 dark:bg-[#232329]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        configs.cfgImmutableLogs ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 7. AI Auto parsing */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">智能 AI 异步自动解析</span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">在创建或导入合同文档时，自动触发 Gemini 智能提取核心标的、付款计划、容差账单等。</span>
                  </div>
                  <button
                    id="cfg-toggle-ai-parsing"
                    onClick={() => onUpdateConfig('cfgAiParsing', !configs.cfgAiParsing)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      configs.cfgAiParsing ? 'bg-brand-primary' : 'bg-gray-200 dark:bg-[#232329]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        configs.cfgAiParsing ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 8. Company Name Visibility Switch */}
                <div className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">启用企业名称在侧边栏显示</span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">开启后，系统左侧导航栏底部将展现所属企业/组织名称，未开启或名称为空时则自动隐藏。</span>
                  </div>
                  <button
                    id="cfg-toggle-show-company-name"
                    onClick={() => onUpdateConfig('cfgShowCompanyName', !configs.cfgShowCompanyName)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      configs.cfgShowCompanyName ? 'bg-brand-primary' : 'bg-gray-200 dark:bg-[#232329]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        configs.cfgShowCompanyName ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Enterprise Identity Settings */}
            <div className="max-w-4xl bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Building2 size={16} className="text-brand-primary" />
                  企业与组织品牌定制
                </h2>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  在此处自定义您所属的企业或组织名称。系统侧边栏、报表抬头、归档台账以及智能对账大厅均将同步展现该品牌名称。
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-end pt-2">
                <div className="flex-1 space-y-1.5">
                  <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400">企业/组织完整名称</label>
                  <input
                    id="enterprise-name-input"
                    type="text"
                    value={tempCompanyName}
                    onChange={(e) => setTempCompanyName(e.target.value)}
                    placeholder="请输入您的企业名称，例如：智能应收科技集团"
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-gray-50 dark:bg-[#232329] border border-gray-200 dark:border-[#2E2E35] text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
                  />
                </div>
                <button
                  id="save-enterprise-name-btn"
                  onClick={handleSaveCompanyName}
                  disabled={isSavingCompany}
                  className="px-5 py-2 text-xs font-bold bg-brand-primary hover:bg-brand-primary-hover disabled:bg-gray-200 disabled:dark:bg-[#232329] disabled:text-gray-400 text-white rounded-xl shadow-xs transition duration-150 shrink-0 cursor-pointer flex items-center gap-1.5"
                >
                  {isSavingCompany ? '保存中...' : '应用并保存'}
                </button>
              </div>
            </div>

            {/* Local Feedback Toast Banner */}
            {localFeedback.msg && (
              <div className={`p-4 rounded-2xl border text-xs flex items-center gap-2 max-w-4xl animate-fade-in ${
                localFeedback.type === 'success' 
                  ? 'bg-green-50 text-green-800 border-green-200/50 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/30' 
                  : 'bg-red-50 text-red-800 border-red-200/50 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30'
              }`}>
                <ShieldCheck size={16} className={localFeedback.type === 'success' ? 'text-green-500' : 'text-red-500'} />
                <span>{localFeedback.msg}</span>
              </div>
            )}

            {/* Data Backup & Restore Section */}
            <div className="max-w-4xl bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-2xl p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Database size={16} className="text-brand-primary" />
                  数据备份与历史恢复
                </h2>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  为了防止由于不可抗力导致的数据损坏或丢失，您可以随时导出系统最新的完整数据备份包。如需迁移或导入历史数据，请直接上传您先前导出的备份数据。
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {/* Export Column */}
                <div className="border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">生成并下载数据备份</span>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">将当前的全部商户记录、合同、各款项里程碑计划及审计流打包为 JSON 格式文件下载至您的计算机本地。</span>
                  </div>
                  <button
                    id="export-backup-btn"
                    onClick={handleExportBackup}
                    disabled={isExporting}
                    className="w-full sm:w-auto self-start px-5 py-2.5 text-xs font-bold bg-brand-primary hover:bg-brand-primary-hover text-white rounded-xl shadow-xs transition duration-150 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <DownloadCloud size={14} />
                    {isExporting ? '生成中...' : '立即导出数据备份包'}
                  </button>
                </div>

                {/* Import Column (Usability Pattern: Drag and Drop & Manual Selection) */}
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-2xl p-5 text-center transition flex flex-col items-center justify-center cursor-pointer ${
                    dragActive 
                      ? 'border-brand-primary bg-brand-primary/5 dark:bg-brand-primary/10' 
                      : 'border-gray-150 dark:border-[#2E2E35] bg-gray-50/30 dark:bg-[#232329]/20 hover:bg-gray-50 dark:hover:bg-[#232329]/40'
                  }`}
                  onClick={() => document.getElementById('backup-file-upload')?.click()}
                >
                  <UploadCloud size={24} className="text-gray-400 dark:text-gray-500 mb-2" />
                  <p className="text-xs font-bold text-gray-700 dark:text-gray-300">
                    {isImporting ? '正在解析导入备份包...' : '拖拽备份文件到此，或点击浏览'}
                  </p>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">仅支持本系统导出的 JSON 备份文件</p>
                  <input 
                    id="backup-file-upload"
                    type="file"
                    accept=".json"
                    onChange={(e) => e.target.files && handleImportFile(e.target.files[0])}
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            {/* One-click System Reset Section */}
            <div className="max-w-4xl bg-red-50/30 dark:bg-red-950/5 border border-red-100/60 dark:border-red-950/20 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-red-500/10 rounded-xl text-red-500 mt-0.5 shrink-0">
                  <AlertTriangle size={18} />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-red-700 dark:text-red-400 flex items-center gap-2">
                    系统安全重置中心
                  </h2>
                  <p className="text-xs text-red-600/80 dark:text-red-400/75 leading-relaxed">
                    此功能属于高级灾难性操作。执行一键重置后，系统将彻底删除清空全部商户基础数据、合同卷宗、回款计划、所有的操作流水审计日志及配置参数。内置安全账户保留，系统将返回初始空白数据状态。
                  </p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  id="system-reset-trigger-btn"
                  onClick={() => setShowResetConfirmModal(true)}
                  className="px-5 py-2.5 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-xs transition duration-150 shrink-0 cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 size={13} />
                  一键重置系统数据
                </button>
              </div>
            </div>

            {/* Reset Confirmation Dialog Overlay */}
            {showResetConfirmModal && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in">
                <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-5">
                  <div className="flex items-center gap-3 text-red-500">
                    <div className="p-2 bg-red-500/10 rounded-xl">
                      <AlertTriangle size={20} />
                    </div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">确认彻底重置系统？</h3>
                  </div>
                  
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    您即将彻底删除清空系统内所有业务数据。本操作一旦执行即永久生效且不可逆转，请在下方输入框中键入 <span className="font-mono font-bold text-red-500">RESET</span> 以确认您的超级管理员操作指令：
                  </p>

                  <div className="space-y-1.5">
                    <input 
                      id="reset-confirm-text-input"
                      type="text"
                      value={resetConfirmText}
                      onChange={(e) => setResetConfirmText(e.target.value)}
                      placeholder="请在此键入 RESET"
                      className="w-full px-3.5 py-2 text-xs rounded-xl bg-gray-50 dark:bg-[#232329] border border-gray-200 dark:border-[#2E2E35] text-gray-900 dark:text-white font-mono uppercase focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-1">
                    <button
                      id="cancel-reset-btn"
                      onClick={() => {
                        setShowResetConfirmModal(false);
                        setResetConfirmText('');
                      }}
                      className="px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      id="confirm-reset-btn"
                      onClick={handleSystemReset}
                      disabled={resetConfirmText.trim().toUpperCase() !== 'RESET' || isResetting}
                      className="px-5 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 disabled:bg-gray-200 disabled:dark:bg-[#232329] disabled:text-gray-400 text-white rounded-xl shadow-xs transition cursor-pointer flex items-center gap-1.5"
                    >
                      {isResetting ? '正在重置...' : '确认重置'}
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}
        {activeSubTab === 'users' && currentUserRole === UserRole.ADMIN && (
          <div className="flex-1 flex flex-col overflow-y-auto">
            <UserList />
          </div>
        )}
        {activeSubTab === 'telemetry' && currentUserRole === UserRole.ADMIN && (
          <div className="flex-1 flex flex-col xl:flex-row min-h-0 overflow-hidden animate-fade-in">
            <div className="flex-1 min-w-0 overflow-hidden flex flex-col">
              <TelemetryStats />
            </div>
            <div className="w-full xl:w-[420px] shrink-0 border-t xl:border-t-0 xl:border-l border-gray-150 dark:border-[#2E2E35] bg-gray-50/20 dark:bg-[#121215]/40 overflow-y-auto p-8 space-y-6">
              {/* Telemetry Security Audit Overview Card */}
              <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-6 shadow-xs space-y-5">
                <div className="space-y-1">
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2.5 py-1 rounded-md tracking-wider inline-block">
                    ● 审计健康态
                  </span>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <ShieldCheck className="text-emerald-500" size={16} />
                    系统安全审计监测中心
                  </h3>
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    实时守护全链路行为轨迹与无感埋点捕捉。
                  </p>
                </div>

                {/* Score / Indicator Meter */}
                <div className="p-4 bg-gray-50/50 dark:bg-[#232329]/30 rounded-2xl flex items-center justify-between border border-gray-150/40 dark:border-[#2E2E35]/40">
                  <div className="space-y-1">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold block">安全风险综合评级</span>
                    <span className="text-2xl font-display font-extrabold text-emerald-500 block tracking-tight">A+ <span className="text-xs font-normal text-gray-400 dark:text-gray-500">无威胁</span></span>
                  </div>
                  <div className="text-right space-y-1">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold block">实时阻断状态</span>
                    <span className="text-xs bg-gray-100 dark:bg-[#232329] text-gray-700 dark:text-gray-300 border border-gray-200/50 dark:border-gray-700/50 px-2 py-0.5 rounded-md font-bold">已启用防护</span>
                  </div>
                </div>

                {/* Checklist parameters */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      全量埋点行为监控覆盖率
                    </span>
                    <span className="font-mono font-bold text-gray-800 dark:text-gray-200">100%</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      审计防篡改底层存储
                    </span>
                    <span className="font-mono font-bold text-emerald-500">ACTIVE</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      高风险动作频率控制
                    </span>
                    <span className="font-mono font-bold text-gray-800 dark:text-gray-200">10次/分钟</span>
                  </div>
                </div>
              </div>

              {/* Real-time Telemetry Capturer Monitor Card */}
              <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Activity className="text-blue-500 animate-pulse" size={14} />
                    实时埋点行为流捕捉
                  </h3>
                  <span className="text-[9px] bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400 border border-blue-200/50 dark:border-blue-900/30 px-1.5 py-0.5 rounded-md font-bold">
                    自动捕捉
                  </span>
                </div>

                {/* Stream Feed */}
                <div className="space-y-3 font-mono text-[10px] leading-relaxed">
                  <div className="p-2.5 bg-gray-50 dark:bg-[#232329]/40 border border-gray-150/40 dark:border-gray-700/20 rounded-xl space-y-1">
                    <div className="flex items-center justify-between text-gray-400">
                      <span>SYS_CONFIG_CHANGE</span>
                      <span>12:44:05</span>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 font-sans">
                      管理员修改了“首登强制改密政策”状态
                    </p>
                    <div className="text-[9px] text-emerald-500 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-emerald-500 animate-ping" />
                      SUCCESS
                    </div>
                  </div>

                  <div className="p-2.5 bg-gray-50 dark:bg-[#232329]/40 border border-gray-150/40 dark:border-gray-700/20 rounded-xl space-y-1">
                    <div className="flex items-center justify-between text-gray-400">
                      <span>CONTRACT_EXPORT_JSON</span>
                      <span>12:20:18</span>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 font-sans">
                      触发台账记录包物理数据导出
                    </p>
                    <div className="text-[9px] text-emerald-500 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-emerald-500" />
                      SUCCESS
                    </div>
                  </div>

                  <div className="p-2.5 bg-gray-50 dark:bg-[#232329]/40 border border-gray-150/40 dark:border-gray-700/20 rounded-xl space-y-1">
                    <div className="flex items-center justify-between text-gray-400">
                      <span>USER_SIGNIN_SUCCESS</span>
                      <span>11:58:32</span>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 font-sans">
                      操作员账户登录校验成功
                    </p>
                    <div className="text-[9px] text-emerald-500 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-emerald-500" />
                      SUCCESS
                    </div>
                  </div>
                </div>
              </div>

              {/* Heatmap module */}
              <div className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-6 shadow-xs space-y-4">
                <h3 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <BarChart2 className="text-brand-primary" size={14} />
                  核心模块热度分布 (Heatmap)
                </h3>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-gray-500 dark:text-gray-400">
                      <span>合同履约归档台账</span>
                      <span className="font-bold">85%</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 dark:bg-[#232329] rounded-full overflow-hidden">
                      <div className="bg-brand-primary h-full rounded-full" style={{ width: '85%' }} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-gray-500 dark:text-gray-400">
                      <span>商户收付一体全景大厅</span>
                      <span className="font-bold">68%</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 dark:bg-[#232329] rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: '68%' }} />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-gray-500 dark:text-gray-400">
                      <span>系统操作日志审计中心</span>
                      <span className="font-bold">42%</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 dark:bg-[#232329] rounded-full overflow-hidden">
                      <div className="bg-purple-500 h-full rounded-full" style={{ width: '42%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {activeSubTab === 'industry' && currentUserRole === UserRole.ADMIN && (
          <div className="flex-1 overflow-y-auto p-8 space-y-6 animate-fade-in">
            {/* Industry Demonstration Simulator & Mock Data Customization Card */}
            <div id="industry-demonstration-simulator-card" className="max-w-4xl bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-8 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Sparkles size={18} className="text-amber-500 animate-pulse" />
                    多行业演示模拟数据一键切换中心
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    为满足您在不同商务会谈、产品汇报及演示场景的需求。支持多套精细设计的垂直行业全链路模拟台账数据极速秒级更替。
                  </p>
                </div>
                {isSwitchingIndustry && (
                  <span className="text-xs bg-amber-50 text-amber-600 border border-amber-200/50 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30 px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 animate-pulse shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                    行业数据切换及重构中...
                  </span>
                )}
              </div>

              {/* Four Industry Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* 1. Healthcare Industry */}
                <div 
                  id="industry-card-medical"
                  onClick={() => !isSwitchingIndustry && handleSwitchIndustry('medical')}
                  className={`p-6 border rounded-2xl cursor-pointer transition relative overflow-hidden group flex flex-col justify-between h-48 ${
                    currentIndustry === 'medical'
                      ? 'border-brand-primary bg-brand-primary/5 dark:bg-brand-primary/10 shadow-md ring-2 ring-brand-primary/20'
                      : 'border-gray-150 dark:border-[#2E2E35] bg-gray-50/20 dark:bg-[#232329]/10 hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-xl bg-red-500/10 text-red-500 dark:bg-red-500/20">
                        <Activity size={20} />
                      </div>
                      {currentIndustry === 'medical' && (
                        <span className="text-[10px] bg-brand-primary text-white px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                          <CheckCircle2 size={10} /> 当前加载
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-1 group-hover:text-brand-primary transition">
                        医疗健康行业
                      </h3>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 leading-relaxed line-clamp-3">
                        围绕三甲医院与卫健委客户。包含CT/MRI医疗器械、体外诊断试剂耗材、HIS/PACS医疗信息化软件等。
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-dashed border-gray-200 dark:border-[#2E2E35] text-[10px] text-gray-400 dark:text-gray-500 flex justify-between font-bold">
                    <span>主攻：智慧医疗 / 临床装备</span>
                    <span className="text-red-500 font-bold group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </div>

                {/* 2. Network Security Industry */}
                <div 
                  id="industry-card-cyber"
                  onClick={() => !isSwitchingIndustry && handleSwitchIndustry('cyber')}
                  className={`p-6 border rounded-2xl cursor-pointer transition relative overflow-hidden group flex flex-col justify-between h-48 ${
                    currentIndustry === 'cyber'
                      ? 'border-brand-primary bg-brand-primary/5 dark:bg-brand-primary/10 shadow-md ring-2 ring-brand-primary/20'
                      : 'border-gray-150 dark:border-[#2E2E35] bg-gray-50/20 dark:bg-[#232329]/10 hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 dark:bg-blue-500/20">
                        <Shield size={20} />
                      </div>
                      {currentIndustry === 'cyber' && (
                        <span className="text-[10px] bg-brand-primary text-white px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                          <CheckCircle2 size={10} /> 当前加载
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-1 group-hover:text-brand-primary transition">
                        网络安全信创设备
                      </h3>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 leading-relaxed line-clamp-3">
                        以安恒信息（DBAPP）为原型。包含明御Web应用防火墙(WAF)、堡垒机、SOC分析等。
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-dashed border-gray-200 dark:border-[#2E2E35] text-[10px] text-gray-400 dark:text-gray-500 flex justify-between font-bold">
                    <span>主攻：网络安全 / 等保合规</span>
                    <span className="text-blue-500 font-bold group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </div>

                {/* 3. General Technology */}
                <div 
                  id="industry-card-general"
                  onClick={() => !isSwitchingIndustry && handleSwitchIndustry('general')}
                  className={`p-6 border rounded-2xl cursor-pointer transition relative overflow-hidden group flex flex-col justify-between h-48 ${
                    currentIndustry === 'general'
                      ? 'border-brand-primary bg-brand-primary/5 dark:bg-brand-primary/10 shadow-md ring-2 ring-brand-primary/20'
                      : 'border-gray-150 dark:border-[#2E2E35] bg-gray-50/20 dark:bg-[#232329]/10 hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500 dark:bg-purple-500/20">
                        <Cpu size={20} />
                      </div>
                      {currentIndustry === 'general' && (
                        <span className="text-[10px] bg-brand-primary text-white px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                          <CheckCircle2 size={10} /> 当前加载
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-1 group-hover:text-brand-primary transition">
                        通用云高科技行业
                      </h3>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 leading-relaxed line-clamp-3">
                        围绕阿里云、腾讯云等头部厂商。包含云计算算力资源、大数据风控平台微服务开发等。
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-dashed border-gray-200 dark:border-[#2E2E35] text-[10px] text-gray-400 dark:text-gray-500 flex justify-between font-bold">
                    <span>主攻：企业上云 / 算力采购</span>
                    <span className="text-purple-500 font-bold group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </div>

                {/* 4. Sysmex Channel Agency Industry */}
                <div 
                  id="industry-card-medicalAgent"
                  onClick={() => !isSwitchingIndustry && handleSwitchIndustry('medicalAgent')}
                  className={`p-6 border rounded-2xl cursor-pointer transition relative overflow-hidden group flex flex-col justify-between h-48 ${
                    currentIndustry === 'medicalAgent'
                      ? 'border-brand-primary bg-brand-primary/5 dark:bg-brand-primary/10 shadow-md ring-2 ring-brand-primary/20'
                      : 'border-gray-150 dark:border-[#2E2E35] bg-gray-50/20 dark:bg-[#232329]/10 hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20">
                        <Building2 size={20} />
                      </div>
                      {currentIndustry === 'medicalAgent' && (
                        <span className="text-[10px] bg-brand-primary text-white px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                          <CheckCircle2 size={10} /> 当前加载
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-gray-800 dark:text-white flex items-center gap-1 group-hover:text-brand-primary transition">
                        医疗设备渠道代理 (Sysmex)
                      </h3>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 leading-relaxed line-clamp-3">
                        以日本【希森美康 Sysmex】主要国代广州华鑫科技为原型。管理全国省代、项目报备及防撞单 collision 审核。
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-dashed border-gray-200 dark:border-[#2E2E35] text-[10px] text-gray-400 dark:text-gray-500 flex justify-between font-bold">
                    <span>主攻：核心国代 / 渠道商机保护</span>
                    <span className="text-emerald-500 font-bold group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </div>
              </div>

              {/* Future Roadmaps / Scalability Warning (Planning & Suggestions) */}
              <div className="p-4 bg-amber-500/5 border border-amber-500/10 dark:border-amber-500/20 rounded-2xl flex items-start gap-3">
                <Sparkles size={18} className="text-amber-500 mt-0.5 shrink-0" />
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block">演示系统扩充与未来路线图（Roadmap & Suggestions）</span>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    为了使本系统更契合企业未来的多业务线条，产品设计上保留了 <strong>模块化行业数据注册中心 (Industry Registry)</strong> 架构。未来可无缝引入：
                    <span className="text-gray-600 dark:text-gray-300">① 基础教育与高校科研（实训室设备/常年维保）</span>、
                    <span className="text-gray-600 dark:text-gray-300">② 建筑与路桥工程（机械租赁工程进度款/预付款）</span>等。一键完成系统侧边栏、报表抬头、归档台账、核销大厅的<strong>全局智能重组与自适应重新品牌化</strong>。
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
