import { useState, useEffect } from 'react'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { api, type StatsSummary } from '../types'
import { getDateRangeForMonth, formatAmount, getDateRangeForWeek } from '../data/categories'

// 饼图颜色
const COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
  '#14b8a6',
]

type ChartMode = 'week' | 'month' | 'year'

export default function ExpenseChart() {
  const [stats, setStats] = useState<StatsSummary | null>(null)
  const [mode, setMode] = useState<ChartMode>('month')
  const [loading, setLoading] = useState(false)
  const [dateRange, setDateRange] = useState(getDateRangeForMonth())

  useEffect(() => {
    loadStats()
  }, [mode])

  const loadStats = async () => {
    setLoading(true)
    try {
      const now = new Date()
      let range: { startDate: string; endDate: string }

      switch (mode) {
        case 'week':
          range = getDateRangeForWeek()
          break
        case 'month':
          range = getDateRangeForMonth()
          break
        case 'year':
          range = {
            startDate: `${now.getFullYear()}-01-01`,
            endDate: `${now.getFullYear()}-12-31`,
          }
          break
      }

      setDateRange(range)
      const data = await api.getSummary(range.startDate, range.endDate)
      setStats(data)
    } finally {
      setLoading(false)
    }
  }

  // 自定义饼图提示框
  const PieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload
      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
          <p className="text-sm font-medium">{item.icon} {item.name}</p>
          <p className="text-lg font-bold text-blue-600">{formatAmount(item.total)}</p>
          <p className="text-xs text-gray-400">
            占比 {stats && stats.total > 0 ? ((item.total / stats.total) * 100).toFixed(1) : 0}%
          </p>
        </div>
      )
    }
    return null
  }

  // 柱状图提示框
  const BarTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3">
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-lg font-bold text-blue-600">{formatAmount(payload[0].value)}</p>
        </div>
      )
    }
    return null
  }

  // 渲染自定义饼图标签
  const renderPieLabel = ({ name, percent }: any) => {
    if (percent < 0.05) return null
    return `${name} ${(percent * 100).toFixed(0)}%`
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">📊 消费统计</h2>
        {/* 时间范围切换 */}
        <div className="flex bg-gray-100 rounded-lg p-1">
          {(['week', 'month', 'year'] as ChartMode[]).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`
                px-4 py-1.5 rounded-md text-sm font-medium transition-all
                ${mode === m
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
                }
              `}
            >
              {m === 'week' ? '本周' : m === 'month' ? '本月' : '今年'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center text-gray-400">
          加载中...
        </div>
      ) : !stats || stats.count === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center text-gray-400">
          <div className="text-4xl mb-3">📊</div>
          <p>该时间段暂无花销数据</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 汇总卡片 */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <p className="text-sm text-gray-500 mb-1">总支出</p>
              <p className="text-2xl font-bold text-blue-600">{formatAmount(stats.total)}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <p className="text-sm text-gray-500 mb-1">记录笔数</p>
              <p className="text-2xl font-bold text-gray-800">{stats.count}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <p className="text-sm text-gray-500 mb-1">日均支出</p>
              <p className="text-2xl font-bold text-gray-800">
                {(() => {
                  const [sy, sm, sd] = dateRange.startDate.split('-').map(Number)
                  const [ey, em, ed] = dateRange.endDate.split('-').map(Number)
                  const days = Math.max(1, Math.ceil(
                    (new Date(ey, em - 1, ed).getTime() - new Date(sy, sm - 1, sd).getTime()) / (1000 * 60 * 60 * 24)
                  ) + 1)
                  return formatAmount(stats.total / days)
                })()}
              </p>
            </div>
          </div>

          {/* 一级分类饼图 */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-base font-bold text-gray-700 mb-4">📊 按大类分布</h3>
            {stats.byParentCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={stats.byParentCategory}
                    dataKey="total"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={120}
                    label={renderPieLabel}
                    labelLine
                  >
                    {stats.byParentCategory.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                  <Legend
                    formatter={(value: string, entry: any) => {
                      const item = entry.payload
                      return `${item.icon} ${value}`
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-400 py-8">暂无数据</div>
            )}
          </div>

          {/* 二级分类柱状图 */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-base font-bold text-gray-700 mb-4">📊 按小类排行 (Top 10)</h3>
            {stats.byCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={stats.byCategory.slice(0, 10)}
                  layout="vertical"
                  margin={{ left: 40, right: 20, top: 5, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 12 }}
                    width={80}
                  />
                  <Tooltip content={<BarTooltip />} />
                  <Bar dataKey="total" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-400 py-8">暂无数据</div>
            )}
          </div>

          {/* 每日趋势 */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-base font-bold text-gray-700 mb-4">📈 每日趋势</h3>
            {stats.byDay.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.byDay.slice(0, 31).reverse()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val: string) => val.slice(5)} // MM-DD
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<BarTooltip />} />
                  <Bar dataKey="total" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-400 py-8">暂无数据</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
