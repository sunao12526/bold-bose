export interface StandardSubjectPreset {
  code: string;
  name: string;
  category: number;
  balanceDir: number;
}

/** 常用企业会计准则基础一级科目（用于快速初始化新账套） */
export const STANDARD_SUBJECT_PRESETS: StandardSubjectPreset[] = [
  { code: '1001', name: '库存现金', category: 1, balanceDir: 1 },
  { code: '1002', name: '银行存款', category: 1, balanceDir: 1 },
  { code: '1122', name: '应收账款', category: 1, balanceDir: 1 },
  { code: '1221', name: '其他应收款', category: 1, balanceDir: 1 },
  { code: '1405', name: '库存商品', category: 1, balanceDir: 1 },
  { code: '1601', name: '固定资产', category: 1, balanceDir: 1 },
  { code: '2202', name: '应付账款', category: 2, balanceDir: -1 },
  { code: '2211', name: '应付职工薪酬', category: 2, balanceDir: -1 },
  { code: '2221', name: '应交税费', category: 2, balanceDir: -1 },
  { code: '4001', name: '实收资本', category: 3, balanceDir: -1 },
  { code: '4103', name: '本年利润', category: 3, balanceDir: -1 },
  { code: '4104', name: '利润分配', category: 3, balanceDir: -1 },
  { code: '5001', name: '生产成本', category: 4, balanceDir: 1 },
  { code: '6001', name: '主营业务收入', category: 5, balanceDir: -1 },
  { code: '6401', name: '主营业务成本', category: 5, balanceDir: 1 },
  { code: '6601', name: '销售费用', category: 5, balanceDir: 1 },
  { code: '6602', name: '管理费用', category: 5, balanceDir: 1 },
  { code: '6603', name: '财务费用', category: 5, balanceDir: 1 },
];
