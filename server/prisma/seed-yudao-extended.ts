import { PrismaClient, MenuType, CommonStatus, Menu } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import 'dotenv/config';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

/**
 * 声明式菜单与按钮节点定义
 */
interface MenuNode {
  name: string;
  type: MenuType;
  path?: string;
  icon?: string;
  permission?: string;
  component?: string;
  sort: number;
  /** 若为 true，命中已有目录/菜单时直接复用其 ID，不覆盖原有字段（保护 seed.ts 现有菜单） */
  preserveExisting?: boolean;
  children?: MenuNode[];
}

interface SeedStats {
  reusedParents: number;
  dirsCreated: number;
  dirsUpdated: number;
  menusCreated: number;
  menusUpdated: number;
  buttonsCreated: number;
  buttonsUpdated: number;
  ensuredMenuIds: Set<number>;
}

/** 构造单个按钮权限节点 */
const btn = (name: string, permission: string, sort: number): MenuNode => ({
  name,
  type: MenuType.BUTTON,
  permission,
  sort,
});

const DEFAULT_CRUD_ACTIONS: ReadonlyArray<readonly [string, string]> = [
  ['查询', 'query'],
  ['新增', 'create'],
  ['修改', 'update'],
  ['删除', 'delete'],
];

/** 批量构造标准 CRUD 或自定义动作按钮权限节点 */
const crud = (
  label: string,
  prefix: string,
  startSort = 1,
  actions: ReadonlyArray<readonly [string, string]> = DEFAULT_CRUD_ACTIONS,
): MenuNode[] =>
  actions.map(([actionLabel, actionCode], idx) =>
    btn(`${label}${actionLabel}`, `${prefix}:${actionCode}`, startSort + idx),
  );

/** 构造页面菜单节点（component 自动按 path 推导为 `${path}/index`） */
const m = (
  name: string,
  path: string,
  icon: string,
  permission: string,
  sort: number,
  children: MenuNode[],
): MenuNode => ({
  name,
  type: MenuType.MENU,
  path,
  icon,
  permission,
  component: `${path.replace(/^\//, '')}/index`,
  sort,
  children,
});

/**
 * 递归幂等写入菜单树（绝不删除已有菜单及 health-rd 菜单）
 * - 目录/菜单：优先按 path + parentId 查找，次之按 name + parentId + type 查找
 * - 按钮：按 permission + parentId + type 查找（无 permission 时按 name + parentId + type）
 */
async function upsertMenuNode(
  node: MenuNode,
  parentId: number | null,
  stats: SeedStats,
): Promise<number> {
  let existing: Menu | null = null;

  if (node.type === MenuType.BUTTON) {
    existing = node.permission
      ? await prisma.menu.findFirst({
          where: { type: MenuType.BUTTON, parentId, permission: node.permission },
        })
      : await prisma.menu.findFirst({
          where: { type: MenuType.BUTTON, parentId, name: node.name },
        });
  } else {
    if (node.path) {
      existing = await prisma.menu.findFirst({
        where: { path: node.path, parentId },
      });
    }
    if (!existing) {
      existing = await prisma.menu.findFirst({
        where: { name: node.name, parentId, type: node.type },
      });
    }
  }

  let menuId: number;
  if (existing && node.preserveExisting) {
    menuId = existing.id;
    stats.reusedParents += 1;
  } else if (existing) {
    const updated = await prisma.menu.update({
      where: { id: existing.id },
      data: {
        name: node.name,
        type: node.type,
        path: node.path ?? null,
        icon: node.icon ?? null,
        permission: node.permission ?? null,
        component: node.component ?? null,
        sort: node.sort,
        status: CommonStatus.ENABLE,
      },
    });
    menuId = updated.id;
    if (node.type === MenuType.DIR) stats.dirsUpdated += 1;
    else if (node.type === MenuType.MENU) stats.menusUpdated += 1;
    else stats.buttonsUpdated += 1;
  } else {
    const created = await prisma.menu.create({
      data: {
        name: node.name,
        type: node.type,
        parentId,
        path: node.path ?? null,
        icon: node.icon ?? null,
        permission: node.permission ?? null,
        component: node.component ?? null,
        sort: node.sort,
        status: CommonStatus.ENABLE,
      },
    });
    menuId = created.id;
    if (node.type === MenuType.DIR) stats.dirsCreated += 1;
    else if (node.type === MenuType.MENU) stats.menusCreated += 1;
    else stats.buttonsCreated += 1;
  }

  stats.ensuredMenuIds.add(menuId);

  if (node.children && node.children.length > 0) {
    for (const child of node.children) {
      await upsertMenuNode(child, menuId, stats);
    }
  }
  return menuId;
}

