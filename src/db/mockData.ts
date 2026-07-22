/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Merchant, MerchantStatus,
  Contract, ContractStatus,
  Milestone, MilestoneStatus,
  AuditAction, UserRole, SystemSettings, DatabaseSchema,
  TelemetryEvent
} from '../types.js';
import { generateId } from '../lib/utils.js';

const DEFAULT_SETTINGS: SystemSettings = {
  toleranceLimit: 5,
  language: 'zh-CN',
  theme: 'light',
  autoBackup: true,
  archiveRule: '{merchant}/{year}',
  companyName: '智能应收科技集团'
};

/**
 * Generate a complete mock database with industry-specific data.
 * Creates 10 merchants, 100 contracts, and associated milestones.
 */
export function generateMockDatabase(
  industry: 'medical' | 'cyber' | 'general' | 'medicalAgent' = 'general',
  existingSettings?: SystemSettings
): DatabaseSchema {
  console.log(`Generating mock data for industry: ${industry}...`);

  const currentSettings = existingSettings || { ...DEFAULT_SETTINGS };
  const now = new Date().toISOString();

  // Industry configuration pools
  const config = getIndustryConfig(industry);

  const db: DatabaseSchema = {
    merchants: [],
    contracts: [],
    milestones: [],
    logs: [],
    settings: {
      ...currentSettings,
      companyName: config.companyName,
      currentIndustry: industry,
      systemCleared: false
    },
    users: [
      { username: 'admin', passwordHash: 'admin', password: 'admin', role: UserRole.ADMIN },
      { username: 'operator', passwordHash: 'operator', password: 'operator', role: UserRole.OPERATOR }
    ],
    events: []
  };

  // 1. Generate 10 Merchants
  for (let i = 0; i < 10; i++) {
    db.merchants.push({
      id: generateId('mer'),
      name: config.merchantNames[i],
      code: config.merchantCodes[i],
      contactPerson: config.merchantContacts[i],
      phone: config.merchantPhones[i],
      email: `contact@${config.domainNames[i]}.com`,
      address: config.cities[i],
      status: MerchantStatus.ACTIVE,
      createTime: now,
      updateTime: now,
      isDeleted: false
    });
  }

  // 2. Generate 100 Contracts with milestones
  let milestoneCounter = 1;

  for (let i = 1; i <= 100; i++) {
    const mIndex = (i - 1) % 10;
    const merchant = db.merchants[mIndex];
    const salesperson = config.salespersons[(i - 1) % config.salespersons.length];
    const subject = config.contractSubjects[(i - 1) % config.contractSubjects.length];
    const projectPrefix = config.projectPrefixes[(i * 7) % config.projectPrefixes.length];
    const contractYear = industry === 'cyber' ? (2025 + (i % 2)) : 2026;

    const name = `${merchant.name.substring(0, 4)}_${subject}_${contractYear}_${i}`;
    const projectName = `${projectPrefix}_${merchant.name.substring(0, 4)}数字化建设工程项目`;
    const amount = 50000 + ((i * 17) % 40) * 50000;
    const currency = ['CNY', 'CNY', 'CNY', 'CNY', 'CNY', 'CNY', 'CNY', 'CNY', 'CNY', 'USD'][i % 10];

    const hasAdvanceFunding = (i % 3 === 0);
    let advanceRatio = 0, advanceAmount = 0;
    if (hasAdvanceFunding) {
      advanceRatio = 10 + (i % 7) * 5;
      advanceAmount = Math.round((amount * advanceRatio) / 100);
    }

    const monthNum = 1 + (i % 6);
    const dayNum = 1 + (i % 28);
    const signDate = `${contractYear}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const startDate = signDate;
    const endDate = `${contractYear + 1}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

    let status = ContractStatus.ACTIVE;
    if (i % 15 === 0) status = ContractStatus.SUSPENDED;
    else if (i % 12 === 0) status = ContractStatus.DRAFT;
    else if (i % 7 === 0) status = ContractStatus.FINISHED;

    let number = `HT-${contractYear}${String(i).padStart(4, '0')}`;
    if (industry === 'cyber') {
      const yearShort = String(contractYear).substring(2);
      const pLineNum = String(1 + (i % 12)).padStart(2, '0');
      number = `AH${yearShort}-P${pLineNum}-${String(i).padStart(4, '0')}`;
    } else if (industry === 'medicalAgent') {
      const yearShort = String(contractYear).substring(2);
      const provs = ['GD', 'YN', 'GZ', 'SC', 'HN', 'JS', 'SD', 'HA', 'ZJ', 'BJ'];
      number = `SYS-${yearShort}-${provs[(i - 1) % 10]}-${String(i).padStart(4, '0')}`;
    }

    db.contracts.push({
      id: `con_${i}`,
      name,
      number,
      merchantId: merchant.id,
      merchantName: merchant.name,
      amount,
      currency,
      signDate,
      startDate,
      endDate,
      status,
      archivePath: i % 10 === 0 ? `archives/${merchant.name}/${number}.pdf` : null,
      archiveFileName: i % 10 === 0 ? `${number}.pdf` : null,
      salesperson,
      projectName,
      hasAdvanceFunding,
      advanceAmount,
      advanceRatio,
      createTime: now,
      updateTime: now,
      isDeleted: false
    });

    // Generate Milestones
    const numMilestones = amount > 1000000 ? 3 : (amount > 300000 ? 2 : 1);
    const milestoneNames = getMilestoneNames(numMilestones, industry);
    const milestoneRatios = [[1.0], [0.4, 0.6], [0.3, 0.5, 0.2]][numMilestones - 1];

    for (let j = 0; j < numMilestones; j++) {
      const expAmt = Math.round(amount * milestoneRatios[j]);
      const expMonth = monthNum + j * 2;
      const expDate = `2026-${String(expMonth > 12 ? expMonth - 12 : expMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

      let mStatus = MilestoneStatus.PENDING;
      let recAmt = 0, recDate: string | null = null, tolReason: string | null = null;

      if (status === ContractStatus.DRAFT) {
        mStatus = MilestoneStatus.PENDING;
      } else if (status === ContractStatus.FINISHED) {
        mStatus = MilestoneStatus.COMPLETED;
        recAmt = expAmt;
        recDate = expDate;
      } else if (j === 0) {
        if (i === 3) {
          mStatus = MilestoneStatus.TOLERATED;
          recAmt = expAmt - 3;
          recDate = expDate;
          tolReason = '少收3元，模拟转账异地手续费扣除，触发自动容差平账';
        } else if (i === 5) {
          mStatus = MilestoneStatus.OVERPAID;
          recAmt = expAmt + 500;
          recDate = expDate;
          tolReason = '超出金额部分500元，由客户预付，下期抵扣';
        } else if (i === 11) {
          mStatus = MilestoneStatus.PARTIAL;
          recAmt = Math.round(expAmt * 0.4);
          recDate = expDate;
        } else {
          mStatus = MilestoneStatus.COMPLETED;
          recAmt = expAmt;
          recDate = expDate;
        }
      } else if (j === 1 && numMilestones === 3) {
        mStatus = i % 4 === 0 ? MilestoneStatus.PARTIAL : MilestoneStatus.PENDING;
        if (mStatus === MilestoneStatus.PARTIAL) {
          recAmt = Math.round(expAmt * 0.5);
          recDate = expDate;
        }
      }

      db.milestones.push({
        id: `mil_${milestoneCounter++}`,
        contractId: db.contracts[db.contracts.length - 1].id,
        contractName: name,
        contractNumber: number,
        name: milestoneNames[j],
        expectedAmount: expAmt,
        expectedDate: expDate,
        receivedAmount: recAmt,
        actualReceiveDate: recDate,
        status: mStatus,
        toleranceReason: tolReason,
        createTime: now,
        updateTime: now,
        isDeleted: false
      });
    }
  }

  // 4. Generate initial Audit Log
  db.logs.push({
    id: generateId('log'),
    operator: 'System',
    role: UserRole.ADMIN,
    action: AuditAction.CREATE,
    module: 'System',
    description: `[行业模拟] 成功一键切换至 [${
      industry === 'medical' ? '医疗器械设备/医院行业' :
      industry === 'cyber' ? '网络安全信创设备/安恒信息' :
      industry === 'medicalAgent' ? '希森美康渠道代理' : '通用云科技行业'
    }]。自动生成预置了10名精细商业客户伙伴、100份完整对应行业的主干销售合同台账及多期应收账款回款节点。`,
    timestamp: now
  });

  db.events = generateMockEvents();

  console.log(`Generated mock data for [${industry}]: ${db.merchants.length} merchants, ${db.contracts.length} contracts, ${db.milestones.length} milestones`);
  return db;
}

export function generateMockEvents(): TelemetryEvent[] {
  const list: TelemetryEvent[] = [];
  const operators = ['admin', 'operator'];
  const actions = [
    { name: 'view_dashboard', cat: 'navigation', desc: '查看仪表盘看板', page: 'Dashboard' },
    { name: 'click_add_contract', cat: 'interaction', desc: '点击「新建合同」按钮', page: 'ContractList' },
    { name: 'search_contracts', cat: 'interaction', desc: '在合同台账中执行搜索查询', page: 'ContractList' },
    { name: 'filter_merchant', cat: 'interaction', desc: '筛选指定合作商列表', page: 'ContractList' },
    { name: 'reconcile_milestone', cat: 'business_logic', desc: '执行收款里程碑平账核销操作', page: 'Dashboard' },
    { name: 'unreconcile_milestone', cat: 'business_logic', desc: '撤销已核销的里程碑回款记录', page: 'Dashboard' },
    { name: 'view_audit_logs', cat: 'navigation', desc: '切换并查看操作审计日志页面', page: 'SystemMaintenance' },
    { name: 'update_system_config', cat: 'business_logic', desc: '更新系统安全配置参数', page: 'SystemMaintenance' },
    { name: 'toggle_theme', cat: 'interaction', desc: '切换系统深色/浅色视觉主题', page: 'Global' },
    { name: 'switch_language', cat: 'interaction', desc: '切换系统显示多国语言', page: 'Global' }
  ];

  const today = new Date();
  for (let i = 0; i < 85; i++) {
    const act = actions[Math.floor(Math.random() * actions.length)];
    const daysAgo = Math.floor(Math.random() * 7);
    const hoursAgo = Math.floor(Math.random() * 24);
    const minutesAgo = Math.floor(Math.random() * 60);
    const eventTime = new Date(today.getTime() - (daysAgo * 24 * 3600 * 1000) - (hoursAgo * 3600 * 1000) - (minutesAgo * 60 * 1000));

    list.push({
      id: `evt_mock_${i}_${generateId().slice(-5)}`,
      name: act.name,
      category: act.cat,
      description: act.desc,
      timestamp: eventTime.toISOString(),
      operator: operators[Math.floor(Math.random() * operators.length)],
      page: act.page,
      metadata: act.name === 'filter_merchant' ? JSON.stringify({ filterValue: 'mer_' + Math.floor(Math.random() * 5 + 1) }) : undefined
    });
  }

  return list.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function getIndustryConfig(industry: string) {
  const configs: Record<string, any> = {
    general: {
      companyName: '智能应收科技集团',
      merchantNames: ['阿里云计算有限公司', '腾讯科技（深圳）有限公司', '华为技术有限公司', '百度在线网络技术有限公司', '字节跳动科技有限公司', '小米科技有限责任公司', '美团点评集团', '网易（杭州）网络有限公司', '京东世纪贸易有限公司', '科大讯飞股份有限公司'],
      merchantCodes: ['91330106682973952F', '9144030071526726XG', '91440300192203821P', '91110000802100435Y', '91110108596085522E', '91110108551385082N', '91110108573188544Y', '91330108745815344A', '91110108717743513C', '91340100711754028W'],
      merchantContacts: ['张经理', '李总', '王主管', '赵总监', '陈经理', '刘主管', '黄总', '周经理', '吴总监', '郑主管'],
      merchantPhones: ['13800138000', '13911112222', '18666668888', '15011119999', '18888882222', '13733334444', '18555556666', '13677778888', '18999990000', '13511115555'],
      domainNames: ['aliyun', 'tencent', 'huawei', 'baidu', 'bytedance', 'xiaomi', 'meituan', 'netease', 'jd', 'iflytek'],
      cities: ['杭州市西湖区', '深圳市南山区', '深圳市龙岗区', '北京市海淀区', '北京市朝阳区', '北京市海淀区', '北京市朝阳区', '杭州市滨江区', '北京市亦庄经济开发区', '合肥市高新区'],
      contractSubjects: ['云计算算力中心采购合同', '智慧园区网络改造 with WiFi 部署服务', '大数据风控平台微服务定制开发', 'AI 语音降噪组件授权与二次研发协议', '企业私有化移动办公套件部署合同', '内容分发网络 CDN 节点加速年度合同', '搜索引擎优化与精准获客推广协议', '智能座舱多模态信息系统定制开发', '工业自动化数字孪生配套软件采购', '商业网络舆情分析看板平台服务'],
      projectPrefixes: ['智慧城市', '数字政务', '零售变革', '金融风控', '智能制造', '数字医疗', '双碳监管', '智慧教育', '元宇宙文旅', '安全等保合规'],
      salespersons: ['林国庆', '陈伟强', '张丽华', '王建国', '李娜娜', '赵晶敏', '徐超林', '孙婷婷', '周敏捷', '黄勇军']
    },
    medical: {
      companyName: '爱康医疗装备科技集团',
      merchantNames: ['上海交通大学医学院附属瑞金医院', '四川大学华西医院', '中国医学科学院北京协和医院', '复旦大学附属中山医院', '华中科技大学同济医学院附属同济医院', '中山大学附属第一医院', '浙江大学医学院附属第一医院', '北京大学第一医院', '空军军医大学西京医院', '广东省人民医院'],
      merchantCodes: ['121100004000162590', '12110000400012543A', '12110000400010872X', '12110000400013981B', '12110000400018512C', '12110000400019253F', '12110000400017128E', '12110000400014023Y', '12110000400015522H', '12110000400011993K'],
      merchantContacts: ['林主任', '常院长', '高总监', '谢组长', '叶科长', '钟处长', '钱主任', '潘院长', '宋科长', '唐医生'],
      merchantPhones: ['13522223333', '13644445555', '13766667777', '13888889999', '13900001111', '15012345678', '15123456789', '15234567890', '15899998888', '15911112222'],
      domainNames: ['ruijin', 'huaxi', 'pumch', 'zs_hospital', 'tongji', 'gz_hospital', 'zju_first', 'pkufh', 'fmmu_xj', 'gdph'],
      cities: ['上海市黄浦区', '成都市武侯区', '北京市东城区', '上海市徐汇区', '武汉市硚口区', '广州市越秀区', '杭州市上城区', '北京市西城区', '西安市新城区', '广州市越秀区'],
      contractSubjects: ['多排螺旋 CT 影像系统采购合同', '超导磁共振 MRI 设备维保升级协议', '临床 HIS/PACS 数字化系统集成合同', '全自动生化分析仪及配套试剂采购协议', '手术室数字化层流洁净集成工程合同', '重症监护室 ICU 高精生命监护仪租赁协议', '电子病历 EMR 评级软件定制研发合同', '移动查房平板终端及无线 AP 改造服务', 'DR 数字化 X 线断层摄影设备维保合同', '智慧医院全流程排队叫号系统集成协议'],
      projectPrefixes: ['数字放射', '智慧放疗', '临床检验', '超声筛查', '精准微创', '智慧护理', '心脏介入', '病理诊断', '急诊急救', '远程医疗'],
      salespersons: ['林国庆', '陈伟强', '张丽华', '王建国', '李娜娜', '赵晶敏', '徐超林', '孙婷婷', '周敏捷', '黄勇军']
    },
    cyber: {
      companyName: '安恒信创安全科技集团',
      merchantNames: ['浙江省政务服务和数字化局', '恒丰商业银行股份有限公司总部', '国家电网有限公司浙江省电力公司', '中信证券股份有限公司信息中心', '浙江大学信息技术中心', '杭州市西湖区人民政府办公室', '吉利控股集团数字化运营部', '浙江省交通投资集团有限公司', '温州市大数据管理中心', '绍兴市卫生健康委员会信息化部'],
      merchantCodes: ['11330000002549210B', '91370000745612849C', '91330000142918451D', '91440300101781442E', '12330000470008542F', '11330106002551401G', '91330100745493011H', '91330000720083245J', '11330300002578913K', '11330600002561954L'],
      merchantContacts: ['洪处长', '蔡总监', '郭高工', '梁经理', '沈教授', '施主任', '傅工', '韩总', '袁科长', '崔科长'],
      merchantPhones: ['13144445555', '13255556666', '13366667777', '13477778888', '13588889999', '13699990000', '13700001111', '13811112222', '13922223333', '15033334444'],
      domainNames: ['zjiang_gov', 'hengfeng_bank', 'stategrid_zj', 'citic_sec', 'zju_edu', 'xihu_gov', 'geely_group', 'zjc_group', 'wenzhou_gov', 'shaoxing_health'],
      cities: ['杭州市拱墅区', '济南市历下区', '杭州市黄龙路', '深圳市福田区', '杭州市西湖区', '杭州市西湖区', '杭州市滨江区', '杭州市上城区', '温州市鹿城区', '绍兴市越城区'],
      contractSubjects: ['明御 Web 应用防火墙 (WAF) 采购合同', '明御综合日志审计与分析系统部署协议', 'AiLPHA 大数据安全分析 (SOC) 管理平台合同', '明御堡垒机与敏感凭据管控系统采购协议', '关键信息基础设施网络安全合规评估服务', '玄武盾云安全防护及流量清洗服务合同', '天池云安全管理平台私有化部署协议', 'APT 勒索病毒威胁情报与沙箱防御系统采购', '网络安全等级保护 (等保 2.0) 三级测评服务', '明御数据脱敏与隐私保护系统授权合同'],
      projectPrefixes: ['等保合规', '态势感知', '零信任接入', '云安全防护', '重保时期防御', '数据安全治理', '勒索防御', '工控网闸安全', '蜜罐诱捕机制', 'API安全网关'],
      salespersons: ['邓正春', '段振华', '钱丽云', '饶达琴', '吴刚', '伍斌', '张进', '詹文成', '贺欢']
    },
    medicalAgent: {
      companyName: '广州华鑫科技',
      merchantNames: ['广州华鑫科技-广东代理商 (粤东华鑫分部)', '云南盟瑞医疗器械有限公司 (云南省代)', '贵州科达康医疗设备商贸 (贵州省代)', '四川宏瑞泰健康科技有限公司 (四川省代)', '湖南楚天联众医疗设备 (湖南省代)', '江苏盛世康元医疗器械 (江苏省代)', '山东益康医疗装备 (山东省代)', '河南博世健医疗科技有限公司 (河南省代)', '浙江华医智能装备 (浙江省代)', '北京华曦盛世医疗科技有限公司 (北京市代)'],
      merchantCodes: ['91440101682973952F', '9153010071526726XG', '91520100192203821P', '91510100802100435Y', '91430100596085522E', '91320100551385082N', '91370100573188544Y', '91410100745815344A', '91330100717743513C', '91110100711754028W'],
      merchantContacts: ['林大荣', '陈滇滇', '张贵川', '王蜀宏', '李湘江', '徐苏皖', '孙齐鲁', '周豫中', '黄浙浙', '赵燕京'],
      merchantPhones: ['13822223333', '13955556666', '18688889999', '15011119999', '18888882222', '13733334444', '18555556666', '13677778888', '18999990000', '13511115555'],
      domainNames: ['huaxingd', 'ynmengrui', 'gzkdk', 'schrt', 'hnctlz', 'jsssky', 'sdyikang', 'hnbosj', 'zjhuayi', 'bjhuxi'],
      cities: ['广州市天河区', '昆明市五华区', '贵阳市南明区', '成都市武侯区', '长沙市芙蓉区', '南京市玄武区', '济南市历下区', '郑州市金水区', '杭州市拱墅区', '北京市海淀区'],
      contractSubjects: ['希森美康五分类血细胞分析仪 XN-3000 采购合同', '希森美康全自动凝血分析仪 CS-5100 分销合同', '全自动尿液有形成分分析仪 UC-3500 代理分销协议', '希森美康全自动免疫分析仪 HISCL-5000 渠道订货协议', '全自动化学发光免疫分析系统及配套试剂分销合同', '血液及体液分析流水线 XN-9000 医院招标报备协议', '希森美康凝血测试配套试剂耗材采购年约合同', '生化免疫流水线综合配套耗材订货协议', '尿液分析流水线组件代理采购合同', '希森美康设备维保升级与临床应用学术服务协议'],
      projectPrefixes: ['广州中山一院检验科', '昆明云大医院血液科', '贵阳医附院检验科', '四川华西医院体检部', '长沙湘雅医院临检室', '苏州大学附一院急诊', '山东齐鲁医院检验科', '郑州大学一附院急外', '浙医一院病理科', '北京协和医院临检科'],
      salespersons: ['广东 陆粤生', '云南 陈滇明', '贵州 张黔东', '四川 王蜀川', '湖南 李湘华', '江苏 徐苏平', '山东 孙鲁东', '河南 周豫阳', '浙江 黄浙青', '北京 赵燕生']
    }
  };

  return configs[industry] || configs.general;
}

function getMilestoneNames(numMilestones: number, industry: string): string[] {
  const pools: Record<string, string[][]> = {
    medical: [
      ['全额设备款结清'],
      ['设备启动首付款', '安装调试款'],
      ['设备首期签约定金', '安装调试交付节点款', '质保验收尾款']
    ],
    cyber: [
      ['项目全额结算款'],
      ['首期启动款', '过检交付尾款'],
      ['首批签约定金', '系统上线过检测款', '常年安服巡检维保款']
    ],
    medicalAgent: [
      ['全款代理分销发货款'],
      ['代理发货首款', '医院招标中标到账款'],
      ['代理商订货首付款', '装机验收调试完成节点款', '省代季度销售目标返利款']
    ],
    general: [
      ['全额结清款'],
      ['首付启动款', '验收尾款'],
      ['首批签约定金', '中期交付节点款', '质保验收尾款']
    ]
  };

  const pool = pools[industry] || pools.general;
  return pool[numMilestones - 1] || pool[0];
}
