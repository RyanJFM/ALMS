import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'

function LoginForm() {
  // Get authentication functions and information from AuthContext.
  const { login, currentUser, loading } = useAuth()

  // Store values entered by the user.
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')

  try {
      const user = await login(username, password)

      setPassword('')

      if (user.role === 'student') {
          navigate('/student')
      } else if (user.role === 'lecturer') {
          navigate('/lecturer')
      } else if (user.role === 'admin') {
          navigate('/admin')
      }
  } catch (err) {
      setError(err.message)
}
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="username">Username</label>

        <input
          id="username"
          name="username"
          type="text"
          placeholder="Enter your username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="password">Password</label>

        <input
          id="password"
          name="password"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>

      {error && <p className="error-message">{error}</p>}

      <button
        type="submit"
        className="login-button"
        disabled={loading}
      >
        {loading ? 'Signing in...' : 'Sign in'}
        {!loading && <span aria-hidden="true">→</span>}
      </button>

      {currentUser && (
        <div className="success-message">
          <p>Login successful!</p>
          <p>Username: {currentUser.username}</p>
          <p>Role: {currentUser.role}</p>
        </div>
      )}
    </form>
  )
}

export default LoginForm
