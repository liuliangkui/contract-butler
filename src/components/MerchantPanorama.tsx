/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.js';
import { Users, Building2, Layers } from 'lucide-react';
import { MerchantList } from './MerchantList.js';
import { CustomerPivot } from './CustomerPivot.js';

interface MerchantPanoramaProps {
  initialMerchantId?: string;
  onNavigateToTab?: (tab: string) => void;
}

export const MerchantPanorama: React.FC<MerchantPanoramaProps> = ({
  initialMerchantId = '',
  onNavigateToTab
}) => {
  const { t } = useLanguage();
  const [activeSubTab, setActiveSubTab] = useState<'list' | 'pivot'>('list');
  const [selectedMerchantId, setSelectedMerchantId] = useState<string>(initialMerchantId);

  useEffect(() => {
    if (initialMerchantId) {
      setSelectedMerchantId(initialMerchantId);
      setActiveSubTab('pivot');
    }
  }, [initialMerchantId]);

  const handleViewPivot = (merchantId: string) => {
    setSelectedMerchantId(merchantId);
    setActiveSubTab('pivot');
  };

  return (
    <div id="merchant-panorama-viewport" className="flex-1 flex flex-col bg-gray-50 dark:bg-[#121215] min-h-0 select-none">
      
      {/* Dynamic Sub-header Navigation */}
      <div className="px-8 pt-6 pb-2 bg-white dark:bg-[#1C1C21] border-b border-gray-150 dark:border-[#2E2E35] shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-brand-primary/10 rounded-xl text-brand-primary">
              <Layers size={20} />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-gray-950 dark:text-white tracking-tight">
                {t('merchantPanorama')}
              </h1>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                将往来客户电子档案管理与深度财务款项透视、轧账核销深度融合的综合管理中心。
              </p>
            </div>
          </div>

          {/* Sub-tabs Selector */}
          <div className="flex bg-gray-100 dark:bg-[#232329] p-1 rounded-xl self-start sm:self-center border border-gray-200/50 dark:border-[#2E2E35]/40 shadow-xs">
            <button
              id="subtab-merchant-list"
              onClick={() => setActiveSubTab('list')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'list'
                  ? 'bg-white dark:bg-[#1C1C21] text-gray-900 dark:text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              <Users size={13} />
              <span>客户档案名册</span>
            </button>
            <button
              id="subtab-merchant-pivot"
              onClick={() => setActiveSubTab('pivot')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeSubTab === 'pivot'
                  ? 'bg-white dark:bg-[#1C1C21] text-gray-900 dark:text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              <Building2 size={13} />
              <span>穿透式账务透视</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic Pane Router */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeSubTab === 'list' ? (
          <div className="flex-1 flex flex-col overflow-y-auto">
            {/* Render the inner merchant list, passing the view-pivot shortcut callback */}
            <MerchantList onViewPivot={handleViewPivot} />
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-y-auto">
            {/* Render the inner customer pivot workspace */}
            <CustomerPivot 
              initialMerchantId={selectedMerchantId} 
              onNavigateToTab={onNavigateToTab}
            />
          </div>
        )}
      </div>

    </div>
  );
};
