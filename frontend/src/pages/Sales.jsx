import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'

const BASE = 'http://127.0.0.1:8000/api'

const idleMpesa = { state: 'idle', id: null, receipt: '', message: '' }

function Sales({ user, onLogout }) {
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [sales, setSales] = useState([])
  const [lines, setLines] = useState([{ product: '', quantity: '' }])
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [customer, setCustomer] = useState('')
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '' })
  const [mpesaPhone, setMpesaPhone] = useState('')
  const [mpesa, setMpesa] = useState(idleMpesa)
  const [sandbox, setSandbox] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Token ${user.token}`,
  }

  useEffect(() => {
    async function loadData() {
      try {
        const [p, s, c] = await Promise.all([
          fetch(`${BASE}/products/`, { headers }),
          fetch(`${BASE}/sales/`, { headers }),
          fetch(`${BASE}/customers/`, { headers }),
        ])
        if (p.status === 401 || s.status === 401 || c.status === 401) {
          onLogout()
          return
        }
        setProducts(await p.json())
        setSales(await s.json())
        setCustomers(await c.json())
      } catch {
        setError('Cannot reach the server. Is Django running?')
      }
    }
    loadData()
  }, [user.token, reload])

  // While waiting for the customer to enter their PIN, check the payment every 3 seconds
  useEffect(() => {
    if (mpesa.state !== 'waiting') return

    let tries = 0
    const timer = setInterval(async () => {
      tries += 1
      try {
        const response = await fetch(`${BASE}/mpesa/status/${mpesa.id}/`, { headers })
        const data = await response.json()
        if (data.sandbox) setSandbox(true)

        if (data.status === 'success') {
          setMpesa({ state: 'success', id: mpesa.id, receipt: data.receipt_number, message: '' })
          return
        }
        if (data.status === 'failed') {
          setMpesa({
            state: 'failed',
            id: mpesa.id,
            receipt: '',
            message: data.message || 'The payment was cancelled or failed.',
          })
          return
        }
      } catch {
        // network hiccup: try again on the next tick
      }

      if (tries >= 30) {
        setMpesa({
          state: 'failed',
          id: mpesa.id,
          receipt: '',
          message: 'No response yet. Ask the customer to check their phone, then try again.',
        })
      }
    }, 3000)

    return () => clearInterval(timer)
  }, [mpesa.state, mpesa.id])

  function productById(id) {
    return products.find((p) => String(p.id) === String(id))
  }

  function updateLine(index, field, value) {
    setLines(lines.map((line, i) => (i === index ? { ...line, [field]: value } : line)))
  }

  function addLine() {
    setLines([...lines, { product: '', quantity: '' }])
  }

  function removeLine(index) {
    setLines(lines.filter((_, i) => i !== index))
  }

  function changePaymentMethod(value) {
    setPaymentMethod(value)
    setMpesa(idleMpesa)
  }

  const total = lines.reduce((sum, line) => {
    const product = productById(line.product)
    return product ? sum + Number(line.quantity || 0) * Number(product.selling_price) : sum
  }, 0)

  async function sendMpesaRequest() {
    setError('')
    setMessage('')

    if (total < 1) {
      setError('Add the items first, so the total is more than KSh 0.')
      return
    }

    try {
      const response = await fetch(`${BASE}/mpesa/stk-push/`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ phone: mpesaPhone, amount: Math.round(total) }),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Could not send the M-Pesa request.')
        return
      }

      setMpesa({ state: 'waiting', id: data.id, receipt: '', message: '' })
    } catch {
      setError('Cannot reach the server. Is Django running?')
    }
  }

  async function simulatePayment() {
    setError('')
    try {
      const response = await fetch(`${BASE}/mpesa/simulate/${mpesa.id}/`, {
        method: 'POST',
        headers,
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Could not simulate the payment.')
        return
      }
      setMpesa({ state: 'success', id: mpesa.id, receipt: data.receipt_number, message: '' })
    } catch {
      setError('Cannot reach the server. Is Django running?')
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    try {
      let customerId = customer

      // A brand-new customer is created first, then used for the sale
      if (paymentMethod === 'credit' && customer === 'new') {
        const created = await fetch(`${BASE}/customers/`, {
          method: 'POST',
          headers,
          body: JSON.stringify(newCustomer),
        })
        if (!created.ok) {
          const data = await created.json()
          setError(Object.values(data).flat().join(' '))
          return
        }
        customerId = (await created.json()).id
      }

      const body = {
        payment_method: paymentMethod,
        items: lines.map((line) => ({ product: line.product, quantity: line.quantity })),
      }
      if (paymentMethod === 'credit' && customerId) body.customer = customerId
      if (paymentMethod === 'mpesa' && mpesa.receipt) body.mpesa_receipt = mpesa.receipt

      const response = await fetch(`${BASE}/sales/`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(Object.values(data).flat().join(' '))
        setReload((n) => n + 1) // a new customer may have been created
        return
      }

      setLines([{ product: '', quantity: '' }])
      setCustomer('')
      setNewCustomer({ name: '', phone: '' })
      setPaymentMethod('cash')
      setMpesaPhone('')
      setMpesa(idleMpesa)
      setMessage(`Sale recorded: KSh ${total.toLocaleString()}`)
      setReload((n) => n + 1)
    } catch {
      setError('Cannot reach the server. Is Django running?')
    }
  }

  function formatDate(value) {
    return new Date(value).toLocaleString('en-KE', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function saleTotal(sale) {
    return sale.items.reduce((sum, i) => sum + Number(i.quantity) * Number(i.selling_price), 0)
  }

  function creditStatus(sale) {
    const found = customers.find((c) => c.id === sale.customer)
    if (found && found.balance > 0) {
      return <span className="badge bg-danger">Owes KSh {found.balance.toLocaleString()}</span>
    }
    return <span className="badge bg-success">Cleared</span>
  }

  const methodLabel = { cash: 'Cash', mpesa: 'M-Pesa', credit: 'Credit' }
  const waiting = mpesa.state === 'waiting'

  return (
    <div className="container-fluid">
      <div className="row">
        <Sidebar onLogout={onLogout} />

        <div className="col-md-10 p-4">
          <h3 className="fw-bold">Sales</h3>
          <p className="text-muted mb-4">Record a sale. Your stock goes down automatically.</p>

          <div className="card info-card mb-4">
            <div className="card-body">
              <h5 className="fw-bold mb-3">Record a sale</h5>

              {error && <div className="alert alert-danger py-2">{error}</div>}
              {message && <div className="alert alert-success py-2">{message}</div>}

              {products.length === 0 && (
                <p className="text-muted">Add products in Inventory first, then you can sell them here.</p>
              )}

              <form onSubmit={handleSubmit}>
                {lines.map((line, index) => {
                  const product = productById(line.product)
                  const lineTotal = product ? Number(line.quantity || 0) * Number(product.selling_price) : 0
                  return (
                    <div className="row g-3 mb-2" key={index}>
                      <div className="col-md-5">
                        <label className="form-label">Product</label>
                        <select className="form-select" value={line.product} required
                          onChange={(e) => updateLine(index, 'product', e.target.value)}>
                          <option value="">Choose a product</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} (KSh {Number(p.selling_price).toLocaleString()}/{p.unit}, {Number(p.quantity)} left)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-md-3">
                        <label className="form-label">Quantity{product ? ` (${product.unit})` : ''}</label>
                        <input className="form-control" type="number" step="0.01" min="0" required
                          value={line.quantity}
                          onChange={(e) => updateLine(index, 'quantity', e.target.value)} />
                      </div>

                      <div className="col-md-2">
                        <label className="form-label">Amount (KSh)</label>
                        <input className="form-control fw-bold" value={lineTotal.toLocaleString()} readOnly />
                      </div>

                      <div className="col-md-2 d-flex align-items-end">
                        {lines.length > 1 && (
                          <button type="button" className="btn btn-outline-danger w-100"
                            onClick={() => removeLine(index)}>Remove</button>
                        )}
                      </div>
                    </div>
                  )
                })}

                <button type="button" className="btn btn-outline-success btn-sm mt-2" onClick={addLine}>
                  <i className="bi bi-plus-circle me-1"></i> Add another item
                </button>

                <div className="row g-3 mt-2">
                  <div className="col-md-4">
                    <label className="form-label">How did they pay?</label>
                    <select className="form-select" value={paymentMethod}
                      onChange={(e) => changePaymentMethod(e.target.value)}>
                      <option value="cash">Cash</option>
                      <option value="mpesa">M-Pesa</option>
                      <option value="credit">Credit (pay later)</option>
                    </select>
                  </div>

                  {paymentMethod === 'credit' && (
                    <div className="col-md-4">
                      <label className="form-label">Customer</label>
                      <select className="form-select" value={customer} required
                        onChange={(e) => setCustomer(e.target.value)}>
                        <option value="">Choose a customer</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}{c.balance > 0 ? ` (owes KSh ${c.balance.toLocaleString()})` : ''}
                          </option>
                        ))}
                        <option value="new">+ New customer</option>
                      </select>
                    </div>
                  )}

                  <div className="col-md-4 d-flex align-items-end">
                    <h4 className="fw-bold mb-0">Total: KSh {total.toLocaleString()}</h4>
                  </div>
                </div>

                {paymentMethod === 'credit' && customer === 'new' && (
                  <div className="row g-3 mt-1">
                    <div className="col-md-4">
                      <label className="form-label">New customer's name</label>
                      <input className="form-control" required value={newCustomer.name}
                        onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Phone (optional)</label>
                      <input className="form-control" placeholder="0712345678" value={newCustomer.phone}
                        onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
                    </div>
                  </div>
                )}

                {paymentMethod === 'mpesa' && (
                  <div className="border rounded p-3 mt-3 bg-light">
                    <h6 className="fw-bold mb-3">
                      <i className="bi bi-phone me-1"></i> Ask the customer to pay by M-Pesa
                    </h6>

                    {mpesa.state === 'success' ? (
                      <div className="alert alert-success mb-0 py-2">
                        <i className="bi bi-check-circle me-1"></i>
                        Payment received. M-Pesa receipt: <strong>{mpesa.receipt}</strong>.
                        Now click <strong>Record sale</strong>.
                      </div>
                    ) : (
                      <>
                        <div className="row g-3">
                          <div className="col-md-5">
                            <label className="form-label">Customer's Safaricom number</label>
                            <input className="form-control" placeholder="0712345678"
                              value={mpesaPhone} disabled={waiting}
                              onChange={(e) => setMpesaPhone(e.target.value)} />
                          </div>
                          <div className="col-md-4 d-flex align-items-end">
                            <button type="button" className="btn btn-success w-100"
                              disabled={waiting || !mpesaPhone}
                              onClick={sendMpesaRequest}>
                              {waiting ? (
                                <>
                                  <span className="spinner-border spinner-border-sm me-2"></span>
                                  Waiting for PIN...
                                </>
                              ) : (
                                'Send M-Pesa request'
                              )}
                            </button>
                          </div>
                        </div>

                        {waiting && (
                          <>
                            <small className="text-muted d-block mt-2">
                              A prompt for KSh {Math.round(total).toLocaleString()} was sent. Ask the customer to enter their M-Pesa PIN.
                            </small>
                            {sandbox && (
                              <button type="button" className="btn btn-sm btn-outline-secondary mt-2"
                                onClick={simulatePayment}>
                                <i className="bi bi-bug me-1"></i> Test only: simulate successful payment
                              </button>
                            )}
                          </>
                        )}
                        {mpesa.state === 'failed' && (
                          <div className="alert alert-warning mt-3 mb-0 py-2">{mpesa.message}</div>
                        )}
                        {mpesa.state === 'idle' && (
                          <small className="text-muted d-block mt-2">
                            Already got the payment on your own phone? Skip this and just click Record sale.
                          </small>
                        )}
                      </>
                    )}
                  </div>
                )}

                <button className="btn btn-success mt-3" type="submit" disabled={waiting}>
                  <i className="bi bi-check-circle me-1"></i> Record sale
                </button>
              </form>
            </div>
          </div>

          <div className="card table-card">
            <div className="card-body">
              <h5 className="fw-bold mb-3">Recent sales</h5>

              {sales.length === 0 ? (
                <p className="text-muted mb-0">No sales yet.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Paid by</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map((sale) => (
                        <tr key={sale.id}>
                          <td>{formatDate(sale.created_at)}</td>
                          <td>
                            <span className={`badge ${sale.payment_method === 'credit' ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                              {methodLabel[sale.payment_method]}
                            </span>
                            {sale.mpesa_receipt && (
                              <small className="d-block text-muted">{sale.mpesa_receipt}</small>
                            )}
                          </td>
                          <td>{sale.customer_name || '-'}</td>
                          <td>
                            {sale.items.map((i) => `${Number(i.quantity)} x ${i.product_name}`).join(', ')}
                          </td>
                          <td className="fw-bold">KSh {saleTotal(sale).toLocaleString()}</td>
                          <td>
                            {sale.payment_method === 'credit'
                              ? creditStatus(sale)
                              : <span className="badge bg-success">Paid</span>}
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

export default Sales