import { Link } from 'react-router-dom'

function ActivityTable({ activities }) {
  return (
    <div className="card table-card">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4">
          <div>
            <h5 className="fw-bold mb-0">Today's Activity</h5>
            <small className="text-muted">Every sale, credit, and expense recorded today</small>
          </div>

          <div className="d-flex gap-2">
            <Link to="/sales" className="btn btn-success">
              <i className="bi bi-plus-circle me-1"></i> Record Sale
            </Link>
            <Link to="/expenses" className="btn btn-outline-success">
              <i className="bi bi-receipt me-1"></i> Add Expense
            </Link>
          </div>
        </div>

        {activities.length === 0 ? (
          <p className="text-muted mb-0">Nothing recorded today yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((item) => (
                  <tr key={item.id}>
                    <td>{item.time}</td>
                    <td><span className={`badge bg-${item.badge}`}>{item.type}</span></td>
                    <td>{item.description}</td>
                    <td className={item.negative ? 'fw-bold text-danger' : 'fw-bold'}>
                      KSh {Number(item.amount).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default ActivityTable