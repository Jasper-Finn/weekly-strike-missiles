import { useState } from 'react'
import Layout from './components/Layout'
import AddExpense from './components/AddExpense'
import ExpenseList from './components/ExpenseList'
import ExpenseChart from './components/ExpenseChart'
import CategoryManager from './components/CategoryManager'
import SnakeGame from './components/SnakeGame'
import type { Page } from './types'

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('add')

  const renderPage = () => {
    switch (currentPage) {
      case 'add':
        return <AddExpense onSuccess={() => setCurrentPage('list')} />
      case 'list':
        return <ExpenseList />
      case 'chart':
        return <ExpenseChart />
      case 'categories':
        return <CategoryManager />
      case 'snake':
        return <SnakeGame />
      default:
        return <div className="text-center text-gray-400 py-12">页面开发中...</div>
    }
  }

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </Layout>
  )
}
