import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import TopBar from '../components/TopBar'
import StatCard from '../components/StatCard'
import StockAlerts from '../components/StockAlerts'
import CreditSummary from '../components/CreditSummary'
import ActivityTable from '../components/ActivityTable'

const emptySummary = {
  sales_today: 0,
  profit_today: 0,
  expenses_today: 0,
  cash_in_hand: 0,
  owed_total: 0,
  owed_count: 0,
  debtors: [],
  activity: [],
}

function ksh(amount) {
  return `KSh ${Number(amount).toLocaleString()}`
}

function Dashboard({ user, onLogout }) {
  const [products, setProducts] = useState([])
  const [summary, setSummary] = useState(emptySummary)

  useEffect(() => {
    const headers = { Authorization: `Token ${user.token}` }

    async function loadData() {
      try {
        const [productsResponse, summaryResponse] = await Promise.all([
          fetch('http://127.0.0.1:8000/api/products/', { headers }),
          fetch('http://127.0.0.1:8000/api/dashboard/', { headers }),
        ])

        if (productsResponse.status === 401 || summaryResponse.status === 401) {
          onLogout()
          return
        }

        setProducts(await productsResponse.json())
        setSummary(await summaryResponse.json())
      } catch {
        console.error('Could not load dashboard data')
      }
    }

    loadData()
  }, [user.token])

  return (
    <div className="container-fluid">
      <div className="row">
        <Sidebar onLogout={onLogout} />

        <div className="col-md-10 p-4">
        <TopBar name={user.name} stall={user.stall} isAdmin={user.is_admin} />

          <div className="row g-3 mb-4">
            <StatCard title="Sales Today" amount={ksh(summary.sales_today)} icon="bi-cart-check" color="success" />
            <StatCard title="Estimated Profit" amount={ksh(summary.profit_today)} icon="bi-graph-up-arrow" color="primary" />
            <StatCard title="Expenses Today" amount={ksh(summary.expenses_today)} icon="bi-receipt" color="warning" />
            <StatCard title="Cash in Hand" amount={ksh(summary.cash_in_hand)} icon="bi-cash-stack" color="info" />
          </div>

          <div className="row g-3 mb-4">
            <StockAlerts products={products} />
            <CreditSummary
              total={summary.owed_total}
              count={summary.owed_count}
              debtors={summary.debtors}
            />
          </div>

          <ActivityTable activities={summary.activity} />

          <footer className="text-center text-muted mt-4">
            <small>© 2026 SokoMkononi · Vendor Business Management</small>
          </footer>
        </div>
      </div>
    </div>
  )
}

export default Dashboard