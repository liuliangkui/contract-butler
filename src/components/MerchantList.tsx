/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { Search, Plus, Edit, Trash2, X, Users, AlertCircle, TrendingUp } from 'lucide-react';
import { Merchant, MerchantStatus } from '../types.js';
import { ConfirmModal } from './ConfirmModal.js';
import { matchFields } from '../lib/search.js';

interface MerchantListProps {
  onViewPivot?: (merchantId: string) => void;
}

export const MerchantList: React.FC<MerchantListProps> = ({ onViewPivot }) => {
  const { t } = useLanguage();
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Confirm Modal state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [merchantToDelete, setMerchantToDelete] = useState<string | null>(null);

  // Form State
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState<MerchantStatus>(MerchantStatus.ACTIVE);

  // Auto-save draft timer / feedback
  const [draftSavedMessage, setDraftSavedMessage] = useState('');

  useEffect(() => {
    fetchMerchants();
  }, []);

  // Simple auto-draft save simulated for forms ("严禁表单无草稿机制")
  useEffect(() => {
    if (isDrawerOpen) {
      const timer = setTimeout(() => {
        const draft = { name, code, contactPerson, phone, email, address, status };
        localStorage.setItem('contract_merchant_draft', JSON.stringify(draft));
        setDraftSavedMessage('草稿已于本地自动留存');
        setTimeout(() => setDraftSavedMessage(''), 2000);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [name, code, contactPerson, phone, email, address, status, isDrawerOpen]);

  const fetchMerchants = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/merchants');
      const data = await res.json();
      setMerchants(data);
    } catch (e) {
      console.error('Failed to load merchants:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenNew = () => {
    setEditingId(null);
    setName('');
    setCode('');
    setContactPerson('');
    setPhone('');
    setEmail('');
    setAddress('');
    setStatus(MerchantStatus.ACTIVE);
    
    // Check if draft exists
    const savedDraft = localStorage.getItem('contract_merchant_draft');
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        setName(parsed.name || '');
        setCode(parsed.code || '');
        setContactPerson(parsed.contactPerson || '');
        setPhone(parsed.phone || '');
        setEmail(parsed.email || '');
        setAddress(parsed.address || '');
        setStatus(parsed.status || MerchantStatus.ACTIVE);
      } catch (_) {}
    }

    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (m: Merchant) => {
    setEditingId(m.id);
    setName(m.name);
    setCode(m.code);
    setContactPerson(m.contactPerson);
    setPhone(m.phone);
    setEmail(m.email);
    setAddress(m.address);
    setStatus(m.status);
    setIsDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    const payload = { name, code, contactPerson, phone, email, address, status };

    try {
      if (editingId) {
        await fetch(`/api/merchants/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        await fetch('/api/merchants', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        localStorage.removeItem('contract_merchant_draft'); // clear draft on successful post
      }
      setIsDrawerOpen(false);
      fetchMerchants();
    } catch (err) {
      console.error('Failed to save merchant:', err);
    }
  };

  const triggerDelete = (id: string) => {
    setMerchantToDelete(id);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!merchantToDelete) return;
    try {
      await fetch(`/api/merchants/${merchantToDelete}`, { method: 'DELETE' });
      fetchMerchants();
    } catch (e) {
      console.error('Failed to delete merchant:', e);
    } finally {
      setDeleteConfirmOpen(false);
      setMerchantToDelete(null);
    }
  };

  const filtered = merchants.filter(m => 
    matchFields([m.name, m.code, m.contactPerson], searchQuery)
  );

  return (
    <div id="merchant-tab-view" className="flex-1 overflow-y-auto p-8 bg-gray-50 dark:bg-[#121215] flex flex-col select-none">
      {/* Top action bar */}
      <div className="flex items-center justify-between mb-8 shrink-0">
        <div>
          <h2 className="text-xl font-display font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <Users size={20} className="text-brand-primary" />
            {t('merchants')}
          </h2>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">管理维护合作商、供应商或客户组织机构的基础电子档案</p>
        </div>

        <div className="flex gap-4">
          <div className="relative w-64">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
              <Search size={14} />
            </span>
            <input
              id="merchant-search-input"
              type="text"
              placeholder="搜索名称、社会信用代码..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#1C1C21] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
            />
          </div>
          <button
            id="add-merchant-btn"
            onClick={handleOpenNew}
            className="px-4 py-1.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl flex items-center gap-2 button-press-feedback cursor-pointer transition shadow-sm"
          >
            <Plus size={14} />
            <span>{t('addMerchant')}</span>
          </button>
        </div>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div id="merchant-empty-state" className="flex-1 flex flex-col items-center justify-center bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-12 shadow-sm">
          <svg className="w-32 h-32 text-gray-200 dark:text-gray-800 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <span className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">未找到任何符合要求的客户档案</span>
          <span className="text-xs text-gray-400 dark:text-gray-500">{t('emptyStateText')}</span>
        </div>
      ) : (
        <div id="merchant-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto pb-6">
          {filtered.map((m) => (
            <div 
              id={`merchant-card-${m.id}`}
              key={m.id} 
              className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-gray-800 dark:text-gray-100 line-clamp-1">{m.name}</h3>
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono block">信用代码: {m.code}</span>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    m.status === MerchantStatus.ACTIVE 
                      ? 'bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400' 
                      : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                  }`}>
                    {m.status === MerchantStatus.ACTIVE ? '启用' : '禁用'}
                  </span>
                </div>

                <div className="border-t border-gray-100 dark:border-[#2E2E35] pt-4 space-y-2 text-xs text-gray-600 dark:text-gray-400">
                  <div className="flex justify-between">
                    <span>联系人:</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{m.contactPerson}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>联系电话:</span>
                    <span className="font-mono">{m.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>电子邮箱:</span>
                    <span className="font-mono text-gray-500 dark:text-gray-400">{m.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>办公地址:</span>
                    <span className="line-clamp-1 text-gray-700 dark:text-gray-300">{m.address}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100 dark:border-[#2E2E35] shrink-0">
                {onViewPivot ? (
                  <button
                    id={`view-pivot-merchant-btn-${m.id}`}
                    onClick={() => onViewPivot(m.id)}
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
                  >
                    <TrendingUp size={12} />
                    <span>资金回款穿透分析</span>
                  </button>
                ) : <div />}
                
                <div className="flex gap-1.5">
                  <button
                    id={`edit-merchant-btn-${m.id}`}
                    onClick={() => handleOpenEdit(m)}
                    className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-950/20 text-brand-primary rounded-lg transition"
                    title="编辑基本信息"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    id={`delete-merchant-btn-${m.id}`}
                    onClick={() => triggerDelete(m.id)}
                    className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 rounded-lg transition"
                    title="软删除至回收站"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modern Drawer Form ("飞书级沉浸式抽屉") */}
      {isDrawerOpen && (
        <div id="merchant-form-overlay" className="fixed inset-0 bg-black/30 dark:bg-black/60 backdrop-blur-xs flex justify-end z-50">
          <div className="w-[450px] bg-white dark:bg-[#1C1C21] h-full shadow-2xl flex flex-col justify-between p-6 drawer-slide-transition border-l border-gray-200 dark:border-[#2E2E35] overflow-y-auto animate-fade-in-right">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-[#2E2E35] mb-6">
                <h3 className="font-display font-bold text-gray-900 dark:text-white text-base">
                  {editingId ? '编辑客户电子档案' : '新建客户档案'}
                </h3>
                <button 
                  id="close-merchant-drawer"
                  onClick={() => setIsDrawerOpen(false)} 
                  className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-white transition"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">客户名称 *</label>
                  <input
                    id="merchant-name-input"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                    placeholder="例如：华为技术有限公司"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">社会统一信用代码</label>
                  <input
                    id="merchant-code-input"
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono"
                    placeholder="91xxxxxxxxxxxxxxxx"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">联系人</label>
                    <input
                      id="merchant-contact-input"
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                      placeholder="王经理"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">联系电话</label>
                    <input
                      id="merchant-phone-input"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono"
                      placeholder="13800138000"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">电子邮箱</label>
                  <input
                    id="merchant-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono"
                    placeholder="contact@company.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">办公地址</label>
                  <input
                    id="merchant-address-input"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                    placeholder="省、市、区、具体街道门牌..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">客户状态</label>
                  <select
                    id="merchant-status-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as MerchantStatus)}
                    className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] rounded-xl bg-white dark:bg-[#232329] text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
                  >
                    <option value={MerchantStatus.ACTIVE}>启用（开展合作中）</option>
                    <option value={MerchantStatus.INACTIVE}>禁用（暂停或终止）</option>
                  </select>
                </div>

                {/* Draft saving visual feedback */}
                {draftSavedMessage && (
                  <div id="merchant-draft-feedback" className="flex items-center gap-1.5 text-[10px] text-green-500 font-semibold bg-green-50 dark:bg-green-950/10 p-2 rounded-lg border border-green-100/30">
                    <AlertCircle size={12} />
                    <span>{draftSavedMessage}</span>
                  </div>
                )}
              </form>
            </div>

            <div className="pt-6 border-t border-gray-200 dark:border-[#2E2E35] mt-8 flex justify-end gap-3">
              <button
                id="cancel-merchant-btn"
                onClick={() => setIsDrawerOpen(false)}
                className="px-4 py-1.5 border border-gray-200 dark:border-[#2E2E35] text-gray-600 dark:text-gray-300 text-xs font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-[#232329] transition cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                id="save-merchant-btn"
                onClick={handleSave}
                disabled={!name || !code}
                className="px-4 py-1.5 bg-brand-primary hover:bg-brand-primary-hover disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
              >
                {t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reusable Confirm delete Modal inside App */}
      <ConfirmModal
        id="confirm-delete-merchant"
        isOpen={deleteConfirmOpen}
        title="确定软删除客户档案"
        message="您确定要删除这名客户吗？删除将自动移入安全回收站，其关联的合同和收付款里程碑节点也将联动软删除（可随时于回收站一键完整恢复）。"
        confirmText="确认并联动移入回收站"
        cancelText="保留客户档案"
        isWarning={true}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteConfirmOpen(false);
          setMerchantToDelete(null);
        }}
      />
    </div>
  );
};
