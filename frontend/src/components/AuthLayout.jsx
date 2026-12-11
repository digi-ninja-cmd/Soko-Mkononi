import loginImage from '../assets/login-image.jpg'

function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <div className="auth-wrapper card dashboard-card">
        <div className="auth-image" style={{ backgroundImage: `url(${loginImage})` }}>
          <div className="auth-image-text">
            <h2 className="fw-bold">Soko Mkononi</h2>
            <p className="mb-0">Your market stall, in your pocket.</p>
          </div>
        </div>
        <div className="auth-form p-4">{children}</div>
      </div>
    </div>
  )
}

export default AuthLayout