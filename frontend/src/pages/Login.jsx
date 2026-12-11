import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'

function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    try {
      const response = await fetch('http://127.0.0.1:8000/api/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Login failed')
        return
      }

      onLogin(data)
      navigate('/')
    } catch {
      setError('Cannot reach the server. Is Django running?')
    }
  }

  return (
    <AuthLayout>
      <h3 className="fw-bold text-success mb-1">
        <i className="bi bi-shop text-warning"></i> Soko Mkononi
      </h3>
      <p className="text-muted">Log in to your stall</p>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <form onSubmit={handleSubmit}>
        <input
          className="form-control mb-3"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          className="form-control mb-2"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="text-end mb-3">
          <Link to="/forgot-password" className="small">Forgot password?</Link>
        </div>
        <button className="btn btn-success w-100" type="submit">Log in</button>
      </form>

      <p className="text-center text-muted mt-3 mb-0">
        New vendor? <Link to="/register">Register</Link>
      </p>
    </AuthLayout>
  )
}

export default Login