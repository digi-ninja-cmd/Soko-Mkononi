import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'

const API = 'http://127.0.0.1:8000/api/customers/'

function Customers({ user, onLogout }) {
  const [customers, setCustomers] = useState([])
  const [showArchived, setShowArchived] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '' })
  const [payingId, setPayingId] = useState(null)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('cash')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Token ${user.token}`,
  }

  useEffect(() => {
    async function loadCustomers() {
      try {
        const url = showArchived ? `${API}?archived=true` : API
        const response = await fetch(url, { headers })
        if (response.status === 401) {
          onLogout()
          return
        }
        setCustomers(await response.json())
      } catch {
        setError('Cannot reach the server. Is Django running?')
      }
    }
    loadCustomers()
  }, [user.token, reload, showArchived])

  // One helper for every action that changes data
  async function send(url, method, body) {
    setError('')
    setMessage('')
    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        setError(Object.values(data).flat().join(' ') || 'Something went wrong.')
        return false
      }
      setReload((n) => n + 1)
      return true
    } catch {
      setError('Cannot reach the server. Is Django running?')
      return false
    }
  }

  async function handleAdd(e) {
    e.preventDefault()
    const ok = await send(API, 'POST', form)
    if (ok) setForm({ name: '', phone: '' })
  }

  async function handlePayment(e, customer) {
    e.preventDefault()
    const ok = await send(`${API}${customer.id}/payments/`, 'POST', {
      amount: payAmount,
      method: payMethod,
    })
    if (ok) {
      setMessage(`Payment of KSh ${Number(payAmount).toLocaleString()} recorded from ${customer.name}.`)
      setPayingId(null)
      setPayAmount('')
      setPayMethod('cash')
    }
  }

  function handleArchive(customer) {
    if (!window.confirm(`Archive ${customer.name}? You can bring them back later.`)) return
    send(`${API}${customer.id}/archive/`, 'POST')
  }

  function handleUnarchive(customer) {
    send(`${API}${customer.id}/unarchive/`, 'POST')
  }

  function handleDelete(customer) {
    if (!window.confirm(`Delete ${customer.name}? This cannot be undone.`)) return
    send(`${API}${customer.id}/`, 'DELETE')
  }

  return (
    <div className="container-fluid">
      <div className="row">
        <Sidebar onLogout={onLogout} />

        <div className="col-md-10 p-4">
          <h3 className="fw-bold">Customers & Credit</h3>
          <p className="text-muted mb-4">Keep track of who owes you, and record payments when they pay back.</p>

          {error && <div className="alert alert-danger py-2">{error}</div>}
          {message && <div className="alert alert-success py-2">{message}</div>}

          <div className="card info-card mb-4">
            <div className="card-body">
              <h5 className="fw-bold mb-3">Add a customer</h5>

              <form onSubmit={handleAdd}>
                <div className="row g-3">
                  <div className="col-md-5">
                    <label className="form-label">Name</label>
                    <input className="form-control" value={form.name} required
                      onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Phone (optional)</label>
                    <input className="form-control" placeholder="0712345678" value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="col-md-3 d-flex align-items-end">
                    <button className="btn btn-success w-100" type="submit">
                      <i className="bi bi-person-plus me-1"></i> Add customer
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          <div className="card table-card">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">{showArchived ? 'Archived customers' : 'Your customers'}</h5>
                <button className="btn btn-sm btn-outline-secondary"
                  onClick={() => setShowArchived(!showArchived)}>
                  {showArchived ? 'Show active customers' : 'Show archived'}
                </button>
              </div>

              {customers.length === 0 ? (
                <p className="text-muted mb-0">
                  {showArchived ? 'No archived customers.' : 'No customers yet. Add your first one above.'}
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                     <tr>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Credit taken</th>
                        <th>Paid so far</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.map((customer) => (
                        <tr key={customer.id}>
                          <td className="fw-bold">{customer.name}</td>
                          <td>{customer.phone || '-'}</td>
                          
                         <td>KSh {Number(customer.credit_total || 0).toLocaleString()}</td>
                         <td>KSh {Number(customer.paid_total || 0).toLocaleString()}</td>
                          <td>
                            {customer.balance > 0 ? (
                              <span className="fw-bold text-danger">Owes KSh {customer.balance.toLocaleString()}</span>
                            ) : (
                              <span className="badge bg-success">Cleared</span>
                            )}
                          
                          </td>
                          <td className="text-end">
                            {payingId === customer.id ? (
                              <form className="d-flex gap-2 justify-content-end"
                                onSubmit={(e) => handlePayment(e, customer)}>
                                <input className="form-control form-control-sm" style={{ maxWidth: '110px' }}
                                  type="number" step="0.01" min="0" placeholder="Amount" required
                                  value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
                                <select className="form-select form-select-sm" style={{ maxWidth: '110px' }}
                                  value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                                  <option value="cash">Cash</option>
                                  <option value="mpesa">M-Pesa</option>
                                </select>
                                <button className="btn btn-sm btn-success" type="submit">Save</button>
                                <button className="btn btn-sm btn-outline-secondary" type="button"
                                  onClick={() => setPayingId(null)}>Cancel</button>
                              </form>
                            ) : (
                              <div className="d-flex gap-2 justify-content-end flex-wrap">
                                {customer.phone && (
                                  <a className="btn btn-sm btn-outline-primary" href={`tel:${customer.phone}`}>
                                    <i className="bi bi-telephone"></i> Call
                                  </a>
                                )}
                                {customer.balance > 0 && (
                                  <button className="btn btn-sm btn-success"
                                    onClick={() => { setPayingId(customer.id); setMessage(''); setError('') }}>
                                    Record payment
                                  </button>
                                )}
                                {showArchived ? (
                                  <button className="btn btn-sm btn-outline-success"
                                    onClick={() => handleUnarchive(customer)}>Restore</button>
                                ) : (
                                  <button className="btn btn-sm btn-outline-secondary"
                                    onClick={() => handleArchive(customer)}>Archive</button>
                                )}
                                <button className="btn btn-sm btn-outline-danger"
                                  onClick={() => handleDelete(customer)}>Delete</button>
                              </div>
                            )}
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

export default Customers