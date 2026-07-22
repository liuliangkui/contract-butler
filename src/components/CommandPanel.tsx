/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { 
  Search, Terminal, FileText, Landmark, ShieldAlert, 
  Trash2, ShieldCheck, Moon, Sun, ArrowUp, ArrowDown, Sparkles, BookOpen,
  Building2, LayoutDashboard, User, Coins, Boxes, X
} from 'lucide-react';

interface CommandPanelProps {
  onClose: () => void;
  onNavigate: (tab: string) => void;
  onToggleUserRole: () => void;
  onTriggerBackup: () => void;
  onTriggerWipe: () => void;
  onOpenQuickBookkeeping?: () => void;
  currentIndustry?: 'medical' | 'cyber' | 'general' | 'medicalAgent' | string;
}

export const CommandPanel: React.FC<CommandPanelProps> = ({
  onClose,
  onNavigate,
  onToggleUserRole,
  onTriggerBackup,
  onTriggerWipe,
  onOpenQuickBookkeeping,
  currentIndustry = 'general'
}) => {
  const { language } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const getAppTranslations = (id: string) => {
    const translations: Record<string, Record<string, { name: string; desc: string }>> = {
      nav_dash: {
        'zh-CN': { name: '数据工作台', desc: '核心数据看板与收回进度仪表盘' },
        'zh-TW': { name: '數據工作台', desc: '核心數據看板與收回進度儀表盤' },
        'en': { name: 'Dashboard', desc: 'Core data hub and collections dashboard' },
        'ja': { name: 'ダッシュボード', desc: 'システム中枢の統計ダッシュボードに移動します' },
        'ko': { name: '대시보드', desc: '시스템 핵심 데이터 통계 대시보드로 이동합니다' }
      },
      nav_pivot: {
        'zh-CN': { name: '账款透视', desc: '特定商户与合作合同的收付链比对' },
        'zh-TW': { name: '賬款透視', desc: '特定商戶與合作合同的收付鏈比對' },
        'en': { name: 'Accounts Pivot', desc: 'Multi-dimensional billing statistics and query' },
        'ja': { name: '取引先透视', desc: '特定顧客の契約及び決済状況の多次元分析' },
        'ko': { name: '거래처 피벗', desc: '특정 고객의 계약 및 수납 상황 다차원 분석' }
      },
      nav_settle: {
        'zh-CN': { name: '合同台账', desc: '管理合同档案并核销收付计划' },
        'zh-TW': { name: '合同台賬', desc: '管理合同檔案並核銷收付計劃' },
        'en': { name: 'Contract Ledger', desc: 'Manage contracts, AI OCR and milestones reconciliation' },
        'ja': { name: '契約管理', desc: '契約管理、AI OCR解析、分割支払の消込処理' },
        'ko': { name: '계약 관리', desc: '계약 관리, AI OCR 분석 및 분할 수납 정산' }
      },
      nav_pano: {
        'zh-CN': { name: '合作客户', desc: '商户关联档案、一户一档全景画像' },
        'zh-TW': { name: '合作客戶', desc: '商戶關聯檔案、一戶一檔全景畫像' },
        'en': { name: 'Customer Profiles', desc: 'Overview of merchant archives and unified financial statistics' },
        'ja': { name: '顧客管理', desc: '取引先台帳、関連契約、決済ステータスの一元管理' },
        'ko': { name: '고객 관리', desc: '거래처 아카이브 및 통합 재무 통계 개요' }
      },
      nav_inv: {
        'zh-CN': { name: '智能库存', desc: '备品备件调拨与渠道进销盈余审计' },
        'zh-TW': { name: '智能庫存', desc: '備品備件調撥與渠道進銷盈余審計' },
        'en': { name: 'Inventory Hall', desc: 'Manage spare parts inventory and cost analysis' },
        'ja': { name: '在庫管理', desc: '安全設備、消耗品及びスマートスペアパーツの在庫管理' },
        'ko': { name: '재고 관리', desc: '안전 장비, 소모품 및 스마트 예비 부품 재고 관리' }
      },
      nav_recycle: {
        'zh-CN': { name: '回收站', desc: '软删除记录保险箱及全量恢复审核' },
        'zh-TW': { name: '回收站', desc: '軟刪除記錄保險箱及全量恢復審核' },
        'en': { name: 'Recycle Bin', desc: 'Recover soft-deleted items and audit logs' },
        'ja': { name: 'ゴミ箱', desc: '論理削除されたデータを安全に保管・復元します' },
        'ko': { name: '휴지통', desc: '소프트 삭제된 데이터를 안전하게 보관 및 복원합니다' }
      },
      nav_com: {
        'zh-CN': { name: '系统设置', desc: '防篡改审计流水与企业品牌定制配置' },
        'zh-TW': { name: '系統設置', desc: '防篡改審計流水與企業品牌定制配置' },
        'en': { name: 'System Settings', desc: 'Audit logs, security settings and tenant profiles' },
        'ja': { name: 'システム設定', desc: '監査ログ、システム詳細設定および企業ブランド設定' },
        'ko': { name: '시스템 설정', desc: '감사 로그, 세부 시스템 설정 및 기업 브랜드 설정' }
      },
      nav_quick_book: {
        'zh-CN': { name: '极速记账', desc: '直接搜索合同与收款节点一键记账' },
        'zh-TW': { name: '極速記賬', desc: '直接搜索合同與收款節點一鍵記賬' },
        'en': { name: 'Quick Receipt', desc: 'Search contracts and reconcile installments instantly' },
        'ja': { name: 'クイック記帳', desc: '契約をすばやく検索し、ワンクリックで消込処理' },
        'ko': { name: '간편 기장', desc: '계약을 빠르게 검색하고 원클릭으로 정산 처리' }
      },
      act_theme: {
        'zh-CN': { name: '切换主题', desc: theme === 'light' ? '开启深色极客护眼模式' : '开启轻量高对比明亮桌面主题' },
        'zh-TW': { name: '切換主題', desc: theme === 'light' ? '開啟極極深灰護眼桌面主題' : '開啟輕量高對比明亮桌面主題' },
        'en': { name: 'Toggle Theme', desc: theme === 'light' ? 'Switch to dark eye-protection mode' : 'Switch to clear light mode' },
        'ja': { name: 'テーマ切り替え', desc: theme === 'light' ? 'ダーク目に優しいモードに変更します' : '明るく見やすいライトモードに変更します' },
        'ko': { name: '테마 전환', desc: theme === 'light' ? '어두운 눈 보호 모드로 전환합니다' : '밝고 보기 쉬운 라이트 모드로 전환합니다' }
      },
      act_role: {
        'zh-CN': { name: '切换角色', desc: '在超级管理员与业务操作员双账户间切换' },
        'zh-TW': { name: '切換角色', desc: '在超級管理員與業務操作員雙賬戶間切換' },
        'en': { name: 'Toggle Role', desc: 'Quick switch between Administrator and Operator' },
        'ja': { name: 'ロール切り替え', desc: '管理者と一般担当者アカウントを切り替えます' },
        'ko': { name: '역할 전환', desc: '관리자와 일반 담당자 계정 간 전환합니다' }
      },
      act_backup: {
        'zh-CN': { name: '导出备份', desc: '在本地生成并写入全生命周期备份文件' },
        'zh-TW': { name: '導出備份', desc: '在本地生成並寫入全生命周期備份文件' },
        'en': { name: 'Export Backup', desc: 'Generate and download a full system data backup' },
        'ja': { name: 'バックアップ出力', desc: 'システム内の全データのバックアップを生成・保存' },
        'ko': { name: '백업 내보내기', desc: '시스템 내 모든 데이터 백업 파일 생성 및 저장' }
      },
      act_wipe: {
        'zh-CN': { name: '系统还原', desc: '清空并重新初始化全量行业测试数据' },
        'zh-TW': { name: '系統還原', desc: '清空並重新初始化全量行業測試數據' },
        'en': { name: 'Wipe System', desc: 'Clean all tables and reset with mock templates' },
        'ja': { name: 'データ初期化', desc: '全データを完全に消去し、デフォルトデータをロードします' },
        'ko': { name: '데이터 초기화', desc: '모든 데이터를 완전히 삭제하고 기본 데이터를 로드합니다' }
      },
      nav_aut: {
        'zh-CN': { name: '联系作者', desc: '访问作者官方主页，查看项目动态与精品' },
        'zh-TW': { name: '聯絡作者', desc: '訪問作者官方主頁，查看項目動態與精品' },
        'en': { name: 'Contact Author', desc: 'Visit Author homepage to discover more amazing projects' },
        'ja': { name: '作成者へ連絡', desc: '作成者のホームページで最新情報や他のアプリを確認' },
        'ko': { name: '제작자 문의', desc: '제작자 홈페이지에서 최신 정보 및 다른 앱 확인' }
      }
    };

    const record = translations[id];
    if (!record) return { name: id, desc: '' };
    return record[language] || record['zh-CN'] || { name: id, desc: '' };
  };

  const showInventory = ['cyber', 'medicalAgent', 'medical', 'general'].includes(currentIndustry);

  // Define commands with corresponding shortcuts, icons, and gradients
  const commands = [
    { 
      id: 'nav_dash', 
      englishName: 'Dashboard',
      icon: LayoutDashboard, 
      gradient: 'from-[#2F54EB] to-[#597EF7] shadow-blue-500/10',
      action: () => onNavigate('dashboard') 
    },
    { 
      id: 'nav_pivot', 
      englishName: 'Accounts Pivot',
      icon: Landmark, 
      gradient: 'from-[#13C2C2] to-[#87E8DE] shadow-teal-500/10',
      action: () => onNavigate('pivot') 
    },
    { 
      id: 'nav_settle', 
      englishName: 'Contract Ledger',
      icon: FileText, 
      gradient: 'from-[#FA8C16] to-[#FFC069] shadow-orange-500/10',
      action: () => onNavigate('settlement') 
    },
    { 
      id: 'nav_pano', 
      englishName: 'Customer Profiles',
      icon: Building2, 
      gradient: 'from-[#722ED1] to-[#B37FEB] shadow-purple-500/10',
      action: () => onNavigate('panorama') 
    },
    ...(showInventory ? [{
      id: 'nav_inv',
      englishName: 'Inventory Hall',
      icon: Boxes,
      gradient: 'from-[#08979C] to-[#5CD9E2] shadow-cyan-500/10',
      action: () => onNavigate('inventory')
    }] : []),
    { 
      id: 'nav_recycle', 
      englishName: 'Recycle Bin',
      icon: Trash2, 
      gradient: 'from-[#52C41A] to-[#95DE64] shadow-green-500/10',
      action: () => onNavigate('recycle') 
    },
    { 
      id: 'nav_com', 
      englishName: 'Security & Audit',
      icon: ShieldAlert, 
      gradient: 'from-[#F5222D] to-[#FF7875] shadow-rose-500/10',
      action: () => onNavigate('compliance') 
    },
    { 
      id: 'nav_quick_book', 
      englishName: 'Quick Receipt',
      icon: Coins, 
      gradient: 'from-[#FAAD14] to-[#FFE58F] shadow-amber-500/10',
      action: () => { if (onOpenQuickBookkeeping) onOpenQuickBookkeeping(); onClose(); } 
    },
    { 
      id: 'act_theme', 
      englishName: 'Toggle Theme',
      icon: theme === 'light' ? Moon : Sun, 
      gradient: 'from-[#434343] to-[#121215] shadow-black/20',
      action: () => { toggleTheme(); onClose(); } 
    },
    { 
      id: 'act_role', 
      englishName: 'Toggle Role',
      icon: ShieldCheck, 
      gradient: 'from-[#1890FF] to-[#69C0FF] shadow-sky-500/10',
      action: () => { onToggleUserRole(); onClose(); } 
    },
    { 
      id: 'act_backup', 
      englishName: 'Export Backup',
      icon: Sparkles, 
      gradient: 'from-[#00b4d8] to-[#0077b6] shadow-sky-600/10',
      action: () => { onTriggerBackup(); onClose(); } 
    },
    { 
      id: 'act_wipe', 
      englishName: 'Wipe System',
      icon: Trash2, 
      gradient: 'from-[#CF1322] to-[#FF4D4F] shadow-red-500/10',
      action: () => { onTriggerWipe(); onClose(); } 
    },
    { 
      id: 'nav_aut', 
      englishName: 'Author Info',
      icon: User, 
      gradient: 'from-[#EB2F96] to-[#FF85C0] shadow-pink-500/10',
      action: () => onNavigate('author') 
    },
  ];

  const filtered = commands.filter(cmd => {
    const trans = getAppTranslations(cmd.id);
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      trans.name.toLowerCase().includes(q) ||
      trans.desc.toLowerCase().includes(q) ||
      cmd.englishName.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    inputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (filtered.length === 0) return;

      const cols = window.innerWidth >= 1024 ? 6 : window.innerWidth >= 768 ? 4 : window.innerWidth >= 640 ? 3 : 2;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filtered.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => {
          const next = prev + cols;
          return next < filtered.length ? next : (next % filtered.length);
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => {
          const next = prev - cols;
          return next >= 0 ? next : (next + filtered.length) % filtered.length;
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          filtered[selectedIndex].action();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filtered, selectedIndex, onClose]);

  const handleContainerClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      id="cmd-overlay" 
      onClick={handleContainerClick}
      className="fixed inset-0 z-50 bg-slate-950/85 dark:bg-[#08080c]/94 backdrop-blur-2xl flex flex-col items-center select-none overflow-y-auto px-6 py-12 launchpad-bg"
    >
      <style>{`
        @keyframes launchpadFadeIn {
          from { opacity: 0; backdrop-filter: blur(0px); }
          to { opacity: 1; backdrop-filter: blur(24px); }
        }
        @keyframes appZoomIn {
          from { transform: scale(0.9); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .launchpad-bg {
          animation: launchpadFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .app-grid-item {
          animation: appZoomIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* Top absolute exit button */}
      <button
        onClick={onClose}
        className="absolute top-8 right-8 p-3 rounded-full bg-white/5 hover:bg-white/10 active:scale-90 text-white/60 hover:text-white transition-all border border-white/5 cursor-pointer"
        title="退出启动台 (Esc)"
      >
        <X size={18} />
      </button>

      {/* Launchpad Title Header */}
      <div className="flex flex-col items-center text-center mt-6 mb-8 shrink-0">
        <h2 className="text-white/40 text-[11px] font-bold tracking-[0.25em] uppercase mb-2">LAUNCHPAD · 启动台</h2>
        <span className="text-[10px] text-white/20 font-medium">输入关键词筛选，或按 Tab / 方向键选择并按 Enter 启动</span>
      </div>

      {/* Search Input center of screen */}
      <div className="w-full max-w-md relative flex flex-col items-center gap-1.5 z-10 shrink-0 mb-12">
        <div className="relative w-full">
          <span className="absolute inset-y-0 left-5 flex items-center text-white/40">
            <Search size={16} />
          </span>
          <input
            id="cmd-input-search"
            ref={inputRef}
            type="text"
            placeholder="搜索应用或功能名称 (Dashboard, 记账, 切换)..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            className="w-full bg-white/10 dark:bg-black/30 border border-white/5 focus:border-white/20 text-white placeholder-white/30 rounded-full py-2.5 pl-12 pr-12 text-xs focus:outline-none focus:ring-4 focus:ring-blue-500/20 transition-all text-center tracking-wide"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                setSelectedIndex(0);
              }}
              className="absolute inset-y-0 right-5 flex items-center text-white/30 hover:text-white text-xs font-semibold cursor-pointer"
            >
              清除
            </button>
          )}
        </div>
      </div>

      {/* Grid container */}
      <div className="w-full max-w-5xl mx-auto flex-1 px-4 pb-12 flex items-center justify-center">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 text-center py-16 animate-fade-in">
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center text-white/40">
              <Terminal size={24} />
            </div>
            <p className="text-sm font-semibold text-white/60">未找到任何匹配该指令的功能模块</p>
            <p className="text-[11px] text-white/30">请尝试输入其他关键词，如“记账”或“台账”</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-8 gap-y-10 w-full justify-items-center">
            {filtered.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              const itemTrans = getAppTranslations(cmd.id);
              const IconComponent = cmd.icon;
              return (
                <button
                  id={`cmd-item-${cmd.id}`}
                  key={cmd.id}
                  onClick={cmd.action}
                  className="flex flex-col items-center group relative cursor-pointer outline-none transition-all duration-300 focus:outline-none app-grid-item"
                  style={{ animationDelay: `${idx * 15}ms` }}
                >
                  {/* App Squircle Icon Container */}
                  <div className={`w-18 h-18 sm:w-20 sm:h-20 rounded-[22%] bg-gradient-to-tr ${cmd.gradient} flex items-center justify-center text-white relative transition-all duration-300 ${
                    isSelected 
                      ? 'scale-110 ring-4 ring-white/70 shadow-2xl shadow-white/15 -translate-y-1' 
                      : 'group-hover:scale-105 group-hover:-translate-y-0.5'
                  }`}>
                    <IconComponent 
                      size={28} 
                      className={`drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)] transition-transform duration-300 ${isSelected ? 'scale-105' : ''}`} 
                    />
                    
                    {/* Selected badge */}
                    {isSelected && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 bg-white text-slate-900 text-[10px] font-extrabold rounded-full flex items-center justify-center shadow-md">
                        ✓
                      </span>
                    )}
                  </div>

                  {/* App Labels */}
                  <span className="mt-3.5 text-[12px] font-bold text-white tracking-wide text-center truncate max-w-[120px] drop-shadow-sm">
                    {itemTrans.name}
                  </span>
                  <span className="text-[10px] text-white/45 text-center leading-relaxed max-w-[125px] mt-1.5 line-clamp-2 h-7 overflow-hidden font-medium drop-shadow-sm group-hover:text-white/60 transition-colors">
                    {itemTrans.desc}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div className="border-t border-white/5 pt-4 mt-auto flex items-center justify-between text-[10px] text-white/30 w-full max-w-5xl shrink-0 select-none font-medium">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1"><ArrowUp size={10} /><ArrowDown size={10} /><span>方向键选择</span></span>
          <span className="flex items-center gap-1"><kbd className="bg-white/10 px-1 rounded font-mono text-[9px]">Enter</kbd><span>启动应用</span></span>
          <span className="flex items-center gap-1"><kbd className="bg-white/10 px-1 rounded font-mono text-[9px]">Esc</kbd><span>退出</span></span>
        </div>
        <span>macOS Style · 智能桌面启动台</span>
      </div>
    </div>
  );
};
