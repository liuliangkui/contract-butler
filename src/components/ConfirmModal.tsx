/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  id?: string;
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isWarning?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  id = 'confirm-modal',
  isOpen,
  title,
  message,
  confirmText = '确定',
  cancelText = '取消',
  isWarning = false,
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  return (
    <div 
      id={id} 
      className="fixed inset-0 bg-[#0E0E11]/60 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in"
    >
      {/* Backdrop click to close */}
      <div className="absolute inset-0" onClick={onCancel}></div>
      
      {/* Content Card */}
      <div 
        id={`${id}-card`}
        className="w-[420px] bg-white dark:bg-[#1C1C21] border border-gray-100 dark:border-[#2E2E35] rounded-2xl p-6 shadow-2xl relative z-10 animate-fade-in-up flex flex-col gap-4 mx-4"
      >
        <div className="flex items-start gap-4">
          <div className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center ${
            isWarning 
              ? 'bg-red-50 dark:bg-red-950/20 text-red-500' 
              : 'bg-blue-50 dark:bg-blue-950/20 text-brand-primary'
          }`}>
            <AlertTriangle size={20} />
          </div>
          <div className="space-y-1 flex-1">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center justify-between">
              <span>{title}</span>
              <button 
                id={`${id}-close`}
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition p-1 rounded-lg hover:bg-gray-50 dark:hover:bg-[#232329]"
              >
                <X size={14} />
              </button>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed pt-1.5 whitespace-pre-wrap">
              {message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3.5 pt-2 border-t border-gray-100 dark:border-[#2E2E35] mt-2 shrink-0">
          <button
            id={`${id}-cancel`}
            type="button"
            onClick={onCancel}
            className="px-4 py-1.5 border border-gray-200 dark:border-[#2E2E35] text-gray-600 dark:text-gray-300 text-xs font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-[#232329] cursor-pointer transition"
          >
            {cancelText}
          </button>
          <button
            id={`${id}-confirm`}
            type="button"
            onClick={onConfirm}
            className={`px-4 py-1.5 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer transition ${
              isWarning 
                ? 'bg-red-500 hover:bg-red-600' 
                : 'bg-brand-primary hover:bg-brand-primary-hover'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
