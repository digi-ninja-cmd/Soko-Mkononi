import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'

function Register({ onLogin }) {
  const [form, setForm] = useState({
    first_name: '',
    stall_name: '',
    email: '',
    username: '',
    password: '',
  })
  const [error, setError] = useState('')
  const navigate = useNavigate()

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    try {
      const response = await fetch('http://127.0.0.1:8000/api/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Registration failed')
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
      <p className="text-muted">Create your vendor account</p>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      <form onSubmit={handleSubmit}>
        <input className="form-control mb-3" name="first_name" placeholder="Your name (e.g. Mama Njeri)"
          value={form.first_name} onChange={handleChange} />
        <input className="form-control mb-3" name="stall_name" placeholder="Stall (e.g. Stall 42 · Kongowea)"
          value={form.stall_name} onChange={handleChange} />
        <input className="form-control mb-1" name="email" type="email" placeholder="Email (to reset your password)"
          value={form.email} onChange={handleChange} />
        <small className="text-muted d-block mb-3">Optional, but without it you cannot reset a forgotten password.</small>
        <input className="form-control mb-3" name="username" placeholder="Username"
          value={form.username} onChange={handleChange} />
        <input className="form-control mb-3" name="password" type="password" placeholder="Password (6+ characters)"
          value={form.password} onChange={handleChange} />
        <button className="btn btn-success w-100" type="submit">Register</button>
      </form>

      <p className="text-center text-muted mt-3 mb-0">
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  )
}

export default Register