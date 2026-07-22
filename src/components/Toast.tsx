/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useCallback } from 'react';
import { X, CheckCircle, Info, AlertTriangle } from 'lucide-react';

export type ToastType = 'success' | 'info' | 'error';

export interface ToastData {
  type: ToastType;
  msg: string;
  id: string;
}

interface ToastContainerProps {
  toasts: ToastData[];
  onDismiss: (id: string) => void;
}

const iconMap: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle size={16} />,
  info: <Info size={16} />,
  error: <AlertTriangle size={16} />,
};

const bgMap: Record<ToastType, string> = {
  success: 'bg-green-50 text-green-800 border-green-200 dark:bg-green-950/40 dark:text-green-400 dark:border-green-900/40',
  info: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/40',
  error: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/40',
};

let toastCounter = 0;

export function createToastData(type: ToastType, msg: string): ToastData {
  return { type, msg, id: `toast_${++toastCounter}` };
}

const ToastItem: React.FC<{ toast: ToastData; onDismiss: (id: string) => void }> = ({ toast, onDismiss }) => {
  // Store onDismiss in a ref to avoid useEffect dependency changes
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismissRef.current(toast.id);
    }, 6000);
    return () => clearTimeout(timer);
  }, [toast.id]);

  return (
    <div
      className={`flex items-start gap-2.5 p-3.5 rounded-xl shadow-xl border text-xs animate-fade-in-up ${bgMap[toast.type]}`}
    >
      <span className="shrink-0 mt-0.5">{iconMap[toast.type]}</span>
      <span className="flex-1 leading-relaxed">{toast.msg}</span>
      <button
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 text-current opacity-50 hover:opacity-100 transition p-0.5 cursor-pointer"
        aria-label="关闭通知"
      >
        <X size={14} />
      </button>
    </div>
  );
};

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  // Memoize with a ref-based callback that always calls the latest onDismiss
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const handleDismiss = useCallback((id: string) => {
    onDismissRef.current(id);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 flex flex-col gap-2.5 z-50 max-w-sm">
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onDismiss={handleDismiss} />
      ))}
    </div>
  );
};
