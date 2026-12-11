import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'

const API = 'http://127.0.0.1:8000/api/products/'

const emptyForm = {
  name: '',
  unit: 'kg',
  buying_price: '',
  selling_price: '',
  quantity: '',
  low_stock_level: '5',
  pieces_per_unit: '',
  expiry_date: '',
}

function Inventory({ user, onLogout }) {
  const [products, setProducts] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Token ${user.token}`,
  }

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch(API, { headers })
        if (response.status === 401) {
          onLogout()
          return
        }
        setProducts(await response.json())
      } catch {
        setError('Cannot reach the server. Is Django running?')
      }
    }
    loadProducts()
  }, [user.token, reload])

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const url = editingId ? `${API}${editingId}/` : API
    const method = editingId ? 'PUT' : 'POST'
    const body = {
      ...form,
      expiry_date: form.expiry_date || null,
      pieces_per_unit: form.pieces_per_unit || null,
    }

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(Object.values(data).flat().join(' '))
        return
      }

      resetForm()
      setReload((n) => n + 1)
    } catch {
      setError('Cannot reach the server. Is Django running?')
    }
  }

  function startEdit(product) {
    setEditingId(product.id)
    setForm({
      name: product.name,
      unit: product.unit,
      buying_price: product.buying_price,
      selling_price: product.selling_price,
      quantity: product.quantity,
      low_stock_level: product.low_stock_level,
      pieces_per_unit: product.pieces_per_unit || '',
      expiry_date: product.expiry_date || '',
    })
    window.scrollTo(0, 0)
  }

  async function handleDelete(product) {
    if (!window.confirm(`Delete ${product.name}? This cannot be undone.`)) return

    await fetch(`${API}${product.id}/`, { method: 'DELETE', headers })
    setReload((n) => n + 1)
  }

  return (
    <div className="container-fluid">
      <div className="row">
        <Sidebar onLogout={onLogout} />

        <div className="col-md-10 p-4">
          <h3 className="fw-bold">Inventory</h3>
          <p className="text-muted mb-4">Add your products and set when you want to be warned.</p>

          <div className="card info-card mb-4">
            <div className="card-body">
              <h5 className="fw-bold mb-3">{editingId ? 'Edit product' : 'Add a product'}</h5>

              {error && <div className="alert alert-danger py-2">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">Name</label>
                    <input className="form-control" name="name" value={form.name}
                      onChange={handleChange} required />
                  </div>

                  <div className="col-md-2">
                    <label className="form-label">Unit</label>
                    <select className="form-select" name="unit" value={form.unit} onChange={handleChange}>
                      <option value="kg">Kilograms</option>
                      <option value="piece">Pieces</option>
                      <option value="bunch">Bunches</option>
                      <option value="litre">Litres</option>
                    </select>
                  </div>

                  <div className="col-md-3">
                    <label className="form-label">Buying price (KSh)</label>
                    <input className="form-control" type="number" step="0.01" min="0"
                      name="buying_price" value={form.buying_price} onChange={handleChange} required />
                  </div>

                  <div className="col-md-3">
                    <label className="form-label">Selling price (KSh)</label>
                    <input className="form-control" type="number" step="0.01" min="0"
                      name="selling_price" value={form.selling_price} onChange={handleChange} required />
                  </div>

                  <div className="col-md-3">
                    <label className="form-label">Quantity in stock</label>
                    <input className="form-control" type="number" step="0.01" min="0"
                      name="quantity" value={form.quantity} onChange={handleChange} required />
                  </div>

                  <div className="col-md-5">
                    <label className="form-label">Alert me when stock is at or below</label>
                    <input className="form-control" type="number" step="0.01" min="0"
                      name="low_stock_level" value={form.low_stock_level} onChange={handleChange} required />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label">Expiry date (optional)</label>
                    <input className="form-control" type="date"
                      name="expiry_date" value={form.expiry_date} onChange={handleChange} />
                  </div>

                  {form.unit !== 'piece' && (
                    <div className="col-md-4">
                      <label className="form-label">Pieces in 1 {form.unit} (optional)</label>
                      <input className="form-control" type="number" step="0.01" min="0"
                        placeholder="e.g. 8" name="pieces_per_unit"
                        value={form.pieces_per_unit} onChange={handleChange} />
                    </div>
                  )}
                </div>

                <div className="d-flex gap-2 mt-3">
                  <button className="btn btn-success" type="submit">
                    {editingId ? 'Save changes' : 'Add product'}
                  </button>
                  {editingId && (
                    <button className="btn btn-outline-secondary" type="button" onClick={resetForm}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>

          <div className="card table-card">
            <div className="card-body">
              <h5 className="fw-bold mb-3">Your products</h5>

              {products.length === 0 ? (
                <p className="text-muted mb-0">No products yet. Add your first one above.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>In stock</th>
                        <th>Buying</th>
                        <th>Selling</th>
                        <th>Alert at</th>
                        <th>Pieces per unit</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product.id}>
                          <td className="fw-bold">{product.name}</td>
                          <td>
                            {Number(product.quantity)} {product.unit}
                            {product.is_low && <span className="badge bg-danger ms-2">Low</span>}
                          </td>
                          <td>KSh {Number(product.buying_price).toLocaleString()}</td>
                          <td>KSh {Number(product.selling_price).toLocaleString()}</td>
                          <td>{Number(product.low_stock_level)} {product.unit}</td>
                          <td>{product.pieces_per_unit ? Number(product.pieces_per_unit) : '-'}</td>
                          <td className="text-end">
                            <button className="btn btn-sm btn-outline-success me-2"
                              onClick={() => startEdit(product)}>Edit</button>
                            <button className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(product)}>Delete</button>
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

export default Inventory