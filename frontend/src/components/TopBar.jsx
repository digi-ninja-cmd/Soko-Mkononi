function TopBar({ name, stall, isAdmin }) {
  return (
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div>
        <h3 className="fw-bold">Dashboard</h3>
        <p className="text-muted mb-0">
          Welcome back, {name}! Here's today at a glance.
        </p>
      </div>

      <div className="d-flex align-items-center gap-3">
        <div className="text-end">
          <strong>{name}</strong>
          {isAdmin && (
            <span className="badge bg-dark ms-2">
              <i className="bi bi-shield-check me-1"></i>Administrator
            </span>
          )}
          <small className="d-block text-muted">
            {stall || (isAdmin ? 'System administrator' : '')}
          </small>
          {isAdmin && (
            <a href="http://127.0.0.1:8000/admin/" target="_blank" rel="noreferrer" className="small">
              Open admin panel
            </a>
          )}
        </div>
        <div className={`avatar ${isAdmin ? 'avatar-admin' : ''}`}>
          <i className={`bi ${isAdmin ? 'bi-shield-lock' : 'bi-person'}`}></i>
        </div>
      </div>
    </div>
  )
}

export default TopBar