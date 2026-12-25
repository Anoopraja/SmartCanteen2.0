import { useState } from 'react'
import { UserRound, ShieldCheck, Save, KeyRound } from 'lucide-react'
import { api } from '../../api/client.js'
import Modal from './Modal.jsx'
import ErrorBox from './ErrorBox.jsx'

const roleNames = {
  student: 'Student',
  vendor: 'Canteen staff',
  admin: 'Administrator',
}

export default function ProfileModal({ user, onClose, onSaved, notify }) {
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('profile')
  const demo = import.meta.env.VITE_DEMO_MODE === 'true'

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const data = await api('/profile', {
        method: 'PATCH',
        body: { name, phone: demo ? '' : phone },
      })
      onSaved(data.user)
      notify('Profile updated.')
      onClose()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function changePassword(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api('/profile/password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      })
      setCurrentPassword('')
      setNewPassword('')
      onClose()
      notify('Password updated. Other sessions signed out.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="My profile" onClose={onClose}>
      <div className="profile-identity">
        <span className="profile-avatar">{user.name[0].toUpperCase()}</span>
        <div>
          <h2>My profile</h2>
          <p className="muted">{roleNames[user.role]}</p>
        </div>
      </div>
      <div className="segmented">
        <button
          type="button"
          className={tab === 'profile' ? 'active' : ''}
          onClick={() => {
            setTab('profile')
            setError('')
          }}
        >
          <UserRound size={16} /> Profile
        </button>
        <button
          type="button"
          className={tab === 'password' ? 'active' : ''}
          onClick={() => {
            setTab('password')
            setError('')
          }}
        >
          <KeyRound size={16} /> Password
        </button>
      </div>
      <ErrorBox message={error} />
      {tab === 'profile' ? (
        <form onSubmit={save}>
          <label>
            Full name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={60}
            />
          </label>
          <label>
            Email address
            <input
              type="email"
              value={user.email}
              readOnly
              aria-readonly="true"
            />
          </label>
          <label>
            Phone number
            <input
              type="tel"
              value={demo ? '' : phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={20}
              disabled={demo}
              placeholder={demo ? 'Disabled in demo' : 'Optional'}
            />
          </label>
          <p className="small muted">
            <ShieldCheck size={15} /> Your email and role are managed
            separately.
          </p>
          <button className="primary full" disabled={busy}>
            <Save size={17} /> {busy ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      ) : (
        <form onSubmit={changePassword}>
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              maxLength={128}
            />
          </label>
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              maxLength={128}
            />
          </label>
          <p className="small muted">Other sessions will be signed out.</p>
          <button className="primary full" disabled={busy}>
            <KeyRound size={17} /> {busy ? 'Updating…' : 'Change password'}
          </button>
        </form>
      )}
    </Modal>
  )
}
