import { useState, useEffect } from 'react'
import { api, type Category } from '../types'
import { ICON_OPTIONS } from '../data/categories'

export default function CategoryManager() {
  const [categories, setCategories] = useState<Category[]>([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [newName, setNewName] = useState('')
  const [newIcon, setNewIcon] = useState('📌')
  const [newParentId, setNewParentId] = useState<number | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    const cats = await api.getCategories()
    setCategories(cats)
  }

  const parentCategories = categories.filter(c => c.parent_id === null)

  const resetModal = () => {
    setShowAddModal(false)
    setEditingCategory(null)
    setNewName('')
    setNewIcon('📌')
    setNewParentId(null)
  }

  const handleAdd = async () => {
    if (!newName.trim()) {
      setMessage({ type: 'error', text: '请输入分类名称' })
      return
    }

    try {
      await api.addCategory(newName.trim(), newIcon, newParentId)
      setShowAddModal(false)
      setNewName('')
      setNewIcon('📌')
      setNewParentId(null)
      setMessage({ type: 'success', text: '✅ 分类添加成功！' })
      setTimeout(() => setMessage(null), 2000)
      loadCategories()
    } catch (err) {
      setMessage({ type: 'error', text: '添加失败，请重试' })
    }
  }

  const handleDelete = async (cat: Category) => {
    if (cat.is_default === 1) {
      alert('系统默认分类不能删除')
      return
    }

    if (!confirm(`确定要删除分类「${cat.name}」吗？\n\n注意：无法删除有花销记录或有子分类的分类。`)) {
      return
    }

    const result = await api.deleteCategory(cat.id)
    if (result.success) {
      setMessage({ type: 'success', text: '✅ 分类已删除' })
      setTimeout(() => setMessage(null), 2000)
      loadCategories()
    } else {
      alert(result.message || '删除失败')
    }
  }

  // 开始编辑分类（预填表单并打开弹窗）
  const handleStartEdit = (cat: Category) => {
    setEditingCategory(cat)
    setNewName(cat.name)
    setNewIcon(cat.icon)
    setNewParentId(cat.parent_id)
    setShowAddModal(true)
  }

  // 保存编辑
  const handleUpdate = async () => {
    if (!editingCategory) return
    if (!newName.trim()) {
      setMessage({ type: 'error', text: '请输入分类名称' })
      return
    }

    const result = await api.updateCategory(editingCategory.id, newName.trim(), newIcon)
    if (result.success) {
      resetModal()
      setMessage({ type: 'success', text: '✅ 分类修改成功！' })
      setTimeout(() => setMessage(null), 2000)
      loadCategories()
    } else {
      alert(result.message || '修改失败')
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">🏷️ 分类管理</h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          ➕ 添加分类
        </button>
      </div>

      {/* 提示信息 */}
      {message && (
        <div className={`
          mb-4 px-4 py-2.5 rounded-lg text-sm font-medium text-center fade-in
          ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}
        `}>
          {message.text}
        </div>
      )}

      {/* 分类列表 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        {parentCategories.map(parent => {
          const children = categories.filter(c => c.parent_id === parent.id)
          return (
            <div key={parent.id} className="border-b border-gray-50 last:border-b-0">
              {/* 一级分类 */}
              <div className="px-5 py-3 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{parent.icon}</span>
                  <span className="font-medium text-gray-800">{parent.name}</span>
                  {parent.is_default === 1 && (
                    <span className="text-xs bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded">系统</span>
                  )}
                </div>
                {parent.is_default === 0 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleStartEdit(parent)}
                      className="text-gray-400 hover:text-blue-500 text-sm transition-colors"
                      title="编辑"
                    >
                      ✎
                    </button>
                    <button
                      onClick={() => handleDelete(parent)}
                      className="text-gray-400 hover:text-red-500 text-sm transition-colors"
                      title="删除"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
              {/* 二级分类 */}
              <div className="px-5 py-2 flex flex-wrap gap-2">
                {children.map(child => (
                  <span
                    key={child.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-lg text-sm text-gray-700 group"
                  >
                    <span>{child.icon}</span>
                    <span>{child.name}</span>
                    {child.is_default === 1 ? (
                      <span className="text-[10px] text-gray-400">默认</span>
                    ) : (
                      <>
                        <button
                          onClick={() => handleStartEdit(child)}
                          className="text-gray-300 hover:text-blue-500 ml-0.5 opacity-0 group-hover:opacity-100 transition-all"
                          title="编辑"
                        >
                          ✎
                        </button>
                        <button
                          onClick={() => handleDelete(child)}
                          className="text-gray-300 hover:text-red-500 ml-0.5 opacity-0 group-hover:opacity-100 transition-all"
                          title="删除"
                        >
                          ✕
                        </button>
                      </>
                    )}
                  </span>
                ))}
                {/* 在此一级分类下添加小类 */}
                <button
                  onClick={() => {
                    setNewParentId(parent.id)
                    setShowAddModal(true)
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-dashed border-gray-300 rounded-lg text-sm text-gray-400 hover:border-blue-400 hover:text-blue-500 transition-colors"
                >
                  + 添加小类
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* 添加分类弹窗 */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={resetModal}>
          <div
            className="bg-white rounded-xl shadow-xl p-6 w-96 fade-in"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-gray-800 mb-4">
              {editingCategory ? '编辑分类' : `添加${newParentId ? '二级' : '一级'}分类`}
            </h3>

            {/* 分类级别 / 所属大类 */}
            {editingCategory ? (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-600 mb-1.5">分类级别</label>
                <div className="px-3 py-2 bg-gray-50 rounded-lg text-sm text-gray-600">
                  {editingCategory.parent_id === null
                    ? '一级分类'
                    : `${parentCategories.find(p => p.id === editingCategory.parent_id)?.icon || ''} ${parentCategories.find(p => p.id === editingCategory.parent_id)?.name || '未知'} › 二级分类`
                  }
                </div>
              </div>
            ) : (
              <>
                {newParentId ? (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">所属大类</label>
                    <select
                      value={newParentId}
                      onChange={e => setNewParentId(Number(e.target.value) || null)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                    >
                      <option value="">-- 选择一级分类 --</option>
                      {parentCategories.map(c => (
                        <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-600 mb-1.5">分类级别</label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setNewParentId(null)}
                        className={`px-3 py-1.5 rounded-md text-sm ${newParentId === null ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'}`}
                      >
                        一级分类
                      </button>
                      <button
                        onClick={() => setNewParentId(parentCategories[0]?.id || null)}
                        disabled={parentCategories.length === 0}
                        title={parentCategories.length === 0 ? '请先添加一级分类' : ''}
                        className={`px-3 py-1.5 rounded-md text-sm ${newParentId !== null ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'} ${parentCategories.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        二级分类
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* 名称 */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-600 mb-1.5">分类名称</label>
              <input
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder={newParentId ? '例如：买菜' : '例如：日常生活'}
                maxLength={10}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                autoFocus
              />
            </div>

            {/* 图标 */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-600 mb-1.5">选择图标</label>
              <div className="flex flex-wrap gap-1.5">
                {ICON_OPTIONS.map(icon => (
                  <button
                    key={icon}
                    onClick={() => setNewIcon(icon)}
                    className={`w-9 h-9 flex items-center justify-center rounded-md text-lg transition-all ${
                      newIcon === icon
                        ? 'bg-blue-100 ring-2 ring-blue-400 scale-110'
                        : 'hover:bg-gray-100'
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            {/* 按钮 */}
            <div className="flex gap-3">
              <button
                onClick={resetModal}
                className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={editingCategory ? handleUpdate : handleAdd}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
              >
                {editingCategory ? '保存修改' : '确认添加'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
