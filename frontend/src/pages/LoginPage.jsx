import LoginForm from '../components/auth/LoginForm'
import BrandLogo from '../components/BrandLogo'
import '../styles/login.css'

function LoginPage() {
  return (
    <main className="login-page">
      <img
        className="login-graduation-art"
        src="/alms-graduates.png"
        alt=""
        aria-hidden="true"
      />
      <section className="welcome-panel">
        <BrandLogo className="login-brand" />
        <div className="welcome-content">
          <h1 className="alms-wordmark" aria-label="Academic Learning Management System">
            <span className="alms-word-line">
              <span className="alms-word-initial">A</span>cademic
            </span>
            <span className="alms-word-line">
              <span className="alms-word-initial">L</span>earning
            </span>
            <span className="alms-word-line">
              <span className="alms-word-initial">M</span>anagement
            </span>
            <span className="alms-word-line">
              <span className="alms-word-initial">S</span>ystem
            </span>
          </h1>
        </div>
      </section>

      <section className="form-panel">
        <div className="login-form-container">
          <BrandLogo className="mobile-brand" />

          <div className="form-heading">
            <p className="eyebrow">WELCOME BACK</p>
            <h2>Sign in to ALMS</h2>
            <p>Enter your credentials to access your account.</p>
          </div>

          <LoginForm />

        </div>
      </section>
    </main>
  )
}

export default LoginPage
