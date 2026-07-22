/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';

export type LanguageCode = 'zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko';

export const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  'zh-CN': {
    appName: 'AI管家',
    dashboard: '首页',
    merchants: '客户档案',
    contracts: '合同台账',
    milestones: '回款计划',
    logs: '审计日志',
    settings: '数据维护',
    recycleBin: '回收站',
    users: '用户管理',
    helpManual: '使用手册',
    authorHomepage: '联系作者',
    customerPivot: '账款查询',
    merchantPanorama: '客户档案',
    contractAndSettlement: '合同台账',
    archive: '归档',
    securityAndCompliance: '系统设置',
    inventory: '库存管理',
    
    // Stats
    totalContracts: '合同总数',
    activeContracts: '执行中合同',
    totalContractAmount: '合同总金额',
    totalReceived: '累计已收齐',
    totalPending: '待收/未收余额',
    totalOverdue: '逾期未付款',
    
    // Actions
    addMerchant: '新建客户',
    addContract: '新建合同',
    addMilestone: '新建节点',
    edit: '编辑',
    delete: '删除',
    save: '保存',
    cancel: '取消',
    confirm: '确定',
    restore: '恢复',
    reconcile: '回款核销',
    aiParse: '智能合同解析',
    exportBackup: '数据导出',
    importBackup: '数据恢复',
    clearAll: '一键清空重置',
    
    // Statuses
    ACTIVE: '执行中',
    FINISHED: '已结清',
    DRAFT: '暂存草稿',
    SUSPENDED: '中止挂起',
    PENDING: '待收款',
    PARTIAL: '部分收款',
    COMPLETED: '已收齐',
    OVERPAID: '超额收款',
    TOLERATED: '容差自动平账',
    
    // Table/Forms
    merchantName: '客户名称',
    merchantCode: '社会信用代码',
    contactPerson: '联系人',
    phone: '联系电话',
    email: '电子邮箱',
    address: '办公地址',
    status: '状态',
    actions: '操作',
    
    contractName: '合同名称',
    contractNumber: '合同编号',
    contractAmount: '合同金额',
    currency: '币种',
    signDate: '签订日期',
    startDate: '生效日期',
    endDate: '截止日期',
    attachment: '合同附件',
    
    milestoneName: '收款节点',
    expectedAmount: '应收金额',
    expectedDate: '应收日期',
    receivedAmount: '实收金额',
    actualReceiveDate: '核销日期',
    toleranceReason: '核销说明/平账备注',
    
    // Extras
    emptyStateText: '暂无数据，点击右上角新建开启卓越体验吧',
    keyboardFirstTip: '键盘流：方向键选择，Enter编辑，Esc关闭，Ctrl+K唤出启动台',
    commandPanelTitle: '全局命令搜索控制台',
    aiUploadTip: '支持全局拖拽或点击上传，由 Gemini-3.5-flash 高精度自动OCR解析客户、金额与付款节点'
  },
  'zh-TW': {
    appName: 'AI管家',
    dashboard: '首頁',
    merchants: '客戶檔案',
    contracts: '合同台賬',
    milestones: '回款計劃',
    logs: '審計日誌',
    settings: '數據維護',
    recycleBin: '回收站',
    users: '用戶管理',
    helpManual: '使用手冊',
    authorHomepage: '聯絡作者',
    customerPivot: '收款查詢',
    merchantPanorama: '客戶檔案',
    contractAndSettlement: '合同台賬',
    archive: '歸檔',
    securityAndCompliance: '系統設置',
    inventory: '庫存管理',
    
    totalContracts: '合同總數',
    activeContracts: '執行中合同',
    totalContractAmount: '合同總金額',
    totalReceived: '累計已收齊',
    totalPending: '待收/未收余額',
    totalOverdue: '逾期未付款',
    
    addMerchant: '新建客戶',
    addContract: '新建合同',
    addMilestone: '新建節點',
    edit: '編輯',
    delete: '刪除',
    save: '保存',
    cancel: '取消',
    confirm: '確定',
    restore: '恢復',
    reconcile: '回款核銷',
    aiParse: '智能合同解析',
    exportBackup: '數據導出',
    importBackup: '數據恢復',
    clearAll: '一鍵清空重置',
    
    ACTIVE: '執行中',
    FINISHED: '已結清',
    DRAFT: '暫存草稿',
    SUSPENDED: '中止掛起',
    PENDING: '待收款',
    PARTIAL: '部分收款',
    COMPLETED: '已收齊',
    OVERPAID: '超額收款',
    TOLERATED: '容差自動平賬',
    
    merchantName: '客戶名稱',
    merchantCode: '社會信用代碼',
    contactPerson: '聯系人',
    phone: '聯系電話',
    email: '電子郵箱',
    address: '辦公地址',
    status: '狀態',
    actions: '操作',
    
    contractName: '合同名稱',
    contractNumber: '合同編號',
    contractAmount: '合同金額',
    currency: '幣種',
    signDate: '簽訂日期',
    startDate: '生效日期',
    endDate: '截止日期',
    attachment: '合同附件',
    
    milestoneName: '收款節點',
    expectedAmount: '應收金額',
    expectedDate: '應收日期',
    receivedAmount: '實收金額',
    actualReceiveDate: '核銷日期',
    toleranceReason: '核銷說明/平賬備註',
    
    emptyStateText: '暫無數據，點擊右上角新建開啟卓越體驗吧',
    keyboardFirstTip: '鍵盤流：方向鍵選擇，Enter編輯，Esc關閉，Ctrl+K喚出啟動台',
    commandPanelTitle: '全局命令搜索控制台',
    aiUploadTip: '支持全局拖拽或點擊上傳，由 Gemini-3.5-flash 高精度自動OCR解析客戶、金額與付款節點'
  },
  'en': {
    appName: 'Collection Assistant',
    dashboard: 'Home',
    merchants: 'Customer Profiles',
    contracts: 'Contract Ledger',
    milestones: 'Collection Plan',
    logs: 'Audit Logs',
    settings: 'Maintenance',
    recycleBin: 'Recycle Bin',
    users: 'User Management',
    helpManual: 'Help Manual',
    authorHomepage: 'Contact Author',
    customerPivot: 'Collection Query',
    merchantPanorama: 'Customer Profiles',
    contractAndSettlement: 'Contract Ledger',
    archive: 'Archived',
    securityAndCompliance: 'Settings',
    inventory: 'Inventory',
    
    totalContracts: 'Total Contracts',
    activeContracts: 'Active Contracts',
    totalContractAmount: 'Total Value',
    totalReceived: 'Total Received',
    totalPending: 'Pending balance',
    totalOverdue: 'Overdue Amount',
    
    addMerchant: 'Add Merchant',
    addContract: 'Add Contract',
    addMilestone: 'Add Milestone',
    edit: 'Edit',
    delete: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    restore: 'Restore',
    reconcile: 'Reconcile Collection',
    aiParse: 'AI Intelligent Parser',
    exportBackup: 'Export Data',
    importBackup: 'Restore Backup',
    clearAll: 'Wipe all records',
    
    ACTIVE: 'Active',
    FINISHED: 'Completed',
    DRAFT: 'Draft',
    SUSPENDED: 'Suspended',
    PENDING: 'Unpaid',
    PARTIAL: 'Partial Paid',
    COMPLETED: 'Fully Paid',
    OVERPAID: 'Overpaid',
    TOLERATED: 'Tolerated Reconciled',
    
    merchantName: 'Merchant Name',
    merchantCode: 'Tax/Credit Code',
    contactPerson: 'Contact Person',
    phone: 'Phone',
    email: 'Email',
    address: 'Address',
    status: 'Status',
    actions: 'Actions',
    
    contractName: 'Contract Name',
    contractNumber: 'Contract No.',
    contractAmount: 'Total Value',
    currency: 'Currency',
    signDate: 'Sign Date',
    startDate: 'Effective Date',
    endDate: 'Expiration Date',
    attachment: 'Attachment',
    
    milestoneName: 'Milestone Name',
    expectedAmount: 'Expected Due',
    expectedDate: 'Due Date',
    receivedAmount: 'Received Amount',
    actualReceiveDate: 'Cleared Date',
    toleranceReason: 'Reconcile Remark',
    
    emptyStateText: 'No data matches. Click top right buttons to start an elegant experience',
    keyboardFirstTip: 'Keyboard flow: Use arrow keys to select, Enter to edit, Esc to close, Ctrl+K for Command center',
    commandPanelTitle: 'Global Command & Navigation Terminal',
    aiUploadTip: 'Drop/Click contract PDF or image. High-precision automatic OCR parsing powered by Gemini-3.5-flash'
  },
  'ja': {
    appName: '契約マネージャー',
    dashboard: 'ホーム',
    merchants: '取引先台帳',
    contracts: '契約台帳',
    milestones: '収支決済',
    logs: '監査ログ',
    settings: 'データ管理',
    recycleBin: 'ゴミ箱',
    users: 'ユーザー管理',
    helpManual: 'ヘルプマニュアル',
    authorHomepage: '作成者へ連絡',
    customerPivot: '取引先透视',
    merchantPanorama: '顧客管理',
    contractAndSettlement: '契約管理',
    archive: 'アーカイブ',
    securityAndCompliance: 'システム設定',
    inventory: '在庫管理',
    
    totalContracts: '契約総数',
    activeContracts: '履行中契約',
    totalContractAmount: '総契約金額',
    totalReceived: '回収済合計',
    totalPending: '未回収残高',
    totalOverdue: '支払遅延額',
    
    addMerchant: '取引先登録',
    addContract: '契約書作成',
    addMilestone: 'マイルストーン追加',
    edit: '編集',
    delete: '削除',
    save: '保存',
    cancel: 'キャンセル',
    confirm: '確定',
    restore: '復元',
    reconcile: '入金消込',
    aiParse: 'AI自動解析',
    exportBackup: 'データのエクスポート',
    importBackup: 'データの復元',
    clearAll: '全データ消去',
    
    ACTIVE: '履行中',
    FINISHED: '完了',
    DRAFT: '下書き',
    SUSPENDED: '一時停止',
    PENDING: '未入金',
    PARTIAL: '一部入金',
    COMPLETED: '回収完了',
    OVERPAID: '超過入金',
    TOLERATED: '許容範囲内相殺',
    
    merchantName: '取引先名',
    merchantCode: '企業コード',
    contactPerson: '担当者名',
    phone: '電話番号',
    email: 'メールアドレス',
    address: '所在地',
    status: 'ステータス',
    actions: '操作',
    
    contractName: '契約名',
    contractNumber: '契約番号',
    contractAmount: '契約金額',
    currency: '通貨',
    signDate: '締結日',
    startDate: '開始日',
    endDate: '終了日',
    attachment: '添付ファイル',
    
    milestoneName: '支払い期日名',
    expectedAmount: '請求金額',
    expectedDate: '支払期日',
    receivedAmount: '入金金額',
    actualReceiveDate: '入金消込日',
    toleranceReason: '消込理由/備考',
    
    emptyStateText: 'データがありません。右上の新規追加ボタンから洗練された機能をお試しください',
    keyboardFirstTip: 'キーボードフロー：矢印キーで選択、Enterで編集、Escで閉じる、Ctrl+Kでコマンド検索',
    commandPanelTitle: 'コマンド＆ナビゲーションセンター',
    aiUploadTip: 'PDFや画像をドラッグ＆ドロップ。Gemini-3.5-flash による高精度OCR契約情報自動抽出'
  },
  'ko': {
    appName: '계약 관리자',
    dashboard: '홈',
    merchants: '거래처 대장',
    contracts: '계약 대장',
    milestones: '수납 정산',
    logs: '감사 로그',
    settings: '데이터 관리',
    recycleBin: '휴지통',
    users: '사용자 관리',
    helpManual: '도움말 매뉴얼',
    authorHomepage: '제작자 문의',
    customerPivot: '거래처 피벗',
    merchantPanorama: '고객 관리',
    contractAndSettlement: '계약 관리',
    archive: '아카이브',
    securityAndCompliance: '시스템 설정',
    inventory: '재고 관리',
    
    totalContracts: '계약 총수',
    activeContracts: '진행 중인 계약',
    totalContractAmount: '총 계약금액',
    totalReceived: '수납 완료액',
    totalPending: '미수 잔액',
    totalOverdue: '연체 미납액',
    
    addMerchant: '거래처 등록',
    addContract: '계약 추가',
    addMilestone: '이정표 추가',
    edit: '편집',
    delete: '삭제',
    save: '저장',
    cancel: '취소',
    confirm: '확인',
    restore: '복원',
    reconcile: '정산 처리',
    aiParse: 'AI 지능형 분석',
    exportBackup: '데이터 내보내기',
    importBackup: '백업 복원',
    clearAll: '모든 데이터 삭제',
    
    ACTIVE: '진행 중',
    FINISHED: '완료됨',
    DRAFT: '임시 저장',
    SUSPENDED: '일시 중단',
    PENDING: '수납 대기',
    PARTIAL: '일부 수납',
    COMPLETED: '수납 완료',
    OVERPAID: '초과 수납',
    TOLERATED: '허용 범위내 수납',
    
    merchantName: '거래처명',
    merchantCode: '사업자 등록번호',
    contactPerson: '담당자',
    phone: '연락처',
    email: '이메일',
    address: '주소',
    status: '상태',
    actions: '작업',
    
    contractName: '계약명',
    contractNumber: '계약 번호',
    contractAmount: '계약금액',
    currency: '통화',
    signDate: '서명일',
    startDate: '시작일',
    endDate: '종료일',
    attachment: '첨부파일',
    
    milestoneName: '정산 단계명',
    expectedAmount: '청구액',
    expectedDate: '만기일',
    receivedAmount: '실제 수납액',
    actualReceiveDate: '정산 처리일',
    toleranceReason: '정산 비고',
    
    emptyStateText: '데이터가 없습니다. 오른쪽 위 등록 버튼을 눌러 탁월한 사용자 경험을 즐겨보세요',
    keyboardFirstTip: '키보드 동작: 방향키로 선택, Enter로 수정, Esc로 닫기, Ctrl+K로 통합 명령 프롬프트 호출',
    commandPanelTitle: '글로벌 커맨드 및 탐색 콘솔',
    aiUploadTip: 'PDF나 이미지를 드래그 앤 드롭 하세요. Gemini-3.5-flash 기반 정밀 OCR 계약 정보 자동 추출'
  }
};

interface LanguageContextProps {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>('zh-CN');

  useEffect(() => {
    // Fetch initial settings from server API to match database setup
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data && data.language) {
          setLanguageState(data.language);
        }
      })
      .catch(err => console.error('Failed to sync settings language:', err));
  }, []);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    // Persist to server backend immediately
    fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: lang })
    }).catch(err => console.error('Failed to persist language setting:', err));
  };

  const t = (key: string): string => {
    return TRANSLATIONS[language]?.[key] || TRANSLATIONS['zh-CN']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
