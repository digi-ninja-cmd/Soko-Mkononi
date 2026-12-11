import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Dashboard from './pages/Dashboard'
import Inventory from './pages/Inventory'
import Expenses from './pages/Expenses'
import Sales from './pages/Sales'
import Customers from './pages/Customers'
import Spoilage from './pages/Spoilage'
import Reports from './pages/Reports'
import Account from './pages/Account'

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })

  function handleLogin(data) {
    localStorage.setItem('user', JSON.stringify(data))
    setUser(data)
  }

  async function handleLogout() {
    try {
      await fetch('http://127.0.0.1:8000/api/logout/', {
        method: 'POST',
        headers: { Authorization: `Token ${user.token}` },
      })
    } catch {
      // even if the server is unreachable, log out on this device
    }
    localStorage.removeItem('user')
    setUser(null)
  }

  function protect(Page) {
    return user ? <Page user={user} onLogout={handleLogout} /> : <Navigate to="/login" />
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={handleLogin} />} />
        <Route path="/register" element={user ? <Navigate to="/" /> : <Register onLogin={handleLogin} />} />
        <Route path="/forgot-password" element={user ? <Navigate to="/" /> : <ForgotPassword />} />
        <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />
        <Route path="/" element={protect(Dashboard)} />
        <Route path="/inventory" element={protect(Inventory)} />
        <Route path="/sales" element={protect(Sales)} />
        <Route path="/customers" element={protect(Customers)} />
        <Route path="/expenses" element={protect(Expenses)} />
        <Route path="/spoilage" element={protect(Spoilage)} />
        <Route path="/reports" element={protect(Reports)} />
        <Route path="/account" element={protect(Account)} />
      </Routes>
    </BrowserRouter>
  )
}

export default App