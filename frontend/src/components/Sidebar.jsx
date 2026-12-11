import { useState } from 'react'
import { NavLink } from 'react-router-dom'

function Sidebar({ onLogout }) {
  const [open, setOpen] = useState(false)

  function close() {
    setOpen(false)
  }

  return (
    <>
      <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Menu">
        <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'}`}></i>
      </button>

      {open && <div className="drawer-overlay" onClick={close}></div>}

      <nav className={`sidebar drawer ${open ? 'open' : ''}`}>
        <h4>
          <i className="bi bi-shop text-warning"></i> Soko Mkononi
        </h4>

        <NavLink to="/" end onClick={close}><i className="bi bi-grid me-2"></i> Dashboard</NavLink>
        <NavLink to="/inventory" onClick={close}><i className="bi bi-box-seam me-2"></i> Inventory</NavLink>
        <NavLink to="/sales" onClick={close}><i className="bi bi-cash-coin me-2"></i> Sales</NavLink>
        <NavLink to="/customers" onClick={close}><i className="bi bi-people me-2"></i> Customers & Credit</NavLink>
        <NavLink to="/expenses" onClick={close}><i className="bi bi-wallet2 me-2"></i> Expenses</NavLink>
        <NavLink to="/spoilage" onClick={close}><i className="bi bi-exclamation-triangle me-2"></i> Spoilage</NavLink>
        <NavLink to="/reports" onClick={close}><i className="bi bi-bar-chart me-2"></i> Reports</NavLink>
        <NavLink to="/account" onClick={close}><i className="bi bi-key me-2"></i> Change password</NavLink>
        <a href="#" onClick={(e) => { e.preventDefault(); close(); onLogout() }}>
          <i className="bi bi-box-arrow-right me-2"></i> Logout
        </a>
      </nav>
    </>
  )
}

export default Sidebar