// ============================================================================
// 批次 F1：复用已有顶级目录（/system, /infra, /pay, /mall）并挂载扩展菜单与按钮
// ============================================================================
const F1_TREES: MenuNode[] = [
  {
    name: '系统管理',
    type: MenuType.DIR,
    path: '/system',
    icon: 'SettingOutlined',
    sort: 1,
    preserveExisting: true,
    children: [
      {
        name: '角色管理',
        type: MenuType.MENU,
        path: '/system/role',
        icon: 'TeamOutlined',
        permission: 'system:role:query',
        component: 'system/role/index',
        sort: 2,
        preserveExisting: true,
        children: [
          btn('角色查询', 'system:role:query', 1),
          btn('角色新增', 'system:role:create', 2),
          // 后端 PUT /system/role/:id/data-scope 与菜单分配均校验 system:role:update
          btn('角色修改与数据权限', 'system:role:update', 3),
          btn('角色删除', 'system:role:delete', 4),
          btn('角色导出', 'system:role:export', 5),
        ],
      },
      m('租户管理', '/system/tenant', 'ApartmentOutlined', 'system:tenant:query', 20, crud('租户', 'system:tenant')),
      m('租户套餐', '/system/tenant-package', 'AppstoreAddOutlined', 'system:tenant-package:query', 21, crud('租户套餐', 'system:tenant-package')),
      m('三方社交管理', '/system/social', 'ShareAltOutlined', 'system:social-client:query', 22, [
        ...crud('社交应用', 'system:social-client', 1),
        btn('社交用户查询', 'system:social-user:query', 5),
        btn('社交用户解绑', 'system:social-user:delete', 6),
      ]),
      m('地区管理', '/system/area', 'EnvironmentOutlined', 'system:area:query', 23, [
        btn('地区查询', 'system:area:query', 1),
      ]),
    ],
  },
  {
    name: '基础设施',
    type: MenuType.DIR,
    path: '/infra',
    icon: 'BuildOutlined',
    sort: 2,
    preserveExisting: true,
    children: [
      m('API 访问日志', '/infra/api-access-log', 'ApiOutlined', 'infra:api-access-log:query', 10, [
        btn('访问日志查询', 'infra:api-access-log:query', 1),
        btn('访问日志导出', 'infra:api-access-log:export', 2),
      ]),
      m('API 错误日志', '/infra/api-error-log', 'BugOutlined', 'infra:api-error-log:query', 11, [
        btn('错误日志查询', 'infra:api-error-log:query', 1),
        btn('错误日志处理', 'infra:api-error-log:update-status', 2),
        btn('错误日志导出', 'infra:api-error-log:export', 3),
      ]),
      m('Redis 监控', '/infra/redis', 'DashboardOutlined', 'infra:redis:query', 12, [
        btn('Redis 监控查询', 'infra:redis:query', 1),
      ]),
    ],
  },
  {
    name: '支付中心',
    type: MenuType.DIR,
    path: '/pay',
    icon: 'PayCircleOutlined',
    sort: 5,
    preserveExisting: true,
    children: [
      m('会员钱包与充值套餐', '/pay/wallet', 'WalletOutlined', 'pay:wallet:query', 10, [
        btn('会员钱包查询', 'pay:wallet:query', 1),
        btn('会员钱包修改', 'pay:wallet:update', 2),
        ...crud('充值套餐', 'pay:wallet-recharge-package', 3),
      ]),
    ],
  },
  {
    name: '商城管理',
    type: MenuType.DIR,
    path: '/mall',
    icon: 'ShoppingOutlined',
    sort: 3,
    preserveExisting: true,
    children: [
      m('物流与运费模板', '/mall/delivery', 'CarOutlined', 'mall:delivery:query', 20, crud('物流运费', 'mall:delivery')),
      m('商品评价', '/mall/comment', 'CommentOutlined', 'mall:comment:query', 21, [
        btn('商品评价查询', 'mall:comment:query', 1),
        btn('商品评价回复与显隐', 'mall:comment:update', 2),
      ]),
      m('交易统计', '/mall/statistics', 'BarChartOutlined', 'mall:statistics:query', 22, [
        btn('交易统计查询', 'mall:statistics:query', 1),
      ]),
      m('秒杀活动', '/mall/seckill', 'ThunderboltOutlined', 'mall:seckill-activity:query', 23, [
        ...crud('秒杀活动', 'mall:seckill-activity', 1, [
          ['查询', 'query'], ['新增', 'create'], ['修改', 'update'], ['关闭', 'close'], ['删除', 'delete'],
        ]),
        ...crud('秒杀时段', 'mall:seckill-config', 6),
      ]),
      m('拼团活动', '/mall/combination', 'TeamOutlined', 'mall:combination-activity:query', 24, [
        ...crud('拼团活动', 'mall:combination-activity', 1, [
          ['查询', 'query'], ['新增', 'create'], ['修改', 'update'], ['关闭', 'close'],
        ]),
        btn('拼团记录查询', 'mall:combination-record:query', 5),
      ]),
      m('砍价活动', '/mall/bargain', 'ScissorOutlined', 'mall:bargain-activity:query', 25, [
        ...crud('砍价活动', 'mall:bargain-activity', 1, [
          ['查询', 'query'], ['新增', 'create'], ['修改', 'update'], ['关闭', 'close'],
        ]),
        btn('砍价记录查询', 'mall:bargain-record:query', 5),
      ]),
      m('营销活动', '/mall/promotion-activity', 'FireOutlined', 'mall:promotion-activity:query', 26, crud('营销活动', 'mall:promotion-activity')),
      m('DIY 装修', '/mall/diy', 'LayoutOutlined', 'mall:diy-template:query', 27, [
        ...crud('装修模板', 'mall:diy-template', 1, [
          ['查询', 'query'], ['新增', 'create'], ['修改', 'update'], ['启用', 'use'], ['删除', 'delete'],
        ]),
        ...crud('装修页面', 'mall:diy-page', 6),
      ]),
      m('分销管理', '/mall/brokerage', 'ShareAltOutlined', 'mall:brokerage-user:query', 28, [
        btn('分销用户查询', 'mall:brokerage-user:query', 1),
        btn('修改推广人', 'mall:brokerage-user:update-bind-user', 2),
        btn('修改推广资格', 'mall:brokerage-user:update-brokerage-enable', 3),
        btn('佣金记录查询', 'mall:brokerage-record:query', 4),
        btn('佣金提现查询', 'mall:brokerage-withdraw:query', 5),
        btn('佣金提现审核', 'mall:brokerage-withdraw:audit', 6),
      ]),
    ],
  },
];

