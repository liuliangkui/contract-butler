/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useLanguage, LanguageCode } from '../context/LanguageContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { 
  LayoutDashboard, Users, FileText, Landmark, ShieldAlert, 
  Trash2, Sun, Moon, Languages, LogOut, Terminal, Keyboard,
  UserCheck, BookOpen, Building2, Sparkles, User, Coins, Smartphone,
  ChevronDown, Boxes
} from 'lucide-react';
import { UserRole } from '../types.js';
import { getIndustryConfig } from '../lib/industryConfig.js';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: { username: string; role: UserRole };
  onLogout: () => void;
  onOpenCommandPanel: () => void;
  onOpenQuickBookkeeping?: () => void;
  showTheme?: boolean;
  showLanguage?: boolean;
  showAuthor?: boolean;
  showCompanyName?: boolean;
  onViewModeChange?: (mode: 'auto' | 'pc' | 'mobile') => void;
  viewMode?: 'auto' | 'pc' | 'mobile';
  companyName?: string;
  currentIndustry?: 'medical' | 'cyber' | 'general' | 'medicalAgent';
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  activeTab, 
  setActiveTab, 
  currentUser, 
  onLogout,
  onOpenCommandPanel,
  onOpenQuickBookkeeping,
  showTheme = false,
  showLanguage = false,
  showAuthor = false,
  showCompanyName = false,
  onViewModeChange,
  viewMode = 'auto',
  companyName = '智能应收科技集团',
  currentIndustry = 'general'
 }) => {
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  const indCfg = getIndustryConfig(currentIndustry);

  const menuItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { id: 'pivot', label: t('customerPivot'), icon: Landmark },
    { id: 'settlement', label: t('contractAndSettlement'), icon: FileText },
    { id: 'panorama', label: t('merchantPanorama'), icon: Building2 },
    ...(indCfg.features.hasInventory ? [{ id: 'inventory', label: t('inventory'), icon: Boxes }] : []),
    { id: 'recycle', label: t('recycleBin'), icon: Trash2 },
    { id: 'compliance', label: t('securityAndCompliance'), icon: ShieldAlert },
    { id: 'author', label: t('authorHomepage'), icon: User },
  ];

  const languages: { code: LanguageCode; label: string }[] = [
    { code: 'zh-CN', label: '简' },
    { code: 'zh-TW', label: '繁' },
    { code: 'en', label: 'EN' },
    { code: 'ja', label: '日' },
    { code: 'ko', label: '한' }
  ];

  return (
    <aside id="sidebar-container" className="w-64 border-r border-gray-200 dark:border-[#2E2E35] bg-[#F7F8FA] dark:bg-[#1C1C21] h-screen flex flex-col justify-between shrink-0 select-none">

      <div className="flex flex-col">
        {/* App Logo */}
        <div className="p-6 border-b border-gray-200 dark:border-[#2E2E35] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-primary flex items-center justify-center text-white font-bold text-lg shadow-sm">
              管
            </div>
            <span className="font-display font-semibold text-lg text-gray-900 dark:text-white tracking-tight">
              {t('appName')}
            </span>
          </div>
          <button 
            id="cmd-panel-btn"
            onClick={onOpenCommandPanel}
            className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-[#2E2E35] text-gray-500 dark:text-gray-400 transition"
            title="Ctrl+K 唤出启动台"
          >
            <Terminal size={16} />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="p-4 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                id={`nav-${item.id}`}
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-150 button-press-feedback ${
                  isActive 
                    ? 'bg-brand-primary text-white shadow-sm shadow-blue-500/10' 
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200/55 dark:hover:bg-[#232329]'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-white' : 'text-gray-400 dark:text-gray-500'} />
                <span>{item.label}</span>
              </button>
            );
          })}
          
          {onOpenQuickBookkeeping && (
            <div className="pt-4 border-t border-gray-200/50 dark:border-[#2E2E35]/50 mt-4">
              <button
                id="sidebar-quick-bookkeeping-btn"
                onClick={onOpenQuickBookkeeping}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/10 hover:shadow-lg transition-all duration-150 button-press-feedback cursor-pointer"
                title="快速录入一笔收入并销账"
              >
                <Coins size={14} className="text-white" />
                <span>快速录入</span>
              </button>
            </div>
          )}
        </nav>
      </div>

      <div className="p-4 border-t border-gray-200 dark:border-[#2E2E35]">
        {/* Enterprise Brand / Tenant Info Section (Feishu/Weaver Design Spec - Bottom Placement) */}
        {showCompanyName && companyName && companyName.trim() !== '' && (
          <div 
            onClick={() => setActiveTab('compliance')}
            className="mb-4 p-2.5 rounded-xl bg-gray-200/40 hover:bg-gray-200/70 dark:bg-[#232329]/50 dark:hover:bg-[#232329]/90 border border-gray-200/50 dark:border-[#2E2E35]/50 flex items-center gap-2.5 cursor-pointer transition-all duration-150 select-none group"
            title="点击管理企业品牌与系统设置"
          >
            <div className="w-7 h-7 rounded-lg bg-brand-primary/10 text-brand-primary dark:bg-brand-primary/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Building2 size={13} />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[9px] font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase block group-hover:text-brand-primary transition-colors">所属企业 / 组织</span>
              <span className="text-[10px] font-semibold text-gray-700 dark:text-gray-200 block truncate select-none mt-0.5" title={companyName}>
                {companyName}
              </span>
            </div>
            <div className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition shrink-0">
              <ChevronDown size={12} className="group-hover:translate-y-0.5 transition-transform" />
            </div>
          </div>
        )}

        {/* User Role Indicator ("双账户体系") */}
        <div className="mb-4 p-3 rounded-lg bg-gray-200/50 dark:bg-[#232329] flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 dark:text-gray-500 font-medium">当前角色</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
              currentUser.role === UserRole.ADMIN 
                ? 'bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400' 
                : 'bg-green-100 text-green-600 dark:bg-green-950/40 dark:text-green-400'
            }`}>
              {currentUser.role === UserRole.ADMIN ? '超级管理员' : '操作员'}
            </span>
          </div>
          <div className="font-semibold text-sm text-gray-800 dark:text-gray-200 flex items-center justify-between">
            <span>{currentUser.username}</span>
            <button 
              id="logout-btn"
              onClick={onLogout} 
              className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition"
              title="切换账户"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>

        {/* Quick Keyboard Tip */}
        <div className="mb-4 text-[10px] text-gray-400 dark:text-gray-500 flex items-center gap-1.5 opacity-80 leading-relaxed">
          <Keyboard size={12} className="shrink-0" />
          <span>按 <kbd className="bg-gray-200 dark:bg-[#232329] px-1 py-0.5 rounded font-mono">Ctrl+K</kbd> 唤出启动台</span>
        </div>

        {/* View Mode Toggle */}
        {onViewModeChange && (
          <div className="mb-4">
            <button
              onClick={() => onViewModeChange('mobile')}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold text-xs transition border border-blue-100/30 dark:border-blue-900/30 shadow-xs cursor-pointer button-press-feedback"
              title="切换到移动端视图"
            >
              <Smartphone size={13} />
              <span>切换到移动端提醒版</span>
            </button>
          </div>
        )}

        {/* Author Homepage Link if Enabled */}
        {showAuthor && (
          <div className="mb-4">
            <a 
              id="sidebar-author-link"
              href="https://ai.studio/build" 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-blue-50/50 hover:bg-blue-50 dark:bg-blue-950/20 dark:hover:bg-blue-950/45 text-blue-600 dark:text-blue-400 font-bold text-xs transition border border-blue-100/30 shadow-xs cursor-pointer"
            >
              <Sparkles size={13} className="animate-pulse" />
              <span>访问作者官方主页</span>
            </a>
          </div>
        )}

        {/* Global Controls: Language and Theme */}
        {(showTheme || showLanguage) && (
          <div className="flex items-center justify-between gap-2">
            {/* Theme Toggle */}
            {showTheme && (
              <button
                id="theme-toggle"
                onClick={toggleTheme}
                className="p-2 rounded-lg border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#232329] hover:bg-gray-100 dark:hover:bg-[#2E2E35] text-gray-600 dark:text-gray-300 transition-colors button-press-feedback"
                title="Toggle Theme"
              >
                {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              </button>
            )}

            {/* Languages Selector */}
            {showLanguage && (
              <div className="flex bg-white dark:bg-[#232329] border border-gray-200 dark:border-[#2E2E35] rounded-lg p-0.5 grow">
                {languages.map((lang) => (
                  <button
                    id={`lang-btn-${lang.code}`}
                    key={lang.code}
                    onClick={() => setLanguage(lang.code)}
                    className={`grow text-[10px] py-1 rounded font-bold transition-all ${
                      language === lang.code 
                        ? 'bg-brand-primary text-white shadow-sm' 
                        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-[#2E2E35]'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
