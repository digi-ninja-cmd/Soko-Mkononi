import { useState } from 'react'
import Sidebar from '../components/Sidebar'

function Account({ user, onLogout }) {
  const [form, setForm] = useState({ old_password: '', new_password: '', confirm: '' })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (form.new_password !== form.confirm) {
      setError('The two new passwords do not match.')
      return
    }

    try {
      const response = await fetch('http://127.0.0.1:8000/api/change-password/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${user.token}`,
        },
        body: JSON.stringify({
          old_password: form.old_password,
          new_password: form.new_password,
        }),
      })
      const data = await response.json()

      if (response.status === 401) {
        onLogout()
        return
      }
      if (!response.ok) {
        setError(data.error || 'Could not change the password.')
        return
      }

      setMessage('Your password has been changed.')
      setForm({ old_password: '', new_password: '', confirm: '' })
    } catch {
      setError('Cannot reach the server. Is Django running?')
    }
  }

  return (
    <div className="container-fluid">
      <div className="row">
        <Sidebar onLogout={onLogout} />

        <div className="col-md-10 p-4">
          <h3 className="fw-bold">My account</h3>
          <p className="text-muted mb-4">Signed in as {user.name}.</p>

          <div className="card info-card" style={{ maxWidth: '480px' }}>
            <div className="card-body">
              <h5 className="fw-bold mb-3">Change password</h5>

              {error && <div className="alert alert-danger py-2">{error}</div>}
              {message && <div className="alert alert-success py-2">{message}</div>}

              <form onSubmit={handleSubmit}>
                <input className="form-control mb-3" type="password" name="old_password"
                  placeholder="Current password" required value={form.old_password} onChange={handleChange} />
                <input className="form-control mb-3" type="password" name="new_password"
                  placeholder="New password (6+ characters)" required value={form.new_password} onChange={handleChange} />
                <input className="form-control mb-3" type="password" name="confirm"
                  placeholder="Type the new password again" required value={form.confirm} onChange={handleChange} />
                <button className="btn btn-success" type="submit">Change password</button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Account