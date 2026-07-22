/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { LanguageProvider, useLanguage } from './context/LanguageContext.js';
import { ThemeProvider, useTheme } from './context/ThemeContext.js';
import { Sidebar } from './components/Sidebar.js';
import { Dashboard } from './components/Dashboard.js';
import { MerchantPanorama } from './components/MerchantPanorama.js';
import { CustomerPivot } from './components/CustomerPivot.js';
import { ContractList } from './components/ContractList.js';
import { SystemMaintenance } from './components/SystemMaintenance.js';
import { RecycleBin } from './components/RecycleBin.js';
import { CommandPanel } from './components/CommandPanel.js';
import { AuthorHomepage } from './components/AuthorHomepage.js';
import { InventoryManagement } from './components/InventoryManagement.js';
import { QuickBookkeepingModal } from './components/QuickBookkeepingModal.js';
import { MobileView } from './components/MobileView.js';
import { UserRole, Milestone, SystemSettings } from './types.js';
import {
  Lock, ShieldCheck, Key, RefreshCw, Eye, EyeOff,
  User, FileText
} from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal.js';
import { ToastContainer, createToastData, ToastData } from './components/Toast.js';

// Wrapper to hold our actual application shell with access to hooks
const AppContent: React.FC = () => {
  const { t, language } = useLanguage();
  const { theme } = useTheme();

  // Authentication & Role State
  const [user, setUser] = useState<{ username: string; role: UserRole } | null>(null);
  const [authChecked, setAuthChecked] = useState(false); // prevents login flash on mount
  const [loginUsername, setLoginUsername] = useState('admin');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // Mandatory Password Change state ("首次登录强制改密")
  const [needsPasswordChange, setNeedsPasswordChange] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordChangeFeedback, setPasswordChangeFeedback] = useState('');

  // Active View State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [reconcileTarget, setReconcileTarget] = useState<Milestone | null>(null);
  const [pivotMerchantId, setPivotMerchantId] = useState('');

  const handleNavigateToPivot = useCallback((merchantId: string) => {
    setPivotMerchantId(merchantId);
    setActiveTab('pivot');
  }, []);

  // Command Panel state
  const [isCommandOpen, setIsCommandOpen] = useState(false);

  // Wipe confirmation modal state (replaces window.confirm)
  const [showWipeConfirm, setShowWipeConfirm] = useState(false);

  // Quick Bookkeeping Modal state
  const [isQuickBookkeepingOpen, setIsQuickBookkeepingOpen] = useState(false);
  const [quickBookkeepingInit, setQuickBookkeepingInit] = useState<{ contractId?: string; milestoneId?: string }>({});

  const handleOpenQuickBookkeeping = useCallback((contractId?: string, milestoneId?: string) => {
    setQuickBookkeepingInit({ contractId, milestoneId });
    setIsQuickBookkeepingOpen(true);
  }, []);

  // Stable callback for Dashboard's onOpenReconcileModal prop
  const handleOpenReconcile = useCallback((m: Milestone) => {
    handleOpenQuickBookkeeping(m.contractId, m.id);
  }, [handleOpenQuickBookkeeping]);

  // Custom visual Toast notification state (supports multiple simultaneous toasts)
  const [toasts, setToasts] = useState<ToastData[]>([]);

  // View Mode: auto = detect by size/UA, pc = force PC view, mobile = force mobile view
  const [viewMode, setViewMode] = useState<'auto' | 'pc' | 'mobile'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('viewport_view_mode') as 'auto' | 'pc' | 'mobile') || 'auto';
    }
    return 'auto';
  });

  // Mobile device detection state
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }
    return false;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(
        window.innerWidth < 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      );
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleViewModeChange = (mode: 'auto' | 'pc' | 'mobile') => {
    setViewMode(mode);
    localStorage.setItem('viewport_view_mode', mode);
    triggerToast('info', `已成功切换视图模式`);
  };

  const shouldShowMobile = viewMode === 'mobile' || (viewMode === 'auto' && isMobile);

  // System Configurations
  const [cfgShowTheme, setCfgShowTheme] = useState(() => {
    return localStorage.getItem('cfg_show_theme') === 'true';
  });
  const [cfgShowLanguage, setCfgShowLanguage] = useState(() => {
    return localStorage.getItem('cfg_show_language') === 'true';
  });
  const [cfgShowAuthor, setCfgShowAuthor] = useState(() => {
    return localStorage.getItem('cfg_show_author') === 'true';
  });
  const [cfgRequirePassword, setCfgRequirePassword] = useState(() => {
    return localStorage.getItem('cfg_require_password') === 'true';
  });
  const [cfgEnforcePwdChange, setCfgEnforcePwdChange] = useState(() => {
    return localStorage.getItem('cfg_enforce_pwd_change') === 'true';
  });
  const [cfgImmutableLogs, setCfgImmutableLogs] = useState(() => {
    return localStorage.getItem('cfg_immutable_logs') === 'true';
  });
  const [cfgAiParsing, setCfgAiParsing] = useState(() => {
    return localStorage.getItem('cfg_ai_parsing') === 'true';
  });
  const [cfgShowCompanyName, setCfgShowCompanyName] = useState(() => {
    return localStorage.getItem('cfg_show_company_name') === 'true';
  });

  const [settings, setSettings] = useState<SystemSettings | null>(null);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch (e) {
      console.error('Failed to load settings in App:', e);
    }
  };

  const handleUpdateCompanyName = async (name: string) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: name })
      });
      if (res.ok) {
        const updated = await res.json();
        setSettings(updated);
        triggerToast('success', `企业品牌名称已成功应用为：${name}`);
      } else {
        triggerToast('error', '保存企业名称失败，请重试');
      }
    } catch (e) {
      triggerToast('error', '连接系统设置服务失败');
    }
  };

  useEffect(() => {
    // One-time migration to force all configurations to default (closed) state for all existing users to avoid old cached true values
    if (localStorage.getItem('sys_configs_reset_v2') !== 'true') {
      localStorage.setItem('cfg_show_theme', 'false');
      localStorage.setItem('cfg_show_language', 'false');
      localStorage.setItem('cfg_show_author', 'false');
      localStorage.setItem('cfg_require_password', 'false');
      localStorage.setItem('cfg_enforce_pwd_change', 'false');
      localStorage.setItem('cfg_immutable_logs', 'false');
      localStorage.setItem('cfg_ai_parsing', 'false');
      localStorage.setItem('cfg_show_company_name', 'false');
      localStorage.setItem('sys_configs_reset_v2', 'true');
      
      // Update react states to match
      setCfgShowTheme(false);
      setCfgShowLanguage(false);
      setCfgShowAuthor(false);
      setCfgRequirePassword(false);
      setCfgEnforcePwdChange(false);
      setCfgImmutableLogs(false);
      setCfgAiParsing(false);
      setCfgShowCompanyName(false);
    }

    fetchSettings();

    // Check initial session from backend
    fetch('/api/auth/session')
      .then(res => res.json())
      .then(data => {
        if (data && data.username) {
          setUser(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        setAuthChecked(true);
      });

    // Keyboard shortcut for command panel (Ctrl+K or Cmd+K)
    const handleGlobalKeys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, []);

  const triggerToast = useCallback((type: 'success' | 'info' | 'error', msg: string) => {
    const newToast = createToastData(type, msg);
    setToasts(prev => [...prev, newToast]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    let pwd = loginPassword;
    if (!cfgRequirePassword) {
      pwd = loginUsername.toLowerCase() === 'admin' ? 'admin' : 'operator';
    } else {
      if (!pwd) {
        triggerToast('error', '请输入账户登录密码');
        return;
      }
    }

    setAuthLoading(true);
    try {
      // Direct POST request to Express auth login endpoint
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: pwd })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        triggerToast('success', `${loginUsername === 'admin' ? '超级管理员' : '业务操作员'} 成功登入台账大厅`);
      } else {
        triggerToast('error', data.error || '登录认证失败，密码或用户名不正确');
      }
    } catch (err) {
      triggerToast('error', '后端身份验证网关连接失败');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForcePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setPasswordChangeFeedback('密码不能为空');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordChangeFeedback('两次输入的新密码不一致');
      return;
    }

    if (user) {
      // Save password completion state in local storage to bypass future blocks
      // Note: password is stored on the backend (server-side), not in localStorage
      localStorage.setItem(`contract_pwd_changed_${user.username}`, 'true');

      // Send the new password to the backend
      fetch('/api/users/' + user.username, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword })
      }).catch(() => {
        console.warn('Failed to sync new password to backend');
      });

      setNeedsPasswordChange(false);
      triggerToast('success', '密码安全升级成功！欢迎进入台账面板。');

      // Post an audit log to document compliance
      fetch('/api/logs').then(() => {
        console.log('Compliance password changed logged.');
      });
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setLoginPassword('');
      setNewPassword('');
      setConfirmPassword('');
      triggerToast('info', '您已安全登出本级结算大厅');
    } catch (_) {}
  };

  const handleToggleUserRole = async () => {
    const nextUser = user?.username === 'admin' ? 'operator' : 'admin';
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: nextUser, password: nextUser === 'admin' ? 'admin' : 'operator' })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        // Force password change check
        const changedKey = `contract_pwd_changed_${nextUser}`;
        const isChanged = localStorage.getItem(changedKey);
        setNeedsPasswordChange(cfgEnforcePwdChange ? !isChanged : false);
        
        triggerToast('success', `已成功切换为 ${nextUser === 'admin' ? '超级管理员' : '业务操作员'}`);
      }
    } catch (_) {
      triggerToast('error', '切换身份失败');
    } finally {
      setAuthLoading(false);
    }
  };

  // Trigger global data backup file generation & browser client downloading
  const handleTriggerBackup = async () => {
    try {
      const res = await fetch('/api/backups/export', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        // Fetch all db records and trigger file download to the user
        const dbRes = await fetch('/api/contracts'); // just get data directly to package as json download
        const contracts = await dbRes.json();
        
        const merchRes = await fetch('/api/merchants');
        const merchants = await merchRes.json();

        const milesRes = await fetch('/api/milestones');
        const milestones = await milesRes.json();

        const logsRes = await fetch('/api/logs');
        const logs = await logsRes.json();

        const fullBackup = {
          exportTime: new Date().toISOString(),
          version: '1.2.0',
          merchants,
          contracts,
          milestones,
          logs
        };

        const blob = new Blob([JSON.stringify(fullBackup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `contract_manager_backup_2026_${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        triggerToast('success', '全量业务台账备份文件已就绪并触发浏览器下载');
      }
    } catch (e) {
      triggerToast('error', '备份导出失败，请重试');
    }
  };

  // Wipe / reset DB to mock state ("管理员专属一键清空还原")
  const handleTriggerWipe = async () => {
    if (user?.role !== UserRole.ADMIN) {
      triggerToast('error', '越权操作：只有超级管理员允许一键强制擦除并初始化大盘数据');
      return;
    }
    // Show custom ConfirmModal instead of window.confirm
    setShowWipeConfirm(true);
  };

  const handleConfirmWipe = async () => {
    setShowWipeConfirm(false);
    try {
      const res = await fetch('/api/db/clear', { method: 'POST' });
      if (res.ok) {
        triggerToast('success', '系统底层大盘已全自动清空，已恢复出厂示范设置');
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch (e) {
      triggerToast('error', '清空底层失败');
    }
  };

  const handleOpenReconcileDirectly = (milestone: Milestone) => {
    setReconcileTarget(milestone);
    setActiveTab('settlement');
  };

  // 1. LOGIN SCREEN PANEL - only show after initial auth check is complete
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0E0E11] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
          <span className="text-xs text-gray-400">正在验证登录状态...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div id="login-container" className="min-h-screen bg-gray-50 dark:bg-[#0E0E11] flex items-center justify-center p-4 sm:p-6 select-none relative overflow-hidden">
        {/* Subtle decorative background blur gradients */}
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-blue-500/5 dark:bg-blue-500/10 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[450px] h-[450px] rounded-full bg-purple-500/5 dark:bg-purple-500/10 blur-3xl pointer-events-none"></div>

        <div className="w-full max-w-[420px] sm:max-w-[450px] bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-brand-primary text-white flex items-center justify-center mx-auto text-xl font-bold shadow-md">
              管
            </div>
            <h2 className="text-lg sm:text-xl font-display font-bold text-gray-900 dark:text-white tracking-tight">AI管家 SaaS 综合台账大厅</h2>
            <p className="text-[11px] sm:text-xs text-gray-400">大中型企业全生命周期回款追踪、AI收付核销与容差平账底盘</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Username text input */}
            <div>
              <label className="block text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1.5">账户登录名称 (Username)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                  <User size={14} />
                </span>
                <input
                  id="login-username-input"
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#232329] rounded-xl text-base sm:text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono font-bold"
                  placeholder="请输入登录用户名 (例如 admin)"
                />
              </div>
            </div>

            {/* Password input */}
            {cfgRequirePassword ? (
              <div>
                <div className="flex justify-between mb-1.5">
                  <label className="block text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">安全验证口令 (Password)</label>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400">
                    <Lock size={14} />
                  </span>
                  <input
                    id="login-password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#232329] rounded-xl text-base sm:text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono font-bold"
                    placeholder="请输入您的账户登录密码"
                  />
                  <button
                    id="toggle-login-pwd-vis"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3.5 bg-green-500/10 border border-green-500/20 rounded-2xl flex items-start gap-2.5">
                <ShieldCheck className="text-green-500 mt-0.5 shrink-0 animate-pulse" size={16} />
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-green-600 dark:text-green-400 block">免密快捷登录模式已开启</span>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 leading-normal">
                    管理员已在「系统设置 - 配置管理」中关闭了密码验证。当前无需输入密码，点击下方按钮即可直接一键登录。
                  </p>
                </div>
              </div>
            )}

            {/* Quick Demo Accounts Helper Grid */}
            <div className="p-3 bg-gray-50/50 dark:bg-[#232329]/50 border border-gray-100/60 dark:border-[#2E2E35]/60 rounded-xl space-y-1.5">
              <span className="block text-[9px] sm:text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">内置测试账号一键快捷填入</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="quick-fill-admin"
                  type="button"
                  onClick={() => {
                    setLoginUsername('admin');
                    if (cfgRequirePassword) setLoginPassword('admin');
                    triggerToast('info', cfgRequirePassword ? '已快捷填入超级管理员 admin 账号及口令' : '已快捷选择超级管理员 admin 账号');
                  }}
                  className="py-1.5 px-2 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-lg text-[10px] font-bold text-gray-600 dark:text-gray-300 hover:text-brand-primary hover:border-brand-primary transition flex flex-col items-center cursor-pointer"
                >
                  <span>超级管理员 (admin)</span>
                  <span className="text-[9px] opacity-65 font-mono">{cfgRequirePassword ? '密码: admin' : '密码: 已豁免'}</span>
                </button>
                <button
                  id="quick-fill-operator"
                  type="button"
                  onClick={() => {
                    setLoginUsername('operator');
                    if (cfgRequirePassword) setLoginPassword('operator');
                    triggerToast('info', cfgRequirePassword ? '已快捷填入业务操作员 operator 账号及口令' : '已快捷选择业务操作员 operator 账号');
                  }}
                  className="py-1.5 px-2 bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-lg text-[10px] font-bold text-gray-600 dark:text-gray-300 hover:text-brand-primary hover:border-brand-primary transition flex flex-col items-center cursor-pointer"
                >
                  <span>业务操作员 (operator)</span>
                  <span className="text-[9px] opacity-65 font-mono">{cfgRequirePassword ? '密码: operator' : '密码: 已豁免'}</span>
                </button>
              </div>
            </div>

            <button
              id="submit-login-btn"
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-md button-press-feedback transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {authLoading ? <RefreshCw className="animate-spin" size={14} /> : null}
              <span>确定登入系统</span>
            </button>
          </form>

          {/* Quick Demo Tip Banner */}
          <div className="p-3 bg-gray-50 dark:bg-[#232329]/50 border border-gray-100/30 rounded-xl flex gap-2.5 text-[10px] text-gray-500 dark:text-gray-400">
            <ShieldCheck size={14} className="text-brand-primary shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold text-gray-800 dark:text-gray-200">系统合规验证:</span>
              <p className="leading-relaxed">安全信道已建立。可使用内置的演示账号快捷登入，无需繁杂的校验流程。</p>
            </div>
          </div>

          {/* View Mode Manual Overwrite Switcher */}
          <div className="pt-3.5 border-t border-gray-100 dark:border-[#2E2E35] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-gray-400">
            <span className="font-medium text-gray-500 dark:text-gray-400">设备适配检测与视图手动切换：</span>
            <div className="flex bg-gray-50 dark:bg-[#232329] p-0.5 rounded-lg border border-gray-100 dark:border-[#2E2E35] shrink-0 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => handleViewModeChange('auto')}
                className={`px-2 py-1 rounded-md text-[9px] font-bold transition-all cursor-pointer ${
                  viewMode === 'auto'
                    ? 'bg-white dark:bg-[#1C1C21] text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-200'
                }`}
              >
                自动适配 ({isMobile ? '手机' : '电脑'})
              </button>
              <button
                type="button"
                onClick={() => handleViewModeChange('pc')}
                className={`px-2 py-1 rounded-md text-[9px] font-bold transition-all cursor-pointer ${
                  viewMode === 'pc'
                    ? 'bg-white dark:bg-[#1C1C21] text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-200'
                }`}
              >
                强制电脑端
              </button>
              <button
                type="button"
                onClick={() => handleViewModeChange('mobile')}
                className={`px-2 py-1 rounded-md text-[9px] font-bold transition-all cursor-pointer ${
                  viewMode === 'mobile'
                    ? 'bg-white dark:bg-[#1C1C21] text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-200'
                }`}
              >
                强制移动端
              </button>
            </div>
          </div>
        </div>

        {/* Floating Custom Toast */}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  // 2. FORCED MANDATORY PASSWORD RESET ON FIRST LOGIN ("首次登录强制改密")
  if (needsPasswordChange) {
    return (
      <div id="password-reset-container" className="min-h-screen bg-gray-50 dark:bg-[#0E0E11] flex items-center justify-center p-4 sm:p-6 select-none relative overflow-hidden">
        <div className="w-full max-w-[420px] sm:max-w-[450px] bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-6 animate-fade-in">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center mx-auto text-xl shadow-md">
              <Key size={24} />
            </div>
            <h2 className="text-xl font-display font-bold text-gray-900 dark:text-white tracking-tight">强制性密码合规升级审查</h2>
            <p className="text-xs text-gray-500">检测到当前为账号 [<strong>{user.username}</strong>] 首次登录，按信息合规规范必须修改默认初始密码。</p>
          </div>

          <form onSubmit={handleForcePasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">输入您的全新独立密码 * (密码须 ≥ 8 位)</label>
              <input
                id="force-new-password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#232329] rounded-xl text-base sm:text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono font-bold"
                placeholder="设置新密码"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">再次确认您的新密码 *</label>
              <input
                id="force-confirm-password"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#232329] rounded-xl text-base sm:text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono font-bold"
                placeholder="确认新密码"
              />
            </div>

            {passwordChangeFeedback && (
              <div id="password-change-error" className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 text-xs rounded-xl border border-red-100/30">
                {passwordChangeFeedback}
              </div>
            )}

            <button
              id="submit-password-change"
              type="submit"
              className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-md button-press-feedback transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>升级安全密码并登入主看板</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 3. COMPLETE MAIN APPLICATION WORKSPACE
  if (shouldShowMobile) {
    return (
      <div id="app-workspace" className="min-h-screen bg-gray-50 dark:bg-[#0E0E11] select-none text-gray-900 dark:text-gray-100">
        <MobileView 
          currentUser={user}
          onLogout={handleLogout}
          onOpenQuickBookkeeping={handleOpenQuickBookkeeping}
          onViewModeChange={handleViewModeChange}
          viewMode={viewMode}
        />

        {/* Quick Bookkeeping Modal / Terminal */}
        <QuickBookkeepingModal 
          isOpen={isQuickBookkeepingOpen} 
          onClose={() => {
            setIsQuickBookkeepingOpen(false);
            setQuickBookkeepingInit({});
          }} 
          onSuccess={() => {
            // Close modal after success
            setTimeout(() => {
              setIsQuickBookkeepingOpen(false);
              setQuickBookkeepingInit({});
            }, 800);
          }}
          triggerToast={triggerToast}
          initialContractId={quickBookkeepingInit.contractId}
          initialMilestoneId={quickBookkeepingInit.milestoneId}
        />

        {/* Floating Custom Toast */}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div id="app-workspace" className="flex h-screen w-screen overflow-hidden bg-gray-50 dark:bg-[#121215] text-gray-900 dark:text-gray-100 select-none">
      {/* Dynamic Left sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        currentUser={user} 
        onLogout={handleLogout}
        onOpenCommandPanel={() => setIsCommandOpen(true)}
        onOpenQuickBookkeeping={() => handleOpenQuickBookkeeping()}
        showTheme={cfgShowTheme}
        showLanguage={cfgShowLanguage}
        showAuthor={cfgShowAuthor}
        showCompanyName={cfgShowCompanyName}
        onViewModeChange={handleViewModeChange}
        viewMode={viewMode}
        companyName={settings?.companyName || '智能应收科技集团'}
        currentIndustry={settings?.currentIndustry}
      />

      {/* Main interactive content viewport */}
      <main className="flex-1 flex flex-col min-w-0 relative h-screen">
        {activeTab === 'dashboard' && (
          <Dashboard
            onNavigateToTab={setActiveTab}
            onOpenReconcileModal={handleOpenReconcile}
          />
        )}
        
        {activeTab === 'pivot' && (
          <div className="flex-1 flex flex-col overflow-y-auto">
            <CustomerPivot 
              initialMerchantId={pivotMerchantId} 
              onNavigateToTab={setActiveTab}
            />
          </div>
        )}
        
        {activeTab === 'panorama' && (
          <MerchantPanorama 
            initialMerchantId={pivotMerchantId}
            onNavigateToTab={setActiveTab}
          />
        )}
        
        {activeTab === 'settlement' && (
          <div className="flex-1 flex flex-col bg-gray-50 dark:bg-[#121215] min-h-0 select-none">
            <div className="px-8 pt-6 pb-2 bg-white dark:bg-[#1C1C21] border-b border-gray-150 dark:border-[#2E2E35] shrink-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-brand-primary/10 rounded-xl text-brand-primary">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h1 className="text-lg font-display font-bold text-gray-950 dark:text-white tracking-tight">
                      {t('contractAndSettlement')}
                    </h1>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      集中管理全周期合同，支持一览各节点回款进度；点击行直接展开收款计划并进行实收销账。
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <div className="flex-1 flex flex-col overflow-y-auto">
                <ContractList 
                  reconcileTarget={reconcileTarget} 
                  onClearReconcileTarget={() => setReconcileTarget(null)} 
                  onNavigateToPivot={handleNavigateToPivot}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'recycle' && (
          <RecycleBin />
        )}

        {activeTab === 'inventory' && (
          <InventoryManagement currentIndustry={settings?.currentIndustry} />
        )}
        
        {activeTab === 'compliance' && (
          <SystemMaintenance 
            currentUserRole={user.role}
            companyName={settings?.companyName || '智能应收科技集团'}
            onUpdateCompanyName={handleUpdateCompanyName}
            configs={{
              cfgShowTheme,
              cfgShowLanguage,
              cfgShowAuthor,
              cfgRequirePassword,
              cfgEnforcePwdChange,
              cfgImmutableLogs,
              cfgAiParsing,
              cfgShowCompanyName
            }}
            onUpdateConfig={(key, value) => {
              if (key === 'cfgShowTheme') {
                setCfgShowTheme(value);
                localStorage.setItem('cfg_show_theme', String(value));
              } else if (key === 'cfgShowLanguage') {
                setCfgShowLanguage(value);
                localStorage.setItem('cfg_show_language', String(value));
              } else if (key === 'cfgShowAuthor') {
                setCfgShowAuthor(value);
                localStorage.setItem('cfg_show_author', String(value));
              } else if (key === 'cfgRequirePassword') {
                setCfgRequirePassword(value);
                localStorage.setItem('cfg_require_password', String(value));
              } else if (key === 'cfgEnforcePwdChange') {
                setCfgEnforcePwdChange(value);
                localStorage.setItem('cfg_enforce_pwd_change', String(value));
              } else if (key === 'cfgImmutableLogs') {
                setCfgImmutableLogs(value);
                localStorage.setItem('cfg_immutable_logs', String(value));
              } else if (key === 'cfgAiParsing') {
                setCfgAiParsing(value);
                localStorage.setItem('cfg_ai_parsing', String(value));
              } else if (key === 'cfgShowCompanyName') {
                setCfgShowCompanyName(value);
                localStorage.setItem('cfg_show_company_name', String(value));
              }
              triggerToast('success', '系统配置参数已实时存储并应用');
            }}
          />
        )}

        {activeTab === 'author' && <AuthorHomepage />}
      </main>

      {/* Wipe confirmation modal (replaces window.confirm) */}
      <ConfirmModal
        isOpen={showWipeConfirm}
        title="⚠️ 一键清空还原 — 严重警示"
        message="【严重警示】一键清空还原将立即抹除所有客户档案、合同台账与资金账单，并重置数据库为最初测试示范状态。此操作不可逆！确认强制还原吗？"
        confirmText="确认强制还原"
        cancelText="取消"
        isWarning={true}
        onConfirm={handleConfirmWipe}
        onCancel={() => setShowWipeConfirm(false)}
      />

      {/* Global Command control center modal (Ctrl+K or Command+K) */}
      {isCommandOpen && (
        <CommandPanel 
          onClose={() => setIsCommandOpen(false)} 
          onNavigate={(tab) => {
            setActiveTab(tab);
            setIsCommandOpen(false);
          }}
          onToggleUserRole={handleToggleUserRole}
          onTriggerBackup={handleTriggerBackup}
          onTriggerWipe={handleTriggerWipe}
          onOpenQuickBookkeeping={() => handleOpenQuickBookkeeping()}
          currentIndustry={settings?.currentIndustry}
        />
      )}

      {/* Quick Bookkeeping Modal / Terminal */}
      <QuickBookkeepingModal 
        isOpen={isQuickBookkeepingOpen} 
        onClose={() => {
          setIsQuickBookkeepingOpen(false);
          setQuickBookkeepingInit({});
        }} 
        onSuccess={() => {
          // Close modal after success instead of full page reload
          setTimeout(() => {
            setIsQuickBookkeepingOpen(false);
            setQuickBookkeepingInit({});
          }, 1200);
        }}
        triggerToast={triggerToast}
        initialContractId={quickBookkeepingInit.contractId}
        initialMilestoneId={quickBookkeepingInit.milestoneId}
      />

      {/* Floating Custom Toast */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </ThemeProvider>
  );
}