// ============================================================================
// 批次 F2：工作流（/bpm）、报表大屏（/report）、AI 大模型（/ai）
// ============================================================================
const F2_TREES: MenuNode[] = [
  {
    name: '工作流引擎',
    type: MenuType.DIR,
    path: '/bpm',
    icon: 'DeploymentUnitOutlined',
    sort: 20,
    children: [
      m('流程定义与表单', '/bpm/definition', 'FormOutlined', 'bpm:model:query', 1, [
        ...crud('流程分类', 'bpm:category', 1),
        ...crud('流程表单', 'bpm:form', 5),
        ...crud('流程模型', 'bpm:model', 9, [
          ['查询', 'query'], ['新增', 'create'], ['修改', 'update'], ['发布', 'deploy'], ['删除', 'delete'],
        ]),
      ]),
      m('流程实例', '/bpm/instance', 'BranchesOutlined', 'bpm:process-instance:query', 2, [
        btn('流程实例查询', 'bpm:process-instance:query', 1),
      ]),
      m('待办与已办任务', '/bpm/task', 'AuditOutlined', 'bpm:task:query', 3, [
        btn('流程任务查询', 'bpm:task:query', 1),
        btn('流程任务审批', 'bpm:task:approve', 2),
      ]),
    ],
  },
  {
    name: '报表与大屏',
    type: MenuType.DIR,
    path: '/report',
    icon: 'FundProjectionScreenOutlined',
    sort: 21,
    children: [
      m('大屏设计器', '/report/goview', 'DesktopOutlined', 'report:go-view-project:query', 1, [
        ...crud('大屏项目', 'report:go-view-project', 1),
        btn('SQL 数据源查询', 'report:go-view-data:get-by-sql', 5),
        btn('HTTP 数据源查询', 'report:go-view-data:get-by-http', 6),
      ]),
      m('报表文件管理', '/report/file', 'FileTextOutlined', 'report:file:query', 2, [
        ...crud('报表文件', 'report:file', 1),
      ]),
    ],
  },
  {
    name: 'AI 大模型',
    type: MenuType.DIR,
    path: '/ai',
    icon: 'RobotOutlined',
    sort: 22,
    children: [
      m('模型与密钥配置', '/ai/model', 'SlidersOutlined', 'ai:model:query', 1, [
        ...crud('API 密钥', 'ai:api-key', 1),
        ...crud('模型配置', 'ai:model', 5),
        ...crud('聊天角色', 'ai:chat-role', 9),
      ]),
      m('AI 对话中心', '/ai/chat', 'MessageOutlined', 'ai:chat:query', 2, [
        btn('AI 对话访问', 'ai:chat:query', 1),
      ]),
      m('知识库管理', '/ai/knowledge', 'ReadOutlined', 'ai:knowledge:query', 3, [
        ...crud('知识库', 'ai:knowledge', 1),
      ]),
      m('AI 写作与绘图', '/ai/creation', 'EditOutlined', 'ai:write:query', 4, [
        btn('AI 写作查询', 'ai:write:query', 1),
        btn('AI 写作删除', 'ai:write:delete', 2),
        btn('AI 绘图删除', 'ai:image:delete', 3),
      ]),
    ],
  },
];

