import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'

const API = 'http://127.0.0.1:8000/api/reports/'

const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Last 7 days' },
  { value: 'month', label: 'This month' },
]

function ksh(amount) {
  return `KSh ${Math.round(Number(amount || 0)).toLocaleString()}`
}

function Reports({ user, onLogout }) {
  const [period, setPeriod] = useState('today')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadReport() {
      try {
        const response = await fetch(`${API}?period=${period}`, {
          headers: { Authorization: `Token ${user.token}` },
        })
        if (response.status === 401) {
          onLogout()
          return
        }
        if (!response.ok) {
          setError('Could not load the report.')
          return
        }
        setReport(await response.json())
        setError('')
      } catch {
        setError('Cannot reach the server. Is Django running?')
      }
    }
    loadReport()
  }, [user.token, period])

  const methods = report
    ? [
        { label: 'Cash', value: report.by_method.cash },
        { label: 'M-Pesa', value: report.by_method.mpesa },
        { label: 'Credit', value: report.by_method.credit },
      ]
    : []

  return (
    <div className="container-fluid">
      <div className="row">
        <Sidebar onLogout={onLogout} />

        <div className="col-md-10 p-4">
          <h3 className="fw-bold">Reports</h3>
          <p className="text-muted mb-3">See how much your business really makes.</p>

          <div className="btn-group mb-4">
            {PERIODS.map((p) => (
              <button key={p.value}
                className={`btn ${period === p.value ? 'btn-success' : 'btn-outline-success'}`}
                onClick={() => setPeriod(p.value)}>
                {p.label}
              </button>
            ))}
          </div>

          {error && <div className="alert alert-danger py-2">{error}</div>}

          {report && (
            <>
              <p className="text-muted small">
                {report.start === report.end ? report.start : `${report.start} to ${report.end}`}
              </p>

              <div className="row g-3 mb-4">
                <div className="col-lg-3 col-md-6">
                  <div className="card dashboard-card hover-lift p-3">
                    <small className="text-muted">Total sales</small>
                    <h3 className="fw-bold mt-2">{ksh(report.sales_total)}</h3>
                  </div>
                </div>
                <div className="col-lg-3 col-md-6">
                  <div className="card dashboard-card hover-lift p-3">
                    <small className="text-muted">Profit on sales</small>
                    <h3 className="fw-bold mt-2">{ksh(report.gross_profit)}</h3>
                  </div>
                </div>
                <div className="col-lg-3 col-md-6">
                  <div className="card dashboard-card hover-lift p-3">
                    <small className="text-muted">Expenses + spoilage</small>
                    <h3 className="fw-bold mt-2 text-danger">
                      {ksh(report.expenses_total + report.spoilage_total)}
                    </h3>
                  </div>
                </div>
                <div className="col-lg-3 col-md-6">
                  <div className="card dashboard-card hover-lift p-3">
                    <small className="text-muted">Real profit</small>
                    <h3 className={`fw-bold mt-2 ${report.net_profit >= 0 ? 'text-success' : 'text-danger'}`}>
                      {ksh(report.net_profit)}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-lg-6">
                  <div className="card info-card h-100">
                    <div className="card-body">
                      <h5 className="fw-bold mb-3">How customers paid</h5>
                      {methods.map((m) => (
                        <div className="alert-row" key={m.label}>
                          <span>{m.label}</span>
                          <strong>{ksh(m.value)}</strong>
                        </div>
                      ))}
                      <div className="alert-row">
                        <span>Credit payments received back</span>
                        <strong className="text-success">{ksh(report.payments_received)}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-lg-6">
                  <div className="card info-card h-100">
                    <div className="card-body">
                      <h5 className="fw-bold mb-3">Where your money went</h5>
                      {report.expenses_by_category.length === 0 && (
                        <p className="text-muted mb-0">No expenses in this period.</p>
                      )}
                      {report.expenses_by_category.map((c) => (
                        <div className="alert-row" key={c.name}>
                          <span>{c.name}</span>
                          <strong>{ksh(c.total)}</strong>
                        </div>
                      ))}
                      <div className="alert-row">
                        <span>Spoilage losses</span>
                        <strong className="text-danger">{ksh(report.spoilage_total)}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="row g-3">
                <div className="col-lg-8">
                  <div className="card table-card">
                    <div className="card-body">
                      <h5 className="fw-bold mb-3">Best-selling products</h5>
                      {report.top_products.length === 0 ? (
                        <p className="text-muted mb-0">No sales in this period.</p>
                      ) : (
                        <div className="table-responsive">
                          <table className="table table-hover align-middle mb-0">
                            <thead>
                              <tr><th>Product</th><th>Quantity sold</th><th>Sales</th></tr>
                            </thead>
                            <tbody>
                              {report.top_products.map((p) => (
                                <tr key={p.name}>
                                  <td className="fw-bold">{p.name}</td>
                                  <td>{Number(p.quantity.toFixed(2))}</td>
                                  <td>{ksh(p.revenue)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="col-lg-4">
                  <div className="card info-card h-100">
                    <div className="card-body">
                      <h5 className="fw-bold mb-3">Money owed to you</h5>
                      <h3 className={`fw-bold ${report.owed_total > 0 ? 'text-danger' : 'text-success'}`}>
                        {ksh(report.owed_total)}
                      </h3>
                      <small className="text-muted">Total across all customers right now</small>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default Reports