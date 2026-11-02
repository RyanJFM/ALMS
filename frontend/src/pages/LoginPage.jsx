import LoginForm from '../components/auth/LoginForm'
import '../styles/login.css'

function LoginPage() {
  return (
    <main className="login-page">
      <section className="welcome-panel">
        <div className="brand">
          <div className="brand-mark">A</div>
          <span>ALMS</span>
        </div>

        <div className="welcome-content">
          <p className="eyebrow">UNIVERSITY OF PERADENIYA</p>

          <h1>
            Your learning.
            <br />
            Your progress.
            <br />
            <span>All in one place.</span>
          </h1>

          <p className="welcome-description">
            A smarter way to manage assignments, track your academic
            progress, and stay organised throughout your learning journey.
          </p>
        </div>

        <div className="welcome-footer">
          <span className="status-dot"></span>
          Your academic workspace
        </div>
      </section>

      <section className="form-panel">
        <div className="login-form-container">
          <div className="mobile-brand">
            <div className="brand-mark">A</div>
            <span>ALMS</span>
          </div>

          <div className="form-heading">
            <p className="eyebrow">WELCOME BACK</p>
            <h2>Sign in to ALMS</h2>
            <p>Enter your credentials to access your account.</p>
          </div>

          <LoginForm />

          <p className="form-footer">
            ALMS · Assignment Learning Management System
          </p>
        </div>
      </section>
    </main>
  )
}

export default LoginPage