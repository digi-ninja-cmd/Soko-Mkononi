import { Link } from 'react-router-dom'

function CreditSummary({ total, count, debtors }) {
  return (
    <div className="col-lg-6">
    <div className="card info-card hover-lift h-100">
        <div className="card-body">
          <div className="d-flex justify-content-between mb-3">
            <h5 className="fw-bold mb-0">Money Owed to You</h5>
            <Link to="/customers" className="btn btn-outline-success btn-sm">View All</Link>
          </div>

          <h3 className={`fw-bold mb-1 ${total > 0 ? 'text-danger' : 'text-success'}`}>
            KSh {Number(total).toLocaleString()}
          </h3>
          <small className="text-muted">
            {count === 0 ? 'Nobody owes you anything' : `Owed by ${count} customer${count === 1 ? '' : 's'}`}
          </small>

          <hr />

          {debtors.map((debtor) => (
            <div className="alert-row" key={debtor.id}>
              <span>
                <i className="bi bi-person-circle me-2"></i>{debtor.name}
                {debtor.phone && (
                  <a href={`tel:${debtor.phone}`} className="ms-2 text-primary" title="Call">
                    <i className="bi bi-telephone"></i>
                  </a>
                )}
              </span>
              <strong>KSh {Number(debtor.balance).toLocaleString()}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default CreditSummary