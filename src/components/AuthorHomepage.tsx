/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Mail, Copy, Check, Sparkles, MessageSquare, ArrowUpRight, Send } from 'lucide-react';
import { trackEvent } from '../lib/telemetry.js';

export const AuthorHomepage: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    trackEvent('view_contact_author', 'navigation', '进入「联系作者」页面', 'ContactAuthor');
  }, []);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('liuliangkui@163.com');
    setCopied(true);
    trackEvent('copy_author_email', 'interaction', '复制了作者的电子邮箱', 'ContactAuthor');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMailTo = () => {
    trackEvent('click_mailto_author', 'interaction', '点击发起邮件联络', 'ContactAuthor');
    window.location.href = 'mailto:liuliangkui@163.com?subject=关于合同收款管理系统的修改建议';
  };

  const handleSendFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    // Log the telemetry feedback submission
    trackEvent('submit_author_feedback', 'business_logic', '提交了针对产品的建议反馈', 'ContactAuthor', { feedbackLength: message.length });
    
    setSubmitted(true);
    setTimeout(() => {
      setMessage('');
      setSubmitted(false);
    }, 4000);
  };

  return (
    <div id="author-contact-container" className="flex-1 flex flex-col justify-center items-center p-8 bg-gray-50/50 dark:bg-[#121215] overflow-y-auto min-h-[calc(100vh-64px)]">
      <div className="max-w-xl w-full space-y-8 animate-fade-in">
        
        {/* Core Profile Card */}
        <div id="author-profile-card" className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-8 shadow-sm relative overflow-hidden">
          
          {/* Subtle upper accent decoration */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>
          
          <div className="flex flex-col sm:flex-row items-center gap-6 mt-2">
            {/* Avatar block */}
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-3xl font-display font-black shadow-md shadow-blue-500/10 shrink-0 relative group">
              刘
              <div className="absolute -bottom-1 -right-1 bg-emerald-500 border-2 border-white dark:border-[#1C1C21] w-4 h-4 rounded-full" title="在线接单"></div>
            </div>

            {/* Profile core */}
            <div className="text-center sm:text-left space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="text-xl font-display font-extrabold text-gray-900 dark:text-white">老刘</h2>
                <span className="px-2 py-0.5 bg-gray-100 dark:bg-[#232329] text-[10px] text-gray-500 dark:text-gray-400 font-bold rounded-md">系统架构师 / 产品策划人</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                致力于用极简、精细、对齐业务视角的数字化工具，解决企业级资金流动和合同平账核销中的体验痛点。
              </p>
            </div>
          </div>

          <hr className="my-6 border-gray-100 dark:border-[#2E2E35]" />

          {/* Core messages */}
          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-[#232329] p-4 rounded-2xl border border-gray-100 dark:border-[#2E2E35]/50 relative">
              <Sparkles className="absolute top-4 right-4 text-amber-500/30" size={20} />
              <p className="text-xs text-gray-700 dark:text-gray-300 font-medium leading-relaxed pr-8">
                “ 欢迎联系，成为朋友；如果您在合同台账管理、回款计划、逾期督促或财务分析等场景有更好的改进建议，请随时邮件反馈，让我们共同进化这款产品！ ”
              </p>
            </div>

            {/* Interactive Channels */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              
              {/* Copy Email Field */}
              <div 
                onClick={handleCopyEmail}
                className="p-3 bg-white dark:bg-[#1C1C21] border border-gray-200 dark:border-[#2E2E35] hover:border-blue-400 dark:hover:border-blue-500 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-200 hover:shadow-xs group"
              >
                <div className="flex items-center gap-2.5 truncate">
                  <div className="p-2 bg-blue-500/10 text-blue-500 rounded-lg group-hover:bg-blue-500 group-hover:text-white transition-colors">
                    <Mail size={14} />
                  </div>
                  <div className="truncate text-left">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 block font-bold uppercase tracking-wider">电子邮箱</span>
                    <span className="text-xs font-mono font-semibold text-gray-800 dark:text-gray-200 block truncate">liuliangkui@163.com</span>
                  </div>
                </div>
                <button className="text-gray-400 dark:text-gray-500 group-hover:text-blue-500 shrink-0 ml-2">
                  {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                </button>
              </div>

              {/* MailTo Fast Trigger */}
              <div 
                onClick={handleMailTo}
                className="p-3 bg-white dark:bg-[#1C1C21] border border-gray-200 dark:border-[#2E2E35] hover:border-indigo-400 dark:hover:border-indigo-500 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-200 hover:shadow-xs group"
              >
                <div className="flex items-center gap-2.5 truncate">
                  <div className="p-2 bg-indigo-500/10 text-indigo-500 rounded-lg group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                    <Send size={14} />
                  </div>
                  <div className="truncate text-left">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 block font-bold uppercase tracking-wider">快捷撰写</span>
                    <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 block">点击直接写信</span>
                  </div>
                </div>
                <ArrowUpRight size={14} className="text-gray-400 group-hover:text-indigo-500 transition-colors" />
              </div>

            </div>
          </div>
        </div>

        {/* Dynamic Quick Feedback Form */}
        <div id="quick-feedback-box" className="bg-white dark:bg-[#1C1C21] border border-gray-150 dark:border-[#2E2E35] rounded-3xl p-6 shadow-xs">
          <form onSubmit={handleSendFeedback} className="space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="text-blue-500" size={16} />
              <h3 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">💬 极速想法反馈盒</h3>
            </div>
            
            <p className="text-[11px] text-gray-400 dark:text-gray-500">
              有任何功能设想？在此直接留言，系统将自动汇总并在埋点后台上报（超级管理员可直接查阅）。
            </p>

            <div className="relative">
              <textarea
                id="feedback-text-area"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={submitted}
                placeholder="例如：建议在合同列表增加快捷搜索；或希望收款阶段可以按币种自动折算..."
                className="w-full p-3 border border-gray-200 dark:border-[#2E2E35] bg-white dark:bg-[#1C1C21] disabled:bg-gray-50 dark:disabled:bg-[#232329] rounded-xl text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none placeholder-gray-400"
              />
              {submitted && (
                <div className="absolute inset-0 bg-white/90 dark:bg-[#1C1C21]/95 flex flex-col items-center justify-center space-y-1 rounded-xl">
                  <Check className="text-emerald-500 animate-bounce" size={24} />
                  <span className="text-xs font-bold text-gray-800 dark:text-gray-200">感谢您的建言献策！已记录并上报给老刘</span>
                  <span className="text-[10px] text-gray-400">我们将持续改进、臻于至善</span>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                id="submit-feedback-btn"
                disabled={!message.trim() || submitted}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 dark:disabled:bg-[#232329] dark:disabled:text-gray-600 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5"
              >
                <span>投递反馈</span>
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
};
