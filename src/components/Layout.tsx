import { ReactNode } from 'react'
import type { Page } from '../types'

interface LayoutProps {
  children: ReactNode
  currentPage: Page
  onNavigate: (page: Page) => void
}

const navItems: { key: Page; label: string; icon: string }[] = [
  { key: 'add', label: '记一笔', icon: '✏️' },
  { key: 'list', label: '花销明细', icon: '📋' },
  { key: 'chart', label: '消费统计', icon: '📊' },
  { key: 'categories', label: '分类管理', icon: '🏷️' },
]

export default function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* 顶部标题栏 */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between select-none">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🚀</span>
          <h1 className="text-lg font-bold text-gray-800">周记导弹</h1>
        </div>
        <span className="text-xs text-gray-400">v1.0.0</span>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* 左侧导航 */}
        <nav className="w-48 bg-white border-r border-gray-200 flex flex-col py-4 select-none">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className={`
                flex items-center gap-3 px-5 py-3 mx-2 rounded-lg text-left transition-all duration-150
                ${currentPage === item.key
                  ? 'bg-blue-50 text-blue-700 font-medium shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-800'
                }
              `}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-sm">{item.label}</span>
            </button>
          ))}

          {/* 分隔线 */}
          <div className="mx-4 my-2 border-t border-gray-200" />

          {/* 贪吃蛇小游戏 */}
          <button
            onClick={() => onNavigate('snake')}
            className={`
              flex items-center gap-3 px-5 py-3 mx-2 rounded-lg text-left transition-all duration-150
              ${currentPage === 'snake'
                ? 'bg-green-50 text-green-700 font-medium shadow-sm'
                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
              }
            `}
          >
            <span className="text-lg">🐍</span>
            <span className="text-sm">贪吃蛇</span>
          </button>
        </nav>

        {/* 右侧内容区 */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="fade-in max-w-4xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
