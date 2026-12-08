
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/useAuth'
import { login } from '../../services/auth.service'

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const navigate = useNavigate()
  const { setUser } = useAuth()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setLoading(true)
    setError('')

    try {
      const response = await login({ email, password })
      const loggedInUser = response.user

      if (loggedInUser.role === 'ADMIN') {
        setUser(loggedInUser)
        navigate('/admin/dashboard', { replace: true })
      } else if (loggedInUser.role === 'USER') {
        setUser(loggedInUser)
        navigate('/dashboard', { replace: true })
      } else {
        setUser(null)
        setError('Your account has an unsupported role.')
      }
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && 'response' in err) {
        const response = (
          err as {
            response?: {
              data?: { message?: string | string[] }
            }
          }
        ).response

        const message = response?.data?.message

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Unable to sign in. Please try again.',
        )
      } else {
        setError('Unable to connect to the server. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-card">
        <div className="brand">
          <h1>Courtly</h1>
          <span>BOOK YOUR GAME. OWN YOUR TIME.</span>
        </div>

        <div className="login-heading">
          <h2>Welcome back</h2>
          <p>Sign in to your account to continue.</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {error && <p className="login-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="login-footer">Your next game starts here.</p>
      </div>
    </main>
  )
}

export default LoginPage
