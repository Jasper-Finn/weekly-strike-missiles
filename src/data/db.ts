import Dexie, { type Table } from 'dexie'

// 数据库表结构
export interface CategoryRow {
  id?: number
  name: string
  icon: string
  parent_id: number | null
  is_default: number
}

export interface ExpenseRow {
  id?: number
  amount: number
  category_id: number
  date: string
  note: string
  created_at: string
}

// 数据库类
class AppDatabase extends Dexie {
  categories!: Table<CategoryRow, number>
  expenses!: Table<ExpenseRow, number>

  constructor() {
    super('zhouji-daodan')
    this.version(1).stores({
      categories: '++id, parent_id',
      expenses: '++id, category_id, date',
    })
  }
}

export const db = new AppDatabase()

// 初始化默认分类（仅首次运行，含去重）
export async function initDefaultCategories(): Promise<void> {
  // 先去重：清理之前可能产生的重复分类
  const allCats = await db.categories.toArray()
  const seen = new Set<string>()
  const toDelete: number[] = []
  for (const c of allCats) {
    const key = `${c.name}|${c.parent_id ?? 'null'}`
    if (seen.has(key)) {
      toDelete.push(c.id!)
    } else {
      seen.add(key)
    }
  }
  if (toDelete.length > 0) {
    await db.categories.bulkDelete(toDelete)
  }

  const count = await db.categories.count()
  if (count > 0) return

  const defaults = [
    { name: '餐饮美食', icon: '🍜', children: ['早餐', '午餐', '晚餐', '零食饮料', '外卖', '聚餐请客'] },
    { name: '交通出行', icon: '🚗', children: ['公共交通', '出租车/网约车', '加油充电', '停车费', '火车/高铁', '飞机', '汽车保养'] },
    { name: '购物消费', icon: '🛒', children: ['服装鞋帽', '数码电子', '日用百货', '美妆护肤', '家居用品'] },
    { name: '居住住房', icon: '🏠', children: ['房租', '房贷', '水电燃气', '物业费', '维修装修'] },
    { name: '娱乐休闲', icon: '🎮', children: ['电影演出', '旅游度假', '运动健身', '游戏充值', 'KTV/酒吧'] },
    { name: '医疗健康', icon: '💊', children: ['门诊挂号', '药品购买', '体检', '牙科', '住院'] },
    { name: '教育学习', icon: '📚', children: ['培训课程', '书籍报刊', '考试报名', '文具用品'] },
    { name: '通讯网络', icon: '📱', children: ['手机话费', '宽带费用', '流量套餐'] },
    { name: '人情往来', icon: '🎁', children: ['红包礼金', '孝敬长辈', '慈善捐款'] },
    { name: '金融保险', icon: '💰', children: ['保险费', '贷款利息', '手续费'] },
    { name: '其他杂项', icon: '📦', children: ['快递', '理发', '宠物', '其他'] },
  ]

  for (const parent of defaults) {
    const parentId = await db.categories.add({
      name: parent.name,
      icon: parent.icon,
      parent_id: null,
      is_default: 1,
    })
    for (const child of parent.children) {
      await db.categories.add({
        name: child,
        icon: '📌',
        parent_id: parentId,
        is_default: 1,
      })
    }
  }
}
