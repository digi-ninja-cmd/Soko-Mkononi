import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'

const BASE = 'http://127.0.0.1:8000/api'

function Spoilage({ user, onLogout }) {
  const [products, setProducts] = useState([])
  const [records, setRecords] = useState([])
  const [product, setProduct] = useState('')
  const [quantity, setQuantity] = useState('')
  const [inputUnit, setInputUnit] = useState('unit')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Token ${user.token}`,
  }

  const selected = products.find((p) => String(p.id) === String(product))
  const canUsePieces = selected && selected.unit !== 'piece' && Number(selected.pieces_per_unit) > 0
  const usingPieces = canUsePieces && inputUnit === 'piece'

  const stockAmount = selected
    ? usingPieces
      ? Number(quantity || 0) / Number(selected.pieces_per_unit)
      : Number(quantity || 0)
    : 0
  const loss = selected ? stockAmount * Number(selected.buying_price) : 0

  useEffect(() => {
    async function loadData() {
      try {
        const [p, r] = await Promise.all([
          fetch(`${BASE}/products/`, { headers }),
          fetch(`${BASE}/spoilage/`, { headers }),
        ])
        if (p.status === 401 || r.status === 401) {
          onLogout()
          return
        }
        setProducts(await p.json())
        setRecords(await r.json())
      } catch {
        setError('Cannot reach the server. Is Django running?')
      }
    }
    loadData()
  }, [user.token, reload])

  function handleProductChange(value) {
    setProduct(value)
    setInputUnit('unit')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    try {
      const response = await fetch(`${BASE}/spoilage/`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          product,
          quantity,
          input_unit: usingPieces ? 'piece' : 'unit',
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(Object.values(data).flat().join(' '))
        return
      }

      setMessage(`Loss recorded: KSh ${Math.round(loss).toLocaleString()}`)
      setProduct('')
      setQuantity('')
      setInputUnit('unit')
      setReload((n) => n + 1)
    } catch {
      setError('Cannot reach the server. Is Django running?')
    }
  }

  async function handleDelete(record) {
    if (!window.confirm(`Delete this record? ${Number(record.quantity)} of ${record.product_name} will be added back to your stock.`)) return

    await fetch(`${BASE}/spoilage/${record.id}/`, { method: 'DELETE', headers })
    setReload((n) => n + 1)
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
          <h3 className="fw-bold">Spoilage</h3>
          <p className="text-muted mb-4">Record goods that went bad. Your stock goes down and the loss is counted.</p>

          <div className="card info-card mb-4">
            <div className="card-body">
              <h5 className="fw-bold mb-3">Record spoilage</h5>

              {error && <div className="alert alert-danger py-2">{error}</div>}
              {message && <div className="alert alert-success py-2">{message}</div>}

              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">Product</label>
                    <select className="form-select" value={product} required
                      onChange={(e) => handleProductChange(e.target.value)}>
                      <option value="">Choose a product</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({Number(p.quantity)} {p.unit} in stock)
                        </option>
                      ))}
                    </select>
                  </div>

                  {canUsePieces && (
                    <div className="col-md-2">
                      <label className="form-label">Counted in</label>
                      <select className="form-select" value={inputUnit}
                        onChange={(e) => setInputUnit(e.target.value)}>
                        <option value="unit">{selected.unit}</option>
                        <option value="piece">pieces</option>
                      </select>
                    </div>
                  )}

                  <div className="col-md-2">
                    <label className="form-label">
                      Quantity ({usingPieces ? 'pieces' : selected ? selected.unit : 'units'})
                    </label>
                    <input className="form-control" type="number" step="0.01" min="0" required
                      value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                  </div>

                  <div className="col-md-2">
                    <label className="form-label">Loss (KSh)</label>
                    <input className="form-control fw-bold text-danger"
                      value={Math.round(loss).toLocaleString()} readOnly />
                  </div>

                  <div className="col-md-2 d-flex align-items-end">
                    <button className="btn btn-success w-100" type="submit">Record</button>
                  </div>
                </div>

                {usingPieces && Number(quantity) > 0 && (
                  <small className="text-muted d-block mt-2">
                    {quantity} pieces is about {stockAmount.toFixed(2)} {selected.unit}, which will be taken off your stock.
                  </small>
                )}

                {selected && selected.unit !== 'piece' && !canUsePieces && (
                  <small className="text-muted d-block mt-2">
                    Want to record {selected.name} in pieces? Set "Pieces in 1 {selected.unit}" for it in Inventory.
                  </small>
                )}
              </form>
            </div>
          </div>

          <div className="card table-card">
            <div className="card-body">
              <h5 className="fw-bold mb-3">Spoilage history</h5>

              {records.length === 0 ? (
                <p className="text-muted mb-0">No spoilage recorded. Good news!</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Loss</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {records.map((record) => (
                        <tr key={record.id}>
                          <td>{formatDate(record.created_at)}</td>
                          <td className="fw-bold">{record.product_name}</td>
                          <td>
                            {record.entered_as
                              ? `${record.entered_as} (about ${Number(record.quantity)})`
                              : Number(record.quantity)}
                          </td>
                          <td className="fw-bold text-danger">KSh {Number(record.loss_amount).toLocaleString()}</td>
                          <td className="text-end">
                            <button className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(record)}>Delete</button>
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

export default Spoilage