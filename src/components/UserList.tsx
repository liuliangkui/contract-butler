/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { Search, Plus, Edit, Trash2, X, ShieldCheck, UserCheck, Key, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { UserRole } from '../types.js';
import { ConfirmModal } from './ConfirmModal.js';
import { matchFields } from '../lib/search.js';

interface User {
  username: string;
  role: UserRole;
  password?: string;
  createTime?: string;
}

export const UserList: React.FC = () => {
  const { t } = useLanguage();
  const [users, setUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal / Form state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingUsername, setEditingUsername] = useState<string | null>(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [roleInput, setRoleInput] = useState<UserRole>(UserRole.OPERATOR);
  const [showPassword, setShowPassword] = useState(false);
  const [errorFeedback, setErrorFeedback] = useState('');
  
  // Revealed passwords state (by username)
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  // Confirm Modal & Notifications
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [adminWarningOpen, setAdminWarningOpen] = useState(false);
  const [pageNotification, setPageNotification] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Check if username already exists (excluding the one being edited)
  const isDuplicateUsername = users.some(u => 
    u.username.trim().toLowerCase() === usernameInput.trim().toLowerCase() && 
    u.username.trim().toLowerCase() !== editingUsername?.trim().toLowerCase()
  );

  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { label: '', color: 'text-gray-400', barColor: 'bg-gray-200', percent: 0 };
    if (pwd.length < 4) return { label: '简易密码（系统暂不做强度和长度强制限制）', color: 'text-blue-500', barColor: 'bg-blue-500', percent: 40 };
    const hasLetters = /[a-zA-Z]/.test(pwd);
    const hasDigits = /[0-9]/.test(pwd);
    const hasSpecials = /[^a-zA-Z0-9]/.test(pwd);
    
    if (hasLetters && hasDigits && hasSpecials) {
      return { label: '安全级别极高（包含字母、数字及特殊字符）', color: 'text-green-600 dark:text-green-400', barColor: 'bg-green-600', percent: 100 };
    } else if (hasLetters && hasDigits) {
      return { label: '安全级别高（已混合字母与数字）', color: 'text-blue-500', barColor: 'bg-blue-500', percent: 75 };
    } else {
      return { label: '安全级别中等（建议混入字母及数字）', color: 'text-yellow-500', barColor: 'bg-yellow-500', percent: 50 };
    }
  };
  const pwdStrength = getPasswordStrength(passwordInput);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      } else {
        const errData = await res.json();
        setErrorFeedback(errData.error || '获取用户名册失败');
      }
    } catch (e) {
      console.error('Failed to load users:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenNew = () => {
    setEditingUsername(null);
    setUsernameInput('');
    setPasswordInput('');
    setRoleInput(UserRole.OPERATOR);
    setErrorFeedback('');
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setEditingUsername(user.username);
    setUsernameInput(user.username);
    setPasswordInput(user.password || '');
    setRoleInput(user.role);
    setErrorFeedback('');
    setIsDrawerOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFeedback('');

    if (!usernameInput.trim()) {
      setErrorFeedback('请输入有效的账户名称');
      return;
    }

    if (!editingUsername && !passwordInput) {
      setErrorFeedback('新建账户必须配置初始登录密码');
      return;
    }

    try {
      const isEditing = !!editingUsername;
      const url = isEditing ? `/api/users/${editingUsername}` : '/api/users';
      const method = isEditing ? 'PUT' : 'POST';
      const payload = { username: usernameInput, role: roleInput, password: passwordInput };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsDrawerOpen(false);
        fetchUsers();
      } else {
        const data = await res.json();
        setErrorFeedback(data.error || '提交管理员账户数据失败');
      }
    } catch (err) {
      setErrorFeedback('提交数据失败，底层身份网络连接受阻');
    }
  };

  const triggerDelete = (username: string) => {
    setPageNotification(null);
    if (username.toLowerCase() === 'admin') {
      setAdminWarningOpen(true);
      return;
    }
    setUserToDelete(username);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    try {
      const res = await fetch(`/api/users/${userToDelete}`, { method: 'DELETE' });
      if (res.ok) {
        fetchUsers();
        setPageNotification({ type: 'success', msg: `管理员账户 [${userToDelete}] 已成功彻底注销` });
      } else {
        const data = await res.json();
        setPageNotification({ type: 'error', msg: data.error || '注销账户失败' });
      }
    } catch (e) {
      setPageNotification({ type: 'error', msg: '连接后端服务失败，注销操作未完成' });
    } finally {
      setDeleteConfirmOpen(false);
      setUserToDelete(null);
    }
  };

  const togglePasswordVisibility = (username: string) => {
    setRevealedPasswords(prev => ({
      ...prev,
      [username]: !prev[username]
    }));
  };

  const filteredUsers = users.filter(u => 
    matchFields([u.username], searchQuery)
  );

  return (
    <div id="users-view-container" className="flex-1 overflow-y-auto p-8 bg-gray-50 dark:bg-[#121215] space-y-6">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 dark:border-[#1E1E24] pb-5">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="text-brand-primary" size={24} />
            <span>超级管理员大厅 · 账户名册</span>
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            超级管理员专属的普通管理员与业务操作员档案库，支持增加、重设密码和权限安全流转。
          </p>
        </div>
        <button
          id="add-user-btn"
          onClick={handleOpenNew}
          className="px-4 py-2 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
        >
          <Plus size={14} />
          <span>添加管理员账户</span>
        </button>
      </div>

      {/* Page-level Notifications */}
      {pageNotification && (
        <div 
          id="user-page-notification" 
          className={`p-3 rounded-xl border text-xs flex items-center justify-between animate-fade-in ${
            pageNotification.type === 'success' 
              ? 'bg-green-50 text-green-800 border-green-200 dark:bg-green-950/10 dark:text-green-400 dark:border-green-900/40' 
              : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/10 dark:text-red-400 dark:border-red-900/40'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>{pageNotification.msg}</span>
          </div>
          <button 
            onClick={() => setPageNotification(null)}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition p-1"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* Filter and Stats Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#1C1C21] p-4 rounded-2xl border border-gray-100 dark:border-[#2E2E35]">
        <div className="relative w-full sm:w-80">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            <Search size={14} />
          </span>
          <input
            id="user-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索管理员账号 / 登录用户名..."
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-gray-50 dark:bg-[#232329] border border-gray-150 dark:border-[#2E2E35] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary"
          />
        </div>

        <div className="flex items-center gap-3.5 text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            <span>总账户数: <strong className="text-gray-800 dark:text-white font-mono">{users.length}</strong></span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
            <span>超级管理员: <strong className="text-gray-800 dark:text-white font-mono">{users.filter(u => u.role === UserRole.ADMIN).length}</strong></span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
            <span>业务操作员: <strong className="text-gray-800 dark:text-white font-mono">{users.filter(u => u.role === UserRole.OPERATOR).length}</strong></span>
          </div>
        </div>
      </div>

      {/* Main Table Layout */}
      <div className="bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-3xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-xs text-gray-400">正在与后台身份库同步档案名册...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-20 text-center space-y-2">
            <AlertCircle className="mx-auto text-gray-300 dark:text-gray-600" size={32} />
            <p className="text-xs text-gray-400">没有检索到符合条件的管理员账号</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-[#2E2E35] bg-gray-50/50 dark:bg-[#1E1E24]/20 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  <th className="px-6 py-4">账户名称 / 登录用户名</th>
                  <th className="px-6 py-4">系统权限级别</th>
                  <th className="px-6 py-4">登录密码明细</th>
                  <th className="px-6 py-4">创建或授权时间</th>
                  <th className="px-6 py-4 text-right">管理控制</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#2E2E35]">
                {filteredUsers.map((user) => {
                  const isSuper = user.role === UserRole.ADMIN;
                  const isOriginalAdmin = user.username.toLowerCase() === 'admin';
                  const isRevealed = !!revealedPasswords[user.username];

                  return (
                    <tr 
                      key={user.username}
                      className="hover:bg-gray-50/40 dark:hover:bg-[#232329]/20 transition-colors text-xs text-gray-700 dark:text-gray-200"
                    >
                      <td className="px-6 py-4.5 font-bold font-mono text-gray-900 dark:text-white">
                        {user.username}
                        {isOriginalAdmin && (
                          <span className="ml-2 text-[9px] px-1.5 py-0.5 rounded-md bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-400">
                            系统主根
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          isSuper 
                            ? 'bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400' 
                            : 'bg-green-50 text-green-600 dark:bg-green-950/30 dark:text-green-400'
                        }`}>
                          {isSuper ? (
                            <>
                              <ShieldCheck size={12} />
                              <span>超级管理员</span>
                            </>
                          ) : (
                            <>
                              <UserCheck size={12} />
                              <span>业务操作员</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4.5 font-mono text-xs">
                        <div className="flex items-center gap-2">
                          {isRevealed ? (
                            <span className="text-gray-800 dark:text-gray-200 font-bold bg-gray-50 dark:bg-[#232329] px-2 py-0.5 rounded border border-gray-100 dark:border-[#2E2E35]">
                              {user.password || '******'}
                            </span>
                          ) : (
                            <span className="text-gray-300 dark:text-gray-600 select-none">
                              ••••••••
                            </span>
                          )}
                          <button
                            onClick={() => togglePasswordVisibility(user.username)}
                            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded transition"
                            title={isRevealed ? '隐藏密码' : '显示密码'}
                          >
                            {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4.5 text-gray-400 dark:text-gray-500 font-mono">
                        {user.createTime ? new Date(user.createTime).toLocaleString() : '2026-07-17 01:25'}
                      </td>
                      <td className="px-6 py-4.5 text-right space-x-1">
                        <button
                          id={`edit-user-${user.username}`}
                          onClick={() => handleOpenEdit(user)}
                          className="p-2 text-gray-400 hover:text-brand-primary dark:hover:text-white rounded-lg hover:bg-gray-50 dark:hover:bg-[#232329] transition button-press-feedback inline-flex items-center gap-1 text-[11px]"
                          title="修改配置 / 重设密码"
                        >
                          <Edit size={13} />
                          <span>编辑</span>
                        </button>
                        {!isOriginalAdmin ? (
                          <button
                            id={`delete-user-${user.username}`}
                            onClick={() => triggerDelete(user.username)}
                            className="p-2 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded-lg hover:bg-red-50/50 dark:hover:bg-red-950/20 transition button-press-feedback inline-flex items-center gap-1 text-[11px]"
                            title="注销管理员账户"
                          >
                            <Trash2 size={13} />
                            <span>注销</span>
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Elegant Side Slider Drawer / Dialog */}
      {isDrawerOpen && (
        <div className="fixed inset-0 bg-[#0E0E11]/60 backdrop-blur-sm flex justify-end z-50 animate-fade-in">
          {/* Backdrop Closer */}
          <div className="flex-1" onClick={() => setIsDrawerOpen(false)}></div>
          
          <div className="w-[450px] bg-white dark:bg-[#1C1C21] h-full border-l border-gray-100 dark:border-[#2E2E35] flex flex-col justify-between shadow-2xl relative z-10 animate-slide-in-right">
            {/* Header */}
            <div className="p-6 border-b border-gray-150 dark:border-[#2E2E35] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  {editingUsername ? '配置管理员账户' : '注册新管理员账户'}
                </h3>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                  请填写账户标识、安全权限及独立验证口令
                </p>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-700 dark:hover:text-white rounded-xl hover:bg-gray-50 dark:hover:bg-[#232329]"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex-1 p-6 space-y-4 overflow-y-auto">
              {/* Username field */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5">
                  登录账户名称 *
                </label>
                <input
                  id="user-drawer-username"
                  type="text"
                  required
                  disabled={editingUsername?.toLowerCase() === 'admin'}
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="请输入字母/拼音或数字作为登录ID"
                  className="w-full px-3 py-2 border border-gray-200 dark:border-[#2E2E35] bg-gray-50/50 dark:bg-[#232329] disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono font-bold"
                />
                {isDuplicateUsername && (
                  <p className="text-[10px] text-red-500 font-semibold mt-1 flex items-center gap-1 animate-pulse">
                    <AlertCircle size={10} />
                    该用户名已存在，禁止重名
                  </p>
                )}
                {!isDuplicateUsername && usernameInput.trim() && usernameInput.toLowerCase() !== editingUsername?.toLowerCase() && (
                  <p className="text-[10px] text-green-500 font-semibold mt-1 flex items-center gap-1">
                    <CheckCircle size={10} className="text-green-500" />
                    该用户名可用
                  </p>
                )}
                {editingUsername && editingUsername.toLowerCase() !== 'admin' && (
                  <p className="text-[10px] text-amber-500 font-medium mt-1 leading-normal">
                    💡 提示：正在修改用户名，重命名会同步更新用户的登录ID。
                  </p>
                )}
              </div>

              {/* Password field */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5">
                  登入独立口令 *
                </label>
                <div className="relative">
                  <input
                    id="user-drawer-password"
                    type={showPassword ? 'text' : 'password'}
                    required={!editingUsername}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={editingUsername ? '留空不修改，输入则表示重设密码' : '请设置账户登录密码，系统不对长度和复杂度做强制限制'}
                    className="w-full pl-3 pr-10 py-2 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#232329] rounded-xl text-xs text-gray-900 dark:text-white focus:outline-none focus:border-brand-primary font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                {passwordInput && (
                  <div className="mt-1.5 space-y-1">
                    <div className="flex items-center justify-between text-[9px] font-bold">
                      <span className={pwdStrength.color}>{pwdStrength.label}</span>
                      <span className="text-gray-400 font-mono">{pwdStrength.percent}%</span>
                    </div>
                    <div className="h-1 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${pwdStrength.barColor} transition-all duration-300`} 
                        style={{ width: `${pwdStrength.percent}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>

              {/* Role select */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2">
                  系统授权层级 *
                </label>
                <div className="grid grid-cols-2 gap-3 p-1 bg-gray-50 dark:bg-[#232329] border border-gray-100 dark:border-[#2E2E35] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setRoleInput(UserRole.OPERATOR)}
                    className={`py-2 rounded-lg text-xs font-bold transition flex flex-col items-center gap-0.5 ${
                      roleInput === UserRole.OPERATOR
                        ? 'bg-white dark:bg-[#1C1C21] text-brand-primary shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <span>业务操作员</span>
                    <span className="text-[9px] opacity-80 font-mono">OPERATOR</span>
                  </button>
                  <button
                    type="button"
                    disabled={usernameInput.toLowerCase() === 'admin'}
                    onClick={() => setRoleInput(UserRole.ADMIN)}
                    className={`py-2 rounded-lg text-xs font-bold transition flex flex-col items-center gap-0.5 ${
                      roleInput === UserRole.ADMIN
                        ? 'bg-white dark:bg-[#1C1C21] text-brand-primary shadow-sm'
                        : 'text-gray-500 hover:text-gray-700 disabled:opacity-50'
                    }`}
                  >
                    <span>超级管理员</span>
                    <span className="text-[9px] opacity-80 font-mono">ADMIN</span>
                  </button>
                </div>
                {usernameInput.toLowerCase() === 'admin' && (
                  <p className="text-[10px] text-yellow-500 mt-1">主根 admin 账号权限级别锁定为超级管理员，禁止调低层级。</p>
                )}
              </div>

              {/* Security Advisory / Notice Banner */}
              <div className="p-3 bg-blue-50/40 dark:bg-blue-950/10 border border-blue-100/30 rounded-xl flex gap-2 text-[10px] text-gray-500 dark:text-gray-400">
                <AlertCircle size={14} className="text-brand-primary shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>安全规则说明:</strong> 每一位新注册或重设密码的普通管理员，在首次使用新密码登入台账大厅时， system 同样会自动触发<b>“首次登录强制改密合规审查”</b>，进行自主二次升级，以保障企业资金大盘万无一失。
                </p>
              </div>

              {errorFeedback && (
                <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-500 text-xs rounded-xl border border-red-100/30">
                  {errorFeedback}
                </div>
              )}
            </form>

            {/* Actions Footer */}
            <div className="p-6 border-t border-gray-150 dark:border-[#2E2E35] flex items-center justify-end gap-3.5 bg-gray-50/40 dark:bg-[#1E1E24]/20">
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                disabled={isDuplicateUsername || !usernameInput.trim() || (!editingUsername && !passwordInput)}
                className="px-4 py-2 bg-brand-primary hover:bg-brand-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md transition cursor-pointer"
              >
                确定提交保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reusable Confirm Delete User Modal */}
      <ConfirmModal
        id="confirm-delete-user"
        isOpen={deleteConfirmOpen}
        title="【安全重确认】注销管理员账户"
        message={`您确定要彻底注销普通管理员账户 [${userToDelete}] 吗？\n注销后该账户将立即失效，失去系统内所有台账数据访问、编辑以及节点收付款核销权限。此操作无法撤销。`}
        confirmText="彻底注销该管理员"
        cancelText="保留该管理员"
        isWarning={true}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteConfirmOpen(false);
          setUserToDelete(null);
        }}
      />

      {/* Prohibit deleting original super admin admin */}
      <ConfirmModal
        id="admin-warning-modal"
        isOpen={adminWarningOpen}
        title="系统核心层安全警告"
        message="禁止删除系统根超级管理员主账号 (admin)！该主账号为系统基础运行根基，不支持注销、停用或降级操作。"
        confirmText="知道了"
        cancelText="关闭"
        isWarning={true}
        onConfirm={() => setAdminWarningOpen(false)}
        onCancel={() => setAdminWarningOpen(false)}
      />
    </div>
  );
};
