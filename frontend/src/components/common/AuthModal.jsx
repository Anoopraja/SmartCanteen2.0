import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { api } from '../../api/client.js'
import Modal from './Modal.jsx'
import ErrorBox from './ErrorBox.jsx'

export default function AuthModal({ onClose, onAuth }) {
  const [mode, setMode] = useState('login'),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [name, setName] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { user } = await api(
        '/auth/' + (mode === 'login' ? 'login' : 'register'),
        { method: 'POST', body: { email, password, name } },
      )
      onAuth(user)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal onClose={onClose} title="Sign in">
      <div className="eyebrow">YOUR CAMPUS. YOUR CANTEEN.</div>
      <h2>{mode === 'login' ? 'Welcome back!' : 'Create your account'}</h2>
      <p className="muted">
        Order from your hostel and collect when it’s ready.
      </p>
      <div className="segmented">
        <button
          className={mode === 'login' ? 'active' : ''}
          onClick={() => {
            setMode('login')
            setError('')
          }}
        >
          Sign in
        </button>
        <button
          className={mode === 'register' ? 'active' : ''}
          onClick={() => {
            setMode('register')
            setError('')
          }}
        >
          Student sign up
        </button>
      </div>
      <form onSubmit={submit}>
        <ErrorBox message={error} />
        {mode === 'register' && (
          <label>
            Full name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              autoComplete="name"
            />
          </label>
        )}
        <label>
          Email address
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
          />
        </label>
        <button className="primary full" disabled={busy}>
          {busy
            ? 'Please wait…'
            : mode === 'login'
              ? 'Sign in'
              : 'Create account'}
          <ArrowRight size={18} />
        </button>
      </form>
      <p className="small muted">
        Canteen staff sign in with their assigned account.
      </p>
    </Modal>
  )
}