// ============================================================================
// 批次 F3：客户关系 CRM（/crm）、进销存 ERP（/erp）
// ============================================================================
const F3_TREES: MenuNode[] = [
  {
    name: '客户关系 CRM',
    type: MenuType.DIR,
    path: '/crm',
    icon: 'ContactsOutlined',
    sort: 23,
    children: [
      m('线索管理', '/crm/clue', 'BulbOutlined', 'crm:clue:query', 1, crud('线索', 'crm:clue')),
      m('客户管理', '/crm/customer', 'UsergroupAddOutlined', 'crm:customer:query', 2, [
        ...crud('客户', 'crm:customer', 1, [
          ['查询', 'query'], ['新增', 'create'], ['修改', 'update'], ['删除', 'delete'], ['领取', 'receive'],
        ]),
        btn('跟进记录查询', 'crm:follow-up-record:query', 6),
        btn('跟进记录新增', 'crm:follow-up-record:create', 7),
      ]),
      m('联系人管理', '/crm/contact', 'IdcardOutlined', 'crm:contact:query', 3, crud('联系人', 'crm:contact')),
      m('商机与产品管理', '/crm/business', 'FundOutlined', 'crm:business:query', 4, [
        ...crud('商机', 'crm:business', 1),
        ...crud('产品分类', 'crm:product-category', 5),
        ...crud('产品', 'crm:product', 9),
      ]),
      m('合同管理', '/crm/contract', 'FileProtectOutlined', 'crm:contract:query', 5, crud('合同', 'crm:contract')),
      m('回款管理', '/crm/receivable', 'AccountBookOutlined', 'crm:receivable:query', 6, [
        ...crud('回款计划', 'crm:receivable-plan', 1),
        ...crud('回款记录', 'crm:receivable', 5),
      ]),
      m('CRM 数据统计', '/crm/statistics', 'BarChartOutlined', 'crm:statistics:query', 7, [
        btn('CRM 统计查询', 'crm:statistics:query', 1),
      ]),
    ],
  },
  {
    name: '进销存 ERP',
    type: MenuType.DIR,
    path: '/erp',
    icon: 'ShopOutlined',
    sort: 24,
    children: [
      m('产品与分类管理', '/erp/product', 'AppstoreOutlined', 'erp:product:query', 1, [
        ...crud('产品分类', 'erp:product-category', 1),
        ...crud('计量单位', 'erp:product-unit', 5),
        ...crud('产品', 'erp:product', 9),
      ]),
      m('仓库与库存管理', '/erp/warehouse', 'HomeOutlined', 'erp:warehouse:query', 2, [
        ...crud('仓库', 'erp:warehouse', 1),
        btn('库存查询', 'erp:stock:query', 5),
        btn('库存流水查询', 'erp:stock-record:query', 6),
      ]),
      m('采购与供应商', '/erp/purchase', 'ShoppingCartOutlined', 'erp:supplier:query', 3, [
        ...crud('供应商', 'erp:supplier', 1),
        ...crud('进销存单据', 'erp:trade-order', 5, [
          ['查询', 'query'], ['新增', 'create'], ['修改', 'update'], ['状态审核', 'update-status'], ['删除', 'delete'],
        ]),
      ]),
      m('销售与客户管理', '/erp/sale', 'SolutionOutlined', 'erp:customer:query', 4, crud('ERP 客户', 'erp:customer')),
      m('资金账户与收付款', '/erp/finance', 'PayCircleOutlined', 'erp:finance-order:query', 5, [
        ...crud('结算账户', 'erp:account', 1),
        ...crud('财务单据', 'erp:finance-order', 5, [
          ['查询', 'query'], ['新增', 'create'], ['状态审核', 'update-status'], ['删除', 'delete'],
        ]),
      ]),
      m('ERP 经营统计', '/erp/statistics', 'PieChartOutlined', 'erp:statistics:query', 6, [
        btn('ERP 统计查询', 'erp:statistics:query', 1),
      ]),
    ],
  },
];

