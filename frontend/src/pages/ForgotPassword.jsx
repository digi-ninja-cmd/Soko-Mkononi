import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    try {
      const response = await fetch('http://127.0.0.1:8000/api/forgot-password/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.detail || 'Too many tries. Please wait a while and try again.')
        return
      }
      setMessage(data.message)
    } catch {
      setError('Cannot reach the server. Is Django running?')
    }
  }

  return (
    <AuthLayout>
      <h3 className="fw-bold text-success mb-1">
        <i className="bi bi-shop text-warning"></i> Soko Mkononi
      </h3>
      <p className="text-muted">Forgot your password? Enter the email you registered with.</p>

      {error && <div className="alert alert-danger py-2">{error}</div>}
      {message && <div className="alert alert-success py-2">{message}</div>}

      <form onSubmit={handleSubmit}>
        <input className="form-control mb-3" type="email" placeholder="Email" required
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn btn-success w-100" type="submit">Send reset link</button>
      </form>

      <p className="text-center text-muted mt-3 mb-0">
        <Link to="/login">Back to log in</Link>
      </p>
    </AuthLayout>
  )
}

export default ForgotPassword