import { Link } from 'react-router-dom'
function getStatus(product) {
  if (product.is_low) {
    return { color: 'danger', label: 'Low', note: `${Number(product.quantity)} ${product.unit} left` }
  }

  if (product.expiry_date) {
    const days = Math.ceil((new Date(product.expiry_date) - new Date()) / 86400000)
    if (days <= 3) {
      const note = days < 0 ? 'expired' : `spoils in ${days} day${days === 1 ? '' : 's'}`
      return { color: 'warning', label: 'Soon', note }
    }
  }

  return { color: 'success', label: 'OK', note: `${Number(product.quantity)} ${product.unit}` }
}

function StockAlerts({ products }) {
  return (
    <div className="col-lg-6">
      <div className="card info-card h-100">
        <div className="card-body">
          <div className="d-flex justify-content-between mb-3">
            <h5 className="fw-bold mb-0">Stock Alerts</h5>
            <Link to="/inventory" className="btn btn-outline-success btn-sm">View Inventory</Link>
          </div>

          {products.length === 0 && (
            <p className="text-muted mb-0">No products yet. Add your first product to see stock here.</p>
          )}

          {products.map((product) => {
            const status = getStatus(product)
            return (
              <div className="alert-row" key={product.id}>
                <div>
                  <i
                    className={`bi bi-circle-fill text-${status.color} me-2`}
                    style={{ fontSize: '9px' }}
                  ></i>
                  <strong>{product.name}</strong> — {status.note}
                </div>
                <span className={`badge bg-${status.color} ${status.color === 'warning' ? 'text-dark' : ''}`}>
                  {status.label}
                </span>
              </div>
            )
          })}

          <div className="d-flex flex-wrap gap-3 mt-3 pt-3 border-top small text-muted">
            <span>
              <i className="bi bi-circle-fill text-danger me-1" style={{ fontSize: '9px' }}></i>
              Low stock
            </span>
            <span>
              <i className="bi bi-circle-fill text-warning me-1" style={{ fontSize: '9px' }}></i>
              Spoils soon
            </span>
            <span>
              <i className="bi bi-circle-fill text-success me-1" style={{ fontSize: '9px' }}></i>
              Enough stock
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StockAlerts