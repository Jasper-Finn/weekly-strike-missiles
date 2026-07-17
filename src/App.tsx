import { useState } from 'react'
import Layout from './components/Layout'
import AddExpense from './components/AddExpense'
import ExpenseList from './components/ExpenseList'
import ExpenseChart from './components/ExpenseChart'
import CategoryManager from './components/CategoryManager'

type Page = 'add' | 'list' | 'chart' | 'categories'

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
    }
  }

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </Layout>
  )
}