// ============================================================================
// 批次 F4：物联网 IoT（/iot）、即时通讯 IM（/im）
// ============================================================================
const F4_TREES: MenuNode[] = [
  {
    name: '物联网 IoT',
    type: MenuType.DIR,
    path: '/iot',
    icon: 'CloudServerOutlined',
    sort: 25,
    children: [
      m('产品与物模型', '/iot/product', 'ClusterOutlined', 'iot:product:query', 1, [
        ...crud('产品分类', 'iot:product-category', 1),
        ...crud('物联网产品', 'iot:product', 5),
        ...crud('物模型', 'iot:thing-model', 9),
      ]),
      m('设备与分组管理', '/iot/device', 'HddOutlined', 'iot:device:query', 2, [
        ...crud('设备分组', 'iot:device-group', 1),
        ...crud('物联网设备', 'iot:device', 5),
        btn('物联网统计查询', 'iot:statistics:query', 9),
      ]),
      m('告警规则与记录', '/iot/alert', 'AlertOutlined', 'iot:alert-config:query', 3, [
        ...crud('告警配置', 'iot:alert-config', 1),
        btn('告警记录查询', 'iot:alert-record:query', 5),
        btn('告警记录处理', 'iot:alert-record:process', 6),
      ]),
      m('OTA 固件与升级', '/iot/ota', 'CloudUploadOutlined', 'iot:ota-firmware:query', 4, [
        ...crud('OTA 固件', 'iot:ota-firmware', 1, [['查询', 'query'], ['新增', 'create'], ['删除', 'delete']]),
        ...crud('OTA 任务', 'iot:ota-task', 4, [['查询', 'query'], ['创建', 'create'], ['取消', 'cancel']]),
      ]),
    ],
  },
  {
    name: '即时通讯 IM',
    type: MenuType.DIR,
    path: '/im',
    icon: 'WechatOutlined',
    sort: 26,
    children: [
      m('好友关系管理', '/im/friend', 'UserSwitchOutlined', 'im:statistics:query', 1, [
        btn('IM 统计查询', 'im:statistics:query', 1),
      ]),
      m('群组管理', '/im/group', 'TeamOutlined', 'im:group:query', 2, [
        btn('群组查询', 'im:group:query', 1),
      ]),
      m('消息与敏感词管控', '/im/message', 'CommentOutlined', 'im:sensitive-word:query', 3, [
        ...crud('敏感词', 'im:sensitive-word', 1),
      ]),
    ],
  },
];

