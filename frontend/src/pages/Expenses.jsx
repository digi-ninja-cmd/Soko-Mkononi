import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'

const API = 'http://127.0.0.1:8000/api/expenses/'

// priced: true  = quantity x price each
// priced: false = one flat amount
const CATEGORIES = [
  { value: 'packaging', label: 'Packaging', priced: true },
  { value: 'transport', label: 'Transport', priced: false },
  { value: 'mchukuzi', label: 'Mchukuzi', priced: false },
  { value: 'market_fees', label: 'Market fees / rent', priced: false },
  { value: 'other', label: 'Other', priced: true },
]

function Expenses({ user, onLogout }) {
  const [expenses, setExpenses] = useState([])
  const [category, setCategory] = useState('packaging')
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unitPrice, setUnitPrice] = useState('')
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Token ${user.token}`,
  }

  const selected = CATEGORIES.find((c) => c.value === category)
  const total = Number(quantity) * Number(unitPrice) || 0

  // Add up the expenses for each category
  const totalsByCategory = CATEGORIES.map((c) => ({
    label: c.label,
    total: expenses
      .filter((e) => e.category === c.value)
      .reduce((sum, e) => sum + Number(e.amount), 0),
  })).filter((c) => c.total > 0)

  useEffect(() => {
    async function loadExpenses() {
      try {
        const response = await fetch(API, { headers })
        if (response.status === 401) {
          onLogout()
          return
        }
        setExpenses(await response.json())
      } catch {
        setError('Cannot reach the server. Is Django running?')
      }
    }
    loadExpenses()
  }, [user.token, reload])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const body = selected.priced
      ? { category, description, quantity, unit_price: unitPrice }
      : { category, description, amount }

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(Object.values(data).flat().join(' '))
        return
      }

      setDescription('')
      setQuantity('1')
      setUnitPrice('')
      setAmount('')
      setReload(reload + 1)
    } catch {
      setError('Cannot reach the server. Is Django running?')
    }
  }

  async function handleDelete(expense) {
    if (!window.confirm(`Delete "${expense.description}"?`)) return

    await fetch(`${API}${expense.id}/`, { method: 'DELETE', headers })
    setReload(reload + 1)
  }

  function formatDate(value) {
    return new Date(value).toLocaleString('en-KE', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="container-fluid">
      <div className="row">
        <Sidebar onLogout={onLogout} />

        <div className="col-md-10 p-4">
          <h3 className="fw-bold">Expenses</h3>
          <p className="text-muted mb-4">Record what you spend on your business, by type of cost.</p>

          {totalsByCategory.length > 0 && (
            <div className="d-flex flex-wrap gap-2 mb-4">
              {totalsByCategory.map((c) => (
                <span key={c.label} className="badge text-bg-light border p-2 fw-normal">
                  {c.label}: <strong>KSh {c.total.toLocaleString()}</strong>
                </span>
              ))}
            </div>
          )}

          <div className="card info-card mb-4">
            <div className="card-body">
              <h5 className="fw-bold mb-3">Add an expense</h5>

              {error && <div className="alert alert-danger py-2">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-md-3">
                    <label className="form-label">Type of expense</label>
                    <select className="form-select" value={category}
                      onChange={(e) => setCategory(e.target.value)}>
                      {CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label">Details</label>
                    <input className="form-control" placeholder="e.g. Packaging bags"
                      value={description} onChange={(e) => setDescription(e.target.value)} required />
                  </div>

                  {selected.priced ? (
                    <>
                      <div className="col-md-2">
                        <label className="form-label">Quantity</label>
                        <input className="form-control" type="number" step="0.01" min="0"
                          value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
                      </div>
                      <div className="col-md-2">
                        <label className="form-label">Price each (KSh)</label>
                        <input className="form-control" type="number" step="0.01" min="0"
                          value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} required />
                      </div>
                      <div className="col-md-2">
                        <label className="form-label">Total (KSh)</label>
                        <input className="form-control fw-bold" value={total.toLocaleString()} readOnly />
                      </div>
                    </>
                  ) : (
                    <div className="col-md-3">
                      <label className="form-label">Amount (KSh)</label>
                      <input className="form-control" type="number" step="0.01" min="0"
                        value={amount} onChange={(e) => setAmount(e.target.value)} required />
                    </div>
                  )}
                </div>

                <button className="btn btn-success mt-3" type="submit">
                  <i className="bi bi-plus-circle me-1"></i> Add expense
                </button>
              </form>
            </div>
          </div>

          <div className="card table-card">
            <div className="card-body">
              <h5 className="fw-bold mb-3">Your expenses</h5>

              {expenses.length === 0 ? (
                <p className="text-muted mb-0">No expenses yet.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Details</th>
                        <th>Qty</th>
                        <th>Price each</th>
                        <th>Total</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map((expense) => (
                        <tr key={expense.id}>
                          <td>{formatDate(expense.created_at)}</td>
                          <td><span className="badge bg-secondary">{expense.category_label}</span></td>
                          <td>{expense.description}</td>
                          <td>{Number(expense.unit_price) > 0 ? Number(expense.quantity) : '-'}</td>
                          <td>
                            {Number(expense.unit_price) > 0
                              ? `KSh ${Number(expense.unit_price).toLocaleString()}`
                              : '-'}
                          </td>
                          <td className="fw-bold text-danger">KSh {Number(expense.amount).toLocaleString()}</td>
                          <td className="text-end">
                            <button className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(expense)}>Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Expenses