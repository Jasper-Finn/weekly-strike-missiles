import { db, initDefaultCategories, type CategoryRow, type ExpenseRow } from '../data/db'

// ====== 导航页面类型 ======

export type Page = 'add' | 'list' | 'chart' | 'categories' | 'snake'

// ====== 类型定义（与之前相同） ======

export interface Category {
  id: number
  name: string
  icon: string
  parent_id: number | null
  is_default: number
}

export interface Expense {
  id: number
  amount: number
  category_id: number
  date: string
  note: string
  created_at: string
  category_name?: string
  category_icon?: string
  parent_category_name?: string
  parent_category_icon?: string
}

export interface CategorySummary {
  id: number
  name: string
  icon: string
  total: number
  parent_name?: string
}

export interface DaySummary {
  date: string
  total: number
  count: number
}

export interface StatsSummary {
  byParentCategory: CategorySummary[]
  byCategory: CategorySummary[]
  byDay: DaySummary[]
  total: number
  count: number
}

// ====== API 实现（浏览器版，使用 Dexie/IndexedDB） ======

export const api = {
  // ====== 分类 ======

  async getCategories(): Promise<Category[]> {
    // 确保默认分类已初始化
    await initDefaultCategories()
    const all = await db.categories.toArray()
    // 手动排序：一级分类(parent_id=null)在前，二级分类在后
    return all.sort((a, b) => {
      if (a.parent_id === null && b.parent_id !== null) return -1
      if (a.parent_id !== null && b.parent_id === null) return 1
      return (a.id ?? 0) - (b.id ?? 0)
    }) as Category[]
  },

  async addCategory(name: string, icon: string, parentId: number | null): Promise<Category> {
    const id = await db.categories.add({
      name, icon, parent_id: parentId, is_default: 0,
    })
    return { id: id as number, name, icon, parent_id: parentId, is_default: 0 }
  },

  async updateCategory(id: number, name: string, icon?: string): Promise<{ success: boolean; message?: string }> {
    const cat = await db.categories.get(id)
    if (!cat) {
      return { success: false, message: '分类不存在' }
    }
    if (cat.is_default === 1) {
      return { success: false, message: '系统默认分类不能修改' }
    }
    const updateData: { name: string; icon?: string } = { name }
    if (icon !== undefined) {
      updateData.icon = icon
    }
    await db.categories.update(id, updateData)
    return { success: true }
  },

  async deleteCategory(id: number): Promise<{ success: boolean; message?: string }> {
    // 检查是否有子分类
    const children = await db.categories.where('parent_id').equals(id).count()
    if (children > 0) {
      return { success: false, message: '该分类下还有子分类，请先删除子分类' }
    }
    // 检查是否有花销记录
    const expenses = await db.expenses.where('category_id').equals(id).count()
    if (expenses > 0) {
      return { success: false, message: '该分类下有花销记录，请先删除相关记录' }
    }
    const cat = await db.categories.get(id)
    if (cat && cat.is_default === 1) {
      return { success: false, message: '系统默认分类不能删除' }
    }
    await db.categories.delete(id)
    return { success: true }
  },

  // ====== 花销 ======

  async addExpense(amount: number, categoryId: number, date: string, note: string): Promise<Expense> {
    const rounded = Math.round(amount * 100) / 100
    const id = await db.expenses.add({
      amount: rounded,
      category_id: categoryId,
      date,
      note: note || '',
      created_at: new Date().toISOString(),
    })
    return {
      id: id as number,
      amount: rounded,
      category_id: categoryId,
      date,
      note: note || '',
      created_at: new Date().toISOString(),
    }
  },

  async getExpenses(startDate?: string, endDate?: string, categoryId?: number): Promise<Expense[]> {
    let collection = db.expenses.orderBy('date').reverse()

    const expenses = await collection.toArray()
    const categories = await db.categories.toArray()
    const catMap = new Map(categories.map(c => [c.id!, c]))

    // 过滤 + 附加分类信息
    return expenses
      .filter(e => {
        if (startDate && e.date < startDate) return false
        if (endDate && e.date > endDate) return false
        if (categoryId && e.category_id !== categoryId) return false
        return true
      })
      .map(e => {
        const cat = catMap.get(e.category_id)
        const parent = cat?.parent_id ? catMap.get(cat.parent_id) : undefined
        return {
          id: e.id!,
          amount: e.amount,
          category_id: e.category_id,
          date: e.date,
          note: e.note,
          created_at: e.created_at,
          category_name: cat?.name,
          category_icon: cat?.icon,
          parent_category_name: parent?.name,
          parent_category_icon: parent?.icon,
        }
      })
  },

  async deleteExpense(id: number): Promise<{ success: boolean }> {
    await db.expenses.delete(id)
    return { success: true }
  },

  // ====== 统计 ======

  async getSummary(startDate: string, endDate: string): Promise<StatsSummary> {
    const allExpenses = await db.expenses
      .where('date').between(startDate, endDate, true, true)
      .toArray()

    const categories = await db.categories.toArray()
    const catMap = new Map(categories.map(c => [c.id, c]))
    const parentMap = new Map(categories.filter(c => !c.parent_id).map(c => [c.id, c]))

    // 按一级分类汇总
    const parentTotals = new Map<number, { id: number; name: string; icon: string; total: number }>()
    for (const e of allExpenses) {
      const cat = catMap.get(e.category_id)
      const parentId = cat?.parent_id
      if (!parentId) continue
      const parent = parentMap.get(parentId)
      if (!parent) continue
      const existing = parentTotals.get(parent.id!) || { id: parent.id!, name: parent.name, icon: parent.icon, total: 0 }
      existing.total += e.amount
      parentTotals.set(parent.id!, existing)
    }

    // 按二级分类汇总
    const catTotals = new Map<number, { id: number; name: string; icon: string; parent_name: string; total: number }>()
    for (const e of allExpenses) {
      const cat = catMap.get(e.category_id)
      if (!cat) continue
      const parent = cat.parent_id ? parentMap.get(cat.parent_id) : undefined
      const existing = catTotals.get(cat.id!) || {
        id: cat.id!, name: cat.name, icon: cat.icon, parent_name: parent?.name || '', total: 0,
      }
      existing.total += e.amount
      catTotals.set(cat.id!, existing)
    }

    // 按日汇总
    const dayMap = new Map<string, { date: string; total: number; count: number }>()
    for (const e of allExpenses) {
      const existing = dayMap.get(e.date) || { date: e.date, total: 0, count: 0 }
      existing.total += e.amount
      existing.count++
      dayMap.set(e.date, existing)
    }

    const total = allExpenses.reduce((s, e) => s + e.amount, 0)

    return {
      byParentCategory: Array.from(parentTotals.values()).sort((a, b) => b.total - a.total),
      byCategory: Array.from(catTotals.values()).sort((a, b) => b.total - a.total),
      byDay: Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date)),
      total,
      count: allExpenses.length,
    }
  },

  // ====== 导出 CSV ======

  async exportCSV(startDate: string, endDate: string): Promise<{ success: boolean; path?: string }> {
    const expenses = await api.getExpenses(startDate, endDate)
    // 生成 CSV（BOM 头确保 Excel 正确识别中文）
    const escape = (s: string) => {
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`
      }
      return s
    }
    let csv = '﻿日期,金额,一级分类,二级分类,备注\n'
    for (const e of expenses) {
      csv += `${e.date},${e.amount},${escape(e.parent_category_name || '')},${escape(e.category_name || '')},${escape(e.note || '')}\n`
    }

    // 触发浏览器下载
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `周记导弹_${startDate}_${endDate}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    return { success: true, path: a.download }
  },
}
