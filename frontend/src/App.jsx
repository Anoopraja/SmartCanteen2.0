import { useEffect, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { api } from './api/client.js'
import Brand from './components/common/Brand.jsx'
import Navbar from './components/common/Navbar.jsx'
import ErrorBox from './components/common/ErrorBox.jsx'
import AuthModal from './components/common/AuthModal.jsx'
import StudentPage from './pages/StudentPage.jsx'
import VendorPage from './pages/VendorPage.jsx'
import ProfileModal from './components/common/ProfileModal.jsx'

export default function App() {
  const [user, setUser] = useState(null),
    [menu, setMenu] = useState([]),
    [view, setView] = useState('menu'),
    [authOpen, setAuthOpen] = useState(false),
    [profileOpen, setProfileOpen] = useState(false),
    [toast, setToast] = useState(''),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true)
  async function reloadMenu() {
    try {
      setMenu((await api('/menu')).menu)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }
  useEffect(() => {
    Promise.all([
      api('/auth/me')
        .then((r) => setUser(r.user))
        .catch((e) => {
          if (e.status !== 401) setError(e.message)
        }),
      reloadMenu(),
    ]).finally(() => setLoading(false))
    let t = setInterval(reloadMenu, 12000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(t)
  }, [toast])
  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
      setProfileOpen(false)
      setUser(null)
      setView('menu')
      setToast('Signed out.')
    } catch (e) {
      setToast(e.message)
    }
  }
  function authSuccess(u) {
    setUser(u)
    setAuthOpen(false)
    setToast('Welcome, ' + u.name + '!')
  }
  return (
    <>
      <Navbar
        {...{ user, view, setView, logout }}
        onSignIn={() => setAuthOpen(true)}
        onProfile={() => setProfileOpen(true)}
      />
      {import.meta.env.VITE_DEMO_MODE === 'true' && (
        <div className="demo-banner" role="note">
          Demo only · Use a fictional .test email and a unique test password.
          Orders and accounts may reset.
        </div>
      )}
      {error && (
        <div className="global-error">
          <ErrorBox message={error} />
          <button className="secondary" onClick={reloadMenu}>
            Retry
          </button>
        </div>
      )}
      {loading ? (
        <main className="loading">
          <div className="spinner" />
          <p>Loading SmartCanteen…</p>
        </main>
      ) : ['vendor', 'admin'].includes(user?.role) ? (
        <VendorPage
          key={user.id}
          menu={menu}
          reloadMenu={reloadMenu}
          notify={setToast}
          isAdmin={user.role === 'admin'}
        />
      ) : (
        <StudentPage
          user={user}
          menu={menu}
          reloadMenu={reloadMenu}
          auth={() => setAuthOpen(true)}
          notify={setToast}
          view={view}
          setView={setView}
        />
      )}
      <footer>
        <Brand />
        <span>Built for campus life. Pick up, don’t queue.</span>
        <span>SmartCanteen · v1.0</span>
      </footer>
      {authOpen && (
        <AuthModal onClose={() => setAuthOpen(false)} onAuth={authSuccess} />
      )}
      {profileOpen && user && (
        <ProfileModal
          user={user}
          onClose={() => setProfileOpen(false)}
          onSaved={setUser}
          notify={setToast}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={22} />
          {toast}
          <button
            className="icon-btn"
            aria-label="Dismiss"
            onClick={() => setToast('')}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </>
  )
}
