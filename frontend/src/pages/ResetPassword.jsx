import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'

function ResetPassword() {
  const { uid, token } = useParams()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }

    try {
      const response = await fetch('http://127.0.0.1:8000/api/reset-password/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, token, password }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error || data.detail || 'Could not reset the password.')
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
      <p className="text-muted">Choose a new password</p>

      {error && <div className="alert alert-danger py-2">{error}</div>}

      {message ? (
        <>
          <div className="alert alert-success py-2">{message}</div>
          <Link to="/login" className="btn btn-success w-100">Go to log in</Link>
        </>
      ) : (
        <form onSubmit={handleSubmit}>
          <input className="form-control mb-3" type="password" placeholder="New password (6+ characters)" required
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <input className="form-control mb-3" type="password" placeholder="Type it again" required
            value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <button className="btn btn-success w-100" type="submit">Save new password</button>
        </form>
      )}

      {!message && (
        <p className="text-center text-muted mt-3 mb-0">
          <Link to="/forgot-password">Ask for a new link</Link>
        </p>
      )}
    </AuthLayout>
  )
}

export default ResetPassword