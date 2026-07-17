import { useState, useEffect } from 'react'
import { api, type Category } from '../types'

interface AddExpenseProps {
  onSuccess: () => void
}

export default function AddExpense({ onSuccess }: AddExpenseProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [amount, setAmount] = useState('')
  const [selectedParentId, setSelectedParentId] = useState<number | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null)
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [catsLoading, setCatsLoading] = useState(true)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    setCatsLoading(true)
    try {
      const cats = await api.getCategories()
      console.log('📂 加载到的分类数量:', cats.length)
      console.log('📂 前5条分类:', cats.slice(0, 5).map(c => ({id:c.id, name:c.name, parent_id:c.parent_id})))
      setCategories(cats)
    } catch (err) {
      console.error('❌ 加载分类失败:', err)
      setMessage({ type: 'error', text: '加载分类失败，请刷新页面重试' })
    } finally {
      setCatsLoading(false)
    }
  }

  // 一级分类
  const parentCategories = categories.filter(c => c.parent_id === null)
  // 当前选中一级分类下的二级分类
  const childCategories = categories.filter(c => c.parent_id === selectedParentId)

  const handleParentChange = (parentId: number) => {
    setSelectedParentId(parentId)
    setSelectedCategoryId(null) // 切换一级分类时重置二级分类
  }

  const handleSubmit = async () => {
    // 验证输入
    const amountNum = parseFloat(amount)
    if (isNaN(amountNum) || amountNum <= 0) {
      setMessage({ type: 'error', text: '请输入有效的金额' })
      return
    }
    if (!selectedCategoryId) {
      setMessage({ type: 'error', text: '请选择分类' })
      return
    }
    if (!date) {
      setMessage({ type: 'error', text: '请选择日期' })
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      await api.addExpense(
        Math.round(amountNum * 100) / 100,
        selectedCategoryId,
        date,
        note.trim()
      )

      // 重置表单
      setAmount('')
      setNote('')
      setMessage({ type: 'success', text: '✅ 记录成功！' })

      // 1.5秒后跳转到明细页
      setTimeout(() => {
        setMessage(null)
        onSuccess()
      }, 1500)
    } catch (err) {
      setMessage({ type: 'error', text: '记录失败，请重试' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-800 mb-6">✏️ 记一笔</h2>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        {/* 金额输入 */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-600 mb-2">金额 (元)</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">¥</span>
            <input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.00"
              step="0.01"
              min="0"
              className="w-full pl-10 pr-4 py-3 text-2xl font-bold text-gray-800 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
        </div>

        {/* 快捷金额 */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-600 mb-2">快捷金额</label>
          <div className="flex flex-wrap gap-2">
            {[10, 20, 50, 100, 200, 500].map(n => (
              <button
                key={n}
                type="button"
                onClick={() => setAmount(String(n))}
                className="px-3 py-1.5 text-sm bg-gray-50 text-gray-600 rounded-lg hover:bg-blue-50 hover:text-blue-600 border border-gray-200 hover:border-blue-300 transition-all"
              >
                ¥{n}
              </button>
            ))}
          </div>
        </div>

        {/* 分类选择 */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-600 mb-2">分类</label>

          {/* 一级分类 */}
          {catsLoading ? (
            <div className="text-sm text-gray-400 py-3">加载分类中...</div>
          ) : parentCategories.length === 0 ? (
            <div className="text-sm text-red-500 py-3">⚠️ 未能加载分类，请刷新页面</div>
          ) : null}
          <div className="flex flex-wrap gap-2 mb-3">
            {parentCategories.map(cat => (
              <button
                key={cat.id}
                onClick={() => handleParentChange(cat.id)}
                className={`
                  px-4 py-2 rounded-lg text-sm font-medium transition-all
                  ${selectedParentId === cat.id
                    ? 'bg-blue-500 text-white shadow-sm'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }
                `}
              >
                {cat.icon} {cat.name}
              </button>
            ))}
          </div>

          {/* 二级分类 */}
          {selectedParentId && (
            <div className="flex flex-wrap gap-2 mt-3 p-3 bg-gray-50 rounded-lg fade-in">
              {childCategories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`
                    px-3 py-1.5 rounded-md text-sm transition-all
                    ${selectedCategoryId === cat.id
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
                    }
                  `}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 日期选择 */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-600 mb-2">日期</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-700"
          />
        </div>

        {/* 备注 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-600 mb-2">备注 (可选)</label>
          <input
            type="text"
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="例如：和同事一起午餐"
            maxLength={100}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-700"
          />
        </div>

        {/* 提交按钮 */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className={`
            w-full py-3 rounded-lg font-medium text-white transition-all
            ${loading
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-sm'
            }
          `}
        >
          {loading ? '正在记录...' : '💾 记录花销'}
        </button>

        {/* 提示信息 */}
        {message && (
          <div className={`
            mt-4 px-4 py-2.5 rounded-lg text-sm font-medium text-center fade-in
            ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}
          `}>
            {message.text}
          </div>
        )}
      </div>
    </div>
  )
}
