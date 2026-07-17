import { useState, useEffect } from 'react'
import { api, type Expense, type Category } from '../types'
import { getDateRangeForMonth, formatAmount, formatDate } from '../data/categories'

export default function ExpenseList() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [dateRange, setDateRange] = useState(getDateRangeForMonth())
  const [filterCategory, setFilterCategory] = useState<number | undefined>(undefined)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    loadExpenses()
  }, [dateRange, filterCategory])

  const loadCategories = async () => {
    const cats = await api.getCategories()
    setCategories(cats)
  }

  const loadExpenses = async () => {
    setLoading(true)
    try {
      const data = await api.getExpenses(dateRange.startDate, dateRange.endDate, filterCategory)
      setExpenses(data)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这条记录吗？')) return
    await api.deleteExpense(id)
    loadExpenses()
  }

  const handleExport = async () => {
    await api.exportCSV(dateRange.startDate, dateRange.endDate)
  }

  // 按日期分组
  const groupedExpenses = expenses.reduce<Record<string, Expense[]>>((groups, exp) => {
    if (!groups[exp.date]) groups[exp.date] = []
    groups[exp.date].push(exp)
    return groups
  }, {})

  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0)

  // 一级分类及其子分类（用于筛选下拉，optgroup 分组）
  const parentCategories = categories.filter(c => c.parent_id === null)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">📋 花销明细</h2>
        <button
          onClick={handleExport}
          className="px-4 py-2 text-sm bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
        >
          📥 导出 CSV
        </button>
      </div>

      {/* 筛选栏 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4 flex flex-wrap items-center gap-3">
        <label className="text-sm text-gray-500">日期范围：</label>
        <input
          type="date"
          value={dateRange.startDate}
          onChange={e => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
          className="px-3 py-1.5 border border-gray-200 rounded-md text-sm"
        />
        <span className="text-gray-400">至</span>
        <input
          type="date"
          value={dateRange.endDate}
          onChange={e => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
          className="px-3 py-1.5 border border-gray-200 rounded-md text-sm"
        />

        <div className="w-px h-6 bg-gray-200 mx-1" />

        <label className="text-sm text-gray-500">分类：</label>
        <select
          value={filterCategory || ''}
          onChange={e => setFilterCategory(e.target.value ? Number(e.target.value) : undefined)}
          className="px-3 py-1.5 border border-gray-200 rounded-md text-sm"
        >
          <option value="">全部</option>
          {parentCategories.map(parent => {
            const children = categories.filter(c => c.parent_id === parent.id)
            if (children.length === 0) return null
            return (
              <optgroup key={parent.id} label={`${parent.icon} ${parent.name}`}>
                {children.map(cat => (
                  <option key={cat.id} value={cat.id}>  {cat.name}</option>
                ))}
              </optgroup>
            )
          })}
        </select>
      </div>

      {/* 汇总卡片 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4 flex items-center justify-between">
        <span className="text-sm text-gray-500">
          共 <span className="font-bold text-gray-800">{expenses.length}</span> 条记录
        </span>
        <span className="text-lg font-bold text-blue-600">
          合计：{formatAmount(totalAmount)}
        </span>
      </div>

      {/* 花销列表 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-400">加载中...</div>
        ) : expenses.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <div className="text-4xl mb-3">📭</div>
            <p className="mb-4">该时间段暂无花销记录</p>
          </div>
        ) : (
          <div>
            {Object.entries(groupedExpenses).map(([date, items]) => (
              <div key={date}>
                {/* 日期标题 */}
                <div className="px-5 py-2.5 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">{formatDate(date)}</span>
                  <span className="text-sm text-gray-500">
                    小计：{formatAmount(items.reduce((s, e) => s + e.amount, 0))}
                  </span>
                </div>

                {/* 该日期的所有花销 */}
                {items.map(exp => (
                  <div
                    key={exp.id}
                    className="px-5 py-3 border-b border-gray-50 flex items-center justify-between hover:bg-gray-50/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{exp.parent_category_icon || exp.category_icon}</span>
                      <div>
                        <div className="text-sm text-gray-800">
                          {exp.category_name}
                          <span className="text-xs text-gray-400 ml-1.5">
                            ({exp.parent_category_name})
                          </span>
                        </div>
                        {exp.note && (
                          <div className="text-xs text-gray-400 mt-0.5">{exp.note}</div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-semibold text-gray-800">
                        {formatAmount(exp.amount)}
                      </span>
                      <button
                        onClick={() => handleDelete(exp.id)}
                        className="text-gray-300 hover:text-red-500 transition-colors text-sm"
                        title="删除"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
