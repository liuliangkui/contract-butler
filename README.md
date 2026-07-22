# 📄 合同管家 (Contract Manager) · 极致惊艳版 系统技术文档
> **Intelligent Contract Lifecycle & Financial Reconciliation Hub (SaaS Pro)**

本系统是一个高度专业、高保真的全栈（Express + React + Tailwind CSS）合同台账与智能款项收付核销系统。系统包含完整的业务流控、信用体系、差额自动容差平账以及全生命周期的软删除保护机制，确保企业资金流安全无遗漏。

---

## 🚀 系统核心功能模块汇总 (Implemented Capabilities)

### 1. 📊 智能数据看板 (Dashboard)
*   **全盘资金监控**：实时分析未结合同数、总合同金额、已收款进账进度、以及累计逾期催款红线大盘。
*   **交互可视化**：集成 Recharts 动态绘制月度应收与实收累计大盘大势（BarChart）和合同状态漏斗分布（PieChart）。
*   **到期款项报警**：周期性自动检测并置顶超出截止时间但未完全收齐的里程碑红线警报，支持直接一键唤醒核销。

### 2. 👥 客户档案管理 (Customer Management)
*   **严禁表单无草稿机制**：新建或编辑客户时自动激活高鲁棒性草稿缓存（结合 `localStorage`），断网、误触关闭抽屉时可随时一键恢复草稿。
*   **沉浸式巨幕抽屉**：飞书级全宽、平滑过渡阻尼的侧拉抽屉交互，包含客户基本资质（名称、统一社会信用代码、开户行、账号、联系人等）。
*   **信用等级画像**：动态评测并标注客户信用，作为付款账期配置的核心输入。

### 3. 📜 合同台账大厅 (Contract Management)
*   **智能属性映射**：支持合同编号、归属客户、签署日期、合同金额与多币种（CNY / USD）等结构化数据保存。
*   **AI 智能文档提取 (Gemini Key Enabled)**：
    *   上传任意合同 PDF / Word 等电子附件（支持本地拖拽及文件选择）。
    *   自动触发 Gemini 智能提取接口，秒级智能反写合同主体名称、编号、客户代码及里程碑收款计划。
*   **多节点关联生成**：自动识别应收应付流转规则。

### 4. 💰 付款节点精确核销 (Milestone Reconciliation)
*   **双向多款项智能结算**：支持实际核销时间、部分收款（PARTIAL）、超额收款（OVERPAID）等多元流转状态。
*   **动态容差自动平账 (TOLERATED)**：
    *   核销金额与应收金额有尾差时，若尾差在系统容差（如 10.00 CNY）内，系统支持**一键免密平账**。
    *   触发平账需**强制补充并录入平账理由说明**，差额自动列入企业坏账/损益损耗大盘。

### 5. 🛡️ 超级管理员大厅 · 用户权限 (User Management)
*   **普通管理员 CRUD**：超级管理员（根账户 `admin`）可在后台控制、新增、修改、重置普通管理员与业务操作员。
*   **首次登录强制改密**：凡是由超管生成的新账号或被强制改密的账号，首次成功登入系统时都会强制唤醒“改密安全审查弹窗”，必须自助升级为强密码。
*   **密码明细查阅**：支持在管理员面板一键显示/脱敏隐藏登录密码。

### 6. ♻️ 安全回收站与备份 (Recycle Bin)
*   **严禁物理抹除**：贯彻金融级安全，普通列表的删除键均为“软删除”。
*   **联动连带软删除**：删除客户时，其关联的合同、收付款里程碑将被一键联动软删除。
*   **一键无损撤销恢复**：在回收站中，支持对客户、合同、节点进行独立一键撤销并恢复，业务大盘与关联关系自动无损重连。

### 7. 📑 全程操作审计日志 (Audit Logs)
*   **全方位风控记录**：自动追踪并保存“系统配置变更”、“客户软删除”、“合同恢复”、“新用户注册”、“款项完成核销”等所有系统日志。
*   **日志不可篡改**：作为系统业务底账，支持关键字检索，随时应对财务审计。

---

## 🛠️ 技术架构与数据存储 (Architecture & Persistence)

系统采用 **Full-Stack (Client + Server)** 混合架构运行：
1.  **Frontend**：React 19 + TypeScript + Tailwind CSS 4 + Lucide React + Motion (Animate Transition)。
2.  **Backend**：Node.js Express + TSX 运行时。
3.  **Persistence**：本地 JSON 存储（`/data/contract_manager_db.json`），数据操作在后台通过 `local_db.ts` 单例模式实现原子性安全读写，即使重启服务数据也绝不丢失。
4.  **Sandbox Safety**：
    *   **100% 摆脱浏览器原生阻塞弹窗**：所有删除确认、提示、警告均不使用 `window.alert` / `window.confirm` / `window.prompt`，改为响应式 `ConfirmModal` 组件。
    *   解决了系统在第三方 iFrame 沙盒嵌套环境中运行导致 Dialog 无法弹出的致命 Bug。

---

## ⚙️ 快速启动 & 部署指南 (Setup & Deployment)

### 1. 运行依赖安装
在项目根目录运行安装基础依赖：
```bash
npm install
```

### 2. 启动开发服务器 (Development)
启动后台 Express 服务并利用 Vite 挂载前端中间件实现热重载：
```bash
npm run dev
```
打开浏览器访问 [http://localhost:3000](http://localhost:3000)。

### 3. 构建与生产环境启动 (Production)
通过 `vite build` 编译静态前端页面，同时通过 `esbuild` 将后台 `server.ts` 编译为单一的 `dist/server.cjs` 包，规避 Node.js ESM 复杂的路径解析，实现冷启动零延迟：
```bash
npm run build
npm start
```

### 4. 环境变量配置
创建 `.env` 并声明接口密钥：
```env
# Gemini API Key 智能合同附件语义提取密钥 (无需暴露给前端，100% 服务端中转)
GEMINI_API_KEY="您的GEMINI密钥"
```

---

## 📂 文件目录结构说明 (Code Directory Map)

*   `server.ts` - 全栈 Express 入口，集成 Vite 开发中间件及 RESTful API。
*   `/src/components/ConfirmModal.tsx` - **[NEW]** 核心安全高保真弹窗，取代 `window.confirm`。
*   `/src/components/UserList.tsx` - 超级管理员管理普通管理员 CRUD。
*   `/src/components/MerchantList.tsx` - 客户台账（内置 draft 草稿机制与 ConfirmModal 软删除）。
*   `/src/components/ContractList.tsx` - 合同台账（内置智能附件上传分析与 ConfirmModal 软删除）。
*   `/src/components/MilestoneList.tsx` - 付款节点管理与容差平账控制。
*   `/src/components/RecycleBin.tsx` - 软删除无损复原控制台。
*   `/src/components/AuditLogs.tsx` - 独立财务审计及业务轨迹日志。
*   `/src/db/local_db.ts` - 本地单例 JSON 数据库，支持级联软删除与无缝恢复。
*   `/src/types.ts` - 全局 TypeScript 强类型定义声明。