// ============================================================================
// 批次 F5：智能仓储 WMS（/wms）、智能制造 MES（/mes）
// ============================================================================
const F5_TREES: MenuNode[] = [
  {
    name: '智能仓储 WMS',
    type: MenuType.DIR,
    path: '/wms',
    icon: 'InboxOutlined',
    sort: 27,
    children: [
      m('仓库与往来单位', '/wms/warehouse', 'BankOutlined', 'wms:warehouse:query', 1, [
        ...crud('仓库', 'wms:warehouse', 1),
        ...crud('往来单位', 'wms:merchant', 5),
      ]),
      m('物料与库存管理', '/wms/stock', 'DatabaseOutlined', 'wms:inventory:query', 2, [
        ...crud('物料分类', 'wms:item-category', 1),
        ...crud('物料档案', 'wms:item', 5),
        btn('实时库存查询', 'wms:inventory:query', 9),
        btn('库存流水查询', 'wms:inventory-history:query', 10),
      ]),
      m('出入库单据与统计', '/wms/order', 'ProfileOutlined', 'wms:order:query', 3, [
        ...crud('仓储单据', 'wms:order', 1, [['查询', 'query'], ['新增', 'create'], ['修改与执行', 'update']]),
        btn('WMS 统计查询', 'wms:statistics:query', 4),
      ]),
    ],
  },
  {
    name: '智能制造 MES',
    type: MenuType.DIR,
    path: '/mes',
    icon: 'ToolOutlined',
    sort: 28,
    children: [
      m('基础数据与工艺', '/mes/master', 'SettingOutlined', 'mes:item:query', 1, [
        ...crud('车间', 'mes:workshop', 1),
        ...crud('工作站', 'mes:workstation', 5),
        ...crud('物料产品', 'mes:item', 9),
        ...crud('产品 BOM', 'mes:bom', 13, [['查询', 'query'], ['新增', 'create'], ['删除', 'delete']]),
        ...crud('设备台账', 'mes:machinery', 16),
      ]),
      m('生产工单与报工', '/mes/workorder', 'ScheduleOutlined', 'mes:work-order:query', 2, [
        ...crud('生产工单', 'mes:work-order', 1, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
        ...crud('生产报工', 'mes:feedback', 4, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
        btn('MES 统计查询', 'mes:statistics:query', 7),
      ]),
      m('质检与安灯维保', '/mes/quality', 'SafetyCertificateOutlined', 'mes:qc:query', 3, [
        ...crud('质检记录', 'mes:qc', 1, [['查询', 'query'], ['新增', 'create']]),
        ...crud('设备维保', 'mes:repair', 3, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
        ...crud('安灯呼叫', 'mes:andon', 6, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
      ]),
    ],
  },
];

// ============================================================================
// 批次 F6：人力资源 HRM（/hrm）、财务会计 FMS（/fms）
// ============================================================================
const F6_TREES: MenuNode[] = [
  {
    name: '人力资源 HRM',
    type: MenuType.DIR,
    path: '/hrm',
    icon: 'TeamOutlined',
    sort: 29,
    children: [
      m('员工档案与绩效', '/hrm/employee', 'UserOutlined', 'hrm:employee:query', 1, [
        ...crud('员工档案', 'hrm:employee', 1, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
        ...crud('绩效考核', 'hrm:performance', 4, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
        btn('HRM 统计查询', 'hrm:statistics:query', 7),
      ]),
      m('考勤与社保管理', '/hrm/attendance', 'ClockCircleOutlined', 'hrm:attendance:query', 2, [
        ...crud('考勤记录', 'hrm:attendance', 1, [['查询', 'query'], ['修改', 'update']]),
        ...crud('社保公积金', 'hrm:insurance', 3, [['查询', 'query'], ['新增', 'create']]),
      ]),
      m('薪酬核算管理', '/hrm/payroll', 'MoneyCollectOutlined', 'hrm:payroll:query', 3, [
        ...crud('薪酬单', 'hrm:payroll', 1, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
      ]),
    ],
  },
  {
    name: '财务会计 FMS',
    type: MenuType.DIR,
    path: '/fms',
    icon: 'AccountBookOutlined',
    sort: 30,
    children: [
      m('账套与科目配置', '/fms/account', 'BookOutlined', 'fms:account-set:query', 1, [
        ...crud('账套', 'fms:account-set', 1, [['查询', 'query'], ['新增', 'create']]),
        ...crud('币别', 'fms:currency', 3, [['查询', 'query'], ['新增', 'create']]),
        ...crud('会计科目', 'fms:subject', 5, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
        ...crud('凭证字', 'fms:voucher-word', 8, [['查询', 'query'], ['新增', 'create']]),
      ]),
      m('记账凭证管理', '/fms/voucher', 'FileDoneOutlined', 'fms:voucher:query', 2, [
        ...crud('记账凭证', 'fms:voucher', 1, [
          ['查询', 'query'], ['新增', 'create'], ['审核', 'audit'], ['过账', 'post'], ['删除', 'delete'],
        ]),
      ]),
      m('账簿报表与结账', '/fms/report', 'LineChartOutlined', 'fms:report:query', 3, [
        btn('总账明细账查询', 'fms:ledger:query', 1),
        btn('财务报表查询', 'fms:report:query', 2),
        btn('期末结账', 'fms:closing:close', 3),
      ]),
    ],
  },
];

// ============================================================================
// 批次 F7：协同办公 OA（/oa）、研发项目管理 PMS（/pms）
// ============================================================================
const F7_TREES: MenuNode[] = [
  {
    name: '协同办公 OA',
    type: MenuType.DIR,
    path: '/oa',
    icon: 'NotificationOutlined',
    sort: 31,
    children: [
      m('公告与公文管理', '/oa/notice', 'SoundOutlined', 'oa:statistics:query', 1, [
        ...crud('公告', 'oa:announcement', 1, [['新增', 'create'], ['修改', 'update'], ['删除', 'delete']]),
        ...crud('公文', 'oa:official-doc', 4, [['新增', 'create'], ['修改', 'update']]),
        btn('OA 统计查询', 'oa:statistics:query', 6),
      ]),
      m('会议室车辆与用章', '/oa/resource', 'CarOutlined', 'oa:meeting-room:create', 2, [
        btn('会议室新增', 'oa:meeting-room:create', 1),
        btn('车辆新增', 'oa:vehicle:create', 2),
        btn('用车审核', 'oa:vehicle:audit', 3),
        btn('印章新增', 'oa:seal:create', 4),
        btn('用章审核', 'oa:seal:audit', 5),
      ]),
      m('报销与办公审批', '/oa/workflow', 'AuditOutlined', 'oa:reimbursement:audit', 3, [
        btn('费用报销审核', 'oa:reimbursement:audit', 1),
      ]),
    ],
  },
  {
    name: '研发项目管理 PMS',
    type: MenuType.DIR,
    path: '/pms',
    icon: 'ProjectOutlined',
    sort: 32,
    children: [
      m('项目与迭代管理', '/pms/project', 'FolderOpenOutlined', 'pms:project:query', 1, [
        ...crud('项目', 'pms:project', 1, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
        ...crud('迭代', 'pms:iteration', 4, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
      ]),
      m('需求任务与缺陷', '/pms/task', 'CarryOutOutlined', 'pms:work-item:query', 2, [
        ...crud('工作项', 'pms:work-item', 1, [['查询', 'query'], ['新增', 'create'], ['修改', 'update']]),
      ]),
      m('研发知识库', '/pms/wiki', 'FileMarkdownOutlined', 'pms:knowledge:create', 3, [
        btn('知识文档新增', 'pms:knowledge:create', 1),
        btn('知识文档删除', 'pms:knowledge:delete', 2),
      ]),
    ],
  },
];

const ALL_EXTENDED_TREES: MenuNode[] = [
  ...F1_TREES,
  ...F2_TREES,
  ...F3_TREES,
  ...F4_TREES,
  ...F5_TREES,
  ...F6_TREES,
  ...F7_TREES,
];

async function main() {
  console.log('开始执行全量扩展模块（F1~F7）幂等菜单与按钮权限种子脚本...');

  // 1. 查找或确保 super_admin 角色存在
  const superAdminRole = await prisma.role.upsert({
    where: { code: 'super_admin' },
    update: {},
    create: {
      name: '超级管理员',
      code: 'super_admin',
      sort: 1,
      status: CommonStatus.ENABLE,
      remark: '系统最高权限管理员',
    },
  });

  // 2. 递归幂等写入全部目录、菜单与按钮权限节点（保留既有菜单与 health-rd 菜单）
  const stats: SeedStats = {
    reusedParents: 0,
    dirsCreated: 0,
    dirsUpdated: 0,
    menusCreated: 0,
    menusUpdated: 0,
    buttonsCreated: 0,
    buttonsUpdated: 0,
    ensuredMenuIds: new Set<number>(),
  };

  for (const rootTree of ALL_EXTENDED_TREES) {
    await upsertMenuNode(rootTree, null, stats);
  }

  // 3. 将本次确保存在的全部菜单与按钮 ID 幂等绑定到 super_admin 角色
  for (const menuId of stats.ensuredMenuIds) {
    await prisma.roleMenu.upsert({
      where: {
        roleId_menuId: {
          roleId: superAdminRole.id,
          menuId,
        },
      },
      update: {},
      create: {
        roleId: superAdminRole.id,
        menuId,
      },
    });
  }

  console.log(
    [
      '全量扩展模块菜单与按钮权限种子执行完成：',
      `- 复用已有目录/菜单：${stats.reusedParents} 项`,
      `- 目录：新增 ${stats.dirsCreated} / 更新 ${stats.dirsUpdated}`,
      `- 菜单：新增 ${stats.menusCreated} / 更新 ${stats.menusUpdated}`,
      `- 按钮：新增 ${stats.buttonsCreated} / 更新 ${stats.buttonsUpdated}`,
      `- 已幂等绑定至 super_admin（roleId=${superAdminRole.id}）节点总数：${stats.ensuredMenuIds.size}`,
    ].join('\n'),
  );
}

main()
  .catch((error) => {
    console.error('执行扩展模块菜单种子脚本失败：', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